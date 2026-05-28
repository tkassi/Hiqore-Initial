import { describe, expect, it } from "vitest";
import { evaluateCondition, evaluateFormula } from "../../src/utils/expression-parser.js";

describe("expression-parser", () => {
  const ctx = {
    baseSalary: 4000,
    activityRate: 100,
    seniorityYears: 3,
    grossSalary: 4200,
    ssCeiling: 3864,
    overtimeHours: 0,
    taxableNet: 3500,
  };

  it("evaluates prorata formula", () => {
    expect(evaluateFormula("baseSalary * activityRate / 100", ctx)).toBe(4000);
  });

  it("evaluates min capped contribution", () => {
    expect(evaluateFormula("min(grossSalary, ssCeiling) * 0.065", ctx)).toBe(251.16);
  });

  it("evaluates seniority condition", () => {
    expect(evaluateCondition("seniorityYears >= 1", ctx)).toBe(true);
    expect(evaluateCondition("overtimeHours > 0", ctx)).toBe(false);
  });
});
