import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getProject, friendlyError } from "@/lib/projects-api";
import { typeLabel } from "@/lib/catalog";
import { ErrorState, LoadingRows, StatusBadge } from "@/components/StateViews";

export const Route = createFileRoute("/_authenticated/projects/$id")({
  head: () => ({ meta: [
    { title: "Loyiha — ARCHITECT AI" },
    { name: "description", content: "Loyiha ma'lumotlari, 2D reja va xonalar jadvali." },
    { property: "og:title", content: "Loyiha — ARCHITECT AI" },
    { property: "og:description", content: "Loyiha ish maydoni." },
  ] }),
  component: ProjectLayout,
});

export const projectQuery = (id: string) => ({ queryKey: ["project", id], queryFn: () => getProject(id) });

function ProjectLayout() {
  const { id } = Route.useParams();
  const q = useQuery(projectQuery(id));
  if (q.isLoading) return <div className="p-8"><LoadingRows /></div>;
  if (q.isError) return <div className="p-8"><ErrorState message={friendlyError(q.error)} onRetry={() => q.refetch()} /></div>;
  if (!q.data) return <div className="p-8"><ErrorState message="Loyiha topilmadi yoki unga ruxsatingiz yo'q." /></div>;
  const p = q.data;
  const tab = "border-b-2 border-transparent px-1 pb-3 text-sm text-muted-foreground hover:text-foreground data-[status=active]:border-primary data-[status=active]:text-foreground";
  return (
    <div>
      <div className="border-b bg-card px-4 pt-5 sm:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-bold sm:text-2xl">{p.name}</h1>
          <StatusBadge status={p.status} />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{typeLabel(p.project_type)}</p>
        <nav className="mt-4 flex gap-6 overflow-x-auto">
          <Link to="/projects/$id" params={{ id }} activeOptions={{ exact: true }} className={tab}>Umumiy</Link>
          <Link to="/projects/$id/plan" params={{ id }} className={tab}>2D reja</Link>
          <Link to="/projects/$id/rooms" params={{ id }} className={tab}>Xonalar jadvali</Link>
        </nav>
      </div>
      <Outlet />
    </div>
  );
}
