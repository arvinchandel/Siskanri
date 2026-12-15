import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import type { IssueSummaryOut } from "../../api/types";
import { formatTicketId } from "../student/studentTheme";

interface DutyCalendarCardProps {
  issues: IssueSummaryOut[];
  onSelectIssue: (issueId: number) => void;
}

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function DutyCalendarCard({ issues, onSelectIssue }: DutyCalendarCardProps) {
  const today = useMemo(() => new Date(), []);
  const [viewMonth, setViewMonth] = useState<Date>(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedKey, setSelectedKey] = useState<string>(() => dateKey(today));

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const monthLabel = viewMonth.toLocaleString("en-US", {
    month: "long",
    year: "numeric"
  });

  // Monday-first offset (0 = Mon ... 6 = Sun)
  const firstDayJs = new Date(year, month, 1).getDay();
  const startOffset = (firstDayJs + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Map YYYY-MM-DD -> issues due or opened on that date
  const issuesByDay = useMemo(() => {
    const map = new Map<string, IssueSummaryOut[]>();
    for (const iss of issues) {
      const targetIso = iss.sla_due_at || iss.created_at;
      if (!targetIso) continue;
      const key = dateKey(new Date(targetIso));
      const list = map.get(key) || [];
      list.push(iss);
      map.set(key, list);
    }
    return map;
  }, [issues]);

  const todayKey = dateKey(today);
  const selectedDayIssues = issuesByDay.get(selectedKey) || [];

  const cells: Array<{ day: number; key: string } | null> = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ day: d, key });
  }

  return (
    <div className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] shadow-[4px_4px_0px_#141416] overflow-hidden">
      {/* Header Bar */}
      <div className="h-9 border-b-2 border-[#141416] px-3 flex items-center justify-between bg-[#F4F3EE]">
        <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-[#141416]">
          <CalendarDays className="w-3.5 h-3.5" />
          <span>FIX CALENDAR</span>
        </div>
        <span className="bg-[#4ADE80] border border-[#141416] rounded px-2 py-0.5 font-mono text-[10px] font-bold text-[#141416]">
          ON DUTY
        </span>
      </div>

      <div className="p-4 space-y-3">
        {/* Month Switcher */}
        <div className="flex items-center justify-between gap-2">
          <span className="font-display text-sm font-bold text-[#141416]">{monthLabel}</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setViewMonth(new Date(today.getFullYear(), today.getMonth(), 1));
                setSelectedKey(todayKey);
              }}
              className="px-2 py-0.5 rounded border border-[#141416] bg-white font-mono text-[10px] font-bold hover:bg-[#FACC15]"
            >
              Today
            </button>
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setViewMonth(new Date(year, month - 1, 1))}
              className="p-1 rounded border border-[#141416] bg-white hover:bg-[#F4F3EE]"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setViewMonth(new Date(year, month + 1, 1))}
              className="p-1 rounded border border-[#141416] bg-white hover:bg-[#F4F3EE]"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 7-Col Weekday + Month Grid */}
        <div className="grid grid-cols-7 gap-1 text-center font-mono text-[11px] tabular-nums">
          {["M", "T", "W", "T", "F", "S", "S"].map((w, i) => (
            <div key={i} className="font-bold text-[#71717A] py-0.5">
              {w}
            </div>
          ))}

          {cells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} className="py-1" />;
            }
            const dayIssues = issuesByDay.get(cell.key) || [];
            const hasOverdue = dayIssues.some((i) => i.is_overdue);
            const isToday = cell.key === todayKey;
            const isSelected = cell.key === selectedKey;

            return (
              <button
                key={cell.key}
                type="button"
                onClick={() => setSelectedKey(cell.key)}
                className={`relative py-1.5 rounded-md border text-[11px] font-bold transition-colors ${
                  isSelected
                    ? "bg-[#141416] text-[#FAFAF7] border-[#141416]"
                    : isToday
                    ? "bg-[#FACC15] text-[#141416] border-[#141416]"
                    : "bg-white text-[#141416] border-transparent hover:border-[#141416]"
                }`}
              >
                {cell.day}
                {dayIssues.length > 0 && (
                  <span
                    className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full ${
                      hasOverdue ? "bg-[#EF4444]" : "bg-[#2563EB]"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Selected Date Deadlines Preview */}
        <div className="pt-2.5 border-t-[1.5px] border-[#E4E4E7] space-y-1.5">
          <div className="font-mono text-[10px] font-bold uppercase text-[#52525B] tabular-nums">
            Target Due · {selectedKey === todayKey ? "Today" : selectedKey} ({selectedDayIssues.length})
          </div>
          {selectedDayIssues.length === 0 ? (
            <p className="text-xs text-[#71717A]">No target deadlines on this day.</p>
          ) : (
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
              {selectedDayIssues.slice(0, 3).map((iss) => (
                <button
                  key={`cal-${iss.id}`}
                  type="button"
                  onClick={() => onSelectIssue(iss.id)}
                  className="w-full text-left rounded-lg border border-[#141416] bg-white px-2.5 py-1.5 hover:bg-[#FEF08A] transition-colors"
                >
                  <div className="flex items-center justify-between font-mono text-[10px] font-bold tabular-nums">
                    <span>{formatTicketId(iss.id)}</span>
                    <span className={iss.is_overdue ? "text-[#EF4444]" : "text-[#2563EB]"}>
                      {iss.is_overdue ? "OVERDUE" : "DUE"}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-[#141416] truncate">
                    {iss.title}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
