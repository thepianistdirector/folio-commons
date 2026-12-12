// A quest key must identify exactly one task across the two active publications.
export function activeTasks(plan) {
  const current = plan.tandunaPublication.taskIds;
  for (const key of Object.keys(plan.foundationTaskIds)) {
    if (Object.hasOwn(current, key)) throw new Error("Overlapping publication key " + key);
  }
  return { ...plan.foundationTaskIds, ...current };
}
