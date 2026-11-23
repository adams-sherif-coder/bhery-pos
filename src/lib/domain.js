export const id = (prefix) => prefix + "-" + crypto.randomUUID();
export const now = () => new Date().toISOString();
const cairoDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Cairo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export const day = (date = now()) => cairoDate.format(new Date(date));
export const available = (v) => v.stock - v.reserved;
export function check(ok, error) {
  if (!ok) throw Error(error);
}
export const canSell = (u, v) =>
  !v.archived &&
  (u.role === "owner" ||
    u.categories === "all" ||
    u.categories.includes(v.category));
export const operational = (u) => u.role !== "employee";
export const openShift = (d, u) =>
  d.shifts.find((s) => s.user === u.id && !s.end);
export function price(v, line) {
  const wholesale = line.qty >= v.min;
  const base = wholesale ? v.wholesale : v.retail;
  const discount =
    line.type === "percent"
      ? Math.round((base * line.value) / 10000)
      : line.value;
  const unit = base - discount,
    total = unit * line.qty;
  return {
    ...line,
    wholesale,
    base,
    discount,
    unit,
    total,
    cost: v.cost,
    profit: (unit - v.cost) * line.qty,
  };
}
export function validLine(v, u, l) {
  check(v && canSell(u, v), "restricted");
  check(
    Number.isSafeInteger(l.qty) && l.qty > 0 && l.qty <= available(v),
    "quantity",
  );
  const p = price(v, l);
  check(
    Number.isSafeInteger(l.value) && l.value >= 0 && p.unit >= v.cost,
    "floor",
  );
  return p;
}
export function snapshot(v, l, ref) {
  return {
    ...price(v, l),
    ref,
    v: v.id,
    name: v.name,
    options: v.options,
    barcode: v.barcode,
    category: v.category,
  };
}
export function complete(d, u, draft, pay, cash, action) {
  const prior = d.sales.find((s) => s.action === action && s.user === u.id);
  if (prior) return prior;
  const shift = openShift(d, u);
  check(shift, "shift");
  check(draft?.user === u.id && !draft.held && draft.lines.length, "empty");
  const ref = "EL-" + String(d.sequence++).padStart(6, "0");
  const lines = draft.lines.map((l, i) => {
    const v = d.variants.find((v) => v.id === l.v);
    validLine(v, u, l);
    return snapshot(v, l, ref + "-" + (i + 1));
  });
  const total = lines.reduce((a, l) => a + l.total, 0);
  check(
    pay.every(
      (p) =>
        tenders.includes(p.method) &&
        Number.isSafeInteger(p.amount) &&
        p.amount >= 0,
    ) && pay.reduce((s, p) => s + p.amount, 0) === total,
    "payment",
  );
  const cashPart = pay
    .filter((p) => p.method === "cash")
    .reduce((s, p) => s + p.amount, 0);
  check(
    Number.isSafeInteger(cash) &&
      cash >= cashPart &&
      (cashPart > 0 || cash === 0),
    "payment",
  );
  const sale = {
    id: ref,
    action,
    at: now(),
    shift: shift.id,
    user: u.id,
    customer: draft.customer,
    lines,
    total,
    pay,
    change: cash - cashPart,
    channel: "pos",
  };
  lines.forEach((l) => {
    const v = d.variants.find((v) => v.id === l.v);
    v.stock -= l.qty;
    movement(d, v, -l.qty, ref, u);
  });
  d.sales.unshift(sale);
  d.drafts = d.drafts.filter((x) => x.id !== draft.id);
  return sale;
}
export const tenders = ["cash", "card", "instapay", "vodafone", "wallet"];
export function movement(d, v, qty, reason, u) {
  d.moves.unshift({
    id: id("MOV"),
    v: v.id,
    qty,
    reason,
    at: now(),
    user: u.id,
  });
}
export function receive(v, qty, cost) {
  check(
    Number.isSafeInteger(qty) &&
      qty > 0 &&
      Number.isSafeInteger(cost) &&
      cost >= 0,
    "invalid",
  );
  v.cost = Math.round((v.stock * v.cost + qty * cost) / (v.stock + qty));
  v.stock += qty;
}
export const remaining = (d, s, l) =>
  l.qty -
  d.returns
    .filter((r) => r.sale === s.id)
    .flatMap((r) => r.lines)
    .filter((x) => x.ref === l.ref)
    .reduce((n, x) => n + x.qty, 0);
