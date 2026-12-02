import Link from "next/link";
import { RANGES, RangeKey } from "@/lib/range";

export default function RangeTabs({ current }: { current: RangeKey }) {
  return (
    <div className="row" role="tablist" aria-label="Zeitraum">
      {RANGES.map((r) => (
        <Link key={r.key} href={`/?range=${r.key}`} role="tab" aria-selected={r.key === current}
          className={`tab${r.key === current ? " on" : ""}`}>{r.label}</Link>
      ))}
    </div>
  );
}
