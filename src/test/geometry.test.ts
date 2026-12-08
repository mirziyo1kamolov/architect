import { describe, it, expect } from "vitest";
import { roomArea, polygonArea, overlapArea, validateLayout, summarize, autoLayout, snap } from "@/lib/geometry";

const r = (id: string, x: number, y: number, width: number, length: number, floor = 1, target_area?: number) => ({ id, name: id, floor, x, y, width, length, target_area });

describe("geometry", () => {
  it("rectangular area = width × length, rounded to 0.01", () => {
    expect(roomArea({ width: 4.2, length: 3.5 })).toBe(14.7);
    expect(roomArea({ width: 3.33, length: 3.33 })).toBe(11.09);
  });
  it("zero or negative dimensions give 0 area", () => {
    expect(roomArea({ width: 0, length: 5 })).toBe(0);
    expect(roomArea({ width: -2, length: 5 })).toBe(0);
  });
  it("polygon area via shoelace", () => {
    expect(polygonArea([[0, 0], [4, 0], [4, 3], [0, 3]])).toBe(12);
    expect(polygonArea([[0, 0], [4, 0], [0, 3]])).toBe(6);
  });
  it("detects overlap but not touching edges", () => {
    expect(overlapArea(r("a", 0, 0, 4, 4), r("b", 3, 3, 4, 4))).toBe(1);
    expect(overlapArea(r("a", 0, 0, 4, 4), r("b", 4, 0, 4, 4))).toBe(0);
  });
  it("ignores overlap on different floors", () => {
    const w = validateLayout([r("a", 0, 0, 4, 4, 1), r("b", 0, 0, 4, 4, 2)], { width: 20, length: 20 });
    expect(w.filter((x) => x.code === "overlap")).toHaveLength(0);
  });
  it("flags out-of-bounds, invalid dims and area mismatch", () => {
    const w = validateLayout([r("a", 18, 0, 4, 4), r("b", 0, 10, 0, 3), r("c", 0, 0, 3, 3, 1, 20)], { width: 20, length: 20 });
    const codes = w.map((x) => x.code).sort();
    expect(codes).toEqual(["area_mismatch", "invalid_dimension", "out_of_bounds"]);
  });
  it("reports missing boundary instead of claiming validation", () => {
    expect(validateLayout([], null).map((w) => w.code)).toEqual(["no_boundary"]);
  });
  it("summary totals per floor and footprint", () => {
    const s = summarize([r("a", 0, 0, 4, 5), r("b", 4, 0, 3, 3), r("c", 0, 0, 5, 5, 2)], { width: 15, length: 20 });
    expect(s.netArea).toBe(54);
    expect(s.perFloor).toEqual({ 1: 29, 2: 25 });
    expect(s.footprint).toBe(35);
    expect(s.plotArea).toBe(300);
  });
  it("autoLayout produces no overlaps and stays within width", () => {
    const placed = autoLayout([{ width: 5, length: 4 }, { width: 4, length: 3 }, { width: 6, length: 3 }], 10).map((p, i) => ({ ...p, id: String(i), name: String(i), floor: 1 }));
    const w = validateLayout(placed, { width: 10, length: 50 });
    expect(w).toHaveLength(0);
  });
  it("snap to 10 cm grid", () => {
    expect(snap(3.14)).toBe(3.1);
    expect(snap(3.16)).toBe(3.2);
  });
});
