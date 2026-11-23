import { useId, useState } from "react";
import { Search, ChevronDown, Check, X } from "lucide-react";
import { useApp } from "../lib/ui.js";
export function SearchSelect({ label, value, onChange, options, all }) {
  const { t } = useApp(),
    [open, setOpen] = useState(false),
    [query, setQuery] = useState(""),
    [index, setIndex] = useState(0),
    uid = useId();
  const choices = [
    { value: "", label: all || t("All", "الكل") },
    ...options.map((o) =>
      Array.isArray(o) ? { value: o[0], label: o[1] } : o,
    ),
  ];
  const filtered = choices.filter((o) =>
    o.label.toLowerCase().includes(query.toLowerCase()),
  );
  function choose(o) {
    onChange(o.value);
    setOpen(false);
    setQuery("");
  }
  return (
    <div
      className="searchselect"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <label htmlFor={uid}>{label}</label>
      <div className="selectentry">
        <Search size={15} />
        <input
          id={uid}
          role="combobox"
          autoComplete="off"
          aria-expanded={open}
          aria-controls={uid + "-list"}
          aria-autocomplete="list"
          aria-activedescendant={
            open && filtered[index] ? uid + "-" + index : undefined
          }
          value={
            open ? query : choices.find((o) => o.value === value)?.label || ""
          }
          onClick={() => {
            if (!open) {
              setQuery("");
              setOpen(true);
              setIndex(0);
            }
          }}
          onFocus={() => {
            setQuery("");
            setOpen(true);
            setIndex(0);
          }}
          onChange={(e) => {
            setOpen(true);
            setQuery(e.target.value);
            setIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
              return;
            }
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setIndex(Math.min(index + 1, filtered.length - 1));
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setIndex(Math.max(0, index - 1));
            }
            if (e.key === "Enter" && open && filtered[index]) {
              e.preventDefault();
              choose(filtered[index]);
            }
          }}
        />
        <ChevronDown size={14} />
      </div>
      {open && (
        <div
          id={uid + "-list"}
          role="listbox"
          aria-label={label}
          className="selectresults"
        >
          {filtered.length ? (
            filtered.map((o, i) => (
              <button
                type="button"
                role="option"
                aria-selected={o.value === value}
                id={uid + "-" + i}
                key={o.value}
                className={i === index ? "focused" : ""}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(o)}
              >
                {o.label}
                {o.value === value && <Check size={14} />}
              </button>
            ))
          ) : (
            <p>{t("No matches", "لا توجد نتائج")}</p>
          )}
        </div>
      )}
    </div>
  );
}
export function PageIntro({ title, description, children }) {
  return (
    <div className="pageintro">
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      <div className="row">{children}</div>
    </div>
  );
}
export function StatusBadge({ status }) {
  const { word } = useApp();
  return (
    <span className={"badge status-" + status}>
      <span className="statusdot" />
      {word(status)}
    </span>
  );
}
export function Metric({ label, value, sub, accent = false }) {
  return (
    <div className={"metric " + (accent ? "accent" : "")}>
      <span>{label}</span>
      <strong>{value}</strong>
      {sub && <small>{sub}</small>}
    </div>
  );
}
export function ActiveFilters({ items, clear }) {
  return (
    <div className="filterchips">
      {items.map(([key, label]) => (
        <button key={key} onClick={() => clear(key)}>
          {label}
          <X size={12} />
        </button>
      ))}
    </div>
  );
}
