import type { WorkflowConfig } from "@hiqore/shared-types";

export function evaluateStepCondition(
  condition: NonNullable<WorkflowConfig["steps"][string]["condition"]>,
  context: Record<string, unknown>,
): boolean {
  const raw = context[condition.field];
  const left = typeof raw === "string" ? parseFloat(raw) : Number(raw);
  const right = typeof condition.value === "number" ? condition.value : parseFloat(String(condition.value));
  if (Number.isNaN(left) || Number.isNaN(right)) return false;

  switch (condition.op) {
    case ">=":
      return left >= right;
    case "<=":
      return left <= right;
    case ">":
      return left > right;
    case "<":
      return left < right;
    case "==":
      return left === right;
    default:
      return false;
  }
}

export function resolveNextStep(
  config: WorkflowConfig,
  currentStepId: string,
  action: string,
  context: Record<string, unknown>,
): string {
  const key = `${currentStepId}:${action}`;
  const next = config.transitions[key];
  if (!next) {
    throw Object.assign(new Error(`Invalid transition ${key}`), { statusCode: 400 });
  }

  if (currentStepId === "VALID_N1" && action === "APPROVE") {
    const drhStep = config.steps["VALID_DRH"];
    if (drhStep?.condition && !evaluateStepCondition(drhStep.condition, context)) {
      return "SIGNE";
    }
  }

  if (next === "VALID_DRH") {
    const drhStep = config.steps["VALID_DRH"];
    if (drhStep?.condition && !evaluateStepCondition(drhStep.condition, context)) {
      return "SIGNE";
    }
  }

  return next;
}
