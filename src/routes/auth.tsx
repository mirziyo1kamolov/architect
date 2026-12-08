import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/SiteHeader";

const search = z.object({ mode: z.enum(["signin", "signup", "forgot"]).optional(), next: z.string().optional() });

export const Route = createFileRoute("/auth")({
  validateSearch: search,
  head: () => ({
    meta: [
      { title: "Kirish — ARCHITECT AI" },
      { name: "description", content: "ARCHITECT AI hisobingizga kiring yoki ro'yxatdan o'ting." },
      { property: "og:title", content: "Kirish — ARCHITECT AI" },
      { property: "og:description", content: "Hisobingizga kiring yoki yangi hisob yarating." },
    ],
  }),
  component: AuthPage,
});

const safeNext = (n?: string) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/dashboard");

function AuthPage() {
  const { mode = "signin", next } = Route.useSearch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (user) navigate({ to: safeNext(next) });
  }, [user, next, navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null); setInfo(null);
    const emailOk = z.string().email().safeParse(email).success;
    if (!emailOk) return setError("Email manzilini to'g'ri kiriting.");
    if (mode !== "forgot" && password.length < 8) return setError("Parol kamida 8 belgidan iborat bo'lishi kerak.");
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { emailRedirectTo: window.location.origin + "/dashboard", data: { display_name: name || undefined } },
        });
        if (error) throw error;
        if (!data.session) setInfo("Emailingizga tasdiqlash havolasi yuborildi. Havolani bosib, hisobni faollashtiring.");
      } else if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Hisobga kirdingiz");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + "/reset-password" });
        if (error) throw error;
        setInfo("Agar bu email ro'yxatdan o'tgan bo'lsa, parolni tiklash havolasi yuborildi.");
      }
    } catch (err) {
      const m = (err as Error).message ?? "";
      setError(/invalid login/i.test(m) ? "Email yoki parol noto'g'ri." : /confirm/i.test(m) ? "Avval emailingizni tasdiqlang." : /registered|exists/i.test(m) ? "Bu email allaqachon ro'yxatdan o'tgan." : /pwned|weak|leaked/i.test(m) ? "Bu parol xavfsiz emas. Boshqa parol tanlang." : "Xatolik yuz berdi. Qayta urinib ko'ring.");
    } finally {
      setBusy(false);
    }
  }

  const title = mode === "signup" ? "Ro'yxatdan o'tish" : mode === "forgot" ? "Parolni tiklash" : "Hisobga kirish";

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden bg-navy p-10 lg:flex lg:flex-col lg:justify-between blueprint-grid">
        <Logo dark />
        <p className="max-w-md font-display text-3xl font-semibold text-navy-foreground">Har bir xona — aniq o'lcham, aniq maydon.</p>
        <p className="text-sm text-navy-muted">Loyihalaringiz shaxsiy va faqat sizga ko'rinadi.</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5">
          <div className="lg:hidden"><Logo /></div>
          <h1 className="text-2xl font-bold">{title}</h1>
          {mode === "signup" && (
            <div className="space-y-1.5">
              <Label htmlFor="name">Ismingiz</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </div>
          {mode !== "forgot" && (
            <div className="space-y-1.5">
              <Label htmlFor="password">Parol</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} required />
            </div>
          )}
          {error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
          {info && <p role="status" className="rounded-md border border-primary/30 bg-accent p-3 text-sm text-accent-foreground">{info}</p>}
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Kuting..." : mode === "signup" ? "Hisob yaratish" : mode === "forgot" ? "Havola yuborish" : "Kirish"}</Button>
          <div className="flex flex-col gap-2 text-sm text-muted-foreground">
            {mode === "signin" && (
              <>
                <Link to="/auth" search={{ mode: "forgot", next }} className="hover:text-foreground">Parolni unutdingizmi?</Link>
                <Link to="/auth" search={{ mode: "signup", next }} className="hover:text-foreground">Hisobingiz yo'qmi? Ro'yxatdan o'ting</Link>
              </>
            )}
            {mode !== "signin" && <Link to="/auth" search={{ mode: "signin", next }} className="hover:text-foreground">Hisobingiz bormi? Kirish</Link>}
          </div>
        </form>
      </div>
    </div>
  );
}
