import { useEffect, useState, useCallback } from "react";
import { z } from "zod";
import type { FoodItem } from "./ai.functions";

export type Goals = { kcal: number; protein: number; fat: number; carbs: number };
export type Entry = FoodItem & { id: string; time: string; batch?: string };

export const DEFAULT_GOALS: Goals = { kcal: 2000, protein: 120, fat: 65, carbs: 230 };
const amount = z.number().finite().nonnegative();
export const goalsSchema = z.object({ kcal: amount.positive(), protein: amount, fat: amount, carbs: amount });
export const foodSchema = z.object({ name: z.string().trim().min(1).max(200), grams: amount.positive(), kcal: amount, protein: amount, fat: amount, carbs: amount });
const entrySchema = foodSchema.extend({ id: z.string(), time: z.string(), batch: z.string().optional() }).transform(({ batch, ...entry }): Entry => batch === undefined ? entry : { ...entry, batch });
const storedEntriesSchema = z.array(z.unknown()).transform((values) => values.flatMap((value) => {
  const entry = entrySchema.safeParse(value);
  return entry.success ? [entry.data] : [];
}));
export function validDay(value: string | undefined): string | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : undefined;
}
const STORE_EVENT = "cal:updated";

/** Day key YYYY-MM-DD in Kyiv time; the day switches at 00:00 Europe/Kyiv. */
export function kyivDateKey(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export function gaugeColor(kcal: number, goal: number): "over" | "high" | "start" | "empty" {
  if (goal > 0 && kcal > goal) return "over";
  if (goal > 0 && kcal > goal / 2) return "high";
  if (kcal > 0) return "start";
  return "empty";
}

const read = <T,>(k: string, schema: z.ZodType<T>, f: T): T => {
  try {
    const v = localStorage.getItem(k);
    if (!v) return f;
    const parsed = schema.safeParse(JSON.parse(v));
    return parsed.success ? parsed.data : f;
  } catch {
    return f;
  }
};

function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { throw new Error("Не удалось сохранить. Разрешите хранение данных в браузере и проверьте свободное место."); }
  window.dispatchEvent(new Event(STORE_EVENT));
}

export function useToday() {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    setToday(kyivDateKey());
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      setToday(kyivDateKey());
      const now = Date.now();
      let low = now, high = now + 26 * 60 * 60 * 1000;
      const key = kyivDateKey(new Date(now));
      while (high - low > 1) {
        const mid = Math.floor((low + high) / 2);
        if (kyivDateKey(new Date(mid)) === key) low = mid; else high = mid;
      }
      clearTimeout(timer);
      timer = setTimeout(update, high - now);
    };
    update();
    document.addEventListener("visibilitychange", update);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", update); };
  }, []);
  return today;
}

export function useGoals() {
  const [goals, setGoals] = useState<Goals>(DEFAULT_GOALS);
  useEffect(() => {
    const sync = () => setGoals(read("cal:goals", goalsSchema, DEFAULT_GOALS));
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(STORE_EVENT, sync);
    return () => { window.removeEventListener("storage", sync); window.removeEventListener(STORE_EVENT, sync); };
  }, []);
  const save = useCallback((g: Goals) => {
    const valid = goalsSchema.parse(g);
    write("cal:goals", valid);
    setGoals(valid);
  }, []);
  return [goals, save] as const;
}

export function useDay(day: string | null) {
  const [entries, setEntries] = useState<Entry[]>([]);
  useEffect(() => {
    const sync = () => setEntries(day ? read(`cal:day:${day}`, storedEntriesSchema, []) : []);
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(STORE_EVENT, sync);
    return () => { window.removeEventListener("storage", sync); window.removeEventListener(STORE_EVENT, sync); };
  }, [day]);
  const save = useCallback(
    (change: Entry[] | ((previous: Entry[]) => Entry[]), targetDay = day) => {
      if (!targetDay) throw new Error("Дождитесь загрузки дневника");
      const key = `cal:day:${targetDay}`;
      const previous = read(key, storedEntriesSchema, []);
      const list = z.array(entrySchema).parse(typeof change === "function" ? change(previous) : change);
      write(key, list);
    },
    [day],
  );
  return [entries, save] as const;
}

export function totals(list: { kcal: number; protein: number; fat: number; carbs: number }[]) {
  return list.reduce(
    (a, e) => ({ kcal: a.kcal + e.kcal, protein: a.protein + e.protein, fat: a.fat + e.fat, carbs: a.carbs + e.carbs }),
    { kcal: 0, protein: 0, fat: 0, carbs: 0 },
  );
}

/** Убирает последнее добавление: все записи, добавленные одним разом (одна партия). */
export function removeLastBatch<T extends { id: string; batch?: string }>(list: T[]): T[] {
  const last = list[list.length - 1];
  if (!last) return list;
  return last.batch ? list.filter((e) => e.batch !== last.batch) : list.slice(0, -1);
}
