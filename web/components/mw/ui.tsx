import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/components/panelo-ui/lib/utils";

/* megawatt's pieces, drawn the way Panelo UI draws a dashboard: one soft card surface, a hairline ring, a 16px
   radius, tabular figures, and colour only where it carries data. All of them render on the server as plain HTML
   and SVG, so every page reads with JavaScript off. */

export function Panel({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("relative min-w-0 rounded-[16px] bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-foreground/[0.06]", className)} {...props} />;
}

export function PanelHead({ title, sub, id }: { title: string; sub?: ReactNode; id?: string }) {
  return (
    <div className="px-5 pt-5 sm:px-6">
      <h2 id={id} className="text-[18.5px] leading-6 font-medium tracking-[-0.01em] text-balance">{title}</h2>
      {sub ? <p className="mt-1.5 max-w-[42rem] text-[13.5px] leading-5 text-muted-foreground">{sub}</p> : null}
    </div>
  );
}

export function Stat({ label, value, unit, sub }: { label: string; value: ReactNode; unit?: string; sub?: ReactNode }) {
  return (
    <div className="min-w-0 px-5 py-4 sm:px-6">
      <p className="text-[12.5px] leading-4 text-muted-foreground">{label}</p>
      <p className="mt-2 text-[30px] leading-9 font-medium tracking-[-0.02em] tabular-nums">
        {value}
        {unit ? <span className="ml-1 text-[14px] font-normal tracking-normal text-muted-foreground">{unit}</span> : null}
      </p>
      {sub ? <p className="mt-1 text-[12.5px] leading-4 text-muted-foreground">{sub}</p> : null}
    </div>
  );
}

export function StatRow({ children, className }: { children: ReactNode; className?: string }) {
  return <Panel className={cn("grid grid-cols-2 divide-foreground/[0.06] md:grid-cols-4 md:divide-x [&>*:nth-child(odd)]:border-r [&>*:nth-child(odd)]:border-foreground/[0.06] md:[&>*:nth-child(odd)]:border-r-0 [&>*:nth-child(n+3)]:border-t [&>*:nth-child(n+3)]:border-foreground/[0.06] md:[&>*:nth-child(n+3)]:border-t-0", className)}>{children}</Panel>;
}

const TONES = { blue: "bg-tone-blue-bg text-tone-blue-fg ring-tone-blue-border", green: "bg-tone-green-bg text-tone-green-fg ring-tone-green-border", orange: "bg-tone-orange-bg text-tone-orange-fg ring-tone-orange-border", plain: "bg-muted text-foreground ring-border" } as const;

/** A sentence that says what the numbers mean. */
export function Note({ tone = "plain", children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return <p className={cn("rounded-xl px-4 py-3 text-[14px] leading-[1.5] ring-1 ring-inset", TONES[tone])}>{children}</p>;
}

export function Small({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("max-w-[42rem] text-[12.5px] leading-5 text-muted-foreground", className)}>{children}</p>;
}

/** A table with a text first column and right-aligned figures after it. Scrolls sideways inside its card on a phone. */
export function DataTable({ head, rows, caption }: { head: string[]; rows: ReactNode[][]; caption?: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[30rem] border-collapse text-[13.5px] leading-5 tabular-nums">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead>
          <tr className="border-y border-foreground/[0.06] bg-muted/50 text-left text-[12px] text-muted-foreground">
            {head.map((h, i) => <th key={h} scope="col" className={cn("px-5 py-2.5 font-medium whitespace-nowrap sm:px-6", i > 0 && "text-right")}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, k) => (
            <tr key={k} className="border-b border-foreground/[0.06] last:border-0">
              {r.map((c, i) => <td key={i} className={cn("px-5 py-2.5 whitespace-nowrap sm:px-6", i > 0 ? "text-right" : "font-medium")}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Vertical bars from a list of values. `label` returns the text under a bar, or nothing to skip it. */
export function Bars<T>({ items, value, label, title, color = "var(--tone-blue-solid)", height = 190 }: { items: T[]; value: (t: T) => number; label: (t: T, i: number) => string | null; title: (t: T) => string; color?: string; height?: number }) {
  const W = 720, pad = 8, base = height - 26, top = Math.max(...items.map(value), 1), bw = (W - pad * 2) / items.length;
  const lines = [0.25, 0.5, 0.75, 1];
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="block h-auto w-full" role="img" aria-label={`Bar chart, ${items.length} bars, highest ${top.toLocaleString("en-US")}`}>
      {lines.map((f) => <line key={f} x1={pad} x2={W - pad} y1={base - (base - 14) * f} y2={base - (base - 14) * f} stroke="var(--border)" strokeDasharray="2 4" />)}
      <text x={W - pad} y={10} textAnchor="end" className="fill-muted-foreground text-[10px]">{top.toLocaleString("en-US")}</text>
      {items.map((it, i) => {
        const v = value(it), h = ((base - 14) * v) / top, text = label(it, i);
        return (
          <g key={i}>
            <rect x={pad + i * bw + bw * 0.14} y={base - h} width={bw * 0.72} height={Math.max(h, v > 0 ? 1.5 : 0)} rx={Math.min(3, bw * 0.3)} fill={color}><title>{title(it)}</title></rect>
            {text ? <text x={pad + i * bw + bw / 2} y={height - 8} textAnchor="middle" className="fill-muted-foreground text-[10.5px]">{text}</text> : null}
          </g>
        );
      })}
      <line x1={pad} x2={W - pad} y1={base} y2={base} stroke="var(--border)" />
    </svg>
  );
}

/** One horizontal bar split into parts, with a legend under it. */
export function Split({ parts }: { parts: { label: string; n: number; color: string }[] }) {
  const total = parts.reduce((s, p) => s + p.n, 0) || 1;
  return (
    <div>
      <div className="flex h-3 overflow-hidden rounded-full bg-muted" role="img" aria-label={parts.map((p) => `${p.label}: ${p.n}`).join(", ")}>
        {parts.map((p) => <span key={p.label} style={{ width: `${(p.n / total) * 100}%`, background: p.color }} />)}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 md:grid-cols-4">
        {parts.map((p) => (
          <li key={p.label} className="min-w-0">
            <p className="flex items-center gap-1.5 text-[12.5px] leading-4 text-muted-foreground"><i className="size-2 shrink-0 rounded-full" style={{ background: p.color }} />{p.label}</p>
            <p className="mt-1 text-[22px] leading-7 font-medium tabular-nums">{p.n.toLocaleString("en-US")}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
