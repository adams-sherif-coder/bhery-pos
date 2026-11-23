import { useState } from "react";
import {
  Printer,
  ReceiptText,
  UserRound,
  CalendarDays,
  Store,
} from "lucide-react";
import { useApp } from "../lib/ui.js";
import { remaining } from "../lib/domain.js";
import { Modal, Receipt, GridTable } from "./UI.jsx";
import { Metric, StatusBadge } from "./Controls.jsx";
export default function InvoiceDetail({ sale, close }) {
  const { d, u, t, txt, money, date, word } = useApp(),
    [print, setPrint] = useState(false);
  const customer = d.customers.find((c) => c.id === sale.customer),
    staff = d.users.find((p) => p.id === sale.user),
    returns = d.returns.filter((r) => r.sale === sale.id),
    refund = returns.reduce((n, r) => n + r.total, 0),
    cost = sale.lines.reduce((n, l) => n + l.cost * l.qty, 0);
  return (
    <>
      {!print && (
        <Modal
          wide
          title={t("Invoice details", "تفاصيل الفاتورة")}
          close={close}
        >
          <div className="documenthead">
            <div>
              <span className="eyebrow">
                {t("Completed transaction", "معاملة مكتملة")}
              </span>
              <h2 dir="ltr">{sale.id}</h2>
              <span className="badge">{word(sale.channel)}</span>
            </div>
            <button className="primary" onClick={() => setPrint(true)}>
              <Printer size={16} />
              {t("Print receipt", "طباعة الإيصال")}
            </button>
          </div>
          <div className="detailmeta">
            <section>
              <UserRound size={17} />
              <small>{t("Customer", "العميل")}</small>
              <b>{customer?.name || t("Walk-in", "عميل نقدي")}</b>
              {customer && <small dir="ltr">{customer.phone}</small>}
            </section>
            <section>
              <CalendarDays size={17} />
              <small>
                {t("Completed at · Cairo", "تاريخ الإتمام · القاهرة")}
              </small>
              <b>{date(sale.at)}</b>
            </section>
            <section>
              <Store size={17} />
              <small>{t("Cashier / shift", "الكاشير / الوردية")}</small>
              <b>{txt(staff?.name)}</b>
              <small dir="ltr">{sale.shift || "—"}</small>
            </section>
          </div>
          <div className="sectiontitle">
            <h3>
              <ReceiptText size={16} />
              {t("Invoice items", "بنود الفاتورة")}
            </h3>
            <span>
              {sale.lines.reduce((n, l) => n + l.qty, 0)} {t("units", "وحدة")}
            </span>
          </div>
          <GridTable
            headers={[
              t("Item / options", "المنتج / الخيارات"),
              t("Quantity", "الكمية"),
              t("Base unit", "سعر الوحدة"),
              t("Unit discount", "خصم الوحدة"),
              t("Paid unit", "السعر النهائي"),
              t("Total", "الإجمالي"),
              t("Returnable", "متاح للإرجاع"),
            ]}
            rows={sale.lines.map((l) => [
              <div className="itemidentity">
                <b>{txt(l.name)}</b>
                <small>
                  {txt(l.options)} ·{" "}
                  {l.wholesale ? t("Wholesale", "جملة") : t("Retail", "قطاعي")}
                </small>
                <code>{l.ref}</code>
              </div>,
              l.qty,
              money(l.base),
              money(l.discount),
              money(l.unit),
              <b>{money(l.total)}</b>,
              remaining(d, sale, l),
            ])}
          />
          <div className="metrics three">
            <Metric
              label={t("Paid total", "إجمالي المدفوع")}
              value={money(sale.total)}
            />
            <Metric
              label={t("Refunded", "المبلغ المرتجع")}
              value={money(refund)}
            />
            <Metric
              label={t("Net after returns", "الصافي بعد الإرجاع")}
              value={money(sale.total - refund)}
              accent
            />
          </div>
          <div className="detailcolumns">
            <section className="softpanel">
              <h3>{t("Recorded payments", "المدفوعات المسجلة")}</h3>
              {sale.pay.map((p, i) => (
                <div className="ledgerrow" key={i}>
                  <span>{word(p.method)}</span>
                  <b>{money(p.amount)}</b>
                </div>
              ))}
              <div className="ledgerrow">
                <span>{t("Cash change", "الباقي النقدي")}</span>
                <b>{money(sale.change || 0)}</b>
              </div>
            </section>
            <section className="softpanel">
              <h3>{t("Return history", "سجل المرتجعات")}</h3>
              {returns.length ? (
                returns.map((r) => (
                  <div className="ledgerrow" key={r.id}>
                    <div>
                      <small>{date(r.at)}</small>
                      <StatusBadge status={r.disposition} />
                    </div>
                    <b>{money(r.total)}</b>
                  </div>
                ))
              ) : (
                <p>
                  {t(
                    "No returns recorded for this invoice.",
                    "لا توجد مرتجعات مسجلة لهذه الفاتورة.",
                  )}
                </p>
              )}
            </section>
          </div>
          {u.role === "owner" && (
            <details className="financialdetail">
              <summary>
                {t("Cost and gross profit", "التكلفة ومجمل الربح")}
              </summary>
              <GridTable
                headers={[
                  t("Item", "المنتج"),
                  t("Unit cost", "تكلفة الوحدة"),
                  t("Line gross profit", "ربح البند"),
                ]}
                rows={sale.lines.map((l) => [
                  txt(l.name),
                  money(l.cost),
                  money(l.total - l.cost * l.qty),
                ])}
              />
              <p>
                {t("Original gross profit", "مجمل الربح الأصلي")}{" "}
                {money(sale.total - cost)}
              </p>
            </details>
          )}
        </Modal>
      )}
      {print && <Receipt sale={sale} close={() => setPrint(false)} />}
    </>
  );
}
