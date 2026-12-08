import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProjectData } from "@/lib/use-project-data";
import { typeLabel, formatMoney } from "@/lib/catalog";
import { fmt } from "@/lib/geometry";
import { LoadingRows } from "@/components/StateViews";

export const Route = createFileRoute("/_authenticated/projects/$id/")({ component: Overview });

function Overview() {
  const { id } = Route.useParams();
  const { project, rooms, summary, warnings } = useProjectData(id);
  if (!project.data || rooms.isLoading) return <div className="p-8"><LoadingRows /></div>;
  const p = project.data;
  const r = p.requirements;
  const real = warnings.filter((w) => w.code !== "no_boundary");
  return (
    <div className="grid gap-6 p-4 sm:p-8 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        {p.status === "draft" && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/50 bg-warning/10 p-4 text-sm">
            <span>So'rovnoma tugallanmagan ({p.wizard_step}/8-qadam).</span>
            <Button asChild size="sm"><Link to="/projects/new" search={{ id }}>Davom ettirish</Link></Button>
          </div>
        )}
        <section className="rounded-lg border bg-card">
          <div className="flex items-center justify-between border-b p-4"><h2 className="font-semibold">Loyiha topshirig'i</h2><Button asChild variant="outline" size="sm"><Link to="/projects/new" search={{ id }}>Tahrirlash</Link></Button></div>
          <dl className="grid gap-x-6 gap-y-3 p-4 text-sm sm:grid-cols-2">
            <Item k="Tur" v={typeLabel(p.project_type)} />
            <Item k="Joylashuv" v={[r.country, r.city].filter(Boolean).join(", ") || "—"} />
            <Item k="Uchastka" v={r.plot_width && r.plot_length ? `${fmt(r.plot_width)} × ${fmt(r.plot_length)} m` : "Kiritilmagan"} />
            <Item k="Qavatlar" v={String(r.floors ?? 1)} />
            <Item k="Mo'ljallangan maydon" v={r.target_area ? `${fmt(r.target_area)} m²` : "—"} />
            <Item k="Uslub" v={r.style || "—"} />
            <Item k="Byudjet" v={r.budget ? formatMoney(r.budget, r.currency) : "—"} />
            <Item k="Pardoz" v={r.finish === "economy" ? "Ekonom" : r.finish === "premium" ? "Premium" : "Standart"} />
          </dl>
        </section>
        <section className="rounded-lg border bg-card p-4">
          <h2 className="mb-3 font-semibold">Hali mavjud bo'lmagan bo'limlar</h2>
          <p className="text-sm text-muted-foreground">AI yordamchi, 3D vizualizatsiya, xarajat smetasi, materiallar va PDF eksport hozircha ishlab chiqilmagan. Ular tayyor bo'lgach shu yerda paydo bo'ladi.</p>
        </section>
      </div>
      <aside className="space-y-4">
        <div className="rounded-lg border bg-card p-4">
          <h2 className="mb-3 font-semibold">Maydonlar</h2>
          <dl className="space-y-2 text-sm">
            <Row k="Xonalar soni" v={String(summary.roomCount)} />
            <Row k="Sof foydali maydon" v={`${fmt(summary.netArea)} m²`} />
            <Row k="1-qavat izi (gabarit)" v={summary.footprint ? `${fmt(summary.footprint)} m²` : "—"} />
            <Row k="Uchastka maydoni" v={summary.plotArea ? `${fmt(summary.plotArea)} m²` : "—"} />
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">Sof maydon = xonalar maydonlari yig'indisi. Devor qalinligi hisobga olinmagan.</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <h2 className="mb-3 flex items-center gap-2 font-semibold">{real.length ? <AlertTriangle className="size-4 text-warning" /> : <CheckCircle2 className="size-4 text-success" />}Reja tekshiruvi</h2>
          <p className="text-sm">{real.length ? `${real.length} ta ogohlantirish` : "Asosiy tekshiruvlarda muammo topilmadi"}</p>
          <p className="mt-2 text-xs text-muted-foreground">Tekshiriladi: o'lchamlar, ustma-ust tushish, chegara, maydon mosligi. Eshik/deraza va yo'laklar bog'liqligi hali tekshirilmaydi.</p>
          <Button asChild size="sm" className="mt-3 w-full"><Link to="/projects/$id/plan" params={{ id }}>2D rejani ochish</Link></Button>
        </div>
      </aside>
    </div>
  );
}
const Item = ({ k, v }: { k: string; v: string }) => <div><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>;
const Row = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between gap-2"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium tabular">{v}</dd></div>;
