import Link from "next/link";

import type { OverviewTask, TaskLead } from "@/lib/admin/overview-tasks";
import { cn } from "@/lib/utils/cn";

import { AdminLinkButton } from "./button";
import { PartnerLogo } from "./partner-logo";
import { CalendarIcon, CheckIcon, FileIcon, RefreshIcon } from "./icons";

const ICONS = { file: FileIcon, calendar: CalendarIcon, refresh: RefreshIcon, check: CheckIcon } as const;
const TONE = { red: "bg-(--a-red-soft) text-(--a-red)", grey: "bg-(--a-fill) text-(--a-ink)", green: "bg-(--a-green-soft) text-(--a-green)" } as const;

export function Lead({ lead }: { lead: TaskLead }) {
  if (lead.kind === "partner") return <PartnerLogo name={lead.name} color={lead.color} logoUrl={lead.logoUrl} />;
  const Icon = ICONS[lead.icon];
  return (
    <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-xl", TONE[lead.tone])} aria-hidden>
      <Icon />
    </span>
  );
}

function TaskRow({ task, done, primary }: { task: OverviewTask; done?: boolean; primary?: boolean }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4 pl-4 pr-4 sm:flex-nowrap sm:pl-6 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-(--a-line)">
      <Lead lead={task.lead} />
      <div className={cn("flex min-w-0 flex-1 flex-col gap-1", done && "text-(--a-muted)")}>
        <p className="text-base font-medium leading-[1.2] sm:truncate">{task.title}</p>
        <p className="text-xs leading-[1.4] text-(--a-muted) sm:truncate">{task.detail}</p>
      </div>
      <div className="flex shrink-0 justify-end sm:w-28">
        {task.figure ? (
          <p className={cn("whitespace-nowrap text-right text-[24px] font-bold leading-none", task.figureTone === "red" && !done ? "text-(--a-red)" : done ? "text-(--a-muted)" : "text-(--a-ink)")}>
            {task.figure}
          </p>
        ) : null}
      </div>
      {/* Phones: the action gets its own full-width row under the task. */}
      <div className="flex w-full justify-end max-sm:empty:hidden sm:w-[168px] sm:shrink-0">
        {task.action ? (
          done ? (
            <Link href={task.action.href} className="flex items-center px-4 py-3 text-base font-medium leading-[1.5] text-(--a-muted)">
              {task.action.label}
            </Link>
          ) : (
            <AdminLinkButton
              href={task.action.href}
              variant={primary ? "primary" : "soft"}
              className="flex-1"
            >
              {task.action.label}
            </AdminLinkButton>
          )
        ) : null}
      </div>
    </li>
  );
}

export function TaskGroup({ title, hint, tasks, done, primaryFirst }: { title: string; hint?: string; tasks: OverviewTask[]; done?: boolean; primaryFirst?: boolean }) {
  if (tasks.length === 0) return null;
  return (
    <section className="flex flex-col gap-3" aria-label={title}>
      <div className="flex items-center gap-2">
        <h2 className="text-base font-medium leading-[1.2]">{title}</h2>
        {hint ? <p className="text-xs leading-[1.4] text-(--a-muted)">{hint}</p> : null}
      </div>
      <ul
        className={cn(
          "flex flex-col rounded-3xl border border-(--a-line)",
          done ? "bg-(--a-fill-soft)" : "bg-white shadow-(--a-elev-1)",
        )}
      >
        {tasks.map((task, index) => (
          <TaskRow key={task.id} task={task} done={done} primary={primaryFirst && index === 0} />
        ))}
      </ul>
    </section>
  );
}
