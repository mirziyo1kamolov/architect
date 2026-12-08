import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { listProjects, friendlyError } from "@/lib/projects-api";
import { typeLabel } from "@/lib/catalog";
import { PageHeader, LoadingRows, ErrorState, EmptyState, StatusBadge } from "@/components/StateViews";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [
    { title: "Bosh panel — ARCHITECT AI" },
    { name: "description", content: "Loyihalaringiz holati va oxirgi o'zgarishlar." },
    { property: "og:title", content: "Bosh panel — ARCHITECT AI" },
    { property: "og:description", content: "Shaxsiy ish maydoni." },
  ] }),
  component: Dashboard,
});

function Dashboard() {
  const q = useQuery({ queryKey: ["projects"], queryFn: listProjects });
  const projects = q.data ?? [];
  const drafts = projects.filter((p) => p.status === "draft");
  return (
    <div>
      <PageHeader title="Bosh panel" subtitle="Loyihalaringiz bo'yicha haqiqiy ma'lumotlar" actions={<Button asChild><Link to="/projects/new"><Plus />Yangi loyiha</Link></Button>} />
      <div className="space-y-8 p-4 sm:p-8">
        {q.isLoading ? <LoadingRows /> : q.isError ? <ErrorState message={friendlyError(q.error)} onRetry={() => q.refetch()} /> : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Stat label="Jami loyihalar" value={projects.length} />
              <Stat label="Qoralamalar" value={drafts.length} />
              <Stat label="Talablari to'liq" value={projects.filter((p) => p.status === "requirements_complete").length} />
            </div>
            {drafts.length > 0 && (
              <section>
                <h2 className="mb-3 font-semibold">Tugallanmagan so'rovnomalar</h2>
                <div className="space-y-2">
                  {drafts.slice(0, 5).map((p) => (
                    <div key={p.id} className="flex items-center justify-between rounded-lg border bg-card p-4">
                      <div><p className="font-medium">{p.name}</p><p className="text-xs text-muted-foreground">{p.wizard_step}/8-qadam · {typeLabel(p.project_type)}</p></div>
                      <Button asChild size="sm" variant="outline"><Link to="/projects/new" search={{ id: p.id }}>Davom ettirish</Link></Button>
                    </div>
                  ))}
                </div>
              </section>
            )}
            <section>
              <h2 className="mb-3 font-semibold">Oxirgi loyihalar</h2>
              {projects.length === 0 ? (
                <EmptyState title="Hali loyiha yo'q" text="Birinchi loyihangizni yarating — so'rovnoma sizni bosqichma-bosqich olib boradi." action={<Button asChild><Link to="/projects/new">Loyihani boshlash</Link></Button>} />
              ) : (
                <div className="space-y-2">
                  {projects.slice(0, 6).map((p) => (
                    <Link key={p.id} to="/projects/$id" params={{ id: p.id }} className="flex items-center justify-between rounded-lg border bg-card p-4 hover:border-primary/50">
                      <div><p className="font-medium">{p.name}</p><p className="text-xs text-muted-foreground">{typeLabel(p.project_type)} · {new Date(p.updated_at).toLocaleDateString("uz-UZ")}</p></div>
                      <StatusBadge status={p.status} />
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return <div className="rounded-lg border bg-card p-5"><p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p><p className="mt-2 font-display text-3xl font-bold tabular">{value}</p></div>;
}
