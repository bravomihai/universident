export function getCancellationReputationTone(count: number) {
  if (count >= 4) return "red";
  if (count >= 2) return "yellow";
  return "green";
}
