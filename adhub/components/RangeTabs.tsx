import Link from "next/link";
import { RANGES, RangeKey } from "@/lib/range";

export default function RangeTabs({ current }: { current: RangeKey }) {
  return (
    <div className="row" role="group" aria-label="Zeitraum wählen">
      {RANGES.map((r) => (
        <Link key={r.key} href={`/?range=${r.key}`} aria-current={r.key === current ? "true" : undefined}
          className={`tab${r.key === current ? " on" : ""}`}>{r.label}</Link>
      ))}
    </div>
  );
}
