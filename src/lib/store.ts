import { useEffect, useState, useCallback } from "react";
import type { FoodItem } from "./ai.functions";

export type Goals = { kcal: number; protein: number; fat: number; carbs: number };
export type Entry = FoodItem & { id: string; time: string; batch?: string };

export const DEFAULT_GOALS: Goals = { kcal: 2000, protein: 120, fat: 65, carbs: 230 };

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

const read = <T,>(k: string, f: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : f;
  } catch {
    return f;
  }
};

export function useToday() {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    setToday(kyivDateKey());
    const t = setInterval(() => setToday(kyivDateKey()), 20_000);
    return () => clearInterval(t);
  }, []);
  return today;
}

export function useGoals() {
  const [goals, setGoals] = useState<Goals>(DEFAULT_GOALS);
  useEffect(() => setGoals(read("cal:goals", DEFAULT_GOALS)), []);
  const save = useCallback((g: Goals) => {
    setGoals(g);
    localStorage.setItem("cal:goals", JSON.stringify(g));
  }, []);
  return [goals, save] as const;
}

export function useDay(day: string | null) {
  const [entries, setEntries] = useState<Entry[]>([]);
  useEffect(() => {
    if (day) setEntries(read<Entry[]>(`cal:day:${day}`, []));
  }, [day]);
  const save = useCallback(
    (list: Entry[]) => {
      if (!day) return;
      setEntries(list);
      localStorage.setItem(`cal:day:${day}`, JSON.stringify(list));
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
