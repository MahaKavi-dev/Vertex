export function formatRunValue(val: unknown, unit = ""): string {
  if (val === null || val === undefined || val === "") return "—";
  const num = Number(val);
  if (isNaN(num)) return "—";
  return `${num.toFixed(2)}${unit ? " " + unit : ""}`;
}

export function calculateDelta(
  val1: unknown,
  val2: unknown,
  unit = ""
): { text: string; direction: "up" | "down" | "neutral" | "none" } {
  const n1 = Number(val1);
  const n2 = Number(val2);
  if (
    val1 === null ||
    val1 === undefined ||
    isNaN(n1) ||
    val2 === null ||
    val2 === undefined ||
    isNaN(n2)
  ) {
    return { text: "—", direction: "none" };
  }
  const diff = n2 - n1;
  if (Math.abs(diff) < 0.001) {
    return { text: `0.00${unit ? " " + unit : ""}`, direction: "neutral" };
  }
  const sign = diff > 0 ? "+" : "";
  const direction = diff > 0 ? "up" : "down";
  return { text: `${sign}${diff.toFixed(2)}${unit ? " " + unit : ""}`, direction };
}
