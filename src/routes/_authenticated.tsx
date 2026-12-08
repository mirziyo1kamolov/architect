import { createFileRoute, Outlet, Link, useNavigate, useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LayoutDashboard, FolderKanban, Plus, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/SiteHeader";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  component: AuthLayout,
});

const NAV = [
  { to: "/dashboard", label: "Bosh panel", icon: LayoutDashboard },
  { to: "/projects", label: "Loyihalar", icon: FolderKanban },
  { to: "/projects/new", label: "Yangi loyiha", icon: Plus },
] as const;

function AuthLayout() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", search: { next: loc.pathname } });
  }, [loading, user, navigate, loc.pathname]);
  useEffect(() => setOpen(false), [loc.pathname]);

  if (loading || !user) {
    return <div className="p-8 space-y-3"><Skeleton className="h-8 w-48" /><Skeleton className="h-40 w-full" /></div>;
  }

  const sidebar = (
    <div className="flex h-full flex-col gap-6 bg-sidebar p-4 text-sidebar-foreground">
      <Logo dark />
      <nav className="flex flex-col gap-1">
        {NAV.map((n) => (
          <Link key={n.to} to={n.to} activeOptions={{ exact: true }}
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-navy-muted hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground">
            <n.icon className="size-4" />{n.label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto space-y-2 border-t border-sidebar-border pt-4">
        <p className="truncate px-1 text-xs text-navy-muted">{user.email}</p>
        <Button variant="navyOutline" size="sm" className="w-full justify-start" onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/" }); }}>
          <LogOut />Chiqish
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="sticky top-0 hidden h-screen lg:block">{sidebar}</aside>
      <div className="flex items-center justify-between border-b bg-navy px-4 py-3 lg:hidden">
        <Logo dark />
        <Button variant="navyOutline" size="icon" aria-label="Menyu" onClick={() => setOpen(true)}><Menu /></Button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-foreground/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64">
            {sidebar}
            <Button variant="navyOutline" size="icon" aria-label="Yopish" className="absolute right-3 top-3" onClick={() => setOpen(false)}><X /></Button>
          </div>
        </div>
      )}
      <main className="min-w-0"><Outlet /></main>
    </div>
  );
}
