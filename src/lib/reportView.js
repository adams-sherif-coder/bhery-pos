import { day, expected } from "./domain.js";
import { matchingTenders } from "./reports.js";
export function reportView(d, r, f, { t, txt, money, date, word }) {
  const customer = (id) =>
    d.customers.find((c) => c.id === id)?.name || t("Walk-in", "عميل نقدي");
  const staff = (id) => txt(d.users.find((u) => u.id === id)?.name),
    sum = (arr, fn) => arr.reduce((n, x) => n + fn(x), 0),
    value = (e) => sum(e.lines, (l) => l.total);
  const sections = [
    {
      id: "orders",
      title: t("Completed orders", "الفواتير المكتملة"),
      headers: [
        t("Invoice", "الفاتورة"),
        t("Date", "التاريخ"),
        t("Customer", "العميل"),
        t("Cashier", "الكاشير"),
        t("Channel", "القناة"),
        t("Units", "الوحدات"),
        t("Revenue", "الإيراد"),
        t("Gross profit", "مجمل الربح"),
      ],
      rows: r.sales.map((s) => [
        s.id,
        date(s.at),
        customer(s.customer),
        staff(s.user),
        word(s.channel),
        sum(s.lines, (l) => l.qty),
        money(value(s)),
        money(sum(s.lines, (l) => l.total - l.cost * l.qty)),
      ]),
    },
    {
      id: "items",
      title: t("Item economics", "تفاصيل البنود والأرباح"),
      headers: [
        t("Line reference", "مرجع البند"),
        t("Product / variant", "المنتج / النسخة"),
        t("Quantity", "الكمية"),
        t("Base unit", "سعر الوحدة"),
        t("Unit discount", "خصم الوحدة"),
        t("Paid unit", "السعر النهائي"),
        t("Unit cost", "تكلفة الوحدة"),
        t("Line profit", "ربح البند"),
      ],
      rows: r.items.map((l) => [
        l.ref,
        txt(l.name) + " · " + txt(l.options),
        l.qty,
        money(l.base),
        money(l.discount),
        money(l.unit),
        money(l.cost),
        money(l.total - l.cost * l.qty),
      ]),
    },
    {
      id: "customers",
      title: t("Customers", "العملاء"),
      headers: [
        t("Customer", "العميل"),
        t("Orders", "الفواتير"),
        t("Last purchase", "آخر شراء"),
        t("Net spend", "صافي الإنفاق"),
        t("Retail units", "وحدات القطاعي"),
        t("Wholesale units", "وحدات الجملة"),
      ],
      rows: Object.entries(r.customers).map(([id, c]) => [
        customer(id),
        c.orders,
        c.last ? date(c.last) : "—",
        money(c.spend),
        c.retail,
        c.wholesale,
      ]),
    },
    {
      id: "expenses",
      title: t("Operating expenses", "مصروفات التشغيل"),
      headers: [
        t("Reference", "المرجع"),
        t("Date", "التاريخ"),
        t("Category", "الفئة"),
        t("Description", "الوصف"),
        t("Staff", "الموظف"),
        t("Tender", "طريقة الدفع"),
        t("Amount", "المبلغ"),
      ],
      rows: r.expenses.map((e) => [
        e.id,
        date(e.at),
        word(e.category),
        e.description || "—",
        staff(e.user),
        word(e.method),
        money(e.amount),
      ]),
    },
    {
      id: "returns",
      title: t("Merchandise returns", "مرتجعات البضاعة"),
      headers: [
        t("Return reference", "مرجع المرتجع"),
        t("Original invoice", "الفاتورة الأصلية"),
        t("Date", "التاريخ"),
        t("Customer", "العميل"),
        t("Units", "الوحدات"),
        t("Condition", "الحالة"),
        t("Refund", "المبلغ المرتجع"),
        t("Reversed cost", "التكلفة المستردة"),
      ],
      rows: r.returns.map((e) => [
        e.id,
        e.sale,
        date(e.at),
        customer(e.customer),
        sum(e.lines, (l) => l.qty),
        word(e.disposition),
        money(value(e)),
        money(sum(e.lines, (l) => l.cost * l.qty)),
      ]),
    },
    {
      id: "payments",
      title: t("Payment movements", "حركات الدفع"),
      headers: [
        t("Reference", "المرجع"),
        t("Date", "التاريخ"),
        t("Movement", "الحركة"),
        t("Tender", "طريقة الدفع"),
        t("Amount", "المبلغ"),
      ],
      rows: [
        ...r.sales.flatMap((e) =>
          matchingTenders(e).map((p) => [
            e.id,
            date(e.at),
            t("Sale", "بيع"),
            word(p.method),
            money(p.amount),
          ]),
        ),
        ...r.returns.flatMap((e) =>
          matchingTenders(e).map((p) => [
            e.id,
            date(e.at),
            t("Refund", "إرجاع"),
            word(p.method),
            money(-p.amount),
          ]),
        ),
      ],
    },
    {
      id: "products",
      title: t("Product performance", "أداء المنتجات"),
      headers: [
        t("Product / variant", "المنتج / النسخة"),
        t("Category", "الفئة"),
        t("Net units", "صافي الوحدات"),
        t("Gross profit", "مجمل الربح"),
      ],
      rows: Object.entries(r.products)
        .sort((a, b) => b[1].profit - a[1].profit)
        .map(([id, p]) => {
          const v = d.variants.find((v) => v.id === id);
          return [
            txt(v?.name) + " · " + txt(v?.options),
            txt(d.categories.find((c) => c.slug === v?.category)?.name),
            p.qty,
            money(p.profit),
          ];
        }),
    },
    {
      id: "website",
      title: t("Website order operations", "عمليات طلبات الموقع"),
      headers: [
        t("Order", "الطلب"),
        t("Date", "التاريخ"),
        t("Customer", "العميل"),
        t("Delivery", "التسليم"),
        t("Fulfillment", "التنفيذ"),
        t("Payment", "الدفع"),
        t("Order value", "قيمة الطلب"),
      ],
      rows: r.websiteOrders.map((o) => [
        o.id,
        date(o.at),
        customer(o.customer),
        word(o.delivery),
        word(o.status),
        word(o.payment),
        money(value(o)),
      ]),
    },
    {
      id: "shifts",
      title: t("Matching shifts", "الورديات المطابقة"),
      headers: [
        t("Shift", "الوردية"),
        t("Staff", "الموظف"),
        t("Start", "البداية"),
        t("End", "النهاية"),
        t("Matched sales", "مبيعات الفترة"),
        t("Matched refunds", "مرتجعات الفترة"),
        t("Matched expenses", "مصروفات الفترة"),
        t("Full shift variance", "فرق الوردية بالكامل"),
      ],
      rows: d.shifts
        .filter(
          (s) =>
            day(s.start) <= f.to &&
            day(s.end || new Date()) >= f.from &&
            (!f.user || f.user === s.user) &&
            (!(
              f.category ||
              f.product ||
              f.customer ||
              f.channel ||
              f.method ||
              f.query
            ) ||
              [...r.sales, ...r.returns, ...r.expenses].some(
                (e) => e.shift === s.id,
              )),
        )
        .map((s) => [
          s.id,
          staff(s.user),
          date(s.start),
          s.end ? date(s.end) : t("Open", "مفتوحة"),
          money(
            sum(
              r.sales.filter((e) => e.shift === s.id),
              value,
            ),
          ),
          money(
            sum(
              r.returns.filter((e) => e.shift === s.id),
              value,
            ),
          ),
          money(
            sum(
              r.expenses.filter((e) => e.shift === s.id),
              (e) => e.amount,
            ),
          ),
          s.counted == null ? "—" : money(s.counted - expected(d, s)),
        ]),
    },
  ];
  return sections;
}
export function profitStatement(r, { t, money }) {
  return [
    [
      t("Merchandise before discounts", "قيمة البضاعة قبل الخصم"),
      money(r.base),
      "",
    ],
    [t("Item discounts", "خصومات البنود"), money(-r.discount), ""],
    [
      t("Sales after discounts", "المبيعات بعد الخصم"),
      money(r.sold),
      "subtotal",
    ],
    [t("Merchandise refunds", "مرتجعات البضاعة"), money(-r.refund), ""],
    [
      t("Net merchandise revenue", "صافي إيرادات البضاعة"),
      money(r.revenue),
      "subtotal",
    ],
    [
      t("Cost of goods, net of returns", "تكلفة البضاعة بعد المرتجعات"),
      money(-r.cost),
      "",
    ],
    [t("Gross profit", "مجمل الربح"), money(r.profit), "subtotal"],
    [
      t("Recorded operating expenses", "مصروفات التشغيل المسجلة"),
      money(-r.expense),
      "",
    ],
    [t("Net operating profit", "صافي ربح التشغيل"), money(r.net), "result"],
  ];
}
