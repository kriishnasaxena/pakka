import type { Status } from "@/lib/proposal";

const STYLES: Record<Status, string> = {
  draft: "bg-stone-100 text-stone-600",
  sent: "bg-blue-50 text-blue-700",
  viewed: "bg-amber-50 text-amber-700",
  accepted: "bg-emerald-50 text-emerald-700",
  declined: "bg-red-50 text-red-700",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STYLES[status]}`}>
      {status === "accepted" ? "signed" : status}
    </span>
  );
}
