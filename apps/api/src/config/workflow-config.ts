import type { WorkflowConfig } from "@hiqore/shared-types";

export const WF_CONTRAT_VALID: WorkflowConfig = {
  code: "WF_CONTRAT_VALID",
  steps: {
    SAISIE: {
      label: "Saisie",
      actor: { type: "role", role: "RH_GESTIONNAIRE" },
      actions: ["SUBMIT"],
    },
    VALID_N1: {
      label: "Validation N+1",
      actor: { type: "manager" },
      actions: ["APPROVE", "REJECT", "ASK_INFO"],
      delayHours: 48,
      escalateTo: "RH_MANAGER",
    },
    VALID_DRH: {
      label: "Validation DRH",
      actor: { type: "role", role: "DRH" },
      actions: ["APPROVE", "REJECT"],
      condition: { field: "base_salary", op: ">=", value: 50000 },
    },
    SIGNE: {
      label: "Signature",
      actor: { type: "signataire" },
      actions: ["SIGN"],
    },
  },
  transitions: {
    "SAISIE:SUBMIT": "VALID_N1",
    "VALID_N1:APPROVE": "VALID_DRH",
    "VALID_N1:REJECT": "SAISIE",
    "VALID_DRH:APPROVE": "SIGNE",
    "SIGNE:SIGN": "DONE",
  },
};

export const WORKFLOW_CONFIGS: Record<string, WorkflowConfig> = {
  WF_CONTRAT_VALID,
};

export function getWorkflowConfig(wfCode: string): WorkflowConfig {
  const config = WORKFLOW_CONFIGS[wfCode];
  if (!config) {
    throw new Error(`Unknown workflow: ${wfCode}`);
  }
  return config;
}
