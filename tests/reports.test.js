import test from "node:test";
import assert from "node:assert/strict";
import { seed } from "../src/data/seed.js";
import { report, calendarRange, groupTimeline } from "../src/lib/reports.js";

test("calendar presets and empty daily/monthly buckets respect inclusive dates", () => {
  assert.deepEqual(calendarRange("month", "2024-02-14"), {
    from: "2024-02-01",
    to: "2024-02-29",
  });
  assert.deepEqual(calendarRange("year", "2026-11-07"), {
    from: "2026-01-01",
    to: "2026-12-31",
  });
  assert.deepEqual(calendarRange("today", "2026-11-07"), {
    from: "2026-11-07",
    to: "2026-11-07",
  });
  const data = {
    "2026-01-31": { revenue: 200, profit: 120, expense: 20, net: 100 },
    "2026-02-02": { revenue: 50, profit: 30, expense: 40, net: -10 },
  };
  const days = groupTimeline(data, "2026-01-30", "2026-02-03");
  assert.equal(days.length, 5);
  assert.equal(days[0].net, 0);
  assert.deepEqual(
    groupTimeline(data, "2026-01-30", "2026-02-03", "month").map((x) => x.net),
    [100, -10],
  );
});

test("combined customer/channel/category filters and global invoice search reconcile", () => {
  const d = seed(),
    owner = d.users[0],
    sale = d.sales.find((s) => s.id === "EL-001000");
  const scope = {
    from: "2000-01-01",
    to: "2099-12-31",
    query: sale.id,
    customer: sale.customer || "walk-in",
    channel: sale.channel,
    category: sale.lines[0].category,
  };
  const r = report(d, owner, scope);
  assert.equal(r.orders, 1);
  assert.ok(r.items.every((l) => l.category === scope.category));
  assert.equal(
    r.sold,
    sale.lines
      .filter((l) => l.category === scope.category)
      .reduce((n, l) => n + l.total, 0),
  );
  assert.equal(r.expenses.length, 0);
  assert.equal(report(d, owner, { ...scope, customer: "missing" }).orders, 0);
  assert.equal(
    report(d, owner, { ...scope, query: "no such invoice" }).orders,
    0,
  );
});

test("chart totals reconcile with profit statement including expense-only days", () => {
  const d = seed(),
    scope = { from: "2026-01-01", to: "2026-12-31" };
  d.expenses.push({
    id: "expense-only",
    at: "2026-12-31T12:00:00Z",
    amount: 12345,
    category: "rent",
    description: "Year-end rent",
    user: d.users[0].id,
    method: "cash",
  });
  const r = report(d, d.users[0], scope),
    months = groupTimeline(r.daily, scope.from, scope.to, "month");
  for (const [metric, total] of [
    ["revenue", r.revenue],
    ["profit", r.profit],
    ["expense", r.expense],
    ["net", r.net],
  ])
    assert.equal(
      months.reduce((n, m) => n + m[metric], 0),
      total,
    );
  const rent = report(d, d.users[0], { ...scope, query: "Year-end rent" });
  assert.equal(rent.orders, 0);
  assert.equal(rent.net, -12345);
});
