import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { STATUS_LABELS } from "@/lib/catalog";

export function LoadingRows({ rows = 3 }: { rows?: number }) {
  return <div className="space-y-3" aria-busy="true">{Array.from({ length: rows }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-5">
      <div className="flex items-center gap-2 text-sm font-medium text-destructive"><AlertTriangle className="size-4" />{message}</div>
      {onRetry && <Button size="sm" variant="outline" onClick={onRetry}>Qayta urinish</Button>}
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-card p-10 text-center blueprint-grid">
      <h3 className="font-semibold">{title}</h3>
      <p className="max-w-sm text-sm text-muted-foreground">{text}</p>
      {action}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const tone = status === "validation_warnings" ? "border-warning/50 bg-warning/15 text-warning-foreground" : status === "requirements_complete" ? "border-success/40 bg-success/10 text-success" : "border-border bg-muted text-muted-foreground";
  return <span className={`inline-flex items-center rounded-sm border px-2 py-0.5 text-xs font-medium ${tone}`}>{STATUS_LABELS[status] ?? status}</span>;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-b bg-card px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
