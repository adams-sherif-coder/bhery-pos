import { day, check } from "./domain.js";
export function shiftDate(key, n) {
  const d = new Date(key + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const range = (n = 30) => ({ from: shiftDate(day(), 1 - n), to: day() });
const sum = (arr, fn) => arr.reduce((s, x) => s + fn(x), 0);
export function matchingTenders(event) {
  const matched = sum(event.lines, (l) => l.total);
  let running = 0,
    previous = 0;
  return event.pay.map((p, i) => {
    running += p.amount;
    const cumulative =
      i === event.pay.length - 1
        ? matched
        : event.total
          ? Math.round((running * matched) / event.total)
          : 0;
    const amount = cumulative - previous;
    previous = cumulative;
    return { method: p.method, amount };
  });
}
export function report(d, u, f) {
  check(u.role === "owner", "denied");
  const inRange = (x) => day(x.at) >= f.from && day(x.at) <= f.to;
  const saleMap = new Map(d.sales.map((s) => [s.id, s]));
  const query = (f.query || "").trim().toLowerCase();
  const searchText = (event, s) => {
    const customer = d.customers.find((c) => c.id === s.customer);
    const user = d.users.find((u) => u.id === event.user);
    return [
      event.id,
      s.id,
      customer?.name,
      customer?.phone,
      ...(user?.name || []),
      s.channel,
      ...event.lines.flatMap((l) => [
        ...l.name,
        ...l.options,
        l.barcode,
        l.ref,
        ...(d.categories.find((c) => c.slug === l.category)?.name || []),
      ]),
    ]
      .join(" ")
      .toLowerCase();
  };
  const match = (event, s) =>
    s &&
    inRange(event) &&
    (!f.customer || (s.customer || "walk-in") === f.customer) &&
    (!query || searchText(event, s).includes(query)) &&
    (!f.channel || s.channel === f.channel) &&
    (!f.user || event.user === f.user) &&
    (!f.method || event.pay.some((p) => p.method === f.method));
  const select = (e, s) => ({
    ...e,
    channel: s.channel,
    customer: s.customer,
    lines: e.lines.filter(
      (l) =>
        (!f.category || l.category === f.category) &&
        (!f.product || l.v === f.product),
    ),
  });
  const sales = d.sales
    .filter((s) => match(s, s))
    .map((s) => select(s, s))
    .filter((s) => s.lines.length);
  const returns = d.returns
    .filter((r) => match(r, saleMap.get(r.sale)))
    .map((r) => select(r, saleMap.get(r.sale)))
    .filter((r) => r.lines.length);
  const items = sales.flatMap((s) => s.lines),
    back = returns.flatMap((s) => s.lines);
  const expenses = d.expenses.filter((x) => {
    if (!inRange(x) || (f.user && x.user !== f.user)) return false;
    if (x.category === "damage" && x.line)
      return returns.some(
        (r) => r.sale === x.sale && r.lines.some((l) => l.ref === x.line),
      );
    return (
      (!f.method || x.method === f.method) &&
      !f.category &&
      !f.product &&
      !f.channel &&
      !f.customer &&
      (!query ||
        [
          x.id,
          x.category,
          x.description,
          ...(d.users.find((u) => u.id === x.user)?.name || []),
        ]
          .join(" ")
          .toLowerCase()
          .includes(query))
    );
  });
  const base = sum(items, (l) => l.base * l.qty),
    sold = sum(items, (l) => l.total),
    discount = base - sold,
    refund = sum(back, (l) => l.total),
    revenue = sold - refund,
    cost = sum(items, (l) => l.cost * l.qty) - sum(back, (l) => l.cost * l.qty),
    profit = revenue - cost,
    expense = sum(expenses, (x) => x.amount),
    units = sum(items, (l) => l.qty),
    returned = sum(back, (l) => l.qty);
  const daily = {},
    categories = {},
    products = {},
    channels = {},
    tiers = {},
    hours = {},
    weekdays = {},
    payments = {},
    customers = {};
  for (const [events, sign] of [
    [sales, 1],
    [returns, -1],
  ])
    for (const e of events) {
      const k = day(e.at),
        c = e.customer || "walk-in";
      customers[c] ||= {
        orders: 0,
        spend: 0,
        retail: 0,
        wholesale: 0,
        last: "",
      };
      if (sign === 1) {
        customers[c].orders++;
        if (e.at > customers[c].last) customers[c].last = e.at;
      }
      for (const p of matchingTenders(e)) {
        payments[p.method] = (payments[p.method] || 0) + sign * p.amount;
      }
      for (const l of e.lines) {
        const val = sign * l.total,
          gross = sign * (l.total - l.cost * l.qty);
        daily[k] ||= { revenue: 0, profit: 0 };
        daily[k].revenue += val;
        daily[k].profit += gross;
        categories[l.category] = (categories[l.category] || 0) + val;
        channels[e.channel] = (channels[e.channel] || 0) + val;
        tiers[l.wholesale ? "wholesale" : "retail"] =
          (tiers[l.wholesale ? "wholesale" : "retail"] || 0) + sign * l.qty;
        products[l.v] ||= { qty: 0, profit: 0 };
        products[l.v].qty += sign * l.qty;
        products[l.v].profit += gross;
        customers[c].spend += val;
        customers[c][l.wholesale ? "wholesale" : "retail"] += sign * l.qty;
        if (sign === 1) {
          const hr = new Intl.DateTimeFormat("en-GB", {
            timeZone: "Africa/Cairo",
            hour: "2-digit",
          }).format(new Date(e.at));
          hours[hr] = (hours[hr] || 0) + l.qty;
          const wd = new Date(k + "T12:00Z").getUTCDay();
          weekdays[wd] = (weekdays[wd] || 0) + l.qty;
        }
      }
    }
  for (const expense of expenses) {
    const k = day(expense.at);
    daily[k] ||= { revenue: 0, profit: 0 };
    daily[k].expense = (daily[k].expense || 0) + expense.amount;
  }
  for (const entry of Object.values(daily)) {
    entry.expense ||= 0;
    entry.net = entry.profit - entry.expense;
  }
  const websiteOrders = d.orders
    .filter(
      (o) =>
        inRange(o) &&
        (!f.channel || f.channel === "website") &&
        (!f.customer || o.customer === f.customer) &&
        (!f.method || o.method === f.method) &&
        (!f.user || o.audit.some((a) => a.user === f.user)) &&
        (!query || searchText(o, o).includes(query)),
    )
    .map((o) => select(o, o))
    .filter((o) => o.lines.length);
  return {
    websiteOrders,
    sales,
    returns,
    expenses,
    items,
    base,
    sold,
    discount,
    refund,
    revenue,
    cost,
    profit,
    expense,
    net: profit - expense,
    units,
    returned,
    netUnits: units - returned,
    orders: sales.length,
    aov: sales.length ? Math.round(sold / sales.length) : 0,
    margin: revenue ? (profit / revenue) * 100 : 0,
    returnRate: units ? (returned / units) * 100 : 0,
    daily,
    categories,
    products,
    channels,
    tiers,
    hours,
    weekdays,
    payments,
    customers,
  };
}
export function csv(headers, rows) {
  const val = (x) => '"' + String(x ?? "").replace(/"/g, '""') + '"';
  return (
    "\uFEFF" + [headers, ...rows].map((r) => r.map(val).join(",")).join("\r\n")
  );
}

export function calendarRange(period, reference = day()) {
  const [year, month] = reference.split("-").map(Number);
  if (period === "today") return { from: reference, to: reference };
  if (period === "year") return { from: year + "-01-01", to: year + "-12-31" };
  if (period === "month")
    return {
      from: reference.slice(0, 7) + "-01",
      to: new Date(Date.UTC(year, month, 0, 12)).toISOString().slice(0, 10),
    };
  return { from: shiftDate(reference, -6), to: reference };
}
export function groupTimeline(daily, from, to, group = "day") {
  const buckets = new Map();
  for (let key = from; key <= to; key = shiftDate(key, 1)) {
    const bucket = group === "month" ? key.slice(0, 7) : key;
    if (!buckets.has(bucket))
      buckets.set(bucket, {
        key: bucket,
        revenue: 0,
        profit: 0,
        expense: 0,
        net: 0,
      });
    const entry = buckets.get(bucket),
      v = daily[key];
    if (v)
      for (const metric of ["revenue", "profit", "expense", "net"])
        entry[metric] += v[metric] || 0;
  }
  return [...buckets.values()];
}
