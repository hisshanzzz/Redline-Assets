import { cn } from "@/lib/utils";
import { ComplianceFindingStatus, RegulationUpdateStatus } from "@workspace/api-client-react/api.schemas";

interface StatusBadgeProps {
  status: ComplianceFindingStatus | RegulationUpdateStatus | string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  let label = status;
  let colorClasses = "bg-muted text-muted-foreground border-muted-border";

  switch (status) {
    case "compliant":
    case "processed":
      label = status === "compliant" ? "Compliant" : "Processed";
      colorClasses = "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20";
      break;
    case "at_risk":
    case "escalated":
      label = status === "at_risk" ? "At Risk" : "Escalated";
      colorClasses = "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20";
      break;
    case "non_compliant":
      label = "Non-Compliant";
      colorClasses = "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/20";
      break;
    case "needs_clarification":
      label = "Needs Clarification";
      colorClasses = "bg-slate-500/15 text-slate-700 dark:text-slate-400 border-slate-500/20";
      break;
    case "relevant":
      label = "Relevant";
      colorClasses = "bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 border-cyan-500/20";
      break;
    case "pending":
      label = "Pending";
      colorClasses = "bg-muted text-muted-foreground border-border";
      break;
    case "irrelevant":
      label = "Irrelevant";
      colorClasses = "bg-gray-500/10 text-gray-500 border-gray-500/20 opacity-70";
      break;
  }

  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium tracking-wide uppercase border font-mono whitespace-nowrap",
        colorClasses,
        className
      )}
    >
      {label}
    </span>
  );
}
