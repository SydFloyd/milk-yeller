import { describe, expect, it } from "vitest";
import { formatDate, readingTime } from "./format";

describe("formatDate", () => {
  it("formats ISO dates in UTC", () => {
    expect(formatDate("2026-07-28")).toBe("July 28, 2026");
    expect(formatDate("2026-07-28", true)).toBe("Jul 2026");
  });
});

describe("readingTime", () => {
  it("always returns at least one minute", () => {
    expect(readingTime("A brief note.")).toBe(1);
  });

  it("uses an editorial reading pace", () => {
    expect(readingTime(Array.from({ length: 440 }, () => "word").join(" "))).toBe(2);
  });
});
