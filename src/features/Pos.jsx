import { useState, useRef } from "react";
import {
  ScanBarcode,
  Search,
  Trash2,
  ShoppingCart,
  Pause,
  UserRound,
  ReceiptText,
} from "lucide-react";
import { SearchSelect } from "./Controls.jsx";
import { useApp, cents } from "../lib/ui.js";
import {
  id,
  check,
  available,
  canSell,
  validLine,
  price,
  tenders,
  complete,
  customer,
  normalizePhone,
} from "../lib/domain.js";
import { Modal, Field, Empty, Receipt, Barcode } from "./UI.jsx";
export default function Pos() {
  const { d, u, t, txt, money, run, word, notify } = useApp(),
    scan = useRef(),
    invoiceLines = useRef();
  const [cat, setCat] = useState(""),
    [q, search] = useState(""),
    [code, setCode] = useState(""),
    [modal, show] = useState(""),
    [sale, setSale] = useState(null),
    [phone, setPhone] = useState("");
  const drafts = d.drafts.filter((x) => x.user === u.id),
    active = drafts.find((x) => !x.held),
    lines = active?.lines || [];
  const visible = d.variants.filter(
    (v) =>
      canSell(u, v) &&
      (!cat || v.category === cat) &&
      [...v.name, ...v.options, v.barcode]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  const tiles = visible.filter(
    (v, i) => visible.findIndex((x) => x.product === v.product) === i,
  );
  const priced = lines.map((l) =>
      price(
        d.variants.find((v) => v.id === l.v),
        l,
      ),
    ),
    total = priced.reduce((n, l) => n + l.total, 0);
  const [method, setMethod] = useState("cash"),
    [second, setSecond] = useState("card"),
    [split, setSplit] = useState(""),
    [received, setReceived] = useState("");
  const pay2 = cents(split),
    cash =
      (method === "cash" ? total - pay2 : 0) + (second === "cash" ? pay2 : 0);
  function edit(fn) {
    return run((s, p) => {
      let dr = s.drafts.find((x) => x.user === p.id && !x.held);
      if (!dr) {
        dr = { id: id("D"), user: p.id, name: "", lines: [], held: false };
        s.drafts.push(dr);
      }
      return fn(s, dr, p);
    });
  }
  async function add(barcode) {
    if (
      await edit((s, dr, p) => {
        const v = s.variants.find((x) => x.barcode === barcode);
        check(v, "unknown");
        const old = dr.lines.find((l) => l.v === v.id),
          l = old
            ? { ...old, qty: old.qty + 1 }
            : { v: v.id, qty: 1, type: "fixed", value: 0 };
        validLine(v, p, l);
        if (old) Object.assign(old, l);
        else dr.lines.push(l);
      })
    ) {
      setCode("");
      show("");
      scan.current?.focus();
      requestAnimationFrame(() => {
        const row = [...(invoiceLines.current?.children || [])].find(
          (el) => el.dataset.barcode === barcode,
        );
        row?.scrollIntoView({ block: "nearest" });
      });
    }
  }
  function update(vid, patch) {
    return edit((s, dr, p) => {
      const l = dr.lines.find((l) => l.v === vid);
      if (!patch) {
        dr.lines = dr.lines.filter((x) => x !== l);
        return;
      }
      const next = { ...l, ...patch };
      validLine(
        s.variants.find((v) => v.id === vid),
        p,
        next,
      );
      Object.assign(l, next);
    });
  }
  const close = () => show(""),
    match = d.customers.find(
      (x) => normalizePhone(x.phone) === normalizePhone(phone),
    );
  return (
    <div className="poslayout">
      <section className="panel cart invoiceworkspace">
        <div className="sectiontitle invoiceheading">
          <div>
            <span className="eyebrow">
              {t("SALE IN PROGRESS", "فاتورة قيد الإنشاء")}
            </span>
            <h2>
              <ShoppingCart size={22} />
              {t("Current invoice", "الفاتورة الحالية")}
            </h2>
          </div>
          <button onClick={() => show("held")}>
            <Pause size={16} />
            {t("Held invoices", "الفواتير المعلقة")} (
            {drafts.filter((x) => x.held).length})
          </button>
        </div>
        <div className="invoicecustomer">
          <button className="customerpick" onClick={() => show("customer")}>
            <UserRound size={18} />
            <span>
              <small>{t("Customer", "العميل")}</small>
              <b>
                {d.customers.find((x) => x.id === active?.customer)?.name ||
                  t("Walk-in customer", "عميل نقدي")}
              </b>
            </span>
            <span className="changeLabel">{t("Change", "تغيير")}</span>
          </button>
          <Field label={t("Pricing intention", "نية التسعير")}>
            <select
              value={active?.intention || "retail"}
              onChange={(e) => {
                const intention = e.target.value;
                edit((s, dr) => {
                  dr.intention = intention;
                });
              }}
            >
              <option value="retail">{t("Retail sale", "بيع قطاعي")}</option>
              <option value="wholesale">
                {t("Wholesale sale", "بيع جملة")}
              </option>
            </select>
          </Field>
        </div>
        <div className="scanbox">
          <ScanBarcode size={22} />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              add(code.trim());
            }}
          >
            <input
              ref={scan}
              autoFocus
              aria-label={t("Barcode", "الباركود")}
              dir="ltr"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={t(
                "Scan barcode and press Enter",
                "امسح الباركود واضغط Enter",
              )}
            />
          </form>
          <button onClick={() => show("scan")}>
            {t("Simulate scan", "محاكاة المسح")}
          </button>
        </div>
        <div className="invoicecolumns" aria-hidden="true">
          <span>{t("Item / options", "المنتج / الخيارات")}</span>
          <span>{t("Quantity", "الكمية")}</span>
          <span>{t("Unit price", "سعر الوحدة")}</span>
          <span>{t("Discount / unit", "خصم الوحدة")}</span>
          <span>{t("Line total", "إجمالي البند")}</span>
          <span />
        </div>
        <div className="cartlines" ref={invoiceLines}>
          {!lines.length && (
            <Empty>
              {t(
                "Your invoice starts here. Scan a barcode or search for a product.",
                "ابدأ فاتورتك هنا. امسح باركود أو ابحث عن منتج لإضافته.",
              )}
            </Empty>
          )}
          {priced.map((l) => {
            const v = d.variants.find((x) => x.id === l.v);
            return (
              <article className="cartline" key={v.id} data-barcode={v.barcode}>
                <div className="invoiceitem">
                  <div className="itemidentity">
                    <img src={v.image} alt="" />
                    <div>
                      <b>{txt(v.name)}</b>
                      <small>{txt(v.options)}</small>
                      <span
                        className={"badge " + (l.wholesale ? "wholesale" : "")}
                      >
                        {l.wholesale
                          ? t("Wholesale", "جملة")
                          : t("Retail", "قطاعي")}
                      </span>
                    </div>
                  </div>
                  <div className="step">
                    <button
                      aria-label={t("Decrease quantity", "تقليل الكمية")}
                      onClick={() => update(v.id, { qty: l.qty - 1 })}
                    >
                      −
                    </button>
                    <input
                      aria-label={t("Quantity", "الكمية")}
                      key={l.qty}
                      type="number"
                      defaultValue={l.qty}
                      onBlur={async (e) => {
                        const el = e.target;
                        if (!(await update(v.id, { qty: Number(el.value) })))
                          el.value = l.qty;
                      }}
                    />
                    <button
                      aria-label={t("Increase quantity", "زيادة الكمية")}
                      onClick={() => update(v.id, { qty: l.qty + 1 })}
                    >
                      +
                    </button>
                  </div>
                  <div className="pricecell">
                    <b>{money(l.unit)}</b>
                    {l.discount > 0 && (
                      <small>
                        <s>{money(l.base)}</s>
                      </small>
                    )}
                  </div>
                  <div className="linediscount">
                    <select
                      aria-label={t("Discount type", "نوع الخصم")}
                      value={l.type}
                      onChange={(e) =>
                        update(v.id, { type: e.target.value, value: 0 })
                      }
                    >
                      <option value="fixed">
                        {t("EGP / unit", "جنيه / وحدة")}
                      </option>
                      <option value="percent">%</option>
                    </select>
                    <input
                      aria-label={t("Unit discount", "خصم الوحدة")}
                      type="number"
                      min="0"
                      step=".01"
                      key={l.type + l.value}
                      defaultValue={l.value / 100}
                      onBlur={async (e) => {
                        const el = e.target;
                        if (!(await update(v.id, { value: cents(el.value) })))
                          el.value = l.value / 100;
                      }}
                    />
                  </div>
                  <strong className="linetotal">{money(l.total)}</strong>
                  <button
                    className="icon"
                    aria-label={t("Remove item", "حذف البند")}
                    onClick={() => update(v.id, null)}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
                <div className="lineeconomics">
                  <span>
                    {t("Unit cost", "تكلفة الوحدة")} <b>{money(l.cost)}</b>
                  </span>
                  <span>
                    {t("Unit profit", "ربح الوحدة")}{" "}
                    <b>{money(l.unit - l.cost)}</b>
                  </span>
                  <span>
                    {t("Line profit", "ربح البند")} <b>{money(l.profit)}</b>
                  </span>
                  <details>
                    <summary>{t("Pricing details", "تفاصيل التسعير")}</summary>
                    <div>
                      {t("Retail", "قطاعي")} {money(v.retail)} ·{" "}
                      {t("Wholesale from", "جملة من")} {v.min} ×{" "}
                      {money(v.wholesale)}
                      <br />
                      {t("Maximum unit discount", "أقصى خصم للوحدة")}{" "}
                      {money(l.base - l.cost)} ·{" "}
                      {t("Line discount", "خصم البند")}{" "}
                      {money(l.discount * l.qty)}
                    </div>
                  </details>
                </div>
                {l.qty > available(v) && (
                  <p className="error">{word("quantity")}</p>
                )}
                {l.unit < v.cost && <p className="error">{word("floor")}</p>}
                {!canSell(u, v) && (
                  <p className="error">{word("restricted")}</p>
                )}
              </article>
            );
          })}
        </div>
        <footer className="invoicetotals">
          <div className="invoicesummary">
            <div>
              <small>{t("Items / units", "البنود / الوحدات")}</small>
              <b>
                {lines.length} / {lines.reduce((n, l) => n + l.qty, 0)}
              </b>
            </div>
            <div>
              <small>{t("Subtotal", "قبل الخصم")}</small>
              <b>{money(priced.reduce((n, l) => n + l.base * l.qty, 0))}</b>
            </div>
            <div>
              <small>{t("Discounts", "الخصومات")}</small>
              <b>{money(priced.reduce((n, l) => n + l.discount * l.qty, 0))}</b>
            </div>
            <div>
              <small>{t("Gross profit", "مجمل الربح")}</small>
              <b>{money(priced.reduce((n, l) => n + l.profit, 0))}</b>
            </div>
          </div>
          <div className="checkoutbar">
            <div>
              <small>{t("Amount due", "المبلغ المستحق")}</small>
              <strong>{money(total)}</strong>
            </div>
            <div className="row">
              <button disabled={!lines.length} onClick={() => show("hold")}>
                <Pause size={16} />
                {t("Hold invoice", "تعليق الفاتورة")}
              </button>
              <button
                className="primary"
                disabled={!lines.length}
                onClick={() => {
                  setReceived("");
                  setSplit("");
                  show("pay");
                }}
              >
                <ReceiptText size={18} />
                {t("Payment & checkout", "الدفع وإتمام البيع")}
              </button>
            </div>
          </div>
        </footer>
      </section>
      <aside className="panel possearch">
        <div className="sectiontitle">
          <h2>
            <Search size={18} />
            {t("Add products", "إضافة منتجات")}
          </h2>
        </div>
        <Field label={t("Product search", "بحث عن منتج")}>
          <input
            value={q}
            onChange={(e) => search(e.target.value)}
            placeholder={t(
              "Name, options or barcode",
              "الاسم أو الخيارات أو الباركود",
            )}
          />
        </Field>
        <SearchSelect
          label={t("Category", "الفئة")}
          value={cat}
          onChange={setCat}
          options={d.categories
            .filter(
              (c) =>
                u.role === "owner" ||
                u.categories === "all" ||
                u.categories.includes(c.slug),
            )
            .map((c) => [c.slug, txt(c.name)])}
        />
        <div className="productresults">
          {tiles.map((v) => (
            <button
              className="tile productresult"
              key={v.id}
              onClick={() => show(v.product)}
            >
              <img src={v.image} alt="" loading="lazy" />
              <span>
                <b>{txt(v.name)}</b>
                <small>{money(v.retail)}</small>
              </span>
              <span className="addsymbol">+</span>
            </button>
          ))}
        </div>
        {!tiles.length && <Empty />}
      </aside>
      {tiles.some((v) => v.product === modal) && (
        <Modal
          title={txt(visible.find((v) => v.product === modal).name)}
          close={close}
        >
          {visible
            .filter((v) => v.product === modal)
            .map((v) => (
              <button
                className="listbutton"
                key={v.id}
                onClick={() => add(v.barcode)}
              >
                {txt(v.options)} · {available(v)} {t("available", "متاح")}
                <b>
                  {money(v.retail)} / {money(v.wholesale)} ({v.min}+)
                </b>
              </button>
            ))}
        </Modal>
      )}
      {modal === "scan" && (
        <Modal title={t("Scanner samples", "عينات الباركود")} close={close}>
          <button onClick={() => window.print()}>
            {t("Print sample codes", "طباعة عينات الباركود")}
          </button>
          <div className="samplePrint">
            {d.categories
              .map((c) => d.variants.find((v) => v.category === c.slug))
              .filter(Boolean)
              .map((v) => (
                <section key={v.id}>
                  <b>
                    {txt(v.name)} · {txt(v.options)}
                  </b>
                  <Barcode value={v.barcode} />
                </section>
              ))}
          </div>
          {d.categories
            .map((c) => d.variants.find((v) => v.category === c.slug))
            .filter(Boolean)
            .map((v) => (
              <button
                className="listbutton"
                key={v.id}
                onClick={() => add(v.barcode)}
              >
                {txt(d.categories.find((c) => c.slug === v.category).name)}
                <code>{v.barcode}</code>
              </button>
            ))}
        </Modal>
      )}
      {modal === "hold" && (
        <Modal title={t("Hold invoice", "تعليق الفاتورة")} close={close}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const name = e.target.name.value;
              if (
                await edit((s, dr) => {
                  dr.name = name;
                  dr.held = true;
                })
              )
                close();
            }}
          >
            <Field label={t("Draft name", "اسم المسودة")}>
              <input name="name" required />
            </Field>
            <button className="primary">
              {t("Save draft", "حفظ المسودة")}
            </button>
          </form>
        </Modal>
      )}
      {modal === "held" && (
        <Modal title={t("Held invoices", "الفواتير المعلقة")} close={close}>
          {drafts
            .filter((x) => x.held)
            .map((dr) => (
              <button
                className="listbutton"
                key={dr.id}
                onClick={async () => {
                  if (
                    await run((s, p) => {
                      const dest = s.drafts.find(
                        (x) => x.id === dr.id && x.user === p.id,
                      );
                      check(dest, "denied");
                      const old = s.drafts.find(
                        (x) => x.user === p.id && !x.held,
                      );
                      if (old) {
                        old.held = true;
                        old.name ||= t("Current invoice", "الفاتورة الحالية");
                      }
                      dest.held = false;
                    })
                  ) {
                    close();
                    for (const l of dr.lines) {
                      try {
                        validLine(
                          d.variants.find((v) => v.id === l.v),
                          u,
                          l,
                        );
                      } catch (e) {
                        notify(word(e.message));
                        break;
                      }
                    }
                  }
                }}
              >
                {dr.name}
                <b>{dr.lines.length}</b>
              </button>
            ))}
          {!drafts.some((x) => x.held) && <Empty />}
        </Modal>
      )}
      {modal === "customer" && (
        <Modal title={t("Checkout customer", "عميل الفاتورة")} close={close}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.target);
              if (
                await edit((s, dr) => {
                  dr.customer = (
                    match ||
                    customer(s, f.get("name"), phone, f.get("business"))
                  ).id;
                })
              )
                close();
            }}
          >
            <Field label={t("Phone lookup", "بحث برقم الهاتف")}>
              <input
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </Field>
            {match ? (
              <p>{match.name}</p>
            ) : (
              <>
                <Field label={t("Name", "الاسم")}>
                  <input name="name" required />
                </Field>
                <Field label={t("Business", "النشاط التجاري")}>
                  <input name="business" />
                </Field>
              </>
            )}
            <button>{t("Assign customer", "اختيار العميل")}</button>
          </form>
          <button
            onClick={async () => {
              if (
                await edit((s, dr) => {
                  dr.customer = null;
                })
              )
                close();
            }}
          >
            {t("Walk-in", "عميل نقدي")}
          </button>
        </Modal>
      )}
      {modal === "pay" && (
        <Modal title={t("Demo transaction", "معاملة تجريبية")} close={close}>
          <h2>{money(total)}</h2>
          <Field label={t("Payment method", "طريقة الدفع")}>
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              {tenders.map((m) => (
                <option key={m} value={m}>
                  {word(m)}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label={t(
              "Second payment amount · EGP",
              "مبلغ الدفعة الثانية · جنيه",
            )}
          >
            <input
              type="number"
              value={split}
              onChange={(e) => setSplit(e.target.value)}
            />
          </Field>
          {!!pay2 && (
            <Field label={t("Second tender", "وسيلة الدفع الثانية")}>
              <select
                value={second}
                onChange={(e) => setSecond(e.target.value)}
              >
                {tenders.map((m) => (
                  <option key={m} value={m}>
                    {word(m)}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {cash > 0 && (
            <Field label={t("Cash received", "النقد المستلم")}>
              <input
                type="number"
                placeholder={String(cash / 100)}
                value={received}
                onChange={(e) => setReceived(e.target.value)}
              />
            </Field>
          )}
          <p>
            {t("Change", "الباقي")}{" "}
            {money(received ? cents(received) - cash : 0)}
          </p>
          <button
            className="primary"
            onClick={async () => {
              const action = active.id;
              const s = await run((d, p) =>
                complete(
                  d,
                  p,
                  d.drafts.find((x) => x.id === action),
                  [
                    { method, amount: total - pay2 },
                    ...(pay2 ? [{ method: second, amount: pay2 }] : []),
                  ],
                  cash === 0 ? 0 : received === "" ? cash : cents(received),
                  action,
                ),
              );
              if (s) {
                close();
                setSale(s);
              }
            }}
          >
            {t("Complete sale", "إتمام البيع")}
          </button>
        </Modal>
      )}
      {sale && <Receipt sale={sale} close={() => setSale(null)} />}
    </div>
  );
}
