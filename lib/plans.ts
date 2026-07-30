export type PlanId = "anonimo" | "registrado" | "pro";

/** Límite de comprobaciones por día. `null` = ilimitado. */
export const PLAN_LIMITS: Record<PlanId, number | null> = {
  anonimo: 1,
  registrado: 3,
  pro: null,
};

export const PLAN_LABELS: Record<PlanId, string> = {
  anonimo: "Sin registro",
  registrado: "Registrado",
  pro: "Pro",
};

export const PLAN_PRICES: Record<PlanId, string> = {
  anonimo: "Gratis",
  registrado: "Gratis",
  pro: "10 €/año",
};
