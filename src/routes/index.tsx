import { useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { CalendarDays, Camera, ChefHat, Loader2, Send, Trash2, X, Sparkles, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Gauge } from "@/components/Gauge";
import { SettingsDialog } from "@/components/SettingsDialog";
import { analyzeFood } from "@/lib/ai.functions";
import { removeLastBatch, totals, useDay, useGoals, useToday, type Entry } from "@/lib/store";

export const Route = createFileRoute("/")({
  validateSearch: z.object({ day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().catch(undefined) }),
  head: () => ({
    meta: [
      { title: "КалориИИ — счётчик калорий и КБЖУ с ИИ" },
      { name: "description", content: "Сфотографируйте или опишите еду — ИИ посчитает калории, белки, жиры и углеводы." },
      { property: "og:title", content: "КалориИИ — счётчик калорий с ИИ" },
      { property: "og:description", content: "Калории и КБЖУ по фото и тексту, дневник по дням." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const fmtDay = (k: string) =>
  new Date(k + "T12:00:00Z").toLocaleDateString("ru-RU", { day: "numeric", month: "long", weekday: "short", timeZone: "UTC" });

function resizeImage(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, 1280 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = img.width * s; c.height = img.height * s;
      c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

function Macro({ label, value, goal, color }: { label: string; value: number; goal: number; color: string }) {
  const pct = goal > 0 ? Math.min(100, (value / goal) * 100) : 0;
  return (
    <div className="rounded-2xl bg-card p-3 border">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-lg font-semibold tabular-nums">{Math.round(value)}<span className="text-xs text-muted-foreground"> / {goal} г</span></div>
      <div className="mt-2 h-1.5 rounded-full bg-secondary overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: value > goal ? "var(--destructive)" : color }} />
      </div>
    </div>
  );
}

function Index() {
  const { day: dayParam } = Route.useSearch();
  const navigate = Route.useNavigate();
  const today = useToday();
  const day = dayParam ?? today;
  const [goals, setGoals] = useGoals();
  const [entries, setEntries] = useDay(day);
  const t = totals(entries);
  const [text, setText] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const analyze = useServerFn(analyzeFood);
  const entriesRef = useRef(entries);
  entriesRef.current = entries;

  const undoLast = () => {
    const list = entriesRef.current;
    if (!list.length) return;
    setEntries(removeLastBatch(list));
    toast.success("Последнее добавление убрано");
  };

  const m = useMutation({
    mutationFn: analyze,
    onSuccess: (r) => {
      if (!r.items.length) { toast.error("Не удалось распознать еду"); return; }
      const time = new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Kyiv" });
      const batch = crypto.randomUUID();
      setEntries([...entries, ...r.items.map((i): Entry => ({ ...i, id: crypto.randomUUID(), time, batch }))]);
      setText(""); setImage(null);
      toast.success(`Добавлено: ${r.items.map((i) => i.name).join(", ")}`, {
        action: { label: "Отменить", onClick: undoLast },
      });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Ошибка"),
  });
  const isToday = day === today;

  return (
    <main className="mx-auto max-w-xl px-4 pb-16 pt-5">
      <header className="flex items-center justify-between gap-2">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="secondary" className="rounded-full gap-2" aria-label="Календарь">
              <CalendarDays className="text-primary" />
              <span className="truncate">{day ? (isToday ? "Сегодня" : fmtDay(day)) : "…"}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-0">
            <Calendar
              mode="single"
              selected={day ? new Date(day + "T12:00:00") : undefined}
              onSelect={(d) => {
                if (!d) return;
                const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                navigate({ search: k === today ? {} : { day: k } });
              }}
            />
          </PopoverContent>
        </Popover>
        <div className="flex items-center gap-1.5 font-bold text-lg"><Sparkles className="size-5 text-primary" />Калори<span className="text-primary">ИИ</span></div>
        <SettingsDialog goals={goals} onSave={setGoals} />
      </header>

      <section className="mt-6 rounded-3xl border bg-card/60 p-4 shadow-glow">
        <Gauge value={t.kcal} goal={goals.kcal} />
        <p className="-mt-2 text-center text-sm text-muted-foreground">
          {t.kcal > goals.kcal ? `Перебор на ${Math.round(t.kcal - goals.kcal)} ккал` : `Осталось ${Math.round(goals.kcal - t.kcal)} ккал`}
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <Macro label="Белки" value={t.protein} goal={goals.protein} color="var(--chart-1)" />
          <Macro label="Жиры" value={t.fat} goal={goals.fat} color="var(--chart-3)" />
          <Macro label="Углеводы" value={t.carbs} goal={goals.carbs} color="var(--chart-2)" />
        </div>
      </section>

      <Button asChild size="lg" className="mt-4 w-full rounded-2xl">
        <Link to="/ideas"><ChefHat /> Варианты приёмов пищи</Link>
      </Button>

      <section className="mt-6 rounded-3xl border bg-card p-4">
        <h2 className="font-semibold flex items-center gap-2"><Sparkles className="size-4 text-primary" />ИИ-ассистент</h2>
        <p className="text-sm text-muted-foreground">Опишите, что съели, или добавьте фото{!isToday && day ? ` — запишется в ${fmtDay(day)}` : ""}.</p>
        {image && (
          <div className="relative mt-3 w-28">
            <img src={image} alt="Фото еды" className="h-28 w-28 rounded-xl object-cover" />
            <button type="button" aria-label="Убрать фото" onClick={() => setImage(null)} className="absolute -right-2 -top-2 rounded-full bg-secondary p-1"><X className="size-4" /></button>
          </div>
        )}
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); m.mutate({ data: { text, ...(image ? { image } : {}) } }); }}>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Например: 2 яйца, тост с маслом и кофе с молоком" className="min-h-12 resize-none" rows={2} />
          <div className="flex flex-col gap-2">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setImage(await resizeImage(f)); e.target.value = ""; }} />
            <Button type="button" variant="secondary" size="icon" aria-label="Добавить фото" onClick={() => fileRef.current?.click()}><Camera /></Button>
            <Button type="submit" size="icon" aria-label="Посчитать" disabled={m.isPending || (!text.trim() && !image)}>
              {m.isPending ? <Loader2 className="animate-spin" /> : <Send />}
            </Button>
          </div>
        </form>
      </section>

      <section className="mt-6">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="font-semibold">Приёмы пищи</h2>
          {entries.length > 0 && (
            <Button variant="ghost" size="sm" className="rounded-full gap-1.5" onClick={undoLast}>
              <Undo2 className="size-4" /> Отменить последнее
            </Button>
          )}
        </div>
        {entries.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">За этот день пока ничего нет</p>
        ) : (
          <ul className="grid gap-2">
            {entries.map((e) => (
              <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl border bg-card p-3">
                <div className="min-w-0">
                  <div className="truncate font-medium">{e.name} <span className="text-xs text-muted-foreground">· {Math.round(e.grams)} г · {e.time}</span></div>
                  <div className="text-xs text-muted-foreground">Б {Math.round(e.protein)} · Ж {Math.round(e.fat)} · У {Math.round(e.carbs)}</div>
                </div>
                <div className="flex items-center gap-1">
                  <span className="font-semibold text-primary tabular-nums">{Math.round(e.kcal)}</span>
                  <Button variant="ghost" size="icon" aria-label="Удалить" onClick={() => setEntries(entries.filter((x) => x.id !== e.id))}><Trash2 className="size-4" /></Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
