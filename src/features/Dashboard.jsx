import { useState } from "react";
import { Link } from "react-router";
import {
  ArrowUpRight,
  ScanLine,
  Package,
  ShoppingBag,
  CalendarDays,
} from "lucide-react";
import { useApp } from "../lib/ui.js";
import { report, calendarRange } from "../lib/reports.js";
import { day, available } from "../lib/domain.js";
import { GridTable, Empty } from "./UI.jsx";
import { Metric, StatusBadge } from "./Controls.jsx";
import InvoiceDetail from "./InvoiceDetail.jsx";
export function Recent({ rows, title, all = false }) {
  const { d, t, txt, date, money, word } = useApp(),
    [selected, setSelected] = useState(null);
  return (
    <section className="panel">
      <div className="sectiontitle">
        <div>
          <h2>{title}</h2>
          <small>
            {t(
              "Select an invoice to inspect its items and payments.",
              "اختر فاتورة لعرض البنود والمدفوعات.",
            )}
          </small>
        </div>
        {!all && (
          <Link to="/invoices">
            {t("View all", "عرض الكل")} <ArrowUpRight size={14} />
          </Link>
        )}
      </div>
      <GridTable
        headers={[
          t("Invoice", "الفاتورة"),
          t("Customer / cashier", "العميل / الكاشير"),
          t("Channel", "القناة"),
          t("Date", "التاريخ"),
          t("Items", "البنود"),
          t("Amount", "القيمة"),
          t("Payment", "الدفع"),
        ]}
        rows={rows.map((s) => [
          <button className="textbtn" onClick={() => setSelected(s)}>
            {s.id}
            <ArrowUpRight size={13} />
          </button>,
          <div>
            <b>
              {d.customers.find((c) => c.id === s.customer)?.name ||
                t("Walk-in", "عميل نقدي")}
            </b>
            <small>{txt(d.users.find((p) => p.id === s.user)?.name)}</small>
          </div>,
          <span className="badge">{word(s.channel)}</span>,
          date(s.at),
          s.lines.reduce((n, l) => n + l.qty, 0),
          <strong>{money(s.total)}</strong>,
          s.pay.map((p) => word(p.method)).join(" + "),
        ])}
      />
      {selected && (
        <InvoiceDetail sale={selected} close={() => setSelected(null)} />
      )}
    </section>
  );
}
export default function Dashboard() {
  const { d, u, t, txt, money, date } = useApp(),
    owner = u.role === "owner",
    today = d.sales.filter((s) => day(s.at) === day()),
    r = owner ? report(d, u, calendarRange("today")) : null,
    low = d.variants.filter((v) => !v.archived && available(v) < 5),
    pending = d.orders.filter((o) => o.payment === "pending");
  return (
    <div className="stack dashboard">
      <section className="todaywelcome">
        <div>
          <span className="eyebrow">
            <CalendarDays size={15} />
            {day()} · {t("Today at the store", "اليوم في المتجر")}
          </span>
          <h2>{t("A clear view of your day.", "صورة واضحة ليومك.")}</h2>
          <p>
            {t("Welcome back, ", "أهلاً بك، ")}
            {txt(u.name).split(" ")[0]} · {today.length}{" "}
            {t("completed invoices today", "فاتورة مكتملة اليوم")}
          </p>
        </div>
        <Link className="primary buttonlink" to="/pos">
          <ScanLine size={19} />
          {t("New sale", "فاتورة جديدة")}
        </Link>
      </section>
      <div className="metrics four">
        {owner ? (
          <>
            <Metric
              label={t("Today’s net revenue", "صافي إيرادات اليوم")}
              value={money(r.revenue)}
              sub={r.orders + " " + t("completed orders", "فاتورة مكتملة")}
            />
            <Metric
              label={t("Gross profit", "مجمل الربح")}
              value={money(r.profit)}
              sub={t("Before operating expenses", "قبل مصروفات التشغيل")}
            />
            <Metric
              label={t("Operating expenses", "مصروفات التشغيل")}
              value={money(r.expense)}
              sub={t("Recorded today", "مسجلة اليوم")}
            />
            <Metric
              accent
              label={t("Net operating profit", "صافي ربح التشغيل")}
              value={money(r.net)}
              sub={t("After today’s expenses", "بعد مصروفات اليوم")}
            />
          </>
        ) : (
          <>
            <Metric
              label={t("Today’s invoices", "فواتير اليوم")}
              value={today.length}
            />
            <Metric label={t("Low stock", "مخزون منخفض")} value={low.length} />
            <Metric
              label={t("Transfers to review", "تحويلات للمراجعة")}
              value={pending.length}
            />
            <Metric
              accent
              label={t("Orders in preparation", "طلبات قيد التجهيز")}
              value={d.orders.filter((o) => o.status === "preparing").length}
            />
          </>
        )}
      </div>
      <div className="dashboardmiddle">
        <section className="panel">
          <div className="sectiontitle">
            <h2>
              {owner
                ? t("Today’s sales mix", "توزيع مبيعات اليوم")
                : t("Website order activity", "حركة طلبات الموقع")}
            </h2>
            {owner && (
              <Link to="/reports">
                {t("Explore reports", "استعراض التقارير")} ↗
              </Link>
            )}
          </div>
          {owner ? (
            <>
              <div className="todaytotals">
                <div>
                  <small>
                    {t("Sales before returns", "المبيعات قبل المرتجعات")}
                  </small>
                  <strong>{money(r.sold)}</strong>
                </div>
                <div>
                  <small>{t("Returns", "المرتجعات")}</small>
                  <strong>{money(r.refund)}</strong>
                </div>
                <div>
                  <small>{t("Units sold", "الوحدات المباعة")}</small>
                  <strong>{r.units}</strong>
                </div>
              </div>
              {Object.entries(r.categories).length ? (
                Object.entries(r.categories)
                  .sort((a, b) => b[1] - a[1])
                  .map(([id, n]) => {
                    const c = d.categories.find((c) => c.slug === id);
                    return (
                      <div className="categorybar" key={id}>
                        <img src={c.image} alt="" />
                        <div>
                          <div className="row between">
                            <b>{txt(c.name)}</b>
                            <strong>{money(n)}</strong>
                          </div>
                          <div className="track">
                            <i
                              style={{
                                width:
                                  Math.max(
                                    0,
                                    (n /
                                      Math.max(
                                        1,
                                        ...Object.values(r.categories),
                                      )) *
                                      100,
                                  ) + "%",
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })
              ) : (
                <Empty />
              )}
            </>
          ) : (
            d.orders.slice(0, 4).map((o) => (
              <Link to="/orders" className="taskrow" key={o.id}>
                <span>
                  {o.id}
                  <small>{date(o.at)}</small>
                </span>
                <StatusBadge status={o.status} />
              </Link>
            ))
          )}
        </section>
        <section className="panel">
          <h2>{t("Needs your attention", "يحتاج إلى متابعتك")}</h2>
          <Link className="attentioncard" to="/orders">
            <span className="attentionicon">
              <ShoppingBag size={21} />
            </span>
            <div>
              <b>
                {pending.length}{" "}
                {t("transfers awaiting review", "تحويلات بانتظار المراجعة")}
              </b>
              <small>
                {t(
                  "Review payment proof and prepare orders",
                  "راجع إثباتات الدفع وابدأ تجهيز الطلبات",
                )}
              </small>
            </div>
            <ArrowUpRight size={18} />
          </Link>
          <Link className="attentioncard" to="/stock">
            <span className="attentionicon">
              <Package size={21} />
            </span>
            <div>
              <b>
                {low.length} {t("variants running low", "نسخ منخفضة المخزون")}
              </b>
              <small>
                {t(
                  "Check availability and receive stock",
                  "تحقق من المتاح وسجل استلام المخزون",
                )}
              </small>
            </div>
            <ArrowUpRight size={18} />
          </Link>
          {low.slice(0, 3).map((v) => (
            <div className="rank" key={v.id}>
              <img src={v.image} alt="" />
              <div>
                <b>{txt(v.name)}</b>
                <small>{txt(v.options)}</small>
              </div>
              <span className="badge amber">
                {available(v)} {t("left", "متبقي")}
              </span>
            </div>
          ))}
        </section>
      </div>
      <Recent
        rows={today.slice(0, 6)}
        title={t("Today’s latest invoices", "آخر فواتير اليوم")}
      />
    </div>
  );
}
