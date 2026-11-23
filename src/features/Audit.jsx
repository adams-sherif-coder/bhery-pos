import { useMemo, useState } from "react";
import { useApp } from "../lib/ui.js";
import { day } from "../lib/domain.js";
import { GridTable } from "./UI.jsx";
import { Pager } from "./Operations.jsx";
export default function Audit() {
  const { d, t, txt, money, date, word } = useApp(),
    [q, search] = useState(""),
    [from, setFrom] = useState(day()),
    [page, setPage] = useState(0);
  const entries = useMemo(
    () =>
      [
        ...d.sales.map((s) => ({
          ...s,
          kind: "sale",
          detail: s.channel,
          amount: s.total,
        })),
        ...d.returns.map((r) => ({
          ...r,
          kind: "refund",
          detail: r.sale,
          amount: -r.total,
        })),
        ...d.expenses.flatMap((x) => [
          { ...x, kind: "expense", detail: x.description },
          ...(x.audit || []).map((a) => ({
            ...a,
            id: x.id,
            kind: "correction",
            detail: a.reason,
            amount: a.amount - a.old,
          })),
        ]),
        ...d.approvals.map((a) => ({
          ...a,
          user: a.issuer,
          kind: "approval",
          detail: a.sale + " · " + a.status,
        })),
        ...d.cash.map((x) => ({ ...x, kind: "drawer", detail: x.reason })),
        ...d.orders.flatMap((o) =>
          o.audit.map((a) => ({
            ...a,
            id: o.id,
            kind: a.status,
            detail: a.reason,
          })),
        ),
        ...(d.audit || []),
      ].sort((a, b) => b.at.localeCompare(a.at)),
    [d],
  );
  const rows = entries.filter(
    (x) =>
      (!from || day(x.at) === from) &&
      [
        x.id,
        word(x.kind),
        x.detail,
        txt(d.users.find((p) => p.id === x.user)?.name),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <div className="panel">
      <div className="toolbar">
        <input
          type="date"
          value={from}
          onChange={(e) => {
            setFrom(e.target.value);
            setPage(0);
          }}
        />
        <input
          value={q}
          placeholder={t("Search audit records", "بحث في سجل المراجعة")}
          onChange={(e) => {
            search(e.target.value);
            setPage(0);
          }}
        />
      </div>
      <GridTable
        headers={[
          t("Event", "الحدث"),
          t("Reference", "المرجع"),
          t("Time", "الوقت"),
          t("Staff", "الموظف"),
          t("Details", "تفاصيل"),
          t("Amount", "المبلغ"),
        ]}
        rows={rows
          .slice(page * 25, page * 25 + 25)
          .map((x) => [
            word(x.kind),
            x.id,
            date(x.at),
            txt(d.users.find((u) => u.id === x.user)?.name),
            word(x.detail),
            x.amount != null ? money(x.amount) : "—",
          ])}
      />
      <Pager page={page} setPage={setPage} count={rows.length} />
    </div>
  );
}
