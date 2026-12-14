import { describe, it, expect } from "vitest";
import { kyivDateKey, gaugeColor } from "../lib/store";

describe("kyiv day", () => {
  it("switches at 00:00 Kyiv (winter UTC+2)", () => {
    expect(kyivDateKey(new Date("2026-12-14T21:59:00Z"))).toBe("2026-12-14");
    expect(kyivDateKey(new Date("2026-12-14T22:00:00Z"))).toBe("2026-12-15");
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
