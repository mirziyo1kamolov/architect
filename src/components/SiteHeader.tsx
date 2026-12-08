import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="grid size-8 place-items-center rounded-sm bg-primary font-display text-sm font-bold text-primary-foreground">A</span>
      <span className="leading-tight">
        <span className={`block font-display text-sm font-bold tracking-wide ${dark ? "text-navy-foreground" : "text-foreground"}`}>ARCHITECT AI</span>
        <span className={`block text-[10px] uppercase tracking-[0.18em] ${dark ? "text-navy-muted" : "text-muted-foreground"}`}>Professional Design Studio</span>
      </span>
    </Link>
  );
}

export function SiteHeader() {
  const { user } = useAuth();
  return (
    <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          <a href="/#imkoniyatlar" className="hover:text-foreground">Imkoniyatlar</a>
          <a href="/#jarayon" className="hover:text-foreground">Qanday ishlaydi</a>
          <a href="/#savollar" className="hover:text-foreground">Savollar</a>
        </nav>
        <div className="flex items-center gap-2">
          {user ? (
            <Button asChild size="sm"><Link to="/dashboard">Ish maydoni</Link></Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm"><Link to="/auth">Kirish</Link></Button>
              <Button asChild size="sm"><Link to="/auth" search={{ mode: "signup" }}>Ro'yxatdan o'tish</Link></Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
