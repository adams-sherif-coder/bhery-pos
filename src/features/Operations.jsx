import { useState } from "react";
import { useApp, cents } from "../lib/ui.js";
import {
  id,
  day,
  now,
  openShift,
  expected,
  check,
  tenders,
  customer,
  operational,
} from "../lib/domain.js";
import { seed } from "../data/seed.js";
import { Modal, Field, GridTable } from "./UI.jsx";
import { Recent } from "./Dashboard.jsx";
import { Metric, PageIntro } from "./Controls.jsx";
export function Invoices() {
  const { d, u, t, txt } = useApp(),
    [q, search] = useState(""),
    [page, setPage] = useState(0),
    [history, setHistory] = useState(false);
  const rows = d.sales.filter(
    (s) =>
      ((history && u.role === "owner") || day(s.at) === day()) &&
      (u.role !== "employee" || s.user === u.id) &&
      [
        s.id,
        d.customers.find((c) => c.id === s.customer)?.name,
        ...s.lines.flatMap((l) => l.name),
        txt(d.users.find((p) => p.id === s.user)?.name),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <div className="stack">
      <PageIntro
        title={t("Every sale, in detail.", "كل فاتورة بتفاصيلها.")}
        description={t(
          "Find a receipt, inspect purchased items and review recorded payments.",
          "ابحث عن إيصال واستعرض المنتجات والمدفوعات المسجلة.",
        )}
      />
      <div className="metrics three">
        <Metric
          label={t("Matching invoices", "الفواتير المطابقة")}
          value={rows.length}
        />
        <Metric
          label={t("Units sold", "الوحدات المباعة")}
          value={rows.reduce(
            (n, s) => n + s.lines.reduce((a, l) => a + l.qty, 0),
            0,
          )}
        />
        <Metric
          label={t("Website / POS orders", "طلبات الموقع / نقطة البيع")}
          value={
            rows.filter((s) => s.channel === "website").length +
            " / " +
            rows.filter((s) => s.channel === "pos").length
          }
        />
      </div>
      <div className="panel toolbar">
        <input
          placeholder={t(
            "Search invoice, product or customer",
            "ابحث عن فاتورة أو منتج أو عميل",
          )}
          value={q}
          onChange={(e) => {
            search(e.target.value);
            setPage(0);
          }}
        />
        {u.role === "owner" && (
          <label>
            <input
              type="checkbox"
              checked={history}
              onChange={(e) => {
                setHistory(e.target.checked);
                setPage(0);
              }}
            />{" "}
            {t("Include history", "تضمين السجل التاريخي")}
          </label>
        )}
      </div>
      <Recent
        all
        rows={rows.slice(page * 25, page * 25 + 25)}
        title={t("Invoices", "الفواتير")}
      />
      <Pager {...{ page, setPage, count: rows.length }} />
    </div>
  );
}
export function Pager({ page, setPage, count }) {
  const { t } = useApp();
  return (
    <div className="pager">
      <button disabled={!page} onClick={() => setPage(page - 1)}>
        {t("Previous", "السابق")}
      </button>
      <span>
        {page + 1} / {Math.max(1, Math.ceil(count / 25))}
      </span>
      <button
        disabled={(page + 1) * 25 >= count}
        onClick={() => setPage(page + 1)}
      >
        {t("Next", "التالي")}
      </button>
    </div>
  );
}
export function Customers() {
  const { d, t, run } = useApp(),
    [q, search] = useState(""),
    [show, modal] = useState(false);
  return (
    <div className="panel">
      <div className="toolbar">
        <input
          placeholder={t("Name or phone", "الاسم أو الهاتف")}
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <button className="primary" onClick={() => modal(true)}>
          {t("Add customer", "إضافة عميل")}
        </button>
      </div>
      <GridTable
        headers={[
          t("Name", "الاسم"),
          t("Phone", "الهاتف"),
          t("Business", "النشاط التجاري"),
        ]}
        rows={d.customers
          .filter((c) => (c.name + c.phone).includes(q))
          .map((c) => [c.name, <code>{c.phone}</code>, c.business || "—"])}
      />
      {show && (
        <Modal
          title={t("Add customer", "إضافة عميل")}
          close={() => modal(false)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.target);
              if (
                await run((s, p) => {
                  check(operational(p), "denied");
                  return customer(
                    s,
                    f.get("name"),
                    f.get("phone"),
                    f.get("business"),
                  );
                })
              )
                modal(false);
            }}
          >
            {[
              ["name", "Name", "الاسم"],
              ["phone", "Phone", "الهاتف"],
              ["business", "Business", "النشاط التجاري"],
            ].map(([n, en, ar]) => (
              <Field key={n} label={t(en, ar)}>
                <input
                  required={n !== "business"}
                  name={n}
                  dir={n === "phone" ? "ltr" : undefined}
                />
              </Field>
            ))}
            <button className="primary">{t("Save", "حفظ")}</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
export function Shifts() {
  const { d, u, t, txt, run, money, date } = useApp(),
    s = openShift(d, u),
    [page, setPage] = useState(0);
  const visible = u.role === "employee" ? [] : d.shifts;
  return (
    <div className="stack">
      <div className="panel">
        <h2>
          {s
            ? t("Close own shift", "إغلاق ورديتي")
            : t("Open own shift", "فتح ورديتي")}
        </h2>
        {s && (
          <p>
            {date(s.start)} ·{" "}
            {t("Expected drawer cash", "النقد المتوقع بالدرج")}{" "}
            {money(expected(d, s))}
          </p>
        )}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const input = new FormData(e.target).get("amount"),
              amount = cents(input);
            await run((d, p) => {
              check(Number.isSafeInteger(amount) && amount >= 0, "invalid");
              const shift = openShift(d, p);
              if (s) {
                check(shift?.id === s.id, "invalid");
                check(
                  !d.drafts.some((x) => x.user === p.id && x.lines.length),
                  "drafts",
                );
                shift.end = now();
                shift.counted = input === "" ? null : amount;
                shift.variance =
                  input === "" ? null : amount - expected(d, shift);
              } else {
                check(!shift, "invalid");
                d.shifts.unshift({
                  id: id("S"),
                  user: p.id,
                  start: now(),
                  opening: amount,
                });
              }
            });
          }}
        >
          <Field
            label={
              s
                ? t("Counted cash · EGP", "النقد الفعلي · جنيه")
                : t("Opening float · EGP", "رصيد الافتتاح · جنيه")
            }
          >
            <input
              type="number"
              name="amount"
              required={!s}
              step=".01"
              min="0"
            />
          </Field>
          <button className="primary">
            {s
              ? t("Close shift", "إغلاق الوردية")
              : t("Open shift", "فتح الوردية")}
          </button>
        </form>
      </div>
      {u.role === "owner" && s && (
        <div className="panel">
          <h2>{t("Cash movement", "حركة نقدية")}</h2>
          <form
            className="toolbar"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.target);
              await run((d, p) => {
                check(p.role === "owner" && openShift(d, p), "denied");
                const amount = cents(f.get("amount"));
                check(Number.isSafeInteger(amount) && amount !== 0, "invalid");
                d.cash.unshift({
                  id: id("CASH"),
                  shift: openShift(d, p).id,
                  user: p.id,
                  at: now(),
                  amount,
                  reason: f.get("reason"),
                });
              });
            }}
          >
            <input
              type="number"
              step=".01"
              name="amount"
              required
              placeholder={t("Signed amount", "مبلغ موجب أو سالب")}
            />
            <input name="reason" required placeholder={t("Reason", "السبب")} />
            <button>{t("Record", "تسجيل")}</button>
          </form>
        </div>
      )}
      {operational(u) && (
        <div className="panel">
          <h2>{t("Shift status", "حالة الورديات")}</h2>
          <GridTable
            headers={[
              t("Staff", "الموظف"),
              t("Start", "البداية"),
              t("End", "النهاية"),
              ...(u.role === "owner"
                ? [t("Expected cash", "النقد المتوقع"), t("Variance", "الفرق")]
                : []),
            ]}
            rows={visible
              .slice(page * 25, page * 25 + 25)
              .map((s) => [
                txt(d.users.find((u) => u.id === s.user).name),
                date(s.start),
                s.end ? date(s.end) : t("Open", "مفتوحة"),
                ...(u.role === "owner"
                  ? [
                      money(expected(d, s)),
                      s.variance == null ? "—" : money(s.variance),
                    ]
                  : []),
              ])}
          />
          <Pager page={page} setPage={setPage} count={visible.length} />
        </div>
      )}
    </div>
  );
}
export function Expenses() {
  const { d, u, t, run, money, word, date, notify } = useApp(),
    [correct, setCorrect] = useState(""),
    [from, setFrom] = useState("");
  return (
    <div className="stack">
      <div className="panel">
        <h2>{t("Record expense", "تسجيل مصروف")}</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.target,
              f = new FormData(form),
              file = f.get("file");
            let attachment = null;
            if (file.size)
              attachment = await new Promise((resolve) => {
                const r = new FileReader();
                r.onload = () => resolve(r.result);
                r.readAsDataURL(file);
              });
            const result = await run((s, p) => {
              const amount = cents(f.get("amount")),
                at = f.get("date")
                  ? new Date(f.get("date")).toISOString()
                  : now(),
                shift = s.shifts.find(
                  (x) =>
                    x.user === p.id && x.start <= at && (!x.end || at <= x.end),
                );
              check(at <= now(), "invalid");
              check(Number.isSafeInteger(amount) && amount > 0, "invalid");
              const drawer = f.has("drawer");
              check(!drawer || (shift && f.get("method") === "cash"), "shift");
              const exp = {
                id: id("EXP"),
                user: p.id,
                shift: shift?.id,
                at,
                category: f.get("category"),
                description: f.get("desc"),
                method: f.get("method"),
                amount,
                drawer,
                attachment,
              };
              s.expenses.unshift(exp);
              if (shift?.counted != null)
                shift.variance = shift.counted - expected(s, shift);
              return exp.id;
            });
            if (result) {
              notify(
                t("Expense recorded", "تم تسجيل المصروف") + " · " + result,
              );
              form.reset();
            }
          }}
        >
          <div className="formgrid">
            {[
              ["amount", "Amount · EGP", "المبلغ · جنيه", "number"],
              ["category", "Category", "الفئة", "text"],
              ["desc", "Description", "الوصف", "text"],
              [
                "date",
                "Event time (device local)",
                "التوقيت المحلي للجهاز",
                "datetime-local",
              ],
            ].map(([n, en, ar, type]) => (
              <Field key={n} label={t(en, ar)}>
                <input
                  name={n}
                  type={type}
                  required={n !== "date"}
                  step={type === "number" ? ".01" : undefined}
                />
              </Field>
            ))}
            <Field label={t("Method", "الطريقة")}>
              <select name="method">
                {tenders.map((m) => (
                  <option key={m} value={m}>
                    {word(m)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("Attachment", "مرفق")}>
              <input type="file" name="file" />
            </Field>
          </div>
          <label>
            <input type="checkbox" name="drawer" />{" "}
            {t("Paid from cash drawer", "مدفوع من الدرج النقدي")}
          </label>
          <button className="primary full">
            {t("Record expense", "تسجيل المصروف")}
          </button>
        </form>
      </div>
      {u.role === "owner" && (
        <div className="panel">
          <div className="sectiontitle">
            <h2>{t("Expense history", "سجل المصروفات")}</h2>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <GridTable
            headers={[
              t("Date", "التاريخ"),
              t("Category", "الفئة"),
              t("Description", "الوصف"),
              t("Amount", "المبلغ"),
              t("Correction", "تصحيح"),
            ]}
            rows={d.expenses
              .filter((x) => !from || day(x.at) === from)
              .map((x) => [
                date(x.at),
                word(x.category),
                <div>
                  {x.description}
                  {x.attachment && (
                    <a href={x.attachment} download={x.id}>
                      {t("Download attachment", "تنزيل المرفق")}
                    </a>
                  )}
                  {x.audit?.map((a, i) => (
                    <small key={i}>
                      {date(a.at)} · {money(a.old)} → {money(a.amount)} ·{" "}
                      {a.reason}
                    </small>
                  ))}
                </div>,
                money(x.amount),
                x.category !== "damage" && (
                  <button onClick={() => setCorrect(x.id)}>
                    {t("Correct", "تصحيح")}
                  </button>
                ),
              ])}
          />
        </div>
      )}
      {correct && (
        <Modal
          title={t("Audited correction", "تصحيح موثق")}
          close={() => setCorrect("")}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.target);
              if (
                await run((s, p) => {
                  check(p.role === "owner", "denied");
                  const x = s.expenses.find((x) => x.id === correct),
                    amount = cents(f.get("amount"));
                  check(Number.isSafeInteger(amount) && amount >= 0, "invalid");
                  x.audit ||= [];
                  x.audit.push({
                    user: p.id,
                    at: now(),
                    old: x.amount,
                    amount,
                    reason: f.get("reason"),
                  });
                  x.amount = amount;
                  const shift = s.shifts.find((entry) => entry.id === x.shift);
                  if (shift?.counted != null)
                    shift.variance = shift.counted - expected(s, shift);
                })
              )
                setCorrect("");
            }}
          >
            <Field label={t("Corrected amount", "المبلغ المصحح")}>
              <input required type="number" step=".01" name="amount" />
            </Field>
            <Field label={t("Reason", "السبب")}>
              <input required name="reason" />
            </Field>
            <button>{t("Save", "حفظ")}</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
export function Staff() {
  const { d, u, t, txt, word, run } = useApp(),
    [edit, setEdit] = useState(""),
    person = d.users.find((x) => x.id === edit);
  return (
    <div className="panel">
      <div className="sectiontitle">
        <h2>{t("Staff profiles", "ملفات الموظفين")}</h2>
        <button onClick={() => setEdit("new")}>
          {t("Add staff", "إضافة موظف")}
        </button>
      </div>
      <GridTable
        headers={[
          t("Name", "الاسم"),
          t("Role", "الدور"),
          t("Selling categories", "فئات البيع"),
          t("Actions", "الإجراءات"),
        ]}
        rows={d.users.map((p) => [
          txt(p.name),
          word(p.role),
          p.categories === "all"
            ? t("All categories", "كل الفئات")
            : p.categories
                .map((k) => txt(d.categories.find((c) => c.slug === k)?.name))
                .join(" · "),
          (u.role === "owner" || p.role === "employee") && (
            <button onClick={() => setEdit(p.id)}>{t("Edit", "تعديل")}</button>
          ),
        ])}
      />
      {edit && (
        <Modal
          title={t("Staff profile", "ملف الموظف")}
          close={() => setEdit("")}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.target);
              if (
                await run((s, p) => {
                  check(operational(p), "denied");
                  const old = s.users.find((x) => x.id === edit);
                  check(
                    p.role === "owner" || !old || old.role === "employee",
                    "denied",
                  );
                  const role =
                    old?.role === "owner"
                      ? "owner"
                      : p.role === "owner"
                        ? f.get("role")
                        : "employee";
                  const categories =
                    role === "owner"
                      ? "all"
                      : p.role !== "owner"
                        ? old?.categories || []
                        : f.has("all")
                          ? "all"
                          : f.getAll("cat");
                  check(
                    p.role !== "owner" ||
                      categories === "all" ||
                      categories.length,
                    "invalid",
                  );
                  const data = {
                    id: old?.id || id("STAFF"),
                    name: [f.get("en"), f.get("ar")],
                    role,
                    categories,
                  };
                  s.audit ||= [];
                  s.audit.unshift({
                    id: data.id,
                    user: p.id,
                    at: now(),
                    kind: "profile",
                    detail:
                      data.name.join(" · ") +
                      " / " +
                      role +
                      " / " +
                      (categories === "all"
                        ? t("All categories", "كل الفئات")
                        : categories
                            .map((c) =>
                              txt(s.categories.find((x) => x.slug === c)?.name),
                            )
                            .join(", ")),
                  });
                  if (old) Object.assign(old, data);
                  else s.users.push(data);
                })
              )
                setEdit("");
            }}
          >
            {["en", "ar"].map((n, i) => (
              <Field
                key={n}
                label={
                  i
                    ? t("Arabic name", "الاسم العربي")
                    : t("English name", "الاسم الإنجليزي")
                }
              >
                <input name={n} required defaultValue={person?.name[i]} />
              </Field>
            ))}
            {u.role === "owner" && person?.role !== "owner" && (
              <>
                <Field label={t("Role", "الدور")}>
                  <select name="role" defaultValue={person?.role || "employee"}>
                    {["employee", "manager"].map((r) => (
                      <option key={r} value={r}>
                        {word(r)}
                      </option>
                    ))}
                  </select>
                </Field>
                <h3>
                  {t(
                    "Categories this user can sell",
                    "الفئات التي يمكن للموظف بيعها",
                  )}
                </h3>
                <label>
                  <input
                    type="checkbox"
                    name="all"
                    defaultChecked={person?.categories === "all"}
                  />{" "}
                  {t("All categories", "كل الفئات")}
                </label>
                {d.categories.map((c) => (
                  <label className="checkrow" key={c.slug}>
                    <input
                      type="checkbox"
                      name="cat"
                      value={c.slug}
                      defaultChecked={
                        Array.isArray(person?.categories) &&
                        person.categories.includes(c.slug)
                      }
                    />{" "}
                    {txt(c.name)}
                  </label>
                ))}
              </>
            )}
            <button className="primary full">{t("Save", "حفظ")}</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
export function Settings() {
  const { d, t, run, notify } = useApp(),
    [reset, confirm] = useState(false);
  return (
    <div className="panel">
      <h2>{t("Receipt settings", "إعدادات الإيصال")}</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.target);
          if (
            await run((s, p) => {
              check(p.role === "owner", "denied");
              s.settings = {
                contact: f.get("contact"),
                policy: [f.get("en"), f.get("ar")],
              };
            })
          )
            notify(t("Settings saved", "تم حفظ الإعدادات"));
        }}
      >
        {[
          ["contact", "Store contact", "هاتف المتجر", d.settings.contact],
          [
            "en",
            "English return policy",
            "سياسة الإرجاع بالإنجليزية",
            d.settings.policy[0],
          ],
          [
            "ar",
            "Arabic return policy",
            "سياسة الإرجاع بالعربية",
            d.settings.policy[1],
          ],
        ].map(([n, en, ar, val]) => (
          <Field key={n} label={t(en, ar)}>
            <input name={n} required defaultValue={val} />
          </Field>
        ))}
        <button className="primary">
          {t("Save settings", "حفظ الإعدادات")}
        </button>
      </form>
      <hr />
      <button onClick={() => confirm(true)}>
        {t("Reset demo data", "إعادة ضبط بيانات التجربة")}
      </button>
      {reset && (
        <Modal
          title={t(
            "Replace local records with the initial demo?",
            "استبدال السجلات المحلية ببيانات التجربة الأولية؟",
          )}
          close={() => confirm(false)}
        >
          <button
            onClick={async () => {
              if (
                await run((s, p) => {
                  check(p.role === "owner", "denied");
                  Object.assign(s, seed());
                })
              )
                confirm(false);
            }}
          >
            {t("Confirm reset", "تأكيد إعادة الضبط")}
          </button>
        </Modal>
      )}
    </div>
  );
}
