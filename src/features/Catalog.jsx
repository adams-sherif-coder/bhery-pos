import { useState } from "react";
import {
  Plus,
  Search,
  PackageOpen,
  ScanBarcode,
  Pencil,
  Printer,
} from "lucide-react";
import { PageIntro, Metric, SearchSelect } from "./Controls.jsx";
import { Pager } from "./Operations.jsx";
import { useApp, cents } from "../lib/ui.js";
import {
  id,
  available,
  receive,
  validateVariant,
  movement,
  check,
  operational,
  now,
} from "../lib/domain.js";
import { Field, Modal, GridTable, Barcode } from "./UI.jsx";
export default function Catalog({ stock = false }) {
  const { d, t, txt, money, date, run } = useApp();
  const [q, search] = useState(""),
    [cat, setCat] = useState(""),
    [categoryEdit, setCategoryEdit] = useState(""),
    [stockFilter, setStockFilter] = useState(""),
    [page, setPage] = useState(0),
    [modal, show] = useState(""),
    [vid, select] = useState(""),
    [copies, setCopies] = useState(1),
    [width, setWidth] = useState(50),
    [queue, setQueue] = useState([]),
    [photo, setPhoto] = useState(""),
    [posting, setPosting] = useState("");
  const v = d.variants.find((x) => x.id === vid),
    close = () => show("");
  const rows = d.variants.filter(
    (v) =>
      (!cat || cat === v.category) &&
      (!stockFilter ||
        (stockFilter === "low" && available(v) < 5) ||
        (stockFilter === "archived" && v.archived) ||
        (stockFilter === "active" && !v.archived)) &&
      [...v.name, ...v.options, v.barcode]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  function open(m, v) {
    select(v?.id || "");
    setPhoto(v?.image || "/assets/fallback.svg");
    setQueue([]);
    setPosting(id("POST"));
    show(m);
  }
  async function save(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    if (
      await run((s, p) => {
        check(operational(p), "denied");
        const current = s.variants.find((x) => x.id === vid),
          variantId = current?.id || id("V");
        const next = {
          ...current,
          id: variantId,
          product: current?.product || f.get("product") || variantId,
          category: f.get("category"),
          name: [f.get("en"), f.get("ar")],
          options: [f.get("optEn"), f.get("optAr")],
          description: [f.get("descEn"), f.get("descAr")],
          barcode: f.get("barcode").trim(),
          image: photo,
          retail: cents(f.get("retail")),
          wholesale: cents(f.get("wholesale")),
          cost: current?.cost ?? cents(f.get("cost")),
          min: Number(f.get("min")),
          stock: current?.stock || 0,
          reserved: current?.reserved || 0,
          damaged: current?.damaged || 0,
          archived: f.has("archive"),
        };
        validateVariant(s, next);
        if (current) Object.assign(current, next);
        else s.variants.push(next);
      })
    )
      close();
  }
  return (
    <div className="stack catalogworkspace">
      <PageIntro
        title={
          stock
            ? t("Inventory, with clarity.", "مخزون واضح في كل خطوة.")
            : t("Your collection, organized.", "تشكيلة متجرك، بشكل منظم.")
        }
        description={
          stock
            ? t(
                "Track available, reserved and damaged quantities for every variant.",
                "تابع الكميات المتاحة والمحجوزة والتالفة لكل نسخة.",
              )
            : t(
                "Manage products, options, prices and shared variant barcodes.",
                "أدر المنتجات والخيارات والأسعار وباركود كل نسخة.",
              )
        }
      />
      <div className="metrics four">
        <Metric
          label={t("Products", "المنتجات")}
          value={new Set(d.variants.map((v) => v.product)).size}
        />
        <Metric
          label={t("Sellable variants", "النسخ النشطة")}
          value={d.variants.filter((v) => !v.archived).length}
        />
        <Metric
          label={t("Low-stock variants", "نسخ منخفضة المخزون")}
          value={
            d.variants.filter((v) => !v.archived && available(v) < 5).length
          }
        />
        <Metric
          label={t("Online reserved units", "وحدات محجوزة للموقع")}
          value={d.variants.reduce((n, v) => n + v.reserved, 0)}
          accent
        />
      </div>
      <div className="panel catalogtoolbar">
        <div className="toolbar">
          <div className="search">
            <Search size={16} />
            <input
              value={q}
              onChange={(e) => {
                search(e.target.value);
                setPage(0);
              }}
              placeholder={t(
                "Name, variant or barcode",
                "الاسم أو النسخة أو الباركود",
              )}
            />
          </div>
          <SearchSelect
            label={t("Category", "الفئة")}
            value={cat}
            onChange={(v) => {
              setCat(v);
              setPage(0);
            }}
            options={d.categories.map((c) => [c.slug, txt(c.name)])}
          />
          <Field label={t("Stock / visibility", "المخزون / الظهور")}>
            <select
              value={stockFilter}
              onChange={(e) => {
                setStockFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="">{t("All items", "كل المنتجات")}</option>
              <option value="active">{t("Active", "نشط")}</option>
              <option value="low">{t("Low stock", "مخزون منخفض")}</option>
              <option value="archived">{t("Archived", "مؤرشف")}</option>
            </select>
          </Field>
          {stock ? (
            <button
              className="primary"
              onClick={() => open("receive", d.variants[0])}
            >
              <PackageOpen size={16} />
              {t("Receive stock", "استلام مخزون")}
            </button>
          ) : (
            <>
              <button
                onClick={() => {
                  setCategoryEdit(cat);
                  show("category");
                }}
              >
                {t("Manage categories", "إدارة الفئات")}
              </button>
              <button className="primary" onClick={() => open("edit")}>
                <Plus size={16} />
                {t("Add product", "إضافة منتج")}
              </button>
            </>
          )}
        </div>
      </div>
      <div className="panel catalogtable">
        <div className="sectiontitle">
          <h2>{t("Product variants", "نسخ المنتجات")}</h2>
          <small>
            {rows.length} {t("matching variants", "نسخة مطابقة")}
          </small>
        </div>
        <GridTable
          headers={[
            t("Item / variant", "المنتج / النسخة"),
            t("Barcode", "الباركود"),
            ...(stock
              ? [
                  t("On hand", "فعلي"),
                  t("Reserved", "محجوز"),
                  t("Damaged", "تالف"),
                ]
              : [t("Retail", "قطاعي"), t("Wholesale", "جملة")]),
            t("Available", "متاح"),
            t("Actions", "الإجراءات"),
          ]}
          rows={rows.slice(page * 25, page * 25 + 25).map((v) => [
            <div className="productcell">
              <img src={v.image} />
              <span>
                <b>{txt(v.name)}</b>
                <small>
                  {txt(d.categories.find((c) => c.slug === v.category)?.name)}
                </small>
                <small>
                  {txt(v.options)} {v.archived && t("· Archived", "· مؤرشف")}
                </small>
              </span>
            </div>,
            <code>{v.barcode}</code>,
            ...(stock
              ? [v.stock, v.reserved, v.damaged]
              : [money(v.retail), money(v.wholesale) + " / " + v.min + "+"]),
            <span className={"badge " + (available(v) < 5 ? "amber" : "green")}>
              {available(v)}
            </span>,
            <div className="row">
              <button
                title={t("Print labels", "طباعة الملصقات")}
                onClick={() => open("label", v)}
              >
                <ScanBarcode size={15} />
              </button>
              {stock ? (
                <button onClick={() => open("adjust", v)}>
                  {t("Adjust", "تسوية")}
                </button>
              ) : (
                <button
                  title={t("Edit", "تعديل")}
                  onClick={() => open("edit", v)}
                >
                  <Pencil size={15} />
                </button>
              )}
            </div>,
          ])}
        />
        <Pager page={page} setPage={setPage} count={rows.length} />
      </div>
      {stock && (
        <div className="panel">
          <h2>{t("Stock movements", "حركات المخزون")}</h2>
          <GridTable
            headers={[
              t("Date", "التاريخ"),
              t("Product", "المنتج"),
              t("Quantity", "الكمية"),
              t("Reference / reason", "المرجع / السبب"),
            ]}
            rows={d.moves
              .slice(0, 100)
              .map((m) => [
                date(m.at),
                txt(d.variants.find((v) => v.id === m.v)?.name),
                m.qty,
                m.reason,
              ])}
          />
        </div>
      )}
      {modal === "edit" && (
        <Modal
          wide
          title={
            v
              ? t("Edit variant", "تعديل النسخة")
              : t("Add product", "إضافة منتج")
          }
          close={close}
        >
          <form onSubmit={save}>
            {!v && (
              <Field label={t("Product group", "مجموعة المنتج")}>
                <select name="product">
                  <option value="">{t("New product", "منتج جديد")}</option>
                  {d.variants
                    .filter(
                      (x, i, a) =>
                        a.findIndex((v) => v.product === x.product) === i,
                    )
                    .map((x) => (
                      <option key={x.product} value={x.product}>
                        {txt(x.name)}
                      </option>
                    ))}
                </select>
              </Field>
            )}
            <div className="formgrid">
              {[
                ["en", "English name", "الاسم الإنجليزي", v?.name[0]],
                ["ar", "Arabic name", "الاسم العربي", v?.name[1]],
                [
                  "optEn",
                  "English options",
                  "الخيارات بالإنجليزية",
                  v?.options[0],
                ],
                ["optAr", "Arabic options", "الخيارات بالعربية", v?.options[1]],
                [
                  "descEn",
                  "English description",
                  "وصف إنجليزي",
                  v?.description?.[0],
                ],
                [
                  "descAr",
                  "Arabic description",
                  "وصف عربي",
                  v?.description?.[1],
                ],
                ["barcode", "Barcode", "الباركود", v?.barcode],
              ].map(([name, en, ar, val]) => (
                <Field key={name} label={t(en, ar)}>
                  <input
                    required={name !== "descEn" && name !== "descAr"}
                    name={name}
                    defaultValue={val}
                    dir={name === "barcode" ? "ltr" : undefined}
                  />
                </Field>
              ))}
              <Field label={t("Category", "الفئة")}>
                <select name="category" defaultValue={v?.category}>
                  {d.categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {txt(c.name)}
                    </option>
                  ))}
                </select>
              </Field>
              {[
                ["retail", "Retail", "قطاعي"],
                ["wholesale", "Wholesale", "جملة"],
                ["min", "Minimum units", "الحد الأدنى"],
                ["cost", "Unit cost", "تكلفة الوحدة"],
              ].map(([n, en, ar]) => (
                <Field key={n} label={t(en, ar)}>
                  <input
                    required
                    name={n}
                    type="number"
                    min="0"
                    step={n === "min" ? 1 : ".01"}
                    readOnly={n === "cost" && !!v}
                    defaultValue={
                      v
                        ? n === "min"
                          ? v.min
                          : v[n] / 100
                        : n === "min"
                          ? 6
                          : 0
                    }
                  />
                </Field>
              ))}
            </div>
            <div className="row">
              <img width="45" src={photo} />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (file) {
                    const r = new FileReader();
                    r.onload = () => setPhoto(r.result);
                    r.readAsDataURL(file);
                  }
                }}
              />
            </div>
            <label>
              <input
                type="checkbox"
                name="archive"
                defaultChecked={v?.archived}
              />{" "}
              {t("Archive variant", "أرشفة النسخة")}
            </label>
            <button className="primary full">{t("Save", "حفظ")}</button>
          </form>
        </Modal>
      )}
      {modal === "category" && (
        <Modal title={t("Manage categories", "إدارة الفئات")} close={close}>
          <Field label={t("Category", "الفئة")}>
            <select
              value={categoryEdit}
              onChange={(e) => setCategoryEdit(e.target.value)}
            >
              <option value="">{t("New category", "فئة جديدة")}</option>
              {d.categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {txt(c.name)}
                </option>
              ))}
            </select>
          </Field>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.target);
              if (
                await run((s, p) => {
                  check(operational(p), "denied");
                  const old = s.categories.find((c) => c.slug === categoryEdit);
                  if (old) {
                    old.name = [f.get("en"), f.get("ar")];
                    return;
                  }
                  s.categories.push({
                    slug: id("CAT"),
                    name: [f.get("en"), f.get("ar")],
                    image: "/assets/fallback.svg",
                  });
                })
              )
                close();
            }}
          >
            {["en", "ar"].map((n) => (
              <Field
                key={n}
                label={
                  n === "en"
                    ? t("English name", "الاسم الإنجليزي")
                    : t("Arabic name", "الاسم العربي")
                }
              >
                <input
                  key={categoryEdit}
                  name={n}
                  defaultValue={
                    d.categories.find((c) => c.slug === categoryEdit)?.name[
                      n === "en" ? 0 : 1
                    ]
                  }
                  required
                />
              </Field>
            ))}
            <button className="primary">{t("Save", "حفظ")}</button>
          </form>
        </Modal>
      )}
      {modal === "label" && (
        <Modal title={t("Barcode labels", "ملصقات الباركود")} close={close}>
          <div className="row">
            <Field label={t("Copies", "عدد النسخ")}>
              <input
                type="number"
                min="1"
                max="100"
                value={copies}
                onChange={(e) =>
                  setCopies(Math.min(100, Math.max(1, Number(e.target.value))))
                }
              />
            </Field>
            <Field label={t("Width · mm", "العرض · مم")}>
              <input
                type="number"
                min="35"
                max="100"
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
              />
            </Field>
          </div>
          <div className="printable labels">
            {Array.from({ length: copies }, (_, i) => (
              <div key={i} style={{ width: width + "mm" }}>
                <b>
                  {txt(v.name)} · {txt(v.options)}
                </b>
                <Barcode value={v.barcode} />
              </div>
            ))}
          </div>
          <button onClick={() => window.print()}>
            <Printer size={15} />
            {t("Print", "طباعة")}
          </button>
        </Modal>
      )}
      {["receive", "adjust"].includes(modal) && (
        <Modal
          title={
            modal === "receive"
              ? t("Receive stock", "استلام مخزون")
              : t("Stock adjustment", "تسوية المخزون")
          }
          close={close}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.target),
                row = {
                  v: vid,
                  qty: Number(f.get("qty")),
                  cost: cents(f.get("cost")),
                },
                reason = f.get("reason");
              if (e.nativeEvent.submitter?.value === "more") {
                setQueue([...queue, row]);
                return;
              }
              if (
                await run((s, p) => {
                  check(operational(p), "denied");
                  if (s.moves.some((m) => m.posting === posting)) return;
                  for (const entry of [...queue, row]) {
                    const item = s.variants.find((x) => x.id === entry.v);
                    if (modal === "receive")
                      receive(item, entry.qty, entry.cost);
                    else {
                      check(
                        reason.trim() &&
                          Number.isInteger(entry.qty) &&
                          entry.qty !== 0 &&
                          available(item) + entry.qty >= 0,
                        "quantity",
                      );
                      item.stock += entry.qty;
                    }
                    movement(
                      s,
                      item,
                      entry.qty,
                      reason || t("Stock received", "استلام مخزون"),
                      p,
                    );
                    Object.assign(s.moves[0], {
                      posting,
                      supplier: f.get("supplier"),
                      documentDate: f.get("date") || now(),
                      unitCost: entry.cost,
                    });
                  }
                })
              )
                close();
            }}
          >
            <Field label={t("Variant", "النسخة")}>
              <select value={vid} onChange={(e) => select(e.target.value)}>
                {d.variants.map((x) => (
                  <option key={x.id} value={x.id}>
                    {txt(x.name)} · {txt(x.options)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("Quantity change", "التغير في الكمية")}>
              <input
                name="qty"
                type="number"
                min={modal === "receive" ? 1 : undefined}
                required
                defaultValue="1"
              />
            </Field>
            {modal === "receive" && (
              <>
                <Field
                  label={t(
                    "Received unit cost · EGP",
                    "تكلفة الوحدة المستلمة · جنيه",
                  )}
                >
                  <input
                    key={vid}
                    name="cost"
                    type="number"
                    step=".01"
                    required
                    defaultValue={v.cost / 100}
                  />
                </Field>
                <Field label={t("Supplier", "المورد")}>
                  <input name="supplier" />
                </Field>
                <Field label={t("Document date", "تاريخ المستند")}>
                  <input name="date" type="date" />
                </Field>
              </>
            )}
            <Field label={t("Reason / reference", "السبب / المرجع")}>
              <input name="reason" required={modal === "adjust"} />
            </Field>
            {queue.map((x, i) => (
              <small key={i}>
                {x.v} × {x.qty}
              </small>
            ))}
            <div className="row">
              {modal === "receive" && (
                <button value="more">
                  {t("Add another line", "إضافة بند آخر")}
                </button>
              )}
              <button className="primary">
                {t("Post movement", "تسجيل الحركة")}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
