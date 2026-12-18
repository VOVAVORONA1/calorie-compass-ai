import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { ChefHat, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { suggestMeals } from "@/lib/ai.functions";
import { totals, useDay, useGoals } from "@/lib/store";

export function MealIdeas({ day, today }: { day: string | null; today: string | null }) {
  const [goals] = useGoals();
  const [entries] = useDay(day);
  const t = totals(entries);
  const left = { kcal: Math.max(0, goals.kcal - t.kcal), protein: Math.max(0, goals.protein - t.protein), fat: Math.max(0, goals.fat - t.fat), carbs: Math.max(0, goals.carbs - t.carbs) };
  const [kcal, setKcal] = useState("");
  const [meals, setMeals] = useState("1");
  const [ingredients, setIngredients] = useState("");
  const suggest = useServerFn(suggestMeals);
  const m = useMutation({ mutationFn: suggest, onError: (e) => toast.error(e instanceof Error ? e.message : "Ошибка") });

  const run = (k: number) => {
    if (!Number.isFinite(k) || k < 50 || k > 10000) { toast.error("Укажите от 50 до 10000 ккал"); return; }
    m.mutate({ data: { kcal: k, meals: Math.min(8, Math.max(1, Number(meals) || 1)), ingredients, left } });
  };

  return (
    <section id="meal-ideas" aria-labelledby="meal-ideas-title" className="mt-10 scroll-mt-6 border-t pt-6">
      <h2 id="meal-ideas-title" className="text-2xl font-bold flex items-center gap-2"><ChefHat className="text-primary" />Варианты приёмов пищи</h2>
      <p className="text-sm text-muted-foreground">{day === today ? "Осталось на сегодня" : `Осталось на ${day}`}: {Math.round(left.kcal)} ккал · Б {Math.round(left.protein)} · Ж {Math.round(left.fat)} · У {Math.round(left.carbs)}</p>

      <form className="mt-5 grid gap-4 rounded-3xl border bg-card p-4" onSubmit={(e) => { e.preventDefault(); run(Number(kcal)); }}>
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-1.5"><Label htmlFor="kcal">На сколько калорий</Label><Input id="kcal" type="number" min={50} max={10000} required placeholder="например 600" value={kcal} onChange={(e) => setKcal(e.target.value)} /></div>
          <div className="grid gap-1.5"><Label htmlFor="meals">Сколько приёмов пищи</Label><Input id="meals" type="number" min={1} max={8} value={meals} onChange={(e) => setMeals(e.target.value)} /></div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="ing">Какие ингредиенты есть (необязательно)</Label>
          <Textarea id="ing" maxLength={1000} placeholder="курица, рис, огурцы, яйца…" value={ingredients} onChange={(e) => setIngredients(e.target.value)} />
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button type="submit" disabled={!day || m.isPending || !kcal}>Подобрать</Button>
          <Button type="button" variant="secondary" disabled={!day || m.isPending} onClick={() => run(left.kcal)}>На все оставшиеся ({Math.round(left.kcal)})</Button>
        </div>
      </form>

      {m.isPending && <div className="mt-6 flex items-center justify-center gap-2 text-muted-foreground"><Loader2 className="animate-spin" /> ИИ подбирает блюда…</div>}
      {m.data && (
        <ul className="mt-6 grid gap-3">
          {m.data.ideas.map((i, n) => (
            <li key={n} className="rounded-2xl border bg-card p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                <h3 className="font-semibold">{i.title}</h3>
                <span className="font-bold text-primary">{Math.round(i.kcal)} ккал</span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{i.description}</p>
              <p className="mt-2 text-xs">Б {Math.round(i.protein)} · Ж {Math.round(i.fat)} · У {Math.round(i.carbs)}</p>
              <p className="mt-1 text-xs text-muted-foreground">{i.ingredients.join(", ")}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