const secret = () =>
  crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase();
export function issue(d, u, s, scope, quantities, reason, hours) {
  check(operational(u), "denied");
  check(
    s &&
      ["full", "selected"].includes(scope) &&
      reason.trim() &&
      hours > 0 &&
      Number.isFinite(hours),
    "invalid",
  );
  const lines = s.lines
    .map((l) => {
      const left = remaining(d, s, l),
        qty = scope === "full" ? left : Number(quantities[l.ref] || 0);
      check(Number.isInteger(qty) && qty >= 0 && qty <= left, "quantity");
      return {
        ref: l.ref,
        left,
        qty,
        code: scope === "full" ? null : secret(),
      };
    })
    .filter((l) => l.qty);
  check(lines.length, "empty");
  const batch = {
    id: id("AUTH"),
    sale: s.id,
    scope,
    lines,
    reason,
    code: secret(),
    status: "issued",
    issuer: u.id,
    at: now(),
    expires: new Date(Date.now() + hours * 3600000).toISOString(),
    revision: d.returns.filter((r) => r.sale === s.id).length,
  };
  d.approvals.unshift(batch);
  return batch;
}
export function inspectApproval(d, code) {
  const a = d.approvals.find((a) => a.code === code.trim().toUpperCase());
  check(a, "code");
  check(a.status === "issued", "consumed");
  check(Date.parse(a.expires) > Date.now(), "expired");
  check(
    d.returns.filter((r) => r.sale === a.sale).length === a.revision,
    "stale",
  );
  return a;
}
export function refundAmount(line, approvalLine) {
  const used = line.qty - approvalLine.left;
  return (
    Math.round((line.total * (used + approvalLine.qty)) / line.qty) -
    Math.round((line.total * used) / line.qty)
  );
}
export function refund(
  d,
  u,
  code,
  lineCodes,
  reason,
  disposition,
  physical,
  pay,
  direct = false,
) {
  check(openShift(d, u), "shift");
  const a = inspectApproval(d, code),
    s = d.sales.find((s) => s.id === a.sale);
  check(
    reason.trim() && physical && ["saleable", "damaged"].includes(disposition),
    "physical",
  );
  const lines = a.lines.map((al) => {
    check(
      (direct && operational(u)) ||
        a.scope === "full" ||
        al.code === lineCodes[al.ref]?.trim().toUpperCase(),
      "code",
    );
    const l = s.lines.find((l) => l.ref === al.ref),
      left = remaining(d, s, l);
    check(left === al.left && left >= al.qty, "stale");
    const total = refundAmount(l, al);
    return { ...l, qty: al.qty, total };
  });
  const total = lines.reduce((n, l) => n + l.total, 0);
  check(
    pay.every(
      (p) =>
        tenders.includes(p.method) &&
        Number.isSafeInteger(p.amount) &&
        p.amount >= 0,
    ) && pay.reduce((n, p) => n + p.amount, 0) === total,
    "payment",
  );
  const r = {
    id: id("RET"),
    sale: s.id,
    at: now(),
    user: u.id,
    shift: openShift(d, u)?.id,
    lines,
    pay,
    total,
    reason,
    disposition,
    approval: a.id,
  };
  for (const l of lines) {
    const v = d.variants.find((v) => v.id === l.v);
    if (disposition === "saleable") {
      receive(v, l.qty, l.cost);
      movement(d, v, l.qty, r.id, u);
    } else {
      v.damaged += l.qty;
      d.expenses.unshift({
        id: id("EXP"),
        at: r.at,
        user: u.id,
        shift: r.shift,
        amount: l.cost * l.qty,
        description: r.id,
        category: "damage",
        drawer: false,
        method: "writeoff",
        sale: s.id,
        line: l.ref,
      });
    }
  }
  a.status = "used";
  a.execution = r.id;
  d.returns.unshift(r);
  return r;
}
export function expected(d, s) {
  const cash = (rows) =>
    rows
      .filter((x) => x.shift === s.id)
      .flatMap((x) => x.pay)
      .filter((p) => p.method === "cash")
      .reduce((n, p) => n + p.amount, 0);
  return (
    s.opening +
    cash(d.sales) -
    cash(d.returns) -
    d.expenses
      .filter((x) => x.shift === s.id && x.drawer)
      .reduce((n, x) => n + x.amount, 0) +
    d.cash.filter((x) => x.shift === s.id).reduce((n, x) => n + x.amount, 0)
  );
}
export function validateVariant(d, v) {
  check(
    v.name.every((n) => n.trim()) &&
      /^[\x20-\x7E]{1,64}$/.test(v.barcode) &&
      v.barcode.trim() &&
      d.categories.some((c) => c.slug === v.category),
    "invalid",
  );
  check(
    !d.variants.some((x) => x.id !== v.id && x.barcode === v.barcode),
    "duplicate",
  );
  check(
    [v.cost, v.retail, v.wholesale, v.min].every(Number.isSafeInteger) &&
      v.min >= 1 &&
      v.cost >= 0 &&
      v.retail >= v.wholesale &&
      v.wholesale >= v.cost,
    "invalid",
  );
}
export const normalizePhone = (s) =>
  s
    .replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)))
    .replace(/\D/g, "")
    .replace(/^0020|^20/, "0");
