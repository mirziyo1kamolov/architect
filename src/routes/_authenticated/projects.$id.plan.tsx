import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2, Undo2, Redo2, ZoomIn, ZoomOut, Maximize, Save, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useProjectData } from "@/lib/use-project-data";
import { saveRooms, updateProject, friendlyError, type Room } from "@/lib/projects-api";
import { ROOM_CATEGORIES, roomDef } from "@/lib/catalog";
import { fmt, roomArea, snap, summarize, validateLayout } from "@/lib/geometry";
import { ErrorState, LoadingRows } from "@/components/StateViews";

export const Route = createFileRoute("/_authenticated/projects/$id/plan")({ component: PlanPage });

type EditRoom = Omit<Room, "project_id"> & { isNew?: boolean };

function PlanPage() {
  const { id } = Route.useParams();
  const { project, rooms, boundary } = useProjectData(id);
  if (rooms.isLoading || project.isLoading) return <div className="p-8"><LoadingRows /></div>;
  if (rooms.isError) return <div className="p-8"><ErrorState message={friendlyError(rooms.error)} onRetry={() => rooms.refetch()} /></div>;
  return <Editor projectId={id} initial={rooms.data ?? []} boundary={boundary} floors={project.data?.requirements.floors ?? 1} status={project.data?.status ?? "draft"} />;
}

