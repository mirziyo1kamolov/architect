import type { Requirements } from "./catalog";

export type ReqIssue = { step: number; message: string };

/** Deterministic validation of questionnaire answers (incompatible combinations, invalid numbers). */
export function validateRequirements(r: Requirements): ReqIssue[] {
  const out: ReqIssue[] = [];
  const pos = (v: number | null | undefined) => v == null || (Number.isFinite(v) && v > 0);
  if (!pos(r.plot_width) || !pos(r.plot_length)) out.push({ step: 3, message: "Uchastka o'lchamlari musbat son bo'lishi kerak." });
  if ((r.plot_width == null) !== (r.plot_length == null)) out.push({ step: 3, message: "Uchastkaning ham enini, ham bo'yini kiriting yoki ikkalasini bo'sh qoldiring." });
  const floors = r.floors ?? 1;
  if (!Number.isInteger(floors) || floors < 1 || floors > 50) out.push({ step: 4, message: "Qavatlar soni 1 dan 50 gacha butun son bo'lishi kerak." });
  if (!pos(r.target_area)) out.push({ step: 4, message: "Umumiy maydon musbat son bo'lishi kerak." });
  if (r.ceiling_height != null && (r.ceiling_height < 2.2 || r.ceiling_height > 10)) out.push({ step: 4, message: "Shift balandligi 2.2 m dan 10 m gacha bo'lishi kerak." });
  if (r.target_area && r.plot_width && r.plot_length && r.target_area / floors > r.plot_width * r.plot_length) {
    out.push({ step: 4, message: "Bir qavat maydoni uchastka maydonidan katta bo'lib qoldi. Qavatlar sonini oshiring yoki maydonni kamaytiring." });
  }
  for (const room of r.rooms ?? []) {
    if (!room.name.trim()) out.push({ step: 5, message: "Har bir xonaga nom bering." });
    if (!pos(room.target_area)) out.push({ step: 5, message: `"${room.name}" maydoni musbat son bo'lishi kerak.` });
  }
  if (r.budget != null && !(r.budget > 0)) out.push({ step: 7, message: "Byudjet musbat son bo'lishi kerak." });
  return out;
}
