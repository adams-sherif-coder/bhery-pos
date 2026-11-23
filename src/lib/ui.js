import { createContext, useContext } from "react";
export const Context = createContext(null);
export const useApp = () => useContext(Context);
export const words = {
  sale: ["Sale", "بيع"],
  refund: ["Refund", "مرتجع"],
  expense: ["Expense", "مصروف"],
  approval: ["Return approval", "إذن إرجاع"],
  drawer: ["Drawer movement", "حركة درج"],
  correction: ["Expense correction", "تصحيح مصروف"],
  profile: ["Staff permissions", "صلاحيات الموظف"],
  drafts: [
    "Complete or remove your draft items before closing",
    "أكمل أو أزل بنود المسودات قبل إغلاق الوردية",
  ],
  denied: [
    "Access denied for this profile",
    "هذا الحساب لا يملك صلاحية الدخول",
  ],
  restricted: [
    "You can only sell products in your assigned categories",
    "يمكنك بيع منتجات الفئات المخصصة لك فقط",
  ],
  quantity: [
    "Check available stock and enter a whole quantity",
    "تحقق من المخزون المتاح وأدخل كمية صحيحة",
  ],
  floor: [
    "Discount exceeds the headroom above cost",
    "يتجاوز الخصم الحد المتاح فوق التكلفة",
  ],
  invalid: ["Check the required values", "تحقق من القيم المطلوبة"],
  duplicate: [
    "This barcode belongs to another variant",
    "هذا الباركود مسجل لنسخة أخرى",
  ],
  shift: ["Open your shift first", "افتح ورديتك أولاً"],
  empty: ["No eligible lines", "لا توجد بنود مؤهلة"],
  payment: [
    "Check payment allocations and cash received",
    "تحقق من توزيع المدفوعات والنقد المستلم",
  ],
  code: ["Incorrect approval code", "رمز الموافقة غير صحيح"],
  expired: ["Approval has expired", "انتهت صلاحية الموافقة"],
  consumed: ["Approval used or revoked", "الموافقة مستخدمة أو ملغاة"],
  stale: [
    "Invoice changed. Issue a new approval.",
    "تغيرت الفاتورة. أصدر موافقة جديدة.",
  ],
  physical: ["Confirm receipt and enter a reason", "أكد الاستلام وأدخل السبب"],
  storage: ["Could not save local data", "تعذر حفظ البيانات محلياً"],
  unknown: ["Unknown barcode", "الباركود غير معروف"],
  cash: ["Cash", "نقدي"],
  card: ["Visa / card", "بطاقة / فيزا"],
  instapay: ["InstaPay", "إنستاباي"],
  vodafone: ["Vodafone Cash", "فودافون كاش"],
  wallet: ["Other wallet", "محفظة أخرى"],
  owner: ["Owner", "المالك"],
  manager: ["Manager", "المدير"],
  employee: ["Employee", "الموظف"],
  placed: ["New", "جديد"],
  preparing: ["Preparing", "قيد التجهيز"],
  ready: ["Ready", "جاهز"],
  fulfilled: ["Fulfilled", "مكتمل"],
  cancelled: ["Cancelled", "ملغي"],
  paid_demo: ["Paid · demo", "مدفوع تجريبي"],
  pending: ["Awaiting review", "قيد المراجعة"],
  rejected: ["Rejected", "مرفوض"],
  cod: ["Pay on delivery", "عند الاستلام"],
  pickup: ["Pickup", "استلام من الفرع"],
  delivery: ["Delivery", "توصيل"],
  issued: ["Issued", "صادر"],
  used: ["Used", "مستخدم"],
  revoked: ["Revoked", "ملغى"],
  saleable: ["Saleable", "صالح للبيع"],
  damaged: ["Damaged", "تالف"],
  operations: ["Operations", "تشغيل"],
  damage: ["Damage write-off", "تكلفة تلف"],
  writeoff: ["Write-off", "شطب"],
  approve: ["Proof approved", "تم قبول الإثبات"],
  reject: ["Proof rejected", "تم رفض الإثبات"],
  resubmit: ["New proof submitted", "تم تقديم إثبات جديد"],
  pos: ["POS", "نقطة البيع"],
  website: ["Website", "الموقع"],
  version: ["Unsupported demo data version", "إصدار البيانات غير مدعوم"],
};
export const cents = (s) => Math.round((Number(s) + Number.EPSILON) * 100);
export function language(lang) {
  const en = lang === "en",
    locale = en ? "en-GB" : "ar-EG";
  const txt = (x) => (Array.isArray(x) ? x[en ? 0 : 1] : (x ?? ""));
  const t = (en, ar) => txt([en, ar]),
    word = (k) => txt(words[k] || k);
  const currency = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const dateFormat = new Intl.DateTimeFormat(locale, {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Africa/Cairo",
  });
  return {
    t,
    txt,
    word,
    money: (n) => currency.format(n / 100) + " " + t("EGP", "ج.م"),
    date: (at) => dateFormat.format(new Date(at)),
  };
}
