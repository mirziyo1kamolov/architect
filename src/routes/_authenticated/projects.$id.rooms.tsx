import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useProjectData } from "@/lib/use-project-data";
import { ROOM_CATEGORIES } from "@/lib/catalog";
import { fmt, roomArea } from "@/lib/geometry";
import { friendlyError } from "@/lib/projects-api";
import { EmptyState, ErrorState, LoadingRows } from "@/components/StateViews";

export const Route = createFileRoute("/_authenticated/projects/$id/rooms")({ component: RoomsSchedule });

function RoomsSchedule() {
  const { id } = Route.useParams();
  const { rooms, summary } = useProjectData(id);
  if (rooms.isLoading) return <div className="p-8"><LoadingRows /></div>;
  if (rooms.isError) return <div className="p-8"><ErrorState message={friendlyError(rooms.error)} onRetry={() => rooms.refetch()} /></div>;
  const list = rooms.data ?? [];
  if (!list.length) return <div className="p-8"><EmptyState title="Xonalar yo'q" text="2D rejada xona qo'shing." action={<Button asChild><Link to="/projects/$id/plan" params={{ id }}>2D rejani ochish</Link></Button>} /></div>;
  return (
    <div className="space-y-4 p-4 sm:p-8">
      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Xona</TableHead><TableHead>Turi</TableHead><TableHead>Qavat</TableHead>
              <TableHead className="text-right">Eni, m</TableHead><TableHead className="text-right">Bo'yi, m</TableHead>
              <TableHead className="text-right">Maydon, m²</TableHead><TableHead className="text-right">Reja, m²</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell className="text-muted-foreground">{ROOM_CATEGORIES[r.category]?.label ?? r.category}</TableCell>
                <TableCell>{r.floor}</TableCell>
                <TableCell className="text-right tabular">{fmt(r.width)}</TableCell>
                <TableCell className="text-right tabular">{fmt(r.length)}</TableCell>
                <TableCell className="text-right font-medium tabular">{fmt(roomArea(r))}</TableCell>
                <TableCell className="text-right tabular text-muted-foreground">{r.target_area ? fmt(r.target_area) : "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow><TableCell colSpan={5}>Sof foydali maydon (jami)</TableCell><TableCell className="text-right tabular">{fmt(summary.netArea)}</TableCell><TableCell /></TableRow>
          </TableFooter>
        </Table>
      </div>
      <div className="grid gap-3 text-sm sm:grid-cols-3">
        {Object.entries(summary.perFloor).map(([f, a]) => <div key={f} className="rounded-lg border bg-card p-4"><p className="text-muted-foreground">{f}-qavat xonalari</p><p className="mt-1 font-display text-xl font-bold tabular">{fmt(a)} m²</p></div>)}
        <div className="rounded-lg border bg-card p-4"><p className="text-muted-foreground">1-qavat izi (gabarit)</p><p className="mt-1 font-display text-xl font-bold tabular">{fmt(summary.footprint)} m²</p></div>
      </div>
      <p className="text-xs text-muted-foreground">Formula: maydon = eni × bo'yi, 0.01 m² gacha yaxlitlangan. Gabarit — 1-qavat xonalarini o'rab turgan to'rtburchak. Devor, konstruksiya va tashqi maydonlar alohida hisoblanmagan.</p>
    </div>
  );
}