function Editor({ projectId, initial, boundary, floors, status }: { projectId: string; initial: Room[]; boundary: { width: number; length: number } | null; floors: number; status: string }) {
  const qc = useQueryClient();
  const [items, setItems] = useState<EditRoom[]>(initial);
  const [past, setPast] = useState<EditRoom[][]>([]);
  const [future, setFuture] = useState<EditRoom[][]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [floor, setFloor] = useState(1);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [showDims, setShowDims] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number; moved: boolean } | null>(null);
  const pan = useRef<{ x: number; y: number; vb: View } | null>(null);

  const commit = useCallback((next: EditRoom[]) => {
    setPast((p) => [...p.slice(-49), items]);
    setFuture([]);
    setItems(next);
    setDirty(true);
  }, [items]);

  const undo = () => { if (!past.length) return; setFuture((f) => [items, ...f]); setItems(past[past.length - 1]!); setPast((p) => p.slice(0, -1)); setDirty(true); };
  const redo = () => { if (!future.length) return; setPast((p) => [...p, items]); setItems(future[0]!); setFuture((f) => f.slice(1)); setDirty(true); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); return undefined; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const floorItems = items.filter((r) => r.floor === floor);
  const warnings = useMemo(() => validateLayout(items, boundary), [items, boundary]);
  const summary = useMemo(() => summarize(items, boundary), [items, boundary]);
  const badIds = new Set(warnings.filter((w) => w.code !== "no_boundary" && w.code !== "area_mismatch").flatMap((w) => w.roomIds));
  const sel = items.find((r) => r.id === selected) ?? null;

  // View box in meters
  type View = { x: number; y: number; w: number; h: number };
  const fit = useCallback((): View => {
    const xs = floorItems.flatMap((r) => [r.x, r.x + r.width]);
    const ys = floorItems.flatMap((r) => [r.y, r.y + r.length]);
    if (boundary) { xs.push(0, boundary.width); ys.push(0, boundary.length); }
    if (!xs.length) { xs.push(0, 20); ys.push(0, 15); }
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const pad = 2;
    return { x: minX - pad, y: minY - pad, w: maxX - minX + pad * 2, h: maxY - minY + pad * 2 };
  }, [floorItems, boundary]);
  const [view, setView] = useState<View>(() => fit());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setView(fit()), [floor]);

  const zoom = (k: number) => setView((v) => ({ x: v.x + (v.w * (1 - k)) / 2, y: v.y + (v.h * (1 - k)) / 2, w: v.w * k, h: v.h * k }));

  const toMeters = (e: React.PointerEvent | React.WheelEvent) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    return { x: p.x, y: p.y };
  };

  const onRoomDown = (e: React.PointerEvent, r: EditRoom) => {
    e.stopPropagation();
    setSelected(r.id);
    const m = toMeters(e);
    drag.current = { id: r.id, dx: m.x - r.x, dy: m.y - r.y, moved: false };
    (e.target as Element).setPointerCapture(e.pointerId);
  };
  const dragStart = useRef<EditRoom[] | null>(null);
  const onMove = (e: React.PointerEvent) => {
    if (drag.current) {
      const m = toMeters(e);
      const d = drag.current;
      if (!d.moved) { dragStart.current = items; d.moved = true; }
      setItems((list) => list.map((r) => (r.id === d.id ? { ...r, x: snap(m.x - d.dx), y: snap(m.y - d.dy) } : r)));
    } else if (pan.current) {
      const svg = svgRef.current!;
      const scale = pan.current.vb.w / svg.clientWidth;
      setView({ ...pan.current.vb, x: pan.current.vb.x - (e.clientX - pan.current.x) * scale, y: pan.current.vb.y - (e.clientY - pan.current.y) * scale });
    }
  };
  const onUp = () => {
    if (drag.current?.moved && dragStart.current) {
      setPast((p) => [...p.slice(-49), dragStart.current!]);
      setFuture([]);
      setDirty(true);
    }
    drag.current = null; dragStart.current = null; pan.current = null;
  };
  const onBgDown = (e: React.PointerEvent) => { setSelected(null); pan.current = { x: e.clientX, y: e.clientY, vb: view }; };
  const onWheel = (e: React.WheelEvent) => { zoom(e.deltaY > 0 ? 1.1 : 0.9); };

  const updateSel = (patch: Partial<EditRoom>) => sel && commit(items.map((r) => (r.id === sel.id ? { ...r, ...patch } : r)));

  const addRoom = (category = "other") => {
    const def = roomDef(category);
    const nr: EditRoom = { id: crypto.randomUUID(), isNew: true, name: def.label, category, floor, x: snap(view.x + view.w / 2 - def.w / 2), y: snap(view.y + view.h / 2 - def.l / 2), width: def.w, length: def.l, target_area: null, notes: null };
    commit([...items, nr]);
    setSelected(nr.id);
  };
  const removeSel = () => { if (!sel) return; commit(items.filter((r) => r.id !== sel.id)); setSelected(null); };

  async function save() {
    const invalid = items.find((r) => !(r.width > 0) || !(r.length > 0) || !r.name.trim());
    if (invalid) { toast.error(`"${invalid.name || "Nomsiz"}" xonasining nomi va o'lchamlari to'g'ri bo'lishi kerak.`); return; }
    setSaving(true);
    try {
      const saved = await saveRooms(projectId, items);
      const hasWarn = warnings.some((w) => w.code !== "no_boundary");
      if (status !== "draft" && status !== "archived") await updateProject(projectId, { status: hasWarn ? "validation_warnings" : "requirements_complete" });
      setItems(saved); setPast([]); setFuture([]); setDirty(false);
      qc.setQueryData(["rooms", projectId], saved);
      qc.invalidateQueries({ queryKey: ["project", projectId] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Reja saqlandi");
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  const fs = Math.max(view.w / 60, 0.18);

  return (
    <div className="grid min-h-[calc(100vh-140px)] lg:grid-cols-[1fr_320px]">
      <div className="flex min-w-0 flex-col">
        <div className="flex flex-wrap items-center gap-1.5 border-b bg-card px-3 py-2">
          <Button size="sm" onClick={() => addRoom()}><Plus />Xona</Button>
          <Button size="icon" variant="ghost" aria-label="Bekor qilish" disabled={!past.length} onClick={undo}><Undo2 /></Button>
          <Button size="icon" variant="ghost" aria-label="Qaytarish" disabled={!future.length} onClick={redo}><Redo2 /></Button>
          <span className="mx-1 h-5 w-px bg-border" />
          <Button size="icon" variant="ghost" aria-label="Kattalashtirish" onClick={() => zoom(0.8)}><ZoomIn /></Button>
          <Button size="icon" variant="ghost" aria-label="Kichiklashtirish" onClick={() => zoom(1.25)}><ZoomOut /></Button>
          <Button size="icon" variant="ghost" aria-label="Ekranga moslash" onClick={() => setView(fit())}><Maximize /></Button>
          {floors > 1 && (
            <select aria-label="Qavat" value={floor} onChange={(e) => setFloor(Number(e.target.value))} className="h-8 rounded-md border border-input bg-background px-2 text-sm">
              {Array.from({ length: floors }, (_, i) => <option key={i} value={i + 1}>{i + 1}-qavat</option>)}
            </select>
          )}
          <div className="ml-auto flex items-center gap-2">
            {dirty && <span className="text-xs text-warning-foreground">Saqlanmagan o'zgarishlar</span>}
            <Button size="sm" onClick={save} disabled={!dirty || saving}><Save />{saving ? "Saqlanmoqda..." : "Saqlash"}</Button>
          </div>
        </div>
        <div className="relative flex-1 bg-muted/40" style={{ minHeight: 420 }}>
          <svg ref={svgRef} className="absolute inset-0 h-full w-full touch-none select-none" viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} preserveAspectRatio="xMidYMid meet"
            onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp} onPointerDown={onBgDown} onWheel={onWheel} role="img" aria-label="2D reja">
            <defs>
              <pattern id="grid" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M 1 0 L 0 0 0 1" fill="none" stroke="var(--border)" strokeWidth={0.02} /></pattern>
            </defs>
            {showGrid && <rect x={view.x - 100} y={view.y - 100} width={view.w + 200} height={view.h + 200} fill="url(#grid)" />}
            {boundary && <rect x={0} y={0} width={boundary.width} height={boundary.length} fill="none" stroke="var(--muted-foreground)" strokeDasharray="0.3 0.2" strokeWidth={0.05} />}
            {floorItems.map((r) => {
              const isSel = r.id === selected, bad = badIds.has(r.id);
              return (
                <g key={r.id} onPointerDown={(e) => onRoomDown(e, r)} className="cursor-move">
                  <rect x={r.x} y={r.y} width={Math.max(r.width, 0.01)} height={Math.max(r.length, 0.01)}
                    fill={bad ? "var(--room-error)" : isSel ? "var(--room-selected)" : "var(--room-fill)"}
                    stroke={bad ? "var(--destructive)" : "var(--foreground)"} strokeWidth={isSel ? 0.12 : 0.08} />
                  {showLabels && <text x={r.x + r.width / 2} y={r.y + r.length / 2} textAnchor="middle" fontSize={fs} fill="var(--foreground)" style={{ pointerEvents: "none" }}>
                    <tspan x={r.x + r.width / 2} dy={-fs * 0.2} fontWeight={600}>{r.name}</tspan>
                    <tspan x={r.x + r.width / 2} dy={fs * 1.2} fill="var(--muted-foreground)">{fmt(roomArea(r))} m²</tspan>
                  </text>}
                  {showDims && <>
                    <text x={r.x + r.width / 2} y={r.y - fs * 0.35} textAnchor="middle" fontSize={fs * 0.8} fill="var(--primary)" style={{ pointerEvents: "none" }}>{fmt(r.width)} m</text>
                    <text x={r.x - fs * 0.35} y={r.y + r.length / 2} textAnchor="middle" fontSize={fs * 0.8} fill="var(--primary)" transform={`rotate(-90 ${r.x - fs * 0.35} ${r.y + r.length / 2})`} style={{ pointerEvents: "none" }}>{fmt(r.length)} m</text>
                  </>}
                </g>
              );
            })}
          </svg>
          {floorItems.length === 0 && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted-foreground">Bu qavatda xona yo'q. "Xona" tugmasini bosing.</div>
          )}
          <div className="absolute bottom-2 left-2 rounded bg-card/90 px-2 py-1 font-mono text-[11px] text-muted-foreground">To'r: 1 m · Siljitish: 0.1 m qadam</div>
        </div>
      </div>

      <aside className="space-y-4 border-l bg-card p-4">
        {sel ? (
          <div className="space-y-3">
            <h2 className="font-semibold">Tanlangan xona</h2>
            <div className="space-y-1.5"><Label htmlFor="rn">Nomi</Label><Input id="rn" value={sel.name} maxLength={80} onChange={(e) => updateSel({ name: e.target.value })} /></div>
            <div className="space-y-1.5">
              <Label htmlFor="rc">Turi</Label>
              <select id="rc" value={sel.category} onChange={(e) => updateSel({ category: e.target.value })} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                {Object.entries(ROOM_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <NumField label="Eni (m)" value={sel.width} onChange={(v) => updateSel({ width: v })} />
              <NumField label="Bo'yi (m)" value={sel.length} onChange={(v) => updateSel({ length: v })} />
              <NumField label="X (m)" value={sel.x} onChange={(v) => updateSel({ x: v })} allowNeg />
              <NumField label="Y (m)" value={sel.y} onChange={(v) => updateSel({ y: v })} allowNeg />
            </div>
            {floors > 1 && <NumField label="Qavat" value={sel.floor} step={1} onChange={(v) => updateSel({ floor: Math.min(floors, Math.max(1, Math.round(v))) })} />}
            <p className="rounded-md bg-muted p-2 text-sm">Maydon: <b className="tabular">{fmt(sel.width)} × {fmt(sel.length)} = {fmt(roomArea(sel))} m²</b></p>
            <Button variant="outline" size="sm" className="w-full text-destructive" onClick={removeSel}><Trash2 />Xonani o'chirish</Button>
          </div>
        ) : <p className="text-sm text-muted-foreground">Tahrirlash uchun rejada xonani tanlang. Xonani sudrab ko'chirish mumkin.</p>}

        <div className="space-y-2 border-t pt-4 text-sm">
          <h2 className="font-semibold">Jami</h2>
          <div className="flex justify-between"><span className="text-muted-foreground">Sof maydon</span><b className="tabular">{fmt(summary.netArea)} m²</b></div>
          <div className="flex justify-between"><span className="text-muted-foreground">{floor}-qavat</span><b className="tabular">{fmt(summary.perFloor[floor] ?? 0)} m²</b></div>
          <div className="flex justify-between"><span className="text-muted-foreground">1-qavat izi</span><b className="tabular">{fmt(summary.footprint)} m²</b></div>
          {summary.plotArea && <div className="flex justify-between"><span className="text-muted-foreground">Uchastka</span><b className="tabular">{fmt(summary.plotArea)} m²</b></div>}
        </div>

        <div className="space-y-2 border-t pt-4">
          <h2 className="flex items-center gap-2 font-semibold">{warnings.length ? <AlertTriangle className="size-4 text-warning" /> : <CheckCircle2 className="size-4 text-success" />}Tekshiruv</h2>
          {warnings.length === 0 ? <p className="text-sm text-muted-foreground">Asosiy tekshiruvlarda muammo yo'q.</p> : (
            <ul className="space-y-1.5">
              {warnings.map((w, i) => (
                <li key={i}><button type="button" className="w-full rounded-md border border-warning/40 bg-warning/10 p-2 text-left text-xs" onClick={() => w.roomIds[0] && setSelected(w.roomIds[0])}>{w.message}</button></li>
              ))}
            </ul>
          )}
          <p className="text-[11px] text-muted-foreground">Eshik, deraza va yo'laklar bog'liqligi hozircha tekshirilmaydi.</p>
        </div>

        <div className="space-y-2 border-t pt-4 text-sm">
          <h2 className="font-semibold">Qatlamlar</h2>
          <label className="flex items-center justify-between">To'r<Switch checked={showGrid} onCheckedChange={setShowGrid} /></label>
          <label className="flex items-center justify-between">O'lchamlar<Switch checked={showDims} onCheckedChange={setShowDims} /></label>
          <label className="flex items-center justify-between">Nomlar<Switch checked={showLabels} onCheckedChange={setShowLabels} /></label>
        </div>
      </aside>
    </div>
  );
}

function NumField({ label, value, onChange, allowNeg = false, step = 0.1 }: { label: string; value: number; onChange: (v: number) => void; allowNeg?: boolean; step?: number }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const n = Number(text);
  const invalid = text.trim() === "" || !Number.isFinite(n) || (!allowNeg && n <= 0);
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Input type="number" step={step} value={text} aria-invalid={invalid} className={invalid ? "border-destructive" : ""}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => { if (!invalid && n !== value) onChange(Math.round(n * 100) / 100); else setText(String(value)); }}
        onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} />
      {invalid && <p className="text-[11px] text-destructive">{allowNeg ? "Son kiriting" : "0 dan katta son kiriting"}</p>}
    </div>
  );
}
