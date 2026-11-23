import { useState, useDeferredValue } from "react";
import {
  Download,
  Printer,
  Search,
  SlidersHorizontal,
  ArrowUpRight,
  CalendarDays,
} from "lucide-react";
import { useApp } from "../lib/ui.js";
import { report, calendarRange, shiftDate, csv } from "../lib/reports.js";
import { reportView, profitStatement } from "../lib/reportView.js";
import { tenders, expected } from "../lib/domain.js";
import { Modal, GridTable } from "./UI.jsx";
import { SearchSelect, Metric, PageIntro, ActiveFilters } from "./Controls.jsx";
import FinancialChart from "./FinancialChart.jsx";
import ReportDocument from "./ReportDocument.jsx";
import InvoiceDetail from "./InvoiceDetail.jsx";
import { Pager } from "./Operations.jsx";
export default function Reports() {
  const app = useApp(),
    { d, u, t, txt, money, word, date } = app;
  const [filters, setFilters] = useState(() => calendarRange("month")),
    [preset, setPreset] = useState("month"),
    [query, setQuery] = useState(""),
    [group, setGroup] = useState("day"),
    [tab, setTab] = useState("orders"),
    [page, setPage] = useState(0),
    [sort, setSort] = useState({ index: -1, descending: false }),
    [print, setPrint] = useState(false),
    [selected, setSelected] = useState(null),
    [shift, setShift] = useState(null),
    [zeroCustomers, setZeroCustomers] = useState(false);
  const search = useDeferredValue(query),
    f = { ...filters, query: search },
    r = report(d, u, f);
  const days =
      Math.round((Date.parse(f.to) - Date.parse(f.from)) / 86400000) + 1,
    previous = {
      ...f,
      from: shiftDate(f.from, -days),
      to: shiftDate(f.from, -1),
    },
    prior = report(d, u, previous);
  function change(p) {
    setFilters({ ...filters, ...p });
    setPage(0);
  }
  const options = [
    [
      "channel",
      t("Sales channel", "قناة البيع"),
      [
        ["pos", t("Point of sale", "نقطة البيع")],
        ["website", t("Website", "الموقع")],
      ],
    ],
    [
      "category",
      t("Category", "الفئة"),
      d.categories.map((c) => [c.slug, txt(c.name)]),
    ],
    [
      "product",
      t("Product / variant", "المنتج / النسخة"),
      d.variants
        .filter((v) => !f.category || v.category === f.category)
        .map((v) => [v.id, txt(v.name) + " · " + txt(v.options)]),
    ],
    [
      "customer",
      t("Customer", "العميل"),
      [
        ["walk-in", t("Walk-in", "عميل نقدي")],
        ...d.customers.map((c) => [c.id, c.name + " · " + c.phone]),
      ],
    ],
    ["user", t("Cashier", "الكاشير"), d.users.map((p) => [p.id, txt(p.name)])],
    [
      "method",
      t("Payment method", "طريقة الدفع"),
      tenders.map((m) => [m, word(m)]),
    ],
  ];
  const active = options
    .filter(([key]) => f[key])
    .map(([key, label, opts]) => [
      key,
      label + " · " + opts.find(([id]) => id === f[key])?.[1],
    ]);
  if (query) active.push(["query", t("Search", "بحث") + " · " + query]);
  const sections = reportView(d, r, f, app);
  if (zeroCustomers) {
    const section = sections.find((s) => s.id === "customers");
    for (const c of d.customers.filter(
      (c) =>
        (!f.customer || f.customer === c.id) &&
        !(c.id in r.customers) &&
        (!query ||
          (c.name + c.phone).toLowerCase().includes(query.toLowerCase())),
    ))
      section.rows.push([c.name, 0, "—", money(0), 0, 0]);
  }
  const current = sections.find((s) => s.id === tab),
    records = [...current.rows];
  if (sort.index >= 0)
    records.sort(
      (a, b) =>
        String(a[sort.index]).localeCompare(String(b[sort.index]), undefined, {
          numeric: true,
        }) * (sort.descending ? -1 : 1),
    );
  function exportCSV() {
    const url = URL.createObjectURL(
        new Blob([csv(current.headers, records)], {
          type: "text/csv;charset=utf-8",
        }),
      ),
      link = document.createElement("a");
    link.href = url;
    link.download = "Elbhery-" + tab + "-" + f.from + "-" + f.to + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const rows = records.slice(page * 25, page * 25 + 25).map((row) =>
    ["orders", "shifts"].includes(tab)
      ? [
          <button
            className="textbtn"
            onClick={() =>
              tab === "orders"
                ? setSelected(d.sales.find((s) => s.id === row[0]))
                : setShift(d.shifts.find((s) => s.id === row[0]))
            }
          >
            {row[0]} <ArrowUpRight size={13} />
          </button>,
          ...row.slice(1),
        ]
      : row,
  );
  return (
    <div className="stack reportworkspace">
      <PageIntro
        title={t("Understand every pound.", "كل رقم له تفاصيله.")}
        description={t(
          "Explore sales, costs and profitability across your store.",
          "استعرض المبيعات والتكاليف والربحية في متجرك.",
        )}
      >
        <button className="primary" onClick={() => setPrint(true)}>
          <Printer size={17} />
          {t("Export PDF report", "تصدير تقرير PDF")}
        </button>
      </PageIntro>
      <section className="panel reportfilterscreen">
        <div className="periodbar">
          <div className="segmented">
            {[
              ["today", "Today", "اليوم"],
              ["week", "Week", "الأسبوع"],
              ["month", "Month", "الشهر"],
              ["year", "Year", "السنة"],
            ].map(([key, en, ar]) => (
              <button
                className={preset === key ? "active" : ""}
                key={key}
                onClick={() => {
                  setPreset(key);
                  change(calendarRange(key));
                  setGroup(key === "year" ? "month" : "day");
                }}
              >
                {t(en, ar)}
              </button>
            ))}
          </div>
          <div className="daterange">
            <CalendarDays size={17} />
            <label>
              {t("From", "من")}
              <input
                type="date"
                aria-label={t("From", "من")}
                value={f.from}
                max={f.to}
                onChange={(e) => {
                  if (e.target.value && e.target.value <= f.to) {
                    setPreset("custom");
                    change({ from: e.target.value });
                  }
                }}
              />
            </label>
            <span>—</span>
            <label>
              {t("To", "إلى")}
              <input
                type="date"
                aria-label={t("To", "إلى")}
                value={f.to}
                min={f.from}
                onChange={(e) => {
                  if (e.target.value && e.target.value >= f.from) {
                    setPreset("custom");
                    change({ to: e.target.value });
                  }
                }}
              />
            </label>
          </div>
        </div>
        <div className="globalreportsearch">
          <Search size={19} />
          <input
            aria-label={t(
              "Search all report records",
              "بحث في جميع سجلات التقرير",
            )}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            placeholder={t(
              "Search an invoice, customer, product, barcode or expense…",
              "ابحث عن فاتورة أو عميل أو منتج أو باركود أو مصروف…",
            )}
          />
          <SlidersHorizontal size={18} />
        </div>
        <div className="filtergrid">
          {options.map(([key, label, opts]) => (
            <SearchSelect
              key={key}
              label={label}
              options={opts}
              value={f[key] || ""}
              onChange={(value) =>
                change(
                  key === "category"
                    ? { category: value, product: "" }
                    : { [key]: value },
                )
              }
            />
          ))}
        </div>
        {!!active.length && (
          <div className="row between">
            <ActiveFilters
              items={active}
              clear={(key) =>
                key === "query" ? setQuery("") : change({ [key]: "" })
              }
            />
            <button
              className="textbtn"
              onClick={() => {
                setFilters({ from: f.from, to: f.to });
                setQuery("");
                setPage(0);
              }}
            >
              {t("Clear filters", "مسح المرشحات")}
            </button>
          </div>
        )}
      </section>
      <div className="metrics four">
        <Metric
          label={t("Net revenue", "صافي الإيرادات")}
          value={money(r.revenue)}
          sub={t("After merchandise refunds", "بعد مرتجعات البضاعة")}
        />
        <Metric
          label={t("Gross profit", "مجمل الربح")}
          value={money(r.profit)}
          sub={t("Revenue less cost of goods", "الإيراد بعد تكلفة البضاعة")}
        />
        <Metric
          label={t("Operating expenses", "مصروفات التشغيل")}
          value={money(r.expense)}
          sub={t("Recorded within this scope", "المسجلة ضمن هذا النطاق")}
        />
        <Metric
          accent
          label={t("Net operating profit", "صافي ربح التشغيل")}
          value={money(r.net)}
          sub={t("After recorded expenses", "بعد المصروفات المسجلة")}
        />
      </div>
      {(f.category || f.product || f.channel || f.customer) && (
        <p className="scopeNote">
          {t(
            "This is a filtered profitability view. General business expenses have no category, customer or channel allocation. Clear those filters to see total store expenses.",
            "هذا عرض ربحية محدد. مصروفات المتجر العامة غير موزعة على فئات أو عملاء أو قنوات. امسح هذه المرشحات لعرض إجمالي مصروفات المتجر.",
          )}
        </p>
      )}
      <div className="reportanalysis">
        <section className="panel">
          <div className="sectiontitle">
            <div>
              <h2>{t("Revenue & profitability", "الإيرادات والربحية")}</h2>
              <small>
                {f.from} — {f.to}
              </small>
            </div>
            <div className="segmented small">
              <button
                className={group === "day" ? "active" : ""}
                onClick={() => setGroup("day")}
              >
                {t("Days", "أيام")}
              </button>
              <button
                className={group === "month" ? "active" : ""}
                onClick={() => setGroup("month")}
              >
                {t("Months", "أشهر")}
              </button>
            </div>
          </div>
          <FinancialChart data={r.daily} {...f} group={group} />
          <div className="comparisonline">
            <span>
              {t("Revenue vs. previous period", "الإيراد مقابل الفترة السابقة")}{" "}
              <b>
                {prior.revenue
                  ? (
                      ((r.revenue - prior.revenue) / Math.abs(prior.revenue)) *
                      100
                    ).toFixed(1) + "%"
                  : t("No prior-period baseline", "لا يوجد أساس للمقارنة")}
              </b>
            </span>
            <small>
              {previous.from} — {previous.to}
            </small>
          </div>
        </section>
        <section className="panel profitstatement">
          <h2>{t("Profit statement", "قائمة الأرباح")}</h2>
          {profitStatement(r, app).map(([label, v, kind]) => (
            <div className={"ledgerrow " + kind} key={label}>
              <span>{label}</span>
              <b>{v}</b>
            </div>
          ))}
        </section>
      </div>
      <div className="metrics four secondarymetrics">
        <Metric
          label={t("Completed orders", "الفواتير المكتملة")}
          value={r.orders}
        />
        <Metric
          label={t("Average order value", "متوسط الفاتورة")}
          value={money(r.aov)}
        />
        <Metric
          label={t("Units sold / returned", "الوحدات المباعة / المرتجعة")}
          value={r.units + " / " + r.returned}
        />
        <Metric
          label={t(
            "Gross margin / unit return rate",
            "هامش الربح / معدل إرجاع الوحدات",
          )}
          value={r.margin.toFixed(1) + "% / " + r.returnRate.toFixed(1) + "%"}
        />
      </div>
      <div className="reportbreakdowns">
        {[
          [
            t("Revenue by category", "الإيراد حسب الفئة"),
            Object.entries(r.categories).map(([id, n]) => [
              txt(d.categories.find((c) => c.slug === id)?.name),
              n,
              () => change({ category: id }),
            ]),
          ],
          [
            t("Revenue by channel", "الإيراد حسب القناة"),
            Object.entries(r.channels).map(([id, n]) => [
              word(id),
              n,
              () => change({ channel: id }),
            ]),
          ],
          [
            t("Recorded tenders", "المدفوعات المسجلة"),
            Object.entries(r.payments).map(([id, n]) => [
              word(id),
              n,
              () => change({ method: id }),
            ]),
          ],
        ].map(([label, entries]) => (
          <section className="panel" key={label}>
            <h3>{label}</h3>
            {entries.length ? (
              entries
                .sort((a, b) => b[1] - a[1])
                .map(([label, value, fn]) => (
                  <button className="breakdownrow" key={label} onClick={fn}>
                    <span>{label}</span>
                    <b>{money(value)}</b>
                    <i
                      style={{
                        width:
                          Math.max(
                            0,
                            (value / Math.max(1, ...entries.map((e) => e[1]))) *
                              100,
                          ) + "%",
                      }}
                    />
                  </button>
                ))
            ) : (
              <small>{t("No matching activity", "لا توجد حركة مطابقة")}</small>
            )}
          </section>
        ))}
      </div>
      <section className="panel reportdetails">
        <div
          className="tabstrip"
          role="tablist"
          aria-label={t("Report detail", "تفاصيل التقرير")}
        >
          {sections.map((s) => (
            <button
              role="tab"
              aria-selected={tab === s.id}
              key={s.id}
              className={tab === s.id ? "active" : ""}
              onClick={() => {
                setTab(s.id);
                setPage(0);
                setSort({ index: -1, descending: false });
              }}
            >
              {s.title}
              <span>{s.rows.length}</span>
            </button>
          ))}
        </div>
        <div className="sectiontitle">
          <div>
            <h2>{current.title}</h2>
            <small>
              {records.length}{" "}
              {t(
                "matching records · Export includes every matching row",
                "سجل مطابق · يشمل التصدير جميع النتائج",
              )}
            </small>
          </div>
          <button onClick={exportCSV}>
            <Download size={16} /> CSV
          </button>
        </div>
        {tab === "customers" && (
          <label className="checkrow">
            <input
              type="checkbox"
              checked={zeroCustomers}
              onChange={(e) => {
                setZeroCustomers(e.target.checked);
                setPage(0);
              }}
            />
            {t(
              "Include customers without matching activity",
              "تضمين العملاء دون حركة مطابقة",
            )}
          </label>
        )}
        {tab === "shifts" && (
          <p className="scopeNote">
            {t(
              "Transactions match the report period. Open a shift to inspect its full interval.",
              "تطابق المعاملات فترة التقرير. افتح الوردية لعرض كامل مدتها.",
            )}
          </p>
        )}
        {tab === "website" && (
          <p className="scopeNote">
            {t(
              "Order values include pending orders. Only fulfilled orders contribute to revenue.",
              "تشمل قيم الطلبات الطلبات المعلقة. تُحتسب الطلبات المنفذة فقط ضمن الإيراد.",
            )}
          </p>
        )}
        <GridTable
          headers={current.headers.map((h, i) => (
            <button
              className="sortbutton"
              onClick={() =>
                setSort({
                  index: i,
                  descending: sort.index === i ? !sort.descending : false,
                })
              }
            >
              {h} {sort.index === i ? (sort.descending ? "↓" : "↑") : "↕"}
            </button>
          ))}
          rows={rows}
        />
        <Pager {...{ page, setPage }} count={records.length} />
      </section>
      {selected && (
        <InvoiceDetail sale={selected} close={() => setSelected(null)} />
      )}
      {shift && (
        <Modal
          wide
          title={t("Full shift details", "تفاصيل الوردية بالكامل")}
          close={() => setShift(null)}
        >
          <h2>{txt(d.users.find((p) => p.id === shift.user)?.name)}</h2>
          <p>
            {date(shift.start)} —{" "}
            {shift.end ? date(shift.end) : t("Open", "مفتوحة")}
          </p>
          <div className="metrics three">
            <Metric
              label={t("Opening float", "رصيد الافتتاح")}
              value={money(shift.opening)}
            />
            <Metric
              label={t("Expected cash", "النقد المتوقع")}
              value={money(expected(d, shift))}
            />
            <Metric
              label={t("Counted cash", "النقد الفعلي")}
              value={shift.counted == null ? "—" : money(shift.counted)}
            />
          </div>
          <GridTable
            headers={[t("Invoice", "الفاتورة"), t("Amount", "المبلغ")]}
            rows={d.sales
              .filter((s) => s.shift === shift.id)
              .map((s) => [s.id, money(s.total)])}
          />
        </Modal>
      )}
      {print && (
        <Modal
          wide
          title={t(
            "Financial report · PDF preview",
            "التقرير المالي · معاينة PDF",
          )}
          close={() => setPrint(false)}
        >
          <div className="printactions">
            <span>
              {t(
                "Complete report with all matching records. Choose Save as PDF in the print dialog.",
                "التقرير الكامل بكل السجلات المطابقة. اختر حفظ بصيغة PDF من نافذة الطباعة.",
              )}
            </span>
            <button className="primary" onClick={() => window.print()}>
              <Printer size={16} />
              {t("Save as PDF / print", "حفظ PDF / طباعة")}
            </button>
          </div>
          <ReportDocument
            r={r}
            f={f}
            sections={sections}
            filters={active.map((x) => x[1])}
            group={group}
            prior={prior}
          />
        </Modal>
      )}
    </div>
  );
}
