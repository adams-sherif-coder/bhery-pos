import { categories, products } from "./catalog.js";
import { snapshot, now, expected } from "../lib/domain.js";
const profiles = [
  ["owner", "Mariam Elbhery", "مريم البحيري", "owner", "all"],
  ["manager", "Omar Hassan", "عمر حسن", "manager", "all"],
  ["adam", "Adam Ali", "آدم علي", "employee", ["perfumes"]],
  ["nour", "Nour Sami", "نور سامي", "employee", ["watches", "wallets"]],
  ["salma", "Salma Adel", "سلمى عادل", "employee", ["sunglasses"]],
];
const options = {
  watches: [
    ["Steel · black dial", "فولاذ · قرص أسود"],
    ["Leather · ivory dial", "جلد · قرص عاجي"],
  ],
  smartwatches: [
    ["40 mm · silver", "٤٠ مم · فضي"],
    ["44 mm · black", "٤٤ مم · أسود"],
  ],
  wallets: [
    ["Bifold · tan", "ثنائية الطي · عسلي"],
    ["Slim · black", "رفيعة · أسود"],
  ],
  sunglasses: [
    ["Tortoise · amber", "سلحفاتي · عنبري"],
    ["Black · smoke", "أسود · دخاني"],
  ],
};
export function seed() {
  const variants = products.flatMap((p, i) =>
    p.variants.map((x, j) => {
      const retail =
        i === 0 && !j ? 30000 : p.id === "wallets-1" && !j ? 20000 : x.price;
      return {
        id: x.id,
        product: p.id,
        name: p.name,
        description: p.description,
        image: "/assets/" + p.id + ".webp",
        category: p.category,
        options: options[p.category]?.[j] || x.label,
        barcode: "0621" + String(i * 2 + j + 1).padStart(6, "0"),
        retail,
        wholesale: Math.round(retail * 0.8),
        min: 6,
        cost: i === 0 && !j ? 10000 : Math.round(retail * 0.48),
        stock: x.stock,
        reserved: 0,
        damaged: 0,
        archived: false,
      };
    }),
  );
  const d = {
    version: 1,
    sequence: 1801,
    categories: structuredClone(categories),
    variants,
    users: profiles.map(([id, en, ar, role, categories]) => ({
      id,
      name: [en, ar],
      role,
      categories,
    })),
    shifts: [],
    sales: [],
    returns: [],
    approvals: [],
    expenses: [],
    orders: [],
    customers: [],
    drafts: [],
    moves: [],
    cash: [],
    settings: {
      contact: "0100 000 0000",
      policy: [
        "Bring your receipt for approved returns.",
        "يرجى إحضار الإيصال عند طلب الاسترجاع.",
      ],
    },
  };
  d.customers = [
    "ليلى حسن",
    "يوسف سالم",
    "مها أحمد",
    "سارة علي",
    "عمر نبيل",
    "ريم سمير",
    "آية محمد",
    "كريم جمال",
  ].map((name, i) => ({
    id: "C-" + i,
    name,
    phone: "0101000000" + i,
    business: "",
  }));
  const stamp = (offset, h) => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - offset);
    date.setUTCHours(h, 10, 0, 0);
    if (date > Date.now()) return now();
    return date.toISOString();
  };
  for (let i = 0; i < 760; i++) {
    const offset = Math.floor((i * 735) / 760),
      at = stamp(offset, 9 + (i % 11)),
      u = d.users[(i % 4) + 1],
      shift = "S-" + i;
    const allowed = variants.filter(
        (v) => u.categories === "all" || u.categories.includes(v.category),
      ),
      v = allowed[(i * 13) % allowed.length];
    const ref = "EL-" + String(1800 - i).padStart(6, "0");
    const line = snapshot(
      v,
      {
        qty: i % 5 === 0 ? 6 : 1 + (i % 3),
        type: "fixed",
        value: i % 4 === 0 ? 1000 : 0,
      },
      ref + "-1",
    );
    const method = i % 3 ? "cash" : "card",
      channel = i % 6 ? "pos" : "website";
    const pay =
      i % 11
        ? [{ method, amount: line.total }]
        : [
            { method: "cash", amount: 10000 },
            { method: "card", amount: line.total - 10000 },
          ];
    d.shifts.push({
      id: shift,
      user: u.id,
      start: stamp(offset, 7),
      end: at,
      opening: 25000,
    });
    d.sales.push({
      id: ref,
      at,
      shift,
      channel,
      user: u.id,
      customer: i % 4 ? d.customers[i % 8].id : null,
      lines: [line],
      total: line.total,
      pay,
      change: 0,
    });
    if (i % 9 === 0)
      d.expenses.push({
        id: "EXP-" + i,
        user: u.id,
        at,
        shift,
        category: "operations",
        description: "",
        amount: 4500 + (i % 700),
        method: "cash",
        drawer: true,
      });
    if (i % 23 === 0 && i > 0)
      d.returns.push({
        id: "RET-" + i,
        sale: ref,
        at: d.shifts[i - 1].end,
        shift: "S-" + (i - 1),
        user: d.shifts[i - 1].user,
        lines: [{ ...line, qty: 1, total: line.unit }],
        total: line.unit,
        pay: [{ method, amount: line.unit }],
        reason: "",
        disposition: "saleable",
      });
  }
  for (const u of d.users)
    d.shifts.unshift({
      id: "OPEN-" + u.id,
      user: u.id,
      start: stamp(0, 6),
      opening: 30000,
    });
  const fixture = "EL-001000",
    lines = [
      ["perfumes-1-0", 3],
      ["wallets-1-0", 2],
    ].map(([vid, qty], i) =>
      snapshot(
        variants.find((v) => v.id === vid),
        { qty, type: "fixed", value: 0 },
        fixture + "-" + (i + 1),
      ),
    );
  d.sales.unshift({
    id: fixture,
    at: now(),
    user: "manager",
    shift: "OPEN-manager",
    channel: "pos",
    customer: "C-0",
    lines,
    total: 130000,
    pay: [{ method: "cash", amount: 130000 }],
    change: 0,
  });
  for (let i = 0; i < 7; i++) {
    const v = variants[(i * 12) % variants.length],
      qty = i === 2 ? 6 : 1,
      ref = "WEB-" + (2401 + i),
      l = snapshot(v, { qty, type: "fixed", value: 0 }, ref + "-1");
    const status = [
        "placed",
        "preparing",
        "ready",
        "placed",
        "cancelled",
        "fulfilled",
        "placed",
      ][i],
      payment = [
        "pending",
        "paid_demo",
        "cod",
        "rejected",
        "cod",
        "paid_demo",
        "pending",
      ][i],
      method = [
        "instapay",
        "card",
        "cash",
        "vodafone",
        "cash",
        "card",
        "vodafone",
      ][i];
    d.orders.push({
      id: ref,
      at: now(),
      customer: "C-" + i,
      delivery: i % 2 ? "pickup" : "delivery",
      address: "١٢ شارع النصر، الإسكندرية",
      status,
      payment,
      method,
      lines: [l],
      total: l.total,
      audit: [],
    });
    if (!["cancelled", "fulfilled"].includes(status)) v.reserved += qty;
    if (status === "fulfilled")
      d.sales.unshift({
        id: ref,
        at: now(),
        channel: "website",
        customer: "C-" + i,
        user: "manager",
        lines: [l],
        total: l.total,
        pay: [{ method, amount: l.total }],
        change: 0,
      });
  }
  for (const [i, shift] of d.shifts.filter((s) => s.end).entries()) {
    shift.variance = i % 13 === 0 ? -250 : 0;
    shift.counted = expected(d, shift) + shift.variance;
  }
  return d;
}
