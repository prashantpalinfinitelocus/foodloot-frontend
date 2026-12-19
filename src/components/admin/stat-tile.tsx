import { cn } from "@/lib/utils/cn";

export function StatTile({ label, value, tone = "default", note }: { label: string; value: string; tone?: "default" | "alert" | "good"; note?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-3xl border border-(--a-line) bg-white p-5 shadow-(--a-elev-1)">
      <span className="text-xs font-bold uppercase tracking-[0.72px] text-(--a-muted)">{label}</span>
      <span className={cn("text-[24px] font-bold leading-none", tone === "alert" && "text-(--a-red)", tone === "good" && "text-(--a-green)")}>{value}</span>
      {note ? <span className="text-xs text-(--a-muted)">{note}</span> : null}
    </div>
  );
}
