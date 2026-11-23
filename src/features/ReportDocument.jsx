import { useApp } from "../lib/ui.js";
import { GridTable } from "./UI.jsx";
import { Metric } from "./Controls.jsx";
import FinancialChart from "./FinancialChart.jsx";
import { profitStatement } from "../lib/reportView.js";
export default function ReportDocument({
  r,
  f,
  sections,
  filters,
  group,
  prior,
}) {
  const app = useApp(),
    { t, money, txt, d } = app;
  return (
    <article className="reportprint financialdocument">
      <header className="reportcover">
        <div className="reportbrand">
          <img src="/brand.svg" alt="" />
          <div>
            <b>{t("Elbhery", "البحيري")}</b>
            <span>{t("Retail & wholesale", "التجزئة والجملة")}</span>
          </div>
        </div>
        <span>{t("MANAGEMENT REPORT", "تقرير الإدارة")}</span>
      </header>
      <div className="reporttitle">
        <span>{t("Financial performance", "الأداء المالي")}</span>
        <h1>{t("Sales & profitability report", "تقرير المبيعات والربحية")}</h1>
        <p dir="ltr">
          {f.from} — {f.to}
        </p>
        <small>
          {t(
            "Inclusive Cairo calendar dates · Locally recorded demo transactions",
            "أيام تقويم القاهرة شاملة · معاملات تجريبية مسجلة محلياً",
          )}
        </small>
      </div>
      <div className="reportfilters">
        <b>{t("Report scope", "نطاق التقرير")}</b>
        <p>
          {filters.length
            ? filters.join(" · ")
            : t(
                "All categories, customers, cashiers and sales channels",
                "جميع الفئات والعملاء والكاشيرات وقنوات البيع",
              )}
        </p>
      </div>
      <div className="metrics three">
        <Metric
          label={t("Net revenue", "صافي الإيرادات")}
          value={money(r.revenue)}
        />
        <Metric
          label={t("Gross profit", "مجمل الربح")}
          value={money(r.profit)}
        />
        <Metric
          accent
          label={t("Net operating profit", "صافي ربح التشغيل")}
          value={money(r.net)}
        />
      </div>
      <section className="printsection">
        <div className="sectiontitle">
          <h2>{t("Executive summary", "الملخص التنفيذي")}</h2>
          <span>
            {r.orders} {t("completed orders", "فاتورة مكتملة")}
          </span>
        </div>
        <div className="documentcolumns">
          <div className="profitstatement">
            {profitStatement(r, app).map(([label, v, kind]) => (
              <div className={"ledgerrow " + kind} key={label}>
                <span>{label}</span>
                <b>{v}</b>
              </div>
            ))}
          </div>
          <div className="reporthighlights">
            <div>
              <small>{t("Average order value", "متوسط قيمة الفاتورة")}</small>
              <b>{money(r.aov)}</b>
            </div>
            <div>
              <small>{t("Gross margin", "هامش الربح الإجمالي")}</small>
              <b>{r.margin.toFixed(1)}%</b>
            </div>
            <div>
              <small>
                {t("Units sold / returned", "الوحدات المباعة / المرتجعة")}
              </small>
              <b>
                {r.units} / {r.returned}
              </b>
            </div>
            <div>
              <small>
                {t(
                  "Revenue vs. previous equal period",
                  "الإيراد مقارنة بالفترة السابقة المماثلة",
                )}
              </small>
              <b>
                {prior.revenue
                  ? (
                      ((r.revenue - prior.revenue) / Math.abs(prior.revenue)) *
                      100
                    ).toFixed(1) + "%"
                  : t("No prior-period baseline", "لا يوجد أساس للمقارنة")}
              </b>
            </div>
          </div>
        </div>
      </section>
      <section className="printsection printtrend">
        <h2>
          {group === "month"
            ? t("Monthly performance", "الأداء الشهري")
            : t("Daily performance", "الأداء اليومي")}
        </h2>
        <FinancialChart
          data={r.daily}
          from={f.from}
          to={f.to}
          group={group}
          compact
        />
      </section>
      <section className="printsection">
        <h2>
          {t("Revenue by category and channel", "الإيراد حسب الفئة والقناة")}
        </h2>
        <GridTable
          headers={[
            t("Category / channel", "الفئة / القناة"),
            t("Net revenue", "صافي الإيرادات"),
          ]}
          rows={[
            ...Object.entries(r.categories).map(([id, n]) => [
              txt(d.categories.find((c) => c.slug === id)?.name),
              money(n),
            ]),
            ...Object.entries(r.channels).map(([id, n]) => [
              app.word(id),
              money(n),
            ]),
          ]}
        />
      </section>
      {sections.map((section) => (
        <section className="printsection appendix" key={section.id}>
          <div className="sectiontitle">
            <h2>{section.title}</h2>
            <span>
              {section.rows.length} {t("records", "سجل")}
            </span>
          </div>
          {section.id === "website" && (
            <p>
              {t(
                "Order values include unfulfilled orders. Revenue above includes completed orders only.",
                "تشمل قيم الطلبات الطلبات قيد التنفيذ. تشمل الإيرادات أعلاه الفواتير المكتملة فقط.",
              )}
            </p>
          )}
          {section.id === "shifts" && (
            <p>
              {t(
                "Transaction totals match this report period. Variance covers the full shift.",
                "تطابق مجاميع المعاملات فترة التقرير. يشمل فرق النقد كامل الوردية.",
              )}
            </p>
          )}
          <GridTable headers={section.headers} rows={section.rows} />
        </section>
      ))}
      <footer className="reportnotes">
        <b>{t("Calculation notes", "ملاحظات الحساب")}</b>
        <p>
          {t(
            "Net revenue = completed merchandise sales after discounts − refunds posted in the period. Gross profit = net revenue − net cost of goods. Net operating profit = gross profit − recorded operating expenses.",
            "صافي الإيراد = مبيعات البضاعة المكتملة بعد الخصم − المرتجعات المسجلة خلال الفترة. مجمل الربح = صافي الإيراد − صافي تكلفة البضاعة. صافي ربح التشغيل = مجمل الربح − مصروفات التشغيل المسجلة.",
          )}
        </p>
        <p>
          {t(
            "General expenses are included when no product, category, channel or customer filter is applied. Damage write-offs follow their matched returns. Customer and item data reflect matching-period activity.",
            "تُدرج المصروفات العامة عند عدم تحديد منتج أو فئة أو قناة أو عميل. تتبع مصروفات التلف المرتجعات المطابقة. تعكس بيانات العملاء والبنود نشاط الفترة المحددة.",
          )}
        </p>
      </footer>
    </article>
  );
}
