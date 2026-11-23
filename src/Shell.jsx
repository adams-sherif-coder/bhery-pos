import { useState, useEffect, useMemo } from "react";
import { Provider, useSelector } from "react-redux";
import {
  BrowserRouter,
  NavLink,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router";
import {
  LayoutDashboard,
  ScanLine,
  Boxes,
  PackageOpen,
  UsersRound,
  ShoppingBag,
  ReceiptText,
  RotateCcw,
  Wallet,
  Clock3,
  ChartNoAxesCombined,
  Settings2,
  ContactRound,
  Menu,
  Languages,
  ChevronDown,
  Store,
  PanelLeft,
  MapPin,
  UserRound,
  Check,
  ShieldCheck,
} from "lucide-react";
import { Context, words, language } from "./lib/ui.js";
import { store, load, commit } from "./lib/storage.js";
import { openShift } from "./lib/domain.js";
import Dashboard from "./features/Dashboard.jsx";
import Pos from "./features/Pos.jsx";
import Catalog from "./features/Catalog.jsx";
import Returns from "./features/Returns.jsx";
import Reports from "./features/Reports.jsx";
import Audit from "./features/Audit.jsx";
import Orders from "./features/Orders.jsx";
import {
  Invoices,
  Customers,
  Shifts,
  Expenses,
  Staff,
  Settings,
} from "./features/Operations.jsx";
const pages = [
  ["dashboard", "Overview", "نظرة عامة", LayoutDashboard, "ops", 0],
  ["pos", "Point of sale", "نقطة البيع", ScanLine, "all", 0],
  ["invoices", "Invoices", "الفواتير", ReceiptText, "all", 0],
  ["returns", "Returns", "المرتجعات", RotateCcw, "all", 0],
  ["catalog", "Product catalog", "المنتجات", Boxes, "ops", 1],
  ["stock", "Inventory", "المخزون", PackageOpen, "ops", 1],
  ["customers", "Customers", "العملاء", UsersRound, "ops", 1],
  ["orders", "Website orders", "طلبات الموقع", ShoppingBag, "ops", 1],
  ["shifts", "Shifts", "الورديات", Clock3, "all", 2],
  ["expenses", "Expenses", "المصروفات", Wallet, "all", 2],
  ["reports", "Reports", "التقارير", ChartNoAxesCombined, "owner", 2],
  ["staff", "Staff", "الموظفون", ContactRound, "ops", 2],
  ["settings", "Settings", "الإعدادات", Settings2, "owner", 2],
  ["audit", "Audit log", "سجل المراجعة", ShieldCheck, "owner", 2],
];
const screens = {
  dashboard: Dashboard,
  pos: Pos,
  invoices: Invoices,
  returns: Returns,
  catalog: Catalog,
  stock: Catalog,
  customers: Customers,
  orders: Orders,
  shifts: Shifts,
  expenses: Expenses,
  reports: Reports,
  staff: Staff,
  settings: Settings,
  audit: Audit,
};
const allowed = (level, u) =>
  level === "all" ||
  (level === "ops" && u.role !== "employee") ||
  u.role === "owner";
function Shell() {
  const d = useSelector((s) => s.data),
    [lang, setLang] = useState(
      localStorage.getItem("elbhery.pos.lang") || "ar",
    ),
    [uid, setUid] = useState(
      localStorage.getItem("elbhery.pos.profile") || "owner",
    ),
    [profile, setProfile] = useState(false),
    [nav, setNav] = useState(false),
    [message, notify] = useState(""),
    [err, setErr] = useState(false);
  const location = useLocation(),
    navigate = useNavigate(),
    en = lang === "en",
    { txt, t, word, money, date } = useMemo(() => language(lang), [lang]);
  useEffect(() => {
    load().catch(() => setErr(true));
  }, []);
  useEffect(() => {
    document.documentElement.dir = en ? "ltr" : "rtl";
    document.documentElement.lang = lang;
    localStorage.setItem("elbhery.pos.lang", lang);
  }, [en, lang]);
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => notify(""), 6000);
      return () => clearTimeout(timer);
    }
  }, [message]);
  const u = d?.users.find((u) => u.id === uid) || d?.users[0];
  async function run(fn) {
    try {
      return (
        (await commit((s) =>
          fn(
            s,
            s.users.find((p) => p.id === u.id),
          ),
        )) ?? true
      );
    } catch (e) {
      notify(txt(words[e.message] || words.storage));
      return false;
    }
  }
  if (!d)
    return (
      <div className="loading">
        <img src="/brand.svg" />
        {err
          ? t("Unable to open demo storage", "تعذر فتح قاعدة بيانات التجربة")
          : t("Opening workspace…", "جارٍ فتح مساحة العمل…")}
        {err && (
          <button onClick={() => window.location.reload()}>
            {t("Retry", "إعادة المحاولة")}
          </button>
        )}
      </div>
    );

  const slug = location.pathname.slice(1),
    page = pages.find((p) => p[0] === slug),
    home = u.role === "employee" ? "/pos" : "/dashboard";
  function switchUser(p) {
    setUid(p.id);
    localStorage.setItem("elbhery.pos.profile", p.id);
    setProfile(false);
    notify("");
    setNav(false);
    navigate(p.role === "employee" ? "/pos" : "/dashboard");
  }
  return (
    <Context.Provider
      value={{ d, u, t, txt, word, money, date, lang, run, notify, message }}
    >
      <div className="app">
        <aside className={nav ? "sidebar open" : "sidebar"}>
          <div className="brand">
            <img src="/brand.svg" />
            <div>
              <b>{t("Elbhery", "البحيري")}</b>
              <small>ELBHERY RETAIL</small>
            </div>
          </div>
          <div className="sidebody">
            {[
              ["Workspace", "مساحة العمل"],
              ["Store management", "إدارة المتجر"],
              ["Administration", "الإدارة"],
            ].map((group, i) => (
              <section key={i}>
                <h4>{txt(group)}</h4>
                {pages
                  .filter((p) => p[5] === i && allowed(p[4], u))
                  .map(([path, en, ar, Icon]) => (
                    <NavLink
                      key={path}
                      to={"/" + path}
                      onClick={() => setNav(false)}
                    >
                      <Icon size={18} />
                      {t(en, ar)}
                    </NavLink>
                  ))}
              </section>
            ))}
          </div>
          <div className="branch">
            <Store size={19} />
            <span>
              <b>{t("Main branch", "الفرع الرئيسي")}</b>
              <small>{t("Alexandria, Egypt", "الإسكندرية، مصر")}</small>
            </span>
          </div>
        </aside>
        {nav && <button className="scrim" onClick={() => setNav(false)} />}
        <main>
          <header className="topbar">
            <div className="breadcrumb">
              <button className="mobilemenu" onClick={() => setNav(true)}>
                <Menu size={20} />
              </button>
              <PanelLeft size={17} />
              <span>{t("Workspace", "مساحة العمل")}</span>
              <span>/</span>
              <b>{page ? t(page[1], page[2]) : "—"}</b>
            </div>
            <div className="row">
              <button
                className="language"
                onClick={() => setLang(en ? "ar" : "en")}
              >
                <Languages size={16} />
                {en ? "العربية" : "English"}
              </button>
              <span className="divider" />
              <button className="profile" onClick={() => setProfile(!profile)}>
                <i>{txt(u.name).slice(0, 1)}</i>
                <span>
                  <b>{txt(u.name)}</b>
                  <small>
                    {word(u.role)} · {t("Demo profile", "حساب تجريبي")}
                  </small>
                </span>
                <ChevronDown size={13} />
              </button>
            </div>
          </header>
          {profile && (
            <>
              <button
                className="profileback"
                onClick={() => setProfile(false)}
                aria-label="Close"
              />
              <div className="profiles">
                <h3>
                  <UserRound size={16} />
                  {t("Demo role / person", "تبديل حساب التجربة")}
                </h3>
                {d.users.map((p) => (
                  <button key={p.id} onClick={() => switchUser(p)}>
                    {txt(p.name)} · {word(p.role)}{" "}
                    {p.id === u.id && <Check size={14} />}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="content">
            <div className="pagehead">
              <div>
                <div className="eyebrow">
                  <MapPin size={12} />
                  {t("Main branch", "الفرع الرئيسي")}
                </div>
                <h1>
                  {page ? t(page[1], page[2]) : t("Workspace", "مساحة العمل")}
                </h1>
              </div>
              <span className="status">
                <i />
                {openShift(d, u)
                  ? t("Shift open", "الوردية مفتوحة")
                  : t("Shift closed", "الوردية مغلقة")}
              </span>
            </div>
            <div key={u.id}>
              <Routes>
                <Route path="/" element={<Navigate replace to={home} />} />
                {pages.map(([path, , , , level]) => {
                  const Screen = screens[path];
                  return (
                    <Route
                      key={path}
                      path={path}
                      element={
                        allowed(level, u) ? (
                          <Screen key={path} stock={path === "stock"} />
                        ) : (
                          <div className="panel denied">
                            <ShieldCheck />
                            <h2>{word("denied")}</h2>
                          </div>
                        )
                      }
                    />
                  );
                })}
                <Route path="*" element={<Navigate replace to={home} />} />
              </Routes>
            </div>
          </div>
        </main>
      </div>
      {message && (
        <button role="alert" className="toast" onClick={() => notify("")}>
          {message} ×
        </button>
      )}
    </Context.Provider>
  );
}
export default function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <Shell />
      </BrowserRouter>
    </Provider>
  );
}
