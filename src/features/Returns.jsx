import { useEffect, useState } from "react";
import { KeyRound, RotateCcw } from "lucide-react";
import { useApp } from "../lib/ui.js";
import {
  issue,
  refund,
  refundAmount,
  inspectApproval,
  remaining,
  operational,
  check,
  tenders,
} from "../lib/domain.js";
import { PageIntro } from "./Controls.jsx";
import { Field, GridTable, Modal, Receipt } from "./UI.jsx";
export default function Returns() {
  const { d, u, t, txt, money, word, run, notify, date } = useApp(),
    priv = operational(u);
  const [ref, setRef] = useState(""),
    [found, find] = useState(""),
    [scope, setScope] = useState("full"),
    [mode, setMode] = useState(priv ? "issue" : "execute"),
    [qty, setQty] = useState({}),
    [code, setCode] = useState(""),
    [review, setReview] = useState(""),
    [direct, setDirect] = useState(false),
    [receipt, setReceipt] = useState(null),
    [split, setSplit] = useState(""),
    [clock, setClock] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  const sale = priv && d.sales.find((s) => s.id === found),
    batch = d.approvals.find((a) => a.id === review),
    original = batch && d.sales.find((s) => s.id === batch.sale);
  const total = batch?.lines.reduce(
    (n, x) =>
      n +
      refundAmount(
        original.lines.find((l) => l.ref === x.ref),
        x,
      ),
    0,
  );
  function inspect(c, direct) {
    try {
      const a = inspectApproval(d, c);
      setSplit("");
      setReview(a.id);
      notify("");
      setDirect(direct);
    } catch (e) {
      notify(word(e.message));
    }
  }
  return (
    <div className="stack returnsworkspace">
      <PageIntro
        title={t(
          "A clear return, from approval to refund.",
          "إرجاع واضح من الموافقة إلى رد المبلغ.",
        )}
        description={t(
          "Approve exact quantities, verify codes and confirm the physical return.",
          "اعتمد الكميات المحددة وتحقق من الرموز وأكد استلام البضاعة.",
        )}
      />
      <div className="tabstrip returntabs">
        {(priv
          ? [
              ["issue", "Issue approval", "إصدار موافقة"],
              ["execute", "Execute return", "تنفيذ مرتجع"],
              ["queue", "Approval queue", "سجل الموافقات"],
            ]
          : [["execute", "Execute return", "تنفيذ مرتجع"]]
        ).map(([key, en, ar]) => (
          <button
            className={mode === key ? "active" : ""}
            key={key}
            onClick={() => setMode(key)}
          >
            {t(en, ar)}
            {key === "queue" && <span>{d.approvals.length}</span>}
          </button>
        ))}
      </div>
      {mode === "execute" && (
        <section className="panel codeentry">
          <span className="featureicon">
            <KeyRound size={30} />
          </span>
          <h2>
            {t("Verify return authorization", "التحقق من موافقة الإرجاع")}
          </h2>
          <p>
            {t(
              "Enter the invoice approval code supplied by the owner or manager. You will review the approved items before posting a refund.",
              "أدخل رمز موافقة الفاتورة المقدم من المالك أو المدير. ستراجع البنود المعتمدة قبل تسجيل رد المبلغ.",
            )}
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              inspect(code, false);
            }}
          >
            <Field label={t("Invoice approval code", "رمز موافقة الفاتورة")}>
              <input
                dir="ltr"
                required
                value={code}
                autoComplete="off"
                onChange={(e) => setCode(e.target.value)}
                placeholder={t("Invoice approval code", "رمز موافقة الفاتورة")}
              />
            </Field>
            <button className="primary full">{t("Verify", "تحقق")}</button>
          </form>
          <small>
            {t(
              "Selected-line returns also require a code for every approved line.",
              "إرجاع البنود المحددة يتطلب رمزاً لكل بند معتمد.",
            )}
          </small>
        </section>
      )}
      {priv && mode === "issue" && (
        <div className="returnissue">
          <section className="panel">
            <div className="sectiontitle">
              <div>
                <span className="eyebrow">
                  {t("RETURN AUTHORIZATION", "موافقة إرجاع")}
                </span>
                <h2>
                  {t("Find the original invoice", "البحث عن الفاتورة الأصلية")}
                </h2>
              </div>
              <RotateCcw size={22} />
            </div>
            <form
              className="returnlookup"
              onSubmit={(e) => {
                e.preventDefault();
                find(ref.trim().toUpperCase());
                setQty({});
                if (!d.sales.some((s) => s.id === ref.trim().toUpperCase()))
                  notify(t("Invoice not found", "لم يتم العثور على الفاتورة"));
              }}
            >
              <Field label={t("Invoice reference", "مرجع الفاتورة")}>
                <input
                  dir="ltr"
                  required
                  value={ref}
                  placeholder="EL-001000"
                  onChange={(e) => setRef(e.target.value)}
                />
              </Field>
              <button className="primary">
                {t("Find invoice", "بحث عن الفاتورة")}
              </button>
            </form>
            {sale ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.target);
                  if (
                    await run((s, p) =>
                      issue(
                        s,
                        p,
                        s.sales.find((x) => x.id === sale.id),
                        scope,
                        qty,
                        f.get("reason"),
                        Number(f.get("hours")),
                      ),
                    )
                  ) {
                    find("");
                    setRef("");
                    setMode("queue");
                  }
                }}
              >
                <div className="returninvoice">
                  <b dir="ltr">{sale.id}</b>
                  <small>{date(sale.at)}</small>
                  <span>
                    {d.customers.find((c) => c.id === sale.customer)?.name ||
                      t("Walk-in", "عميل نقدي")}
                  </span>
                </div>
                <Field label={t("Scope", "نطاق الموافقة")}>
                  <select
                    value={scope}
                    onChange={(e) => setScope(e.target.value)}
                  >
                    <option value="full">
                      {t(
                        "Return remaining invoice",
                        "إرجاع المتبقي من الفاتورة",
                      )}
                    </option>
                    <option value="selected">
                      {t("Selected lines", "بنود محددة")}
                    </option>
                  </select>
                </Field>
                <div className="returnlines">
                  <div className="returnlinehead">
                    <b>{t("Item / paid price", "البند / السعر المدفوع")}</b>
                    <b>{t("Remaining", "المتبقي")}</b>
                    <b>{t("Approved quantity", "الكمية المعتمدة")}</b>
                  </div>
                  {sale.lines.map((l) => (
                    <div className="returnline listbutton" key={l.ref}>
                      <div className="productcell">
                        <img
                          src={d.variants.find((v) => v.id === l.v)?.image}
                          alt=""
                        />
                        <div>
                          <b>{txt(l.name)}</b>
                          <small>
                            {txt(l.options)} · {money(l.unit)}
                          </small>
                          <code>{l.ref}</code>
                        </div>
                      </div>
                      <span>{remaining(d, sale, l)}</span>
                      {scope === "selected" ? (
                        <input
                          aria-label={
                            t("Approved quantity", "الكمية المعتمدة") +
                            " " +
                            l.ref
                          }
                          type="number"
                          min="0"
                          max={remaining(d, sale, l)}
                          value={qty[l.ref] || 0}
                          onChange={(e) =>
                            setQty({ ...qty, [l.ref]: e.target.value })
                          }
                        />
                      ) : (
                        <b>{remaining(d, sale, l)}</b>
                      )}
                    </div>
                  ))}
                </div>
                <div className="formgrid">
                  <Field label={t("Reason", "السبب")}>
                    <input required name="reason" />
                  </Field>
                  <Field label={t("Expires in hours", "الصلاحية بالساعات")}>
                    <input
                      type="number"
                      required
                      min="1"
                      max="720"
                      name="hours"
                      defaultValue="24"
                    />
                  </Field>
                </div>
                <div className="approvalfooter">
                  <div>
                    <small>
                      {t("Approved refund", "المبلغ المعتمد للإرجاع")}
                    </small>
                    <strong>
                      {money(
                        sale.lines.reduce(
                          (n, l) =>
                            n +
                            refundAmount(l, {
                              left: remaining(d, sale, l),
                              qty:
                                scope === "full"
                                  ? remaining(d, sale, l)
                                  : Number(qty[l.ref] || 0),
                            }),
                          0,
                        ),
                      )}
                    </strong>
                  </div>
                  <button className="primary">
                    {t("Issue codes", "إصدار الرموز")}
                  </button>
                </div>
              </form>
            ) : (
              <div className="returnplaceholder">
                <RotateCcw size={36} />
                <h3>
                  {t("Start with the receipt reference", "ابدأ بمرجع الإيصال")}
                </h3>
                <p>
                  {t(
                    "The original paid prices and remaining quantities will appear here.",
                    "ستظهر هنا الأسعار المدفوعة الأصلية والكميات المتاحة للإرجاع.",
                  )}
                </p>
              </div>
            )}
          </section>
          <aside className="panel returnguide">
            <h3>{t("How approvals work", "كيفية اعتماد المرتجعات")}</h3>
            <ol>
              <li>
                <b>{t("Find the invoice", "ابحث عن الفاتورة")}</b>
                <p>
                  {t(
                    "Use the reference printed on the receipt.",
                    "استخدم المرجع المطبوع على الإيصال.",
                  )}
                </p>
              </li>
              <li>
                <b>
                  {t(
                    "Choose remaining or selected items",
                    "اختر المتبقي أو بنوداً محددة",
                  )}
                </b>
                <p>
                  {t(
                    "A full remaining return uses one invoice code. Selected lines need the invoice code and individual line codes.",
                    "إرجاع كامل المتبقي يستخدم رمز فاتورة واحداً. البنود المحددة تحتاج رمز الفاتورة ورمز كل بند.",
                  )}
                </p>
              </li>
              <li>
                <b>{t("Receive and refund", "استلم البضاعة وأعد المبلغ")}</b>
                <p>
                  {t(
                    "Verify condition and physical receipt before the refund. Each approval can be used once.",
                    "تحقق من الحالة والاستلام الفعلي قبل رد المبلغ. كل موافقة تستخدم مرة واحدة.",
                  )}
                </p>
              </li>
            </ol>
          </aside>
        </div>
      )}
      {priv && mode === "queue" && (
        <>
          {" "}
          <div className="panel">
            <h2>{t("Approval queue", "سجل الموافقات")}</h2>
            <GridTable
              headers={[
                t("Invoice", "الفاتورة"),
                t("Approval codes", "رموز الموافقة"),
                t("Status", "الحالة"),
                t("Actions", "الإجراءات"),
              ]}
              rows={d.approvals.map((a) => [
                <div>
                  {a.sale}
                  <small>
                    {txt(d.users.find((x) => x.id === a.issuer)?.name)} ·{" "}
                    {a.reason}
                    <span>
                      {t("Issued / expires", "الإصدار / الانتهاء")} {date(a.at)}{" "}
                      / {date(a.expires)}
                    </span>
                    {a.execution && <code>{a.execution}</code>}
                  </small>
                </div>,
                <div>
                  <code>{a.code}</code>
                  <button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          [
                            a.code,
                            ...a.lines.map((l) => l.code).filter(Boolean),
                          ].join("\n"),
                        );
                        notify(t("Codes copied", "تم نسخ الرموز"));
                      } catch {
                        notify(
                          t(
                            "Select the codes to copy manually",
                            "حدد الرموز لنسخها يدوياً",
                          ),
                        );
                      }
                    }}
                  >
                    {t("Copy", "نسخ")}
                  </button>
                  {a.lines.map((l) => (
                    <small key={l.ref} dir="ltr">
                      {l.ref} × {l.qty} {l.code}
                    </small>
                  ))}
                </div>,
                a.status === "issued" && Date.parse(a.expires) <= clock
                  ? word("expired")
                  : a.status === "issued" &&
                      d.returns.filter((r) => r.sale === a.sale).length !==
                        a.revision
                    ? word("stale")
                    : word(a.status),
                a.status === "issued" && (
                  <div className="row">
                    <button onClick={() => inspect(a.code, true)}>
                      {t("Execute", "تنفيذ")}
                    </button>
                    <button
                      onClick={() =>
                        run((s, p) => {
                          check(operational(p), "denied");
                          const b = s.approvals.find((x) => x.id === a.id);
                          check(b.status === "issued", "consumed");
                          b.status = "revoked";
                        })
                      }
                    >
                      {t("Revoke", "إلغاء")}
                    </button>
                  </div>
                ),
              ])}
            />
          </div>
        </>
      )}
      {batch && (
        <Modal
          wide
          title={t("Review approved return", "مراجعة المرتجع المعتمد")}
          close={() => setReview("")}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.target),
                codes = Object.fromEntries(
                  batch.lines.map((l) => [l.ref, f.get(l.ref)]),
                ),
                r = await run((s, p) =>
                  refund(
                    s,
                    p,
                    batch.code,
                    codes,
                    f.get("reason"),
                    f.get("condition"),
                    f.has("received"),
                    [
                      {
                        method: f.get("method"),
                        amount: total - Math.round(Number(split) * 100),
                      },
                      ...(Number(split)
                        ? [
                            {
                              method: f.get("other"),
                              amount: Math.round(Number(split) * 100),
                            },
                          ]
                        : []),
                    ],
                    direct,
                  ),
                );
              if (r) {
                setReceipt(r);
                setReview("");
                setCode("");
              }
            }}
          >
            <div className="documenthead">
              <h2 dir="ltr">{batch.sale}</h2>
              <span className="badge">
                {t("Approved return", "مرتجع معتمد")}
              </span>
            </div>
            {batch.lines.map((x) => (
              <section key={x.ref}>
                <p>
                  {txt(original.lines.find((l) => l.ref === x.ref).name)} ×{" "}
                  {x.qty}
                </p>
                {x.code && !direct && (
                  <Field label={t("Line code", "رمز البند") + " " + x.ref}>
                    <input dir="ltr" name={x.ref} required autoComplete="off" />
                  </Field>
                )}
              </section>
            ))}
            <h2>{money(total)}</h2>
            <Field label={t("Reason", "السبب")}>
              <input name="reason" defaultValue={batch.reason} required />
            </Field>
            <Field label={t("Condition", "حالة البضاعة")}>
              <select name="condition">
                {["saleable", "damaged"].map((v) => (
                  <option key={v} value={v}>
                    {word(v)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("Refund tender", "طريقة رد المبلغ")}>
              <select name="method">
                {tenders.map((m) => (
                  <option key={m} value={m}>
                    {word(m)}
                  </option>
                ))}
              </select>
            </Field>
            <label>
              <input type="checkbox" name="received" required />{" "}
              {t(
                "I have physically received these items",
                "استلمت هذه المنتجات فعلياً",
              )}
            </label>
            <Field
              label={t("Second refund amount · EGP", "مبلغ الرد الثاني · جنيه")}
            >
              <input
                type="number"
                min="0"
                max={total / 100}
                step=".01"
                value={split}
                onChange={(e) => setSplit(e.target.value)}
              />
            </Field>
            {Number(split) > 0 && (
              <Field label={t("Second refund tender", "وسيلة الرد الثانية")}>
                <select name="other">
                  {tenders.map((m) => (
                    <option key={m} value={m}>
                      {word(m)}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <button className="primary full">
              <RotateCcw size={16} />
              {t("Confirm refund", "تأكيد المرتجع")}
            </button>
          </form>
        </Modal>
      )}
      {receipt && (
        <Receipt returned sale={receipt} close={() => setReceipt(null)} />
      )}
    </div>
  );
}
