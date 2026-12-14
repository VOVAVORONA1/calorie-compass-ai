import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_GOALS, foodSchema, goalsSchema, useDay, useGoals, useToday, totals } from "@/lib/store";

beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); });

describe("live Kyiv day", () => {
  it("changes the counter day exactly at Kyiv midnight", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-14T21:59:59Z"));
    const hook = renderHook(() => useToday());
    expect(hook.result.current).toBe("2026-12-14");
    act(() => vi.advanceTimersByTime(1000));
    expect(hook.result.current).toBe("2026-12-15");
  });
});

describe("persistent goals", () => {
  it("keeps all goals after leaving and opening the app again", () => {
    const goals = { kcal: 2450, protein: 150, fat: 75, carbs: 260 };
    const first = renderHook(() => useGoals());
    act(() => first.result.current[1](goals));
    first.unmount();
    const second = renderHook(() => useGoals());
    expect(second.result.current[0]).toEqual(goals);
  });
  it("synchronizes goals between pages", () => {
    const first = renderHook(() => useGoals());
    const second = renderHook(() => useGoals());
    act(() => first.result.current[1]({ ...DEFAULT_GOALS, kcal: 2700 }));
    expect(second.result.current[0].kcal).toBe(2700);
  });
  it("recovers from malformed saved goals", () => {
    localStorage.setItem("cal:goals", JSON.stringify({ kcal: "bad" }));
    expect(renderHook(() => useGoals()).result.current[0]).toEqual(DEFAULT_GOALS);
  });
  it("does not report a saved goal when storage is unavailable", () => {
    const hook = renderHook(() => useGoals());
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("full"); });
    expect(() => act(() => hook.result.current[1]({ ...DEFAULT_GOALS, kcal: 2500 }))).toThrow("Не удалось сохранить");
    expect(hook.result.current[0]).toEqual(DEFAULT_GOALS);
  });
});

describe("manual entries and day isolation", () => {
  const item = { id: "1", time: "12:00", name: "Овсянка", grams: 200, kcal: 300, protein: 10, fat: 8, carbs: 45 };
  it("adds a manual portion and includes its exact KBJU in totals", () => {
    expect(foodSchema.parse(item)).toMatchObject({ grams: 200, kcal: 300 });
    const hook = renderHook(() => useDay("2026-12-14"));
    act(() => hook.result.current[1]((previous) => [...previous, item]));
    expect(totals(hook.result.current[0])).toEqual({ kcal: 300, protein: 10, fat: 8, carbs: 45 });
    hook.unmount();
    expect(renderHook(() => useDay("2026-12-14")).result.current[0]).toEqual([item]);
  });
  it("writes late AI results to the requested day without erasing new manual entries", () => {
    const hook = renderHook(({ day }) => useDay(day), { initialProps: { day: "2026-12-14" } });
    act(() => hook.result.current[1]((previous) => [...previous, item]));
    hook.rerender({ day: "2026-12-15" });
    act(() => hook.result.current[1]((previous) => [...previous, { ...item, id: "2" }], "2026-12-14"));
    expect(hook.result.current[0]).toEqual([]);
    hook.rerender({ day: "2026-12-14" });
    expect(hook.result.current[0].map((entry) => entry.id)).toEqual(["1", "2"]);
  });
  it("rejects blank names, invalid weight and negative KBJU", () => {
    expect(foodSchema.safeParse({ ...item, name: " " }).success).toBe(false);
    expect(foodSchema.safeParse({ ...item, grams: 0 }).success).toBe(false);
    expect(foodSchema.safeParse({ ...item, kcal: -1 }).success).toBe(false);
    expect(foodSchema.safeParse({ ...item, protein: Number.NaN }).success).toBe(false);
    expect(goalsSchema.safeParse({ ...DEFAULT_GOALS, kcal: 0 }).success).toBe(false);
  });
  it("keeps the visible day when an older toast saves its original day", () => {
    const hook = renderHook(({ day }) => useDay(day), { initialProps: { day: "2026-12-14" } });
    const oldSave = hook.result.current[1];
    act(() => oldSave([item]));
    hook.rerender({ day: "2026-12-15" });
    const next = { ...item, id: "next", kcal: 500 };
    act(() => hook.result.current[1]([next]));
    act(() => oldSave((previous) => previous.filter((entry) => entry.id !== item.id), "2026-12-14"));
    expect(hook.result.current[0]).toEqual([next]);
    hook.rerender({ day: "2026-12-14" });
    expect(hook.result.current[0]).toEqual([]);
  });
  it("keeps valid diary rows if another saved row is malformed", () => {
    localStorage.setItem("cal:day:2026-12-14", JSON.stringify([item, { id: "broken", kcal: "bad" }]));
    const hook = renderHook(() => useDay("2026-12-14"));
    expect(hook.result.current[0]).toEqual([item]);
  });
});