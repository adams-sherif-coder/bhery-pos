import test from "node:test";
import assert from "node:assert/strict";
import { seed } from "../src/data/seed.js";
import {
  available,
  receive,
  validLine,
  validateVariant,
  complete,
  refund,
  issue,
  remaining,
  inspectApproval,
  expected,
  day,
  updateOrder,
  check,
} from "../src/lib/domain.js";
import { report, range } from "../src/lib/reports.js";
const context = () => {
  const d = seed(),
    s = d.sales.find((s) => s.id === "EL-001000");
  return {
    d,
    s,
    adam: d.users[2],
    owner: d.users[0],
    manager: d.users[1],
    v: d.variants[0],
  };
};
const line = (qty = 1, value = 0) => ({ qty, value, type: "fixed" });
test("profile assignments and stock are checked on every sale", () => {
  const { d, adam, v, manager } = context(),
    wallet = d.variants.find((v) => v.category === "wallets");
  assert.throws(() => validLine(wallet, adam, line()), /restricted/);
  adam.categories.push("wallets");
  assert.equal(validLine(wallet, adam, line()).qty, 1);
  adam.categories = [];
  assert.throws(() => validLine(v, adam, line()), /restricted/);
  assert.throws(
    () => validLine(v, manager, line(available(v) + 1)),
    /quantity/,
  );
  assert.throws(() => validLine(v, manager, line(1.5)), /quantity/);
  assert.throws(
    () => validateVariant(d, { ...wallet, barcode: v.barcode }),
    /duplicate/,
  );
  assert.equal(new Set(d.variants.map((v) => v.barcode)).size, 84);
});
test("tier, discount, cost floor and original cost snapshot", () => {
  const { d, adam, v } = context();
  assert.equal(validLine(v, adam, line()).profit, 20000);
  assert.equal(validLine(v, adam, line(1, 5000)).profit, 15000);
  assert.equal(validLine(v, adam, line(1, 20000)).profit, 0);
  assert.throws(() => validLine(v, adam, line(1, 20001)), /floor/);
  assert.equal(validLine(v, adam, line(6)).unit, 24000);
  assert.equal(validLine(v, adam, line(5)).unit, 30000);
  assert.equal(
    validLine(v, adam, { qty: 1, type: "percent", value: 1250 }).discount,
    3750,
  );
  const old = d.sales.find((s) => s.id === "EL-001000").lines[0].cost;
  receive(v, 10, 24000);
  assert.equal(v.cost, 13500);
  assert.equal(old, 10000);
});
test("split tender, change, atomic sale action id and category revalidation", () => {
  const { d, adam, v } = context(),
    stock = v.stock,
    dr = { id: "draft", user: adam.id, lines: [{ v: v.id, ...line(3) }] };
  d.drafts.push(dr);
  const pay = [
    { method: "cash", amount: 30000 },
    { method: "card", amount: 60000 },
  ];
  assert.throws(() => complete(d, adam, dr, [pay[0]], 30000, "a"), /payment/);
  adam.categories = [];
  assert.throws(() => complete(d, adam, dr, pay, 40000, "a"), /restricted/);
  adam.categories = ["perfumes"];
  const s = complete(d, adam, dr, pay, 40000, "a");
  assert.equal(s.change, 10000);
  assert.equal(v.stock, stock - 3);
  assert.equal(complete(d, adam, null, pay, 40000, "a").id, s.id);
  assert.equal(v.stock, stock - 3);
  assert.equal(
    expected(
      d,
      d.shifts.find((s) => s.id === "OPEN-adam"),
    ),
    60000,
  );
});
test("two-level approval fixture: 300, 400, 600 and nothing left", () => {
  const { d, s, adam, manager } = context(),
    [perfume, wallet] = s.lines;
  const run = (a, amount) =>
    refund(
      d,
      adam,
      a.code,
      Object.fromEntries(a.lines.map((l) => [l.ref, l.code])),
      "Received",
      "saleable",
      true,
      [{ method: "cash", amount }],
    );
  const first = issue(
    d,
    manager,
    s,
    "selected",
    { [perfume.ref]: 1 },
    "customer request",
    2,
  );
  const stale = issue(d, manager, s, "full", {}, "other request", 2);
  assert.throws(() => inspectApproval(d, first.lines[0].code), /code/);
  assert.throws(
    () =>
      refund(d, adam, first.code, {}, "OK", "saleable", true, [
        { method: "cash", amount: 30000 },
      ]),
    /code/,
  );
  assert.equal(run(first, 30000).total, 30000);
  assert.throws(() => inspectApproval(d, first.code), /consumed/);
  assert.throws(() => inspectApproval(d, stale.code), /stale/);
  assert.deepEqual(
    s.lines.map((l) => remaining(d, s, l)),
    [2, 2],
  );
  const second = issue(
    d,
    manager,
    s,
    "selected",
    { [wallet.ref]: 2 },
    "wallets",
    2,
  );
  assert.equal(run(second, 40000).total, 40000);
  const full = issue(d, manager, s, "full", {}, "remaining", 2);
  assert.equal(full.lines[0].code, null);
  assert.equal(run(full, 60000).total, 60000);
  assert.throws(() => issue(d, manager, s, "full", {}, "again", 2), /empty/);
  assert.equal(
    d.returns.filter((r) => r.sale === s.id).reduce((n, r) => n + r.total, 0),
    130000,
  );
});
test("mismatched batches, expiry, revocation, received quantity and refund residuals", () => {
  const { d, s, manager, adam } = context(),
    [l, w] = s.lines;
  const selected = { [l.ref]: 1, [w.ref]: 1 },
    a = issue(d, manager, s, "selected", selected, "OK", 1),
    b = issue(d, manager, s, "selected", selected, "OK", 1);
  assert.throws(
    () =>
      refund(
        d,
        adam,
        a.code,
        { [l.ref]: a.lines[0].code, [w.ref]: b.lines[1].code },
        "OK",
        "damaged",
        true,
        [{ method: "cash", amount: 50000 }],
      ),
    /code/,
  );
  assert.throws(
    () => issue(d, manager, s, "selected", { [l.ref]: 4 }, "OK", 1),
    /quantity/,
  );
  assert.throws(
    () => refund(d, manager, a.code, {}, "OK", "damaged", false, [], true),
    /physical/,
  );
  a.expires = "2000-01-01T00:00Z";
  assert.throws(() => inspectApproval(d, a.code), /expired/);
  b.status = "revoked";
  assert.throws(() => inspectApproval(d, b.code), /consumed/);
  l.total = 89999;
  const amounts = [30000, 29999, 30000];
  for (const amount of amounts) {
    const auth = issue(d, manager, s, "selected", { [l.ref]: 1 }, "OK", 1);
    refund(
      d,
      manager,
      auth.code,
      {},
      "OK",
      "saleable",
      true,
      [{ method: "cash", amount }],
      true,
    );
  }
  assert.equal(remaining(d, s, l), 0);
});
test("damaged return reconciles write-off and original paid values after repricing", () => {
  const { d, s, owner, manager, v } = context(),
    l = s.lines[0],
    f = range(1),
    before = report(d, owner, f),
    stock = v.stock;
  receive(v, 1, 100000);
  v.retail = 60000;
  const a = issue(d, manager, s, "selected", { [l.ref]: 1 }, "broken", 1);
  refund(
    d,
    manager,
    a.code,
    {},
    "broken",
    "damaged",
    true,
    [{ method: "cash", amount: 30000 }],
    true,
  );
  const after = report(d, owner, f);
  assert.equal(v.stock, stock + 1);
  assert.equal(v.damaged, 1);
  assert.equal(before.revenue - after.revenue, 30000);
  assert.equal(before.cost - after.cost, 10000);
  assert.equal(after.expense - before.expense, 10000);
  assert.equal(before.net - after.net, 30000);
  assert.throws(() => report(d, manager, f), /denied/);
});
test("transfer review and fulfillment convert reservations exactly once", () => {
  const { d, manager } = context(),
    o = d.orders[0],
    v = d.variants.find((v) => v.id === o.lines[0].v),
    stock = v.stock,
    reserved = v.reserved;
  updateOrder(d, manager, o, "reject", "amount mismatch");
  updateOrder(d, manager, o, "resubmit");
  updateOrder(d, manager, o, "approve");
  assert.equal(v.stock, stock);
  for (const status of ["preparing", "ready", "fulfilled"])
    updateOrder(d, manager, o, status);
  assert.equal(v.stock, stock - 1);
  assert.equal(v.reserved, reserved - 1);
  assert.throws(() => updateOrder(d, manager, o, "fulfilled"), /denied/);
  assert.equal(d.sales.filter((s) => s.id === o.id).length, 1);
  const other = d.orders[1],
    v2 = d.variants.find((v) => v.id === other.lines[0].v),
    before = v2.stock;
  updateOrder(d, manager, other, "cancelled");
  assert.equal(v2.stock, before);
});
test("Cairo reporting day and full cross-midnight drawer interval are distinct", () => {
  const { d, s, owner } = context();
  const sh = d.shifts[0];
  sh.start = "2025-01-10T21:50:00Z";
  sh.end = "2025-01-10T22:10:00Z";
  sh.opening = 100;
  d.sales = [
    { ...s, id: "before", at: sh.start, shift: sh.id },
    { ...s, id: "after", at: sh.end, shift: sh.id },
  ];
  d.returns = [];
  d.expenses = [];
  d.cash = [{ shift: sh.id, amount: -100 }];
  assert.notEqual(day(sh.start), day(sh.end));
  assert.equal(expected(d, sh), 260000);
  for (const key of [day(sh.start), day(sh.end)])
    assert.equal(report(d, owner, { from: key, to: key }).sold, 130000);
});
test("IndexedDB transactions roll back writes and serialize concurrent actions", async () => {
  await import("fake-indexeddb/auto");
  const { commit, load, store } = await import("../src/lib/storage.js");
  await load();
  const stock = store.getState().data.variants[0].stock;
  await assert.rejects(
    commit((s) => {
      s.variants[0].stock = 0;
      check(false, "stop");
    }),
    /stop/,
  );
  await Promise.all([
    commit((s) => s.variants[0].stock++),
    commit((s) => s.variants[0].stock++),
  ]);
  await load();
  assert.equal(store.getState().data.variants[0].stock, stock + 2);
});
