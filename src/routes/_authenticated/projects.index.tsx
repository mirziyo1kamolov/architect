import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { listProjects, deleteProject, friendlyError, type Project } from "@/lib/projects-api";
import { typeLabel } from "@/lib/catalog";
import { PageHeader, LoadingRows, ErrorState, EmptyState, StatusBadge } from "@/components/StateViews";

export const Route = createFileRoute("/_authenticated/projects/")({
  head: () => ({ meta: [
    { title: "Loyihalar — ARCHITECT AI" },
    { name: "description", content: "Barcha loyihalaringiz kutubxonasi." },
    { property: "og:title", content: "Loyihalar — ARCHITECT AI" },
    { property: "og:description", content: "Loyihalar kutubxonasi." },
  ] }),
  component: Projects,
});

function Projects() {
  const q = useQuery({ queryKey: ["projects"], queryFn: listProjects });
  const qc = useQueryClient();
  const [filter, setFilter] = useState("");
  const [toDelete, setToDelete] = useState<Project | null>(null);
  const list = (q.data ?? []).filter((p) => p.name.toLowerCase().includes(filter.toLowerCase()));

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await deleteProject(toDelete.id);
      toast.success("Loyiha o'chirildi");
      qc.invalidateQueries({ queryKey: ["projects"] });
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setToDelete(null);
    }
  }

  return (
    <div>
      <PageHeader title="Loyihalar" actions={<Button asChild><Link to="/projects/new"><Plus />Yangi loyiha</Link></Button>} />
      <div className="space-y-4 p-4 sm:p-8">
        <Input placeholder="Nomi bo'yicha qidirish" value={filter} onChange={(e) => setFilter(e.target.value)} className="max-w-sm" />
        {q.isLoading ? <LoadingRows rows={4} /> : q.isError ? <ErrorState message={friendlyError(q.error)} onRetry={() => q.refetch()} /> :
          list.length === 0 ? (
            <EmptyState title={filter ? "Hech narsa topilmadi" : "Hali loyiha yo'q"} text={filter ? "Boshqa nom bilan qidirib ko'ring." : "Yangi loyiha yaratish uchun tugmani bosing."} action={!filter && <Button asChild><Link to="/projects/new">Loyihani boshlash</Link></Button>} />
          ) : (
            <div className="overflow-hidden rounded-lg border bg-card">
              {list.map((p) => (
                <div key={p.id} className="flex items-center gap-3 border-b p-4 last:border-b-0">
                  <Link to="/projects/$id" params={{ id: p.id }} className="min-w-0 flex-1">
                    <p className="truncate font-medium hover:text-primary">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{typeLabel(p.project_type)} · yangilangan {new Date(p.updated_at).toLocaleDateString("uz-UZ")}</p>
                  </Link>
                  <StatusBadge status={p.status} />
                  <Button variant="ghost" size="icon" aria-label="O'chirish" onClick={() => setToDelete(p)}><Trash2 /></Button>
                </div>
              ))}
            </div>
          )}
      </div>
      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Loyihani o'chirasizmi?</AlertDialogTitle>
            <AlertDialogDescription>"{toDelete?.name}" va uning barcha xonalari butunlay o'chiriladi. Bu amalni qaytarib bo'lmaydi.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>O'chirish</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
