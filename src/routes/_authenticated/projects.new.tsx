import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { PROJECT_TYPES, ROOM_CATEGORIES, roomDef, STYLES, typeLabel, formatMoney, type Requirements, type RoomReq } from "@/lib/catalog";
import { createProject, updateProject, getProject, insertRooms, listRooms, friendlyError } from "@/lib/projects-api";
import { autoLayout, fmt, round2 } from "@/lib/geometry";
import { validateRequirements } from "@/lib/requirements";
import { ErrorState, LoadingRows } from "@/components/StateViews";

export const Route = createFileRoute("/_authenticated/projects/new")({
  validateSearch: z.object({ id: z.string().uuid().optional() }),
  head: () => ({ meta: [
    { title: "Yangi loyiha — ARCHITECT AI" },
    { name: "description", content: "Bosqichma-bosqich so'rovnoma orqali yangi loyiha yarating." },
    { property: "og:title", content: "Yangi loyiha — ARCHITECT AI" },
    { property: "og:description", content: "Loyiha yaratish so'rovnomasi." },
  ] }),
  component: Wizard,
});

const STEPS = ["Loyiha turi", "Joylashuv", "Uchastka", "Bino", "Xonalar", "Uslub", "Byudjet", "Ko'rib chiqish"];

const numOrNull = (v: string) => (v.trim() === "" ? null : Number(v));

