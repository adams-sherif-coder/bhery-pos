import { useState } from "react";
import { useApp } from "../lib/ui.js";
import { groupTimeline } from "../lib/reports.js";
import { Empty } from "./UI.jsx";
export default function FinancialChart({
  data,
  from,
  to,
  group = "day",
  compact = false,
}) {
  const { t, money } = useApp(),
    [active, setActive] = useState(null),
    rows = groupTimeline(data, from, to, group);
  const series = [
    ["revenue", t("Net revenue", "صافي الإيرادات")],
    ["profit", t("Gross profit", "مجمل الربح")],
    ["net", t("Operating profit", "ربح التشغيل")],
  ];
  if (!Object.keys(data).length)
    return (
      <Empty>
        {t(
          "No activity in this period. Choose another date range.",
          "لا توجد حركة خلال هذه الفترة. اختر فترة أخرى.",
        )}
      </Empty>
    );
  const maximum = Math.max(
      100,
      ...rows.flatMap((r) => series.map(([key]) => r[key])),
    ),
    minimum = Math.min(
      0,
      ...rows.flatMap((r) => series.map(([key]) => r[key])),
    ),
    width = 860,
    height = compact ? 170 : 230;
  const x = (i) => 65 + (i * (width - 95)) / Math.max(1, rows.length - 1),
    y = (n) =>
      height - 35 - ((n - minimum) / (maximum - minimum)) * (height - 60);
  const focus = active === null ? null : rows[active];
  const tickEvery = Math.max(1, Math.ceil(rows.length / 8));
  return (
    <div className="financialchart">
      <div className="chartlegend">
        {series.map(([key, label]) => (
          <span key={key}>
            <i className={"linekey " + key} />
            {label}
          </span>
        ))}
      </div>
      <svg
        dir="ltr"
        viewBox={"0 0 " + width + " " + height}
        role="img"
        aria-label={t(
          "Revenue and profit across the selected period",
          "الإيرادات والأرباح خلال الفترة المحددة",
        )}
      >
        {[0, 1, 2, 3, 4].map((i) => {
          const n = minimum + ((maximum - minimum) * i) / 4;
          return (
            <g key={i}>
              <path d={"M65 " + y(n) + " H840"} className="chartgrid" />
              <text x="53" y={y(n) + 4} textAnchor="end">
                {new Intl.NumberFormat("en", { notation: "compact" }).format(
                  n / 100,
                )}
              </text>
            </g>
          );
        })}
        {series.map(([key]) => (
          <path
            key={key}
            className={"chartline " + key}
            d={rows
              .map((r, i) => (i ? "L" : "M") + x(i) + " " + y(r[key]))
              .join(" ")}
          />
        ))}
        {rows.map((r, i) => (
          <g key={r.key}>
            {(i === rows.length - 1 ||
              (i % tickEvery === 0 &&
                i < rows.length - 1 - tickEvery * 0.65)) && (
              <text x={x(i)} y={height - 7} textAnchor="middle">
                {group === "month" ? r.key : r.key.slice(5)}
              </text>
            )}
            <circle
              cx={x(i)}
              cy={y(r.revenue)}
              r={rows.length < 35 ? 3 : 1.6}
              className="chartpoint"
            />
            <rect
              x={x(i) - Math.max(2, (width - 95) / rows.length / 2)}
              y="10"
              width={Math.max(4, (width - 95) / rows.length)}
              height={height - 35}
              fill="transparent"
              tabIndex={rows.length <= 90 ? 0 : -1}
              onFocus={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
              aria-label={
                r.key +
                " " +
                series.map(([k, l]) => l + " " + money(r[k])).join(", ")
              }
            >
              <title>{r.key + " · " + money(r.revenue)}</title>
            </rect>
          </g>
        ))}
        {focus && (
          <path
            d={"M" + x(active) + " 12 V" + (height - 33)}
            className="chartcross"
          />
        )}
      </svg>
      <div className="chartreadout">
        {focus ? (
          <>
            <b>{focus.key}</b>
            {series.map(([k, l]) => (
              <span key={k}>
                {l} <b>{money(focus[k])}</b>
              </span>
            ))}
          </>
        ) : (
          <span>
            {t(
              "Amounts in EGP · Cairo calendar dates",
              "القيم بالجنيه المصري · أيام تقويم القاهرة",
            )}
          </span>
        )}
      </div>
    </div>
  );
}
