import { describe, it, expect } from "vitest";
import { kyivDateKey, gaugeColor, removeLastBatch, validDay } from "../lib/store";

describe("kyiv day", () => {
  it("switches at 00:00 Kyiv (winter UTC+2)", () => {
    expect(kyivDateKey(new Date("2026-12-14T21:59:00Z"))).toBe("2026-12-14");
    expect(kyivDateKey(new Date("2026-12-14T22:00:00Z"))).toBe("2026-12-15");
  });
  it("switches at summer Kyiv midnight", () => {
    expect(kyivDateKey(new Date("2026-07-01T20:59:59Z"))).toBe("2026-07-01");
    expect(kyivDateKey(new Date("2026-07-01T21:00:00Z"))).toBe("2026-07-02");
  });
});
describe("calendar dates", () => {
  it("rejects nonexistent dates without crashing the calendar", () => {
    expect(validDay("2026-02-30")).toBeUndefined();
    expect(validDay("2026-99-99")).toBeUndefined();
    expect(validDay("2026-12-14")).toBe("2026-12-14");
  });
});
describe("gauge colors", () => {
  it("grey empty, green start, yellow past half, red over goal", () => {
    expect(gaugeColor(0, 2000)).toBe("empty");
    expect(gaugeColor(500, 2000)).toBe("start");
    expect(gaugeColor(1200, 2000)).toBe("high");
    expect(gaugeColor(2100, 2000)).toBe("over");
  });
});

describe("removeLastBatch", () => {
  type Row = { id: string; batch?: string };
  const e = (id: string, batch?: string): Row => (batch === undefined ? { id } : { id, batch });

  it("убирает все записи последней партии", () => {
    const list = [e("1", "a"), e("2", "b"), e("3", "b")];
    expect(removeLastBatch(list).map((x) => x.id)).toEqual(["1"]);
  });

  it("убирает одну запись, если партии нет", () => {
    expect(removeLastBatch([e("1"), e("2")]).map((x) => x.id)).toEqual(["1"]);
  });

  it("пустой список остаётся пустым", () => {
    expect(removeLastBatch([])).toEqual([]);
  });
});
