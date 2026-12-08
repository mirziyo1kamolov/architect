import { createFileRoute, Link } from "@tanstack/react-router";
import { Ruler, LayoutGrid, Calculator, FolderKanban, ShieldCheck, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { SiteHeader, Logo } from "@/components/SiteHeader";
import { PROJECT_TYPES } from "@/lib/catalog";
import hero from "@/assets/hero-studio.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ARCHITECT AI — Orzuingizdagi loyihani aqlli tarzda yarating" },
      { name: "description", content: "Uy, interyer va tijorat binolari loyihalarini rejalashtiring, xona maydonlarini hisoblang va o'lchamli 2D reja tuzing." },
      { property: "og:title", content: "ARCHITECT AI — Professional Design Studio" },
      { property: "og:description", content: "Loyihani rejalashtirish, maydonlarni hisoblash va 2D reja tuzish bir joyda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  { icon: ClipboardList, title: "Bosqichma-bosqich so'rovnoma", text: "Loyiha turi, uchastka, qavatlar, xonalar, uslub va byudjetni tartibli kiriting. Qoralama saqlanadi — keyin davom ettirasiz." },
  { icon: LayoutGrid, title: "O'lchamli 2D reja", text: "Xonalar metrda haqiqiy koordinatalar bilan saqlanadi. Tanlang, suring, o'lchamini o'zgartiring, bekor qiling va qaytaring." },
  { icon: Calculator, title: "Aniq maydon hisobi", text: "Har bir xona maydoni eni × bo'yi formulasi bilan hisoblanadi. Jami ko'rsatkichlar har o'zgarishda yangilanadi." },
  { icon: Ruler, title: "Tekshiruv ogohlantirishlari", text: "Ustma-ust tushgan xonalar, chegaradan chiqish va noto'g'ri o'lchamlar haqida aniq ogohlantirish." },
  { icon: FolderKanban, title: "Loyihalar kutubxonasi", text: "Barcha loyihalaringiz bir joyda: holat, tur va oxirgi o'zgarish sanasi bilan." },
  { icon: ShieldCheck, title: "Shaxsiy ma'lumotlar", text: "Har bir loyiha faqat uning egasiga ko'rinadi. Ruxsat server tomonida tekshiriladi." },
];

const STEPS = [
  "Loyiha turini tanlang va nom bering",
  "Uchastka va bino parametrlarini kiriting",
  "Kerakli xonalarni ro'yxatga oling",
  "2D rejada joylashuvni tahrirlang",
  "Maydonlar jadvali va ogohlantirishlarni ko'rib chiqing",
];

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <section className="border-b blueprint-grid">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:py-20">
          <div>
            <p className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-primary">Arxitektura ish maydoni</p>
            <h1 className="text-4xl font-bold leading-[1.1] text-foreground sm:text-5xl">Orzuingizdagi loyihani aqlli tarzda yarating</h1>
            <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
              Uylar, interyerlar, tijorat binolari va boshqa makonlar uchun loyihangizni rejalashtiring, maydonlarni hisoblang va dizayn g'oyalarini bir joyda boshqaring.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link to="/projects/new">Loyihani boshlash</Link></Button>
              <Button asChild size="lg" variant="outline"><a href="#imkoniyatlar">Imkoniyatlarni ko'rish</a></Button>
            </div>
          </div>
          <div className="overflow-hidden rounded-lg border bg-card shadow-sm">
            <img src={hero} alt="Arxitektura studiyasi: 2D reja va uy maketi" width={1600} height={1008} className="h-full w-full object-cover" />
          </div>
        </div>
      </section>

      <section id="imkoniyatlar" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-bold sm:text-3xl">Hozir mavjud imkoniyatlar</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">Faqat haqiqatda ishlaydigan funksiyalar ko'rsatilgan.</p>
        <div className="mt-8 grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="bg-card p-6">
              <f.icon className="size-5 text-primary" />
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y bg-muted/50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h2 className="text-2xl font-bold sm:text-3xl">Qo'llab-quvvatlanadigan loyiha turlari</h2>
          <div className="mt-6 flex flex-wrap gap-2">
            {PROJECT_TYPES.map((t) => (
              <span key={t.id} className="rounded-md border bg-card px-3 py-1.5 text-sm">{t.label}</span>
            ))}
          </div>
        </div>
      </section>

      <section id="jarayon" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-bold sm:text-3xl">Qanday ishlaydi</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-5">
          {STEPS.map((s, i) => (
            <li key={s} className="rounded-lg border bg-card p-5">
              <span className="font-mono text-xs text-primary">0{i + 1}</span>
              <p className="mt-2 text-sm font-medium">{s}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="savollar" className="border-t bg-muted/50">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <h2 className="text-2xl font-bold sm:text-3xl">Ko'p beriladigan savollar</h2>
          <Accordion type="single" collapsible className="mt-6">
            <AccordionItem value="a">
              <AccordionTrigger>2D reja qurilish chizmasi o'rnini bosadimi?</AccordionTrigger>
              <AccordionContent>Yo'q. Reja konseptual va o'lchamli tekshiruvdan o'tgan bo'lsa ham, qurilishdan oldin litsenziyali arxitektor tomonidan tasdiqlanishi kerak.</AccordionContent>
            </AccordionItem>
            <AccordionItem value="b">
              <AccordionTrigger>Sun'iy intellekt va vizualizatsiya mavjudmi?</AccordionTrigger>
              <AccordionContent>Hozircha yo'q. AI yordamchi, 3D vizualizatsiya, xarajat smetasi va eksport keyingi bosqichlarda qo'shiladi. Ular tayyor bo'lmaguncha ilovada ishlaydigandek ko'rsatilmaydi.</AccordionContent>
            </AccordionItem>
            <AccordionItem value="c">
              <AccordionTrigger>Loyihalarimni boshqalar ko'ra oladimi?</AccordionTrigger>
              <AccordionContent>Yo'q. Loyihalar sukut bo'yicha shaxsiy va faqat sizning hisobingizga ko'rinadi.</AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </section>

      <section className="bg-navy">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center">
          <h2 className="text-2xl font-bold text-navy-foreground">Birinchi loyihangizni bugun boshlang</h2>
          <Button asChild size="lg"><Link to="/projects/new">Loyihani boshlash</Link></Button>
        </div>
      </section>
      <footer className="border-t">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Logo />
          <p>Konseptual rejalar professional ekspertiza o'rnini bosmaydi.</p>
        </div>
      </footer>
    </div>
  );
}
