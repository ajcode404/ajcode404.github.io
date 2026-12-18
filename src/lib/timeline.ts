import type { TimelineEntry } from "../data/profile";

export type CompanyGroup = { company: string; roles: TimelineEntry[] };

/** Groups consecutive entries for the same company, keeping newest-first order. */
export function groupByCompany(entries: TimelineEntry[]): CompanyGroup[] {
  const groups: CompanyGroup[] = [];
  for (const entry of entries) {
    const last = groups.at(-1);
    if (last && last.company === entry.company) last.roles.push(entry);
    else groups.push({ company: entry.company, roles: [entry] });
  }
  return groups;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-06" -> "Jun 2026" */
export function formatMonth(ym: string): string {
  const [year, month] = ym.split("-").map(Number);
  return `${MONTHS[month - 1]} ${year}`;
}

/** "Jun 2026 – Present" or "Oct 2025 – May 2026" */
export function formatRange(start: string, end: string | null): string {
  return `${formatMonth(start)} – ${end ? formatMonth(end) : "Present"}`;
}
