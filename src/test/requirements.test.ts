import { describe, it, expect } from "vitest";
import { validateRequirements } from "@/lib/requirements";

describe("questionnaire validation", () => {
  it("accepts unknown (empty) plot dimensions", () => {
    expect(validateRequirements({ floors: 1 })).toEqual([]);
  });
  it("requires both plot sides or neither", () => {
    expect(validateRequirements({ plot_width: 10, plot_length: null }).map((i) => i.step)).toContain(3);
  });
  it("rejects per-floor area bigger than plot", () => {
    const issues = validateRequirements({ plot_width: 10, plot_length: 10, floors: 1, target_area: 150 });
    expect(issues.some((i) => i.step === 4)).toBe(true);
    expect(validateRequirements({ plot_width: 10, plot_length: 10, floors: 2, target_area: 150 })).toEqual([]);
  });
  it("rejects non-integer or zero floors", () => {
    expect(validateRequirements({ floors: 0 }).length).toBe(1);
    expect(validateRequirements({ floors: 1.5 }).length).toBe(1);
  });
  it("rejects negative room area and empty names", () => {
    const issues = validateRequirements({ rooms: [{ category: "bedroom", name: "", quantity: 1, target_area: -3, mandatory: true }] });
    expect(issues).toHaveLength(2);
  });
});
