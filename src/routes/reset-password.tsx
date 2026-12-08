import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Yangi parol — ARCHITECT AI" },
      { name: "description", content: "Hisobingiz uchun yangi parol o'rnating." },
      { property: "og:title", content: "Yangi parol — ARCHITECT AI" },
      { property: "og:description", content: "Yangi parol o'rnatish sahifasi." },
    ],
  }),
  component: Reset,
});

function Reset() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) return setErr("Parol kamida 8 belgidan iborat bo'lishi kerak.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setErr("Parolni yangilab bo'lmadi. Havola eskirgan bo'lishi mumkin — qaytadan so'rang.");
    toast.success("Parol yangilandi");
    navigate({ to: "/dashboard" });
  }
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">Yangi parol</h1>
        <div className="space-y-1.5">
          <Label htmlFor="pw">Yangi parol</Label>
          <Input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
        </div>
        {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Saqlanmoqda..." : "Saqlash"}</Button>
      </form>
    </div>
  );
}
