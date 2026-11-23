import { useState } from "react";
import {
  Search,
  ShoppingBag,
  Truck,
  MapPin,
  UserRound,
  Phone,
  ShieldCheck,
  Check,
  ArrowRight,
  Clock3,
  CreditCard,
  Package,
  Printer,
} from "lucide-react";
import { useApp } from "../lib/ui.js";
import { updateOrder } from "../lib/domain.js";
import { Field, GridTable, Receipt, Empty } from "./UI.jsx";
import { Metric, PageIntro, StatusBadge } from "./Controls.jsx";
export default function Orders() {
  const { d, u, t, txt, money, word, run, date } = useApp(),
    [selected, select] = useState(d.orders[0]?.id || ""),
    [q, search] = useState(""),
    [filter, setFilter] = useState(""),
    [reason, setReason] = useState(""),
    [busy, setBusy] = useState(false),
    [receipt, setReceipt] = useState(null);
  const orders = d.orders.filter(
    (o) =>
      (!filter || o.status === filter || o.payment === filter) &&
      [
        o.id,
        o.address,
        d.customers.find((c) => c.id === o.customer)?.name,
        d.customers.find((c) => c.id === o.customer)?.phone,
        ...o.lines.flatMap((l) => l.name),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  const o = orders.find((o) => o.id === selected) || orders[0],
    c = d.customers.find((c) => c.id === o?.customer),
    done = o && ["fulfilled", "cancelled"].includes(o.status);
  async function act(status) {
    setBusy(true);
    try {
      if (
        await run((s, p) =>
          updateOrder(
            s,
            p,
            s.orders.find((x) => x.id === o.id),
            status,
            reason,
          ),
        )
      )
        setReason("");
    } finally {
      setBusy(false);
    }
  }
  const states = ["placed", "preparing", "ready", "fulfilled"],
    next = { placed: "preparing", preparing: "ready", ready: "fulfilled" };
  return (
    <div className="stack ordersworkspace">
      <PageIntro
        title={t("From order to doorstep.", "من الطلب إلى التسليم.")}
        description={t(
          "Manage fulfillment, customer details and payment reviews. Seeded demo orders.",
          "تابع تنفيذ الطلبات وبيانات العملاء ومراجعة المدفوعات. طلبات تجريبية.",
        )}
      />
      <div className="metrics four">
        {[
          [t("All orders", "كل الطلبات"), d.orders.length],
          [
            t("Transfers to review", "تحويلات للمراجعة"),
            d.orders.filter((o) => o.payment === "pending").length,
          ],
          [
            t("Preparing", "قيد التجهيز"),
            d.orders.filter((o) => o.status === "preparing").length,
          ],
          [
            t("Ready to deliver", "جاهز للتسليم"),
            d.orders.filter((o) => o.status === "ready").length,
          ],
        ].map(([label, value], i) => (
          <Metric key={label} label={label} value={value} accent={i === 3} />
        ))}
      </div>
      <div className="orderlayout">
        <section className="panel orderlist">
          <div className="search">
            <Search size={17} />
            <input
              aria-label={t("Search website orders", "بحث في طلبات الموقع")}
              value={q}
              onChange={(e) => search(e.target.value)}
              placeholder={t(
                "Order, customer or phone",
                "الطلب أو العميل أو الهاتف",
              )}
            />
          </div>
          <Field label={t("Order status", "حالة الطلب")}>
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">{t("All orders", "كل الطلبات")}</option>
              {["pending", ...states, "cancelled", "rejected"].map((k) => (
                <option key={k} value={k}>
                  {word(k)}
                </option>
              ))}
            </select>
          </Field>
          <div className="orderlistitems">
            {orders.map((order) => {
              const first = order.lines[0],
                photo = d.variants.find((v) => v.id === first.v)?.image;
              return (
                <button
                  key={order.id}
                  className={
                    "orderlistitem " + (o?.id === order.id ? "selected" : "")
                  }
                  onClick={() => {
                    select(order.id);
                    setReason("");
                  }}
                >
                  <div className="row between">
                    <b dir="ltr">{order.id}</b>
                    <small>{date(order.at)}</small>
                  </div>
                  <div className="orderpreview">
                    <img src={photo} alt="" />
                    <div>
                      <b>
                        {d.customers.find((c) => c.id === order.customer)?.name}
                      </b>
                      <small>
                        {order.lines.reduce((n, l) => n + l.qty, 0)}{" "}
                        {t("units", "وحدة")} · {word(order.delivery)}
                      </small>
                    </div>
                    <strong>{money(order.total)}</strong>
                  </div>
                  <div className="row">
                    <StatusBadge status={order.status} />
                    <StatusBadge status={order.payment} />
                  </div>
                </button>
              );
            })}
            {!orders.length && <Empty />}
          </div>
        </section>
        {o && (
          <section className="orderdetail">
            <div className="panel">
              <div className="documenthead">
                <div>
                  <span className="eyebrow">
                    {t("WEBSITE ORDER", "طلب الموقع")}
                  </span>
                  <h2 dir="ltr">{o.id}</h2>
                  <small>{date(o.at)}</small>
                </div>
                <div className="row">
                  <StatusBadge status={o.status} />
                  {o.status === "fulfilled" && (
                    <button
                      onClick={() =>
                        setReceipt(d.sales.find((s) => s.id === o.id))
                      }
                    >
                      <Printer size={16} />
                      {t("Receipt", "الإيصال")}
                    </button>
                  )}
                </div>
              </div>
              <ol className="orderprogress">
                {states.map((state, i) => (
                  <li
                    key={state}
                    className={states.indexOf(o.status) >= i ? "complete" : ""}
                  >
                    <i>
                      {states.indexOf(o.status) > i ? (
                        <Check size={15} />
                      ) : (
                        <Package size={15} />
                      )}
                    </i>
                    <span>{word(state)}</span>
                  </li>
                ))}
              </ol>
              {o.status === "cancelled" && (
                <p className="scopeNote">
                  {t(
                    "Order cancelled. Its stock reservation has been released.",
                    "تم إلغاء الطلب وتحرير حجز المخزون.",
                  )}
                </p>
              )}
              <div className="detailmeta ordermeta">
                <section>
                  <UserRound size={17} />
                  <small>{t("Customer", "العميل")}</small>
                  <b>{c?.name}</b>
                  <span dir="ltr">
                    <Phone size={12} />
                    {c?.phone}
                  </span>
                  {c?.business && <small>{c.business}</small>}
                </section>
                <section>
                  <Truck size={17} />
                  <small>{t("Delivery method", "طريقة التسليم")}</small>
                  <b>{word(o.delivery)}</b>
                  <small>
                    <MapPin size={12} />
                    {o.address}
                  </small>
                </section>
                <section>
                  <CreditCard size={17} />
                  <small>{t("Payment method", "طريقة الدفع")}</small>
                  <b>{word(o.method)}</b>
                  <StatusBadge status={o.payment} />
                </section>
              </div>
            </div>
            <section className="panel">
              <div className="sectiontitle">
                <h2>
                  <ShoppingBag size={18} />
                  {t("Order items", "بنود الطلب")}
                </h2>
                <span>
                  {o.lines.length} {t("items", "بند")}
                </span>
              </div>
              <GridTable
                headers={[
                  t("Product / options", "المنتج / الخيارات"),
                  t("Quantity", "الكمية"),
                  t("Unit price", "سعر الوحدة"),
                  t("Discount", "الخصم"),
                  t("Line total", "إجمالي البند"),
                ]}
                rows={o.lines.map((l) => [
                  <div className="productcell">
                    <img
                      src={d.variants.find((v) => v.id === l.v)?.image}
                      alt=""
                    />
                    <div>
                      <b>{txt(l.name)}</b>
                      <small>{txt(l.options)}</small>
                      <span className="badge">
                        {l.wholesale
                          ? t("Wholesale", "جملة")
                          : t("Retail", "قطاعي")}
                      </span>
                    </div>
                  </div>,
                  l.qty,
                  money(l.unit),
                  money(l.discount * l.qty),
                  <b>{money(l.total)}</b>,
                ])}
              />
              <div className="orderamount">
                <span>{t("Merchandise total", "إجمالي البضاعة")}</span>
                <strong>{money(o.total)}</strong>
              </div>
            </section>
            <div className="detailcolumns">
              <section className="panel">
                <h2>
                  <ShieldCheck size={18} />
                  {t("Payment review", "مراجعة الدفع")}
                </h2>
                {["pending", "rejected"].includes(o.payment) ? (
                  <>
                    <div className="transferproof">
                      <span className="badge">
                        {t("Fictional proof", "إثبات تجريبي")}
                      </span>
                      <CreditCard size={24} />
                      <strong>{money(o.total)}</strong>
                      <b>{word(o.method)}</b>
                      <code>{o.id}-DEMO</code>
                      <small>
                        {t(
                          "Submitted with this demo order",
                          "مقدم مع هذا الطلب التجريبي",
                        )}
                      </small>
                    </div>
                    <Field label={t("Review reason", "سبب المراجعة")}>
                      <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        rows="2"
                      />
                    </Field>
                    {!done && (
                      <div className="row">
                        {o.payment === "pending" ? (
                          <>
                            <button
                              className="primary"
                              disabled={busy}
                              onClick={() => act("approve")}
                            >
                              <Check size={15} />
                              {t("Approve proof", "قبول الإثبات")}
                            </button>
                            <button
                              disabled={busy || !reason.trim()}
                              onClick={() => act("reject")}
                            >
                              {t("Reject", "رفض")}
                            </button>
                          </>
                        ) : (
                          <button
                            disabled={busy}
                            onClick={() => act("resubmit")}
                          >
                            {t("Simulate new proof", "محاكاة إثبات جديد")}
                          </button>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="paymentconfirmed">
                    <ShieldCheck size={34} />
                    <StatusBadge status={o.payment} />
                    <p>
                      {o.payment === "cod"
                        ? t(
                            "Record the payment when the order is fulfilled.",
                            "يُسجل الدفع عند إتمام الطلب.",
                          )
                        : t(
                            "Demo payment is recorded for this order.",
                            "تم تسجيل الدفع التجريبي لهذا الطلب.",
                          )}
                    </p>
                  </div>
                )}
              </section>
              <section className="panel">
                <h2>
                  <Clock3 size={18} />
                  {t("Order activity", "سجل الطلب")}
                </h2>
                <ol className="activitylist">
                  <li>
                    <b>{t("Order created", "تم إنشاء الطلب")}</b>
                    <small>{date(o.at)}</small>
                  </li>
                  {o.audit.map((a, i) => (
                    <li key={i}>
                      <b>{word(a.status)}</b>
                      <small>
                        {date(a.at)} ·{" "}
                        {txt(d.users.find((p) => p.id === a.user)?.name)}
                      </small>
                      {a.reason && <p>{a.reason}</p>}
                    </li>
                  ))}
                </ol>
              </section>
            </div>
            {!done && (
              <footer className="fulfillmentbar">
                <div>
                  <small>{t("Next action", "الخطوة التالية")}</small>
                  <b>{word(next[o.status])}</b>
                  <small>
                    {t("Handled by", "المسؤول")} {txt(u.name)}
                  </small>
                </div>
                <div className="row">
                  <button disabled={busy} onClick={() => act("cancelled")}>
                    {t("Cancel order", "إلغاء الطلب")}
                  </button>
                  <button
                    className="primary"
                    disabled={
                      busy ||
                      (next[o.status] === "fulfilled" &&
                        !["paid_demo", "cod"].includes(o.payment))
                    }
                    onClick={() => act(next[o.status])}
                  >
                    {t("Move to", "الانتقال إلى")} {word(next[o.status])}
                    <ArrowRight size={16} />
                  </button>
                </div>
              </footer>
            )}
          </section>
        )}
      </div>
      {receipt && <Receipt sale={receipt} close={() => setReceipt(null)} />}
    </div>
  );
}