export function customer(d, name, phone, business = "") {
  const normalized = normalizePhone(phone);
  check(name.trim() && normalized.length >= 7, "invalid");
  const found = d.customers.find((x) => normalizePhone(x.phone) === normalized);
  if (found) return found;
  const record = { id: id("CUS"), name, phone: normalized, business };
  d.customers.push(record);
  return record;
}
export function updateOrder(d, u, o, status, reason = "") {
  check(
    operational(u) && o && !["fulfilled", "cancelled"].includes(o.status),
    "denied",
  );
  if (["approve", "reject", "resubmit"].includes(status)) {
    check(
      status === "resubmit"
        ? o.payment === "rejected"
        : o.payment === "pending",
      "invalid",
    );
    check(status !== "reject" || reason.trim(), "invalid");
    o.payment = {
      approve: "paid_demo",
      reject: "rejected",
      resubmit: "pending",
    }[status];
    o.audit.push({ at: now(), user: u.id, status, reason });
    return;
  }
  check(
    status === "cancelled" ||
      { placed: "preparing", preparing: "ready", ready: "fulfilled" }[
        o.status
      ] === status,
    "invalid",
  );
  if (status === "fulfilled") {
    check(["paid_demo", "cod"].includes(o.payment), "payment");
    if (o.method === "cash") check(openShift(d, u), "shift");
  }
  if (["fulfilled", "cancelled"].includes(status)) {
    for (const l of o.lines) {
      const v = d.variants.find((v) => v.id === l.v);
      check(v.reserved >= l.qty && v.stock >= l.qty, "quantity");
      v.reserved -= l.qty;
      if (status === "fulfilled") {
        v.stock -= l.qty;
        movement(d, v, -l.qty, o.id, u);
      }
    }
    if (status === "fulfilled") {
      const lines = o.lines.map((l) => ({
        ...l,
        cost: d.variants.find((v) => v.id === l.v).cost,
      }));
      d.sales.unshift({
        id: o.id,
        at: now(),
        channel: "website",
        shift: openShift(d, u)?.id,
        customer: o.customer,
        user: u.id,
        lines,
        total: o.total,
        pay: [{ method: o.method, amount: o.total }],
        change: 0,
      });
      o.payment = "paid_demo";
    }
  }
  o.status = status;
  o.audit.push({ at: now(), user: u.id, status, reason });
}
