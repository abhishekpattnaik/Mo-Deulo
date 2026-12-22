export type StatusTone = "success" | "warning" | "error" | "neutral";

const TONES: Record<StatusTone, string> = {
  success: "bg-green-100 text-success",
  warning: "bg-amber-100 text-warning",
  error: "bg-red-100 text-error",
  neutral: "bg-subtle text-ink-2",
};

export function StatusPill({ label, tone }: { label: string; tone: StatusTone }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${TONES[tone]}`}>
      {label}
    </span>
  );
}
