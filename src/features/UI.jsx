import { cloneElement, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Inbox, Printer } from "lucide-react";
import JsBarcode from "jsbarcode";
import { useApp, language } from "../lib/ui.js";
export function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {cloneElement(children, { "aria-label": label })}
    </label>
  );
}
export function Modal({ title, close, children, wide = false }) {
  const ref = useRef();
  const { message } = useApp();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return createPortal(
    <dialog ref={ref} onCancel={close} className={wide ? "wide" : ""}>
      <header>
        <h2>{title}</h2>
        <button className="icon" onClick={close} aria-label="Close / إغلاق">
          <X size={18} />
        </button>
      </header>
      {message && (
        <p className="dialogmsg" role="status">
          {message}
        </p>
      )}
      {children}
    </dialog>,
    document.body,
  );
}
export function Empty({ children }) {
  const { t } = useApp();
  return (
    <div className="empty">
      <Inbox size={28} />
      <span>
        {children || t("No matching records", "لا توجد سجلات مطابقة")}
      </span>
    </div>
  );
}
export function Barcode({ value }) {
  const ref = useRef();
  useEffect(() => {
    JsBarcode(ref.current, value, {
      format: "CODE128",
      width: 1.5,
      height: 38,
      margin: 6,
      fontSize: 12,
    });
  }, [value]);
  return <svg className="barcode" ref={ref} />;
}
export function Receipt({ sale, close, returned = false }) {
  const { d, lang } = useApp(),
    [receiptLang, setReceiptLang] = useState(lang),
    { t, txt, money, date, word } = language(receiptLang),
    s = sale;
  return (
    <Modal title={t("Receipt preview", "معاينة الإيصال")} close={close}>
      <button
        onClick={() => setReceiptLang(receiptLang === "ar" ? "en" : "ar")}
      >
        {t("طباعة بالعربية", "Print in English")}
      </button>
      <article
        className="receipt printable"
        dir={receiptLang === "ar" ? "rtl" : "ltr"}
      >
        <img src="/brand.svg" width="38" />
        <h2>{t("Elbhery", "البحيري")}</h2>
        <p dir="ltr">{d.settings.contact}</p>
        <b>
          {returned
            ? t("Return receipt", "إيصال مرتجع")
            : t("Demo transaction", "معاملة تجريبية")}
        </b>
        <p dir="ltr">{s.id}</p>
        {s.sale && <p>{s.sale}</p>}
        <p>
          {date(s.at)} · {txt(d.users.find((u) => u.id === s.user)?.name)}
        </p>
        {s.lines.map((l) => (
          <section key={l.ref}>
            <b>
              {txt(l.name)} · {txt(l.options)}
            </b>
            <small dir="ltr">{l.ref}</small>
            <div>
              {l.qty} × {money(l.unit)} <strong>{money(l.total)}</strong>
            </div>
            {l.discount > 0 && (
              <small>
                {t("Unit discount", "خصم الوحدة")} {money(l.discount)}
              </small>
            )}
          </section>
        ))}
        <h3>
          {t("Total", "الإجمالي")} {money(s.total)}
        </h3>
        {s.pay.map((p, i) => (
          <p key={i}>
            {word(p.method)} · {money(p.amount)}
          </p>
        ))}
        {!returned && (
          <p>
            {t("Change", "الباقي")} {money(s.change || 0)}
          </p>
        )}
        <Barcode value={s.id} />
        <p>{txt(d.settings.policy)}</p>
      </article>
      <button className="primary" onClick={() => window.print()}>
        <Printer size={16} />
        {t("Print receipt", "طباعة الإيصال")}
      </button>
    </Modal>
  );
}
export function GridTable({ headers, rows }) {
  return rows.length ? (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty />
  );
}
