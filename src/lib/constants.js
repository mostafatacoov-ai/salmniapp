// Shared constants. Safe to import from server code, client code and scripts.

export const LOCALES = ["ar", "en"];
export const DEFAULT_LOCALE = "ar";

export const ROLES = ["ADMIN", "CLIENT", "CONTRACTOR", "ADVISOR"];

export const ROLE_HOME = {
  ADMIN: "admin",
  CLIENT: "client",
  CONTRACTOR: "contractor",
  ADVISOR: "advisor",
};

export const PROJECT_STATUSES = ["PENDING_FEE", "IN_PROGRESS", "COMPLETED", "CANCELLED"];
export const MILESTONE_STATUSES = ["PENDING", "READY_FOR_INSPECTION", "FIX_REQUIRED", "APPROVED"];
export const REPORT_STATUSES = ["APPROVED", "REJECTED"];
export const REQUEST_STATUSES = ["PENDING", "APPROVED", "DECLINED"];
// A client can have this many project requests waiting for review at once.
export const MAX_PENDING_REQUESTS = 5;
// Clients who signed up this recently and have no project or request are flagged on the admin dashboard.
export const NEW_CLIENT_DAYS = 14;

export const DEFAULT_FEE_PERCENT = 5;

export const MAX_PHOTO_BYTES = 10 * 1024 * 1024; // 10 MB per photo
export const MAX_PHOTOS_PER_REPORT = 8;
export const MAX_CONTRACT_BYTES = 20 * 1024 * 1024; // 20 MB contract PDF

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
export const CONTRACT_TYPES = ["application/pdf"];

// Default phases and checklist, used when the admin has not set custom ones in Settings.
export const DEFAULT_PHASES = {
  en: [
    "Design approval & material selection",
    "Wood cutting & preparation",
    "Carcass assembly",
    "Painting & finishing",
    "Hardware & countertop installation",
    "Final inspection & delivery",
  ],
  ar: [
    "اعتماد التصميم واختيار الخامات",
    "تقطيع وتجهيز الأخشاب",
    "تجميع الهياكل",
    "الدهان والتشطيب",
    "تركيب الإكسسوارات والرخام",
    "الفحص النهائي والتسليم",
  ],
};

export const DEFAULT_CHECKLIST = {
  en: [
    "Dimensions match the approved drawings",
    "Materials match the contract specification",
    "Joints, edges and surfaces are free of defects",
    "Finish and colour are even and as agreed",
    "Hardware works smoothly (hinges, drawers, handles)",
    "Work area left clean and safe",
  ],
  ar: [
    "المقاسات مطابقة للرسومات المعتمدة",
    "الخامات مطابقة لمواصفات العقد",
    "الوصلات والحواف والأسطح خالية من العيوب",
    "التشطيب واللون متجانس وكما هو متفق عليه",
    "الإكسسوارات تعمل بسلاسة (مفصلات، أدراج، مقابض)",
    "مكان العمل نظيف وآمن",
  ],
};