function Wizard() {
  const { id: initialId } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [id, setId] = useState<string | undefined>(initialId);
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [type, setType] = useState("house");
  const [req, setReq] = useState<Requirements>({ floors: 1, currency: "UZS", finish: "standard", construction_kind: "new", country: "O'zbekiston", rooms: [] });
  const [loading, setLoading] = useState(!!initialId);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);

  useEffect(() => {
    if (!initialId) return;
    getProject(initialId).then((p) => {
      if (!p) { setLoadError("Loyiha topilmadi yoki unga ruxsatingiz yo'q."); return; }
      setName(p.name); setType(p.project_type); setReq({ rooms: [], ...p.requirements }); setStep(Math.min(Math.max(p.wizard_step, 1), 8));
    }).catch((e) => setLoadError(friendlyError(e))).finally(() => setLoading(false));
  }, [initialId]);

  const set = <K extends keyof Requirements>(k: K, v: Requirements[K]) => setReq((r) => ({ ...r, [k]: v }));

  function validateStep(s: number): string | null {
    if (s === 1 && type === "other" && !req.custom_description?.trim()) return "Loyiha ob'ektini qisqacha tasvirlab bering.";
    if (s === 2 && !name.trim()) return "Loyiha nomini kiriting.";
    const issues = validateRequirements(req).filter((i) => i.step === s);
    return issues[0]?.message ?? null;
  }

  async function persist(nextStep: number) {
    setSaving(true);
    try {
      const payload = { name: name.trim() || "Nomsiz loyiha", project_type: type, requirements: req, wizard_step: nextStep };
      if (id) await updateProject(id, payload);
      else {
        const p = await createProject(payload);
        setId(p.id);
        navigate({ to: "/projects/new", search: { id: p.id }, replace: true });
      }
      qc.invalidateQueries({ queryKey: ["projects"] });
      return true;
    } catch (e) {
      toast.error(friendlyError(e));
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function next() {
    const err = validateStep(step);
    setStepError(err);
    if (err) return;
    if (await persist(step + 1)) setStep(step + 1);
  }

  async function saveDraft() {
    if (await persist(step)) toast.success("Qoralama saqlandi");
  }

  async function finish() {
    const issues = validateRequirements(req);
    if (!name.trim()) return setStepError("Loyiha nomini kiriting (2-qadam).");
    if (issues.length) return setStepError(issues[0]!.message);
    if (!(req.rooms ?? []).length) return setStepError("Kamida bitta xona qo'shing (5-qadam).");
    if (!(await persist(8)) ) return;
    setSaving(true);
    try {
      const pid = id!;
      const existing = await listRooms(pid);
      if (existing.length === 0) {
        const expanded = (req.rooms ?? []).flatMap((r) => Array.from({ length: Math.max(1, r.quantity) }, (_, i) => {
          const def = roomDef(r.category);
          let w = def.w, l = def.l;
          if (r.target_area && r.target_area > 0) { const k = Math.sqrt(r.target_area / (w * l)); w = round2(w * k); l = round2(r.target_area / w); }
          return { name: r.quantity > 1 ? `${r.name} ${i + 1}` : r.name, category: r.category, width: w, length: l, target_area: r.target_area, floor: 1, notes: null };
        }));
        const maxW = req.plot_width && req.plot_width > 0 ? req.plot_width : 20;
        await insertRooms(pid, autoLayout(expanded, maxW));
      }
      await updateProject(pid, { status: "requirements_complete" });
      qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Loyiha yaratildi");
      navigate({ to: "/projects/$id/plan", params: { id: pid } });
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="p-8"><LoadingRows /></div>;
  if (loadError) return <div className="p-8"><ErrorState message={loadError} /></div>;

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-8">
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-medium">{step}/8 · {STEPS[step - 1]}</span>
          <span className="text-muted-foreground">{id ? "Qoralama saqlangan" : "Hali saqlanmagan"}</span>
        </div>
        <Progress value={(step / 8) * 100} />
        <div className="mt-3 hidden gap-1 md:flex">
          {STEPS.map((s, i) => (
            <button key={s} type="button" disabled={!id || i + 1 > step} onClick={() => setStep(i + 1)} className={`flex-1 rounded-sm px-1 py-1 text-[11px] ${i + 1 === step ? "bg-primary text-primary-foreground" : i + 1 < step ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}>{s}</button>
          ))}
        </div>
      </div>

      <div className="rounded-lg border bg-card p-5 sm:p-6">
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Nimani loyihalashtirmoqchisiz?</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {PROJECT_TYPES.map((t) => (
                <button key={t.id} type="button" onClick={() => setType(t.id)} aria-pressed={type === t.id}
                  className={`rounded-md border p-3 text-left text-sm ${type === t.id ? "border-primary bg-accent font-medium text-accent-foreground" : "hover:border-primary/50"}`}>{t.label}</button>
              ))}
            </div>
            {type === "other" && <Field label="Ob'ektni tasvirlab bering"><Textarea value={req.custom_description ?? ""} onChange={(e) => set("custom_description", e.target.value)} maxLength={1000} /></Field>}
          </div>
        )}
        {step === 2 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Loyiha nomi *" className="sm:col-span-2"><Input value={name} onChange={(e) => setName(e.target.value)} maxLength={200} /></Field>
            <Field label="Mamlakat"><Input value={req.country ?? ""} onChange={(e) => set("country", e.target.value)} /></Field>
            <Field label="Viloyat yoki shahar"><Input value={req.city ?? ""} onChange={(e) => set("city", e.target.value)} /></Field>
            <Field label="Qurilish turi">
              <Choice value={req.construction_kind} onChange={(v) => set("construction_kind", v as Requirements["construction_kind"])} options={[["new", "Yangi qurilish"], ["renovation", "Ta'mir"], ["extension", "Kengaytirish"]]} />
            </Field>
            <Field label="Izohlar" className="sm:col-span-2"><Textarea value={req.notes ?? ""} onChange={(e) => set("notes", e.target.value)} maxLength={2000} /></Field>
          </div>
        )}
        {step === 3 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <p className="text-sm text-muted-foreground sm:col-span-2">Hozircha faqat to'g'ri to'rtburchak uchastka qo'llab-quvvatlanadi. Noma'lum bo'lsa, bo'sh qoldiring — chegara tekshiruvi o'tkazilmaydi.</p>
            <Field label="Uchastka eni (m)"><Input type="number" step="0.1" min="0" value={req.plot_width ?? ""} onChange={(e) => set("plot_width", numOrNull(e.target.value))} /></Field>
            <Field label="Uchastka bo'yi (m)"><Input type="number" step="0.1" min="0" value={req.plot_length ?? ""} onChange={(e) => set("plot_length", numOrNull(e.target.value))} /></Field>
            {req.plot_width && req.plot_length ? <p className="text-sm sm:col-span-2">Uchastka maydoni: <b className="tabular">{fmt(round2(req.plot_width * req.plot_length))} m²</b> <span className="text-muted-foreground">(eni × bo'yi)</span></p> : null}
            <Field label="Yo'l tomoni"><Choice value={req.road_side} onChange={(v) => set("road_side", v)} options={[["north", "Shimol"], ["south", "Janub"], ["east", "Sharq"], ["west", "G'arb"], ["unknown", "Noma'lum"]]} /></Field>
            <Field label="Yer relyefi"><Choice value={req.terrain} onChange={(v) => set("terrain", v)} options={[["flat", "Tekis"], ["slope", "Qiya"], ["unknown", "Noma'lum"]]} /></Field>
          </div>
        )}
        {step === 4 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Qavatlar soni"><Input type="number" min="1" max="50" value={req.floors ?? 1} onChange={(e) => set("floors", Number(e.target.value))} /></Field>
            <Field label="Mo'ljallangan umumiy maydon (m²)"><Input type="number" min="0" value={req.target_area ?? ""} onChange={(e) => set("target_area", numOrNull(e.target.value))} /></Field>
            <Field label="Shift balandligi (m)"><Input type="number" step="0.1" min="0" value={req.ceiling_height ?? ""} onChange={(e) => set("ceiling_height", numOrNull(e.target.value))} /></Field>
            <Field label="Tom turi"><Choice value={req.roof_type} onChange={(v) => set("roof_type", v)} options={[["flat", "Tekis"], ["gable", "Ikki nishabli"], ["hip", "To'rt nishabli"], ["unknown", "Noma'lum"]]} /></Field>
            <label className="flex items-center gap-3 text-sm"><Switch checked={!!req.basement} onCheckedChange={(v) => set("basement", v)} />Yerto'la kerak</label>
          </div>
        )}
        {step === 5 && <RoomsStep rooms={req.rooms ?? []} onChange={(r) => set("rooms", r)} />}
        {step === 6 && (
          <div className="space-y-4">
            <Field label="Uslub">
              <div className="flex flex-wrap gap-2">
                {STYLES.map((s) => <button key={s} type="button" aria-pressed={req.style === s} onClick={() => set("style", s)} className={`rounded-md border px-3 py-1.5 text-sm ${req.style === s ? "border-primary bg-accent text-accent-foreground" : ""}`}>{s}</button>)}
              </div>
            </Field>
            <Field label="Fasad materiali bo'yicha istak"><Input value={req.facade ?? ""} onChange={(e) => set("facade", e.target.value)} maxLength={300} /></Field>
          </div>
        )}
        {step === 7 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Umumiy byudjet"><Input type="number" min="0" value={req.budget ?? ""} onChange={(e) => set("budget", numOrNull(e.target.value))} /></Field>
            <Field label="Valyuta"><Choice value={req.currency} onChange={(v) => set("currency", v)} options={[["UZS", "So'm (UZS)"], ["USD", "Dollar (USD)"]]} /></Field>
            <Field label="Pardozlash darajasi"><Choice value={req.finish} onChange={(v) => set("finish", v as Requirements["finish"])} options={[["economy", "Ekonom"], ["standard", "Standart"], ["premium", "Premium"]]} /></Field>
            <div className="space-y-2 text-sm">
              <label className="flex items-center gap-3"><Switch checked={!!req.budget_includes_land} onCheckedChange={(v) => set("budget_includes_land", v)} />Byudjetga yer narxi kiradi</label>
              <label className="flex items-center gap-3"><Switch checked={!!req.budget_includes_furniture} onCheckedChange={(v) => set("budget_includes_furniture", v)} />Byudjetga mebel kiradi</label>
            </div>
          </div>
        )}
        {step === 8 && <Review name={name} type={type} req={req} onEdit={setStep} />}
        {stepError && <p role="alert" className="mt-4 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{stepError}</p>}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <Button variant="ghost" asChild><Link to="/projects">Bekor qilish</Link></Button>
          <Button variant="outline" onClick={saveDraft} disabled={saving}>Qoralamani saqlash</Button>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" disabled={step === 1 || saving} onClick={() => { setStepError(null); setStep(step - 1); }}>Orqaga</Button>
          {step < 8 ? <Button onClick={next} disabled={saving}>{saving ? "Saqlanmoqda..." : "Davom etish"}</Button> : <Button onClick={finish} disabled={saving}>{saving ? "Yaratilmoqda..." : "Loyihani yaratish"}</Button>}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return <div className={`space-y-1.5 ${className}`}><Label>{label}</Label>{children}</div>;
}

function Choice({ value, onChange, options }: { value?: string | undefined; onChange: (v: string) => void; options: Array<[string, string]> }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map(([v, l]) => <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={`rounded-md border px-3 py-1.5 text-sm ${value === v ? "border-primary bg-accent text-accent-foreground" : "hover:border-primary/50"}`}>{l}</button>)}
    </div>
  );
}

function RoomsStep({ rooms, onChange }: { rooms: RoomReq[]; onChange: (r: RoomReq[]) => void }) {
  const [cat, setCat] = useState("bedroom");
  const add = () => onChange([...rooms, { category: cat, name: roomDef(cat).label, quantity: 1, target_area: null, mandatory: true }]);
  const upd = (i: number, patch: Partial<RoomReq>) => onChange(rooms.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const total = rooms.reduce((s, r) => s + (r.target_area ?? 0) * r.quantity, 0);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1.5">
          <Label>Xona turi</Label>
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="h-9 rounded-md border border-input bg-background px-3 text-sm">
            {Object.entries(ROOM_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
        <Button type="button" onClick={add}><Plus />Xona qo'shish</Button>
      </div>
      {rooms.length === 0 ? <p className="text-sm text-muted-foreground">Hali xona qo'shilmagan.</p> : (
        <div className="space-y-2">
          {rooms.map((r, i) => (
            <div key={i} className="grid grid-cols-2 items-end gap-2 rounded-md border p-3 sm:grid-cols-[2fr_80px_120px_auto_auto]">
              <Field label="Nomi" className="col-span-2 sm:col-span-1"><Input value={r.name} onChange={(e) => upd(i, { name: e.target.value })} maxLength={80} /></Field>
              <Field label="Soni"><Input type="number" min="1" max="50" value={r.quantity} onChange={(e) => upd(i, { quantity: Math.max(1, Number(e.target.value) || 1) })} /></Field>
              <Field label="Maydon (m²)"><Input type="number" min="0" step="0.5" value={r.target_area ?? ""} placeholder="ixtiyoriy" onChange={(e) => upd(i, { target_area: numOrNull(e.target.value) })} /></Field>
              <label className="flex h-9 items-center gap-2 text-xs"><Switch checked={r.mandatory} onCheckedChange={(v) => upd(i, { mandatory: v })} />{r.mandatory ? "Majburiy" : "Ixtiyoriy"}</label>
              <Button type="button" variant="ghost" size="icon" aria-label="Xonani o'chirish" onClick={() => onChange(rooms.filter((_, j) => j !== i))}><Trash2 /></Button>
            </div>
          ))}
          {total > 0 && <p className="text-sm">Rejalashtirilgan xonalar maydoni: <b className="tabular">{fmt(round2(total))} m²</b> <span className="text-muted-foreground">(faqat maydon kiritilgan xonalar)</span></p>}
        </div>
      )}
    </div>
  );
}

function Review({ name, type, req, onEdit }: { name: string; type: string; req: Requirements; onEdit: (s: number) => void }) {
  const missing: string[] = [];
  if (!req.plot_width || !req.plot_length) missing.push("Uchastka o'lchamlari");
  if (!req.budget) missing.push("Byudjet");
  if (!req.style) missing.push("Uslub");
  const rows: Array<[string, string, number]> = [
    ["Loyiha", `${name || "—"} · ${typeLabel(type)}`, 1],
    ["Joylashuv", [req.country, req.city].filter(Boolean).join(", ") || "—", 2],
    ["Uchastka", req.plot_width && req.plot_length ? `${fmt(req.plot_width)} × ${fmt(req.plot_length)} m = ${fmt(round2(req.plot_width * req.plot_length))} m²` : "Kiritilmagan", 3],
    ["Bino", `${req.floors ?? 1} qavat${req.target_area ? ` · ${fmt(req.target_area)} m²` : ""}${req.basement ? " · yerto'la" : ""}`, 4],
    ["Xonalar", (req.rooms ?? []).map((r) => `${r.name}${r.quantity > 1 ? ` ×${r.quantity}` : ""}`).join(", ") || "—", 5],
    ["Uslub", req.style || "—", 6],
    ["Byudjet", req.budget ? `${formatMoney(req.budget, req.currency)} · ${req.budget_includes_land ? "yer bilan" : "yersiz"}, ${req.budget_includes_furniture ? "mebel bilan" : "mebelsiz"}` : "Kiritilmagan", 7],
  ];
  return (
    <div className="space-y-4">
      <dl className="divide-y rounded-md border">
        {rows.map(([k, v, s]) => (
          <div key={k} className="flex items-start gap-3 p-3 text-sm">
            <dt className="w-28 shrink-0 text-muted-foreground">{k}</dt>
            <dd className="flex-1">{v}</dd>
            <Button variant="link" size="sm" className="h-auto p-0" onClick={() => onEdit(s)}>Tahrirlash</Button>
          </div>
        ))}
      </dl>
      {missing.length > 0 && <p className="rounded-md border border-warning/50 bg-warning/10 p-3 text-sm">Yetishmayotgan ma'lumot: {missing.join(", ")}. Loyiha yaratiladi, lekin tegishli tekshiruvlar o'tkazilmaydi.</p>}
      <p className="text-xs text-muted-foreground">Taxmin: xonalar 1-qavatga avtomatik joylashtiriladi. Keyin 2D rejada joylashuvni o'zgartirishingiz mumkin.</p>
    </div>
  );
}
