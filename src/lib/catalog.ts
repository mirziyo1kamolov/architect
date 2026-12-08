// Uzbek-language catalog of project types, room categories, styles.

export const PROJECT_TYPES = [
  { id: "house", label: "Xususiy uy" },
  { id: "villa", label: "Villa yoki kottej" },
  { id: "apartment", label: "Kvartira" },
  { id: "residential", label: "Ko'p qavatli turar-joy" },
  { id: "office", label: "Ofis" },
  { id: "shop", label: "Do'kon" },
  { id: "cafe", label: "Kafe yoki restoran" },
  { id: "hotel", label: "Mehmonxona" },
  { id: "warehouse", label: "Ombor yoki ustaxona" },
  { id: "education", label: "Ta'lim binosi" },
  { id: "healthcare", label: "Tibbiyot muassasasi" },
  { id: "interior", label: "Faqat interyer" },
  { id: "landscape", label: "Landshaft yoki bog'" },
  { id: "renovation", label: "Ta'mir yoki kengaytirish" },
  { id: "other", label: "Boshqa" },
] as const;

export const ROOM_CATEGORIES: Record<string, { label: string; w: number; l: number }> = {
  living: { label: "Mehmonxona (zal)", w: 5, l: 6 },
  bedroom: { label: "Yotoqxona", w: 3.6, l: 4 },
  kitchen: { label: "Oshxona", w: 3.5, l: 4 },
  dining: { label: "Ovqatlanish xonasi", w: 3.5, l: 4 },
  bathroom: { label: "Hammom", w: 2.2, l: 2.5 },
  toilet: { label: "Hojatxona", w: 1.2, l: 1.8 },
  laundry: { label: "Kir yuvish xonasi", w: 2, l: 2.5 },
  storage: { label: "Omborxona", w: 2, l: 2 },
  hallway: { label: "Yo'lak", w: 1.5, l: 6 },
  entrance: { label: "Kirish xoli", w: 2.5, l: 3 },
  study: { label: "Ish xonasi", w: 3, l: 3.5 },
  guest: { label: "Mehmon xonasi", w: 3.5, l: 4 },
  dressing: { label: "Kiyim xonasi", w: 2, l: 2.5 },
  utility: { label: "Texnik xona", w: 2, l: 2.5 },
  garage: { label: "Garaj", w: 3.5, l: 6 },
  terrace: { label: "Terrasa", w: 4, l: 3 },
  balcony: { label: "Balkon", w: 1.5, l: 4 },
  office: { label: "Ish joyi (ofis)", w: 4, l: 5 },
  meeting: { label: "Majlis xonasi", w: 4, l: 6 },
  sales: { label: "Savdo zali", w: 8, l: 10 },
  other: { label: "Boshqa xona", w: 3, l: 3 },
};

export function roomDef(cat: string): { label: string; w: number; l: number } {
  return ROOM_CATEGORIES[cat] ?? { label: "Boshqa xona", w: 3, l: 3 };
}

export const STYLES = [
  "Zamonaviy", "Minimalistik", "Klassik", "Kontemporari", "An'anaviy o'zbek uslubi",
  "Skandinav", "Industrial", "O'rta yer dengizi", "Lyuks", "Boshqa",
];

export const STATUS_LABELS: Record<string, string> = {
  draft: "Qoralama",
  requirements_complete: "Talablar to'liq",
  validation_warnings: "Ogohlantirishlar bor",
  archived: "Arxivlangan",
};

export type RoomReq = { category: string; name: string; quantity: number; target_area: number | null; mandatory: boolean };

export type Requirements = {
  custom_description?: string;
  country?: string;
  city?: string;
  construction_kind?: "new" | "renovation" | "extension";
  notes?: string;
  plot_width?: number | null;
  plot_length?: number | null;
  road_side?: string;
  terrain?: string;
  floors?: number;
  basement?: boolean;
  target_area?: number | null;
  roof_type?: string;
  ceiling_height?: number | null;
  rooms?: RoomReq[];
  style?: string;
  facade?: string;
  budget?: number | null;
  currency?: string;
  finish?: "economy" | "standard" | "premium";
  budget_includes_land?: boolean;
  budget_includes_furniture?: boolean;
};

export function typeLabel(id: string) {
  return PROJECT_TYPES.find((t) => t.id === id)?.label ?? id;
}

export function formatMoney(n: number, currency = "UZS") {
  return new Intl.NumberFormat("uz-UZ", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
}
