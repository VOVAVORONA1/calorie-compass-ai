import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Calendar } from "@/components/ui/calendar";
import { calendarRange } from "@/lib/calendar-range";

describe("Diary calendar month range", () => {
  it("opens the current Kyiv month even when an older diary day was selected", () => {
    const range = calendarRange("2026-12-18", "2026-11-12");
    expect(range.startMonth.getFullYear()).toBe(2026);
    expect(range.startMonth.getMonth()).toBe(11);
    expect(range.startMonth.getDate()).toBe(1);
    expect(range.defaultMonth).toEqual(range.startMonth);
    render(<Calendar mode="single" showOutsideDays={false} {...range} />);
    const previous = screen.getByRole("button", { name: "Go to the Previous Month" });
    expect(previous).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(previous);
    expect(screen.getByText("December 2026")).toBeInTheDocument();
  });

  it("keeps future months available, including the next year", () => {
    render(<Calendar mode="single" showOutsideDays={false} {...calendarRange("2026-12-18", null)} />);
    fireEvent.click(screen.getByRole("button", { name: "Go to the Next Month" }));
    expect(screen.getByText("January 2027")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Go to the Previous Month" })).toBeEnabled();
    expect(calendarRange("2026-12-18", "2027-02-10").defaultMonth.getMonth()).toBe(1);
  });
});