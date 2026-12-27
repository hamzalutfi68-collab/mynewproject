import Form from "next/form";
import Link from "next/link";
import type { DayRange } from "@/lib/dates";
import { presetRanges, type MetricsFilter } from "@/lib/metrics/filter";

type Props = { path: string; filter: MetricsFilter; stored: DayRange };

export function MetricsFilterForm({ path, filter: { range, query }, stored }: Props) {
  return (
    <section className="card stack" aria-label="فلترة الأرقام">
      <nav className="presets" aria-label="فترات جاهزة">
        {presetRanges(stored).map((preset) => {
          const params = new URLSearchParams({ ...preset.range, ...(query && { q: query }) });
          const active = preset.range.from === range.from && preset.range.to === range.to;
          return (
            <Link key={preset.label} href={`${path}?${params}`} scroll={false} aria-current={active ? "true" : undefined}>
              {preset.label}
            </Link>
          );
        })}
      </nav>
      {/* الـ key بيرجّع يعبّي الخانات لما الفلتر يتغيّر من رابط. */}
      <Form key={`${range.from}|${range.to}|${query}`} action={path} scroll={false} className="filter">
        <label className="field">
          من يوم
          <input name="from" type="date" defaultValue={range.from} min={stored.from} max={stored.to} />
        </label>
        <label className="field">
          ليوم
          <input name="to" type="date" defaultValue={range.to} min={stored.from} max={stored.to} />
        </label>
        <label className="field">
          رقم الحملة أو اسمها
          <input name="q" type="search" dir="auto" defaultValue={query} maxLength={200} />
        </label>
        <button className="button">فلتر</button>
      </Form>
    </section>
  );
}
