export function projectPlanUsage(input: {
  used: number;
  total: number;
  cost: number;
  consumed: boolean;
}): number {
  const projected = input.used + (input.consumed ? 0 : input.cost);
  return Math.min(input.total, projected);
}
