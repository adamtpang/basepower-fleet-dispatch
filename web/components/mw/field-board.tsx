"use client";

import { useRef, useState } from "react";

import { Bars, DataTable, Note, Panel, PanelHead, Small } from "@/components/mw/ui";
import { cn } from "@/components/panelo-ui/lib/utils";
import { parseCsv, run, STUCK_AFTER, WINDOWS } from "@/lib/field-core.mjs";
import type { Definition, FieldResult, Within } from "@/lib/field-types";

/* The board an operator would look at: one number, the line of stations, the handoffs, the map and the stuck list.
   It is drawn on the server from public Austin records, so it reads with JavaScript off. With JavaScript on, a person
   can load their own file and every view is recomputed in the browser by the same engine. The file never leaves
   the page: nothing is uploaded. */

type Source = { kind: "public" | "sample" | "file"; label: string };
type Points = Record<string, [number, number]>;

const n = (v: number) => v.toLocaleString("en-US");
const d = (v: number | null) => (v == null ? "none yet" : `${Number.isInteger(v) ? v : v.toFixed(1)} days`);
const share = (w: Within) => (w.share == null ? "too few yet" : `${Math.round(w.share * 100)}%`);
const shortDate = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export function FieldBoard({ definition, initial, points, asOf }: { definition: Definition; initial: FieldResult; points: Points; asOf: string }) {
  const [result, setResult] = useState(initial);
  const [source, setSource] = useState<Source>({ kind: "public", label: "Public Austin permit records" });
  const [errors, setErrors] = useState<string[]>([]);
  const file = useRef<HTMLInputElement>(null);

  function load(text: string, next: Source) {
    const parsed = parseCsv(text, definition);
    if (parsed.errors.length && !parsed.units.length) return setErrors(parsed.errors);
    try {
      setResult(run(definition, parsed.units, asOf) as FieldResult);
      setSource(next);
      setErrors(parsed.errors);
    } catch (e) {
      setErrors([(e as Error).message]);
    }
  }
  const reset = () => { setResult(initial); setSource({ kind: "public", label: "Public Austin permit records" }); setErrors([]); if (file.current) file.current.value = ""; };

  const r = result, h = r.headline;
  const measured = r.stations.filter((s) => s.measured);
  const step = Math.max(1, Math.round(r.weeks.length / 7));

  return (
    <div className="space-y-4">
      {/* The file loader sits first, so it is clear which data every panel below is showing. */}
      <Panel className="p-5 sm:p-6" aria-labelledby="h-data">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="min-w-0 flex-1">
            <h2 id="h-data" className="text-label text-muted-foreground">Showing</h2>
            <p className="mt-0.5 text-h4 text-brand" aria-live="polite">{source.label}</p>
          </div>
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded-md bg-primary px-4 text-body font-medium text-primary-foreground hover:bg-green-5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-green-90">
            Load your own file
            <input ref={file} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) f.text().then((t) => load(t, { kind: "file", label: `Your file: ${f.name}` })); }} />
          </label>
          <button type="button" className="min-h-11 rounded-md bg-card px-4 text-body font-medium ring-1 ring-inset ring-border hover:bg-grey-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-90"
            onClick={() => fetch("/data/field/sample-units.csv").then((x) => x.text()).then((t) => load(t, { kind: "sample", label: "Made-up sample with crews (not real data)" }))}>
            Try the made-up sample
          </button>
          {source.kind !== "public" ? <button type="button" className="min-h-11 rounded-md px-3 text-body font-medium underline underline-offset-2 hover:bg-grey-5" onClick={reset}>Back to public data</button> : null}
        </div>
        {errors.length ? <ul className="mt-3 list-disc space-y-1 rounded-lg bg-orange-5 py-3 pl-8 pr-4 text-small text-orange-90" role="alert">{errors.map((e) => <li key={e}>{e}</li>)}</ul> : null}
        {source.kind === "sample" ? <Small className="mt-3">Every unit in this sample is invented. It is here to show the stations and the crew table that public records cannot fill.</Small> : null}
        {source.kind === "file" ? <Small className="mt-3">Your file was read in this browser and was not sent anywhere.</Small> : null}
      </Panel>

      {/* One big number, as on the factory dashboard. */}
      <Panel className="bg-green-90 p-5 text-white sm:p-8" aria-labelledby="h-big">
        <h2 id="h-big" className="text-label text-green-20">{h.label}</h2>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-3">
          <span className="text-[4.5rem] leading-none font-semibold tracking-[-0.03em] text-green-20 tabular-nums sm:text-[6rem]">{h.medianDays == null ? "-" : Number.isInteger(h.medianDays) ? h.medianDays : h.medianDays.toFixed(1)}</span>
          <span className="text-h4">days, median</span>
        </p>
        <p className="mt-3 max-w-[42rem] text-small text-white/85">
          Across the {n(h.finished)} units that have finished. Nine in ten took {d(h.p90Days)} or less. {n(r.inProgress)} more are in progress, and {n(r.stuckUnits)} of those have waited over {STUCK_AFTER} days at one station.
          {r.inProgress > h.finished ? " The finished units are the quicker ones so far, so this number will rise as slower ones close." : ""}
        </p>
      </Panel>

      <Panel aria-labelledby="h-line">
        <PanelHead id="h-line" title="The line" sub={`${r.process.name}, version ${r.process.version}. A station is counted only when the data has a date for it.`} />
        <ol className="grid gap-2 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
          {r.stations.map((s, i) => (
            <li key={s.id} className={cn("rounded-lg p-4", s.measured ? "bg-grey-5" : "border border-dashed border-grey-40")}>
              <p className="text-label text-muted-foreground">Station {i + 1}{s.owner ? ` · ${s.owner}` : ""}</p>
              <p className={cn("mt-1 text-body font-semibold", s.measured ? "text-brand" : "text-grey-60")}>{s.label}</p>
              {s.measured ? (
                <dl className="mt-3 grid grid-cols-3 gap-2 text-caption text-muted-foreground">
                  <div><dt>Reached</dt><dd className="text-[1.25rem] leading-7 font-semibold text-foreground tabular-nums">{n(s.reached ?? 0)}</dd></div>
                  <div><dt>Waiting here</dt><dd className="text-[1.25rem] leading-7 font-semibold text-foreground tabular-nums">{n(s.waiting ?? 0)}</dd></div>
                  <div><dt>Over {STUCK_AFTER} days</dt><dd className={cn("text-[1.25rem] leading-7 font-semibold tabular-nums", (s.stuck ?? 0) > 0 ? "text-orange-90" : "text-foreground")}>{n(s.stuck ?? 0)}</dd></div>
                </dl>
              ) : <p className="mt-3 text-caption text-grey-60">No date for this step in the data shown.</p>}
            </li>
          ))}
        </ol>
        {r.unmeasuredSteps.length ? <div className="px-5 pb-5 sm:px-6 sm:pb-6"><Small>{r.unmeasuredSteps.length} of {r.stations.length} stations are dashed because this data has no date for them. A unit "waiting" at a station has reached it and has no date yet for the next measured one, so the wait covers any dashed stations in between.</Small></div> : null}
      </Panel>

      <Panel aria-labelledby="h-hand">
        <PanelHead id="h-hand" title="Handoffs" sub="Days from one measured station to the next. Each share counts only units old enough to be judged against that window." />
        <div className="mt-4">
          <DataTable caption="Time between stations" head={["Handoff", "Finished", "Median", "Nine in ten within", ...WINDOWS.slice(0, 3).map((w) => `Within ${w} days`)]}
            rows={r.handoffs.map((x) => [<span key="l">{x.label}{x.skipped.length ? <span className="block text-caption font-normal text-muted-foreground">includes: {x.skipped.join(", ").toLowerCase()}</span> : null}</span>, `${n(x.finished)} of ${n(x.started)}`, d(x.median), d(x.p90), ...WINDOWS.slice(0, 3).map((w) => share(x.within[w]))])} />
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel aria-labelledby="h-map">
          <PanelHead id="h-map" title="Where the units are" sub="One circle for each ZIP code. Size is the number of units; orange means some have waited over 90 days." />
          <div className="p-5 pt-3 sm:p-6 sm:pt-3"><ZipMap zips={r.byZip} points={points} /></div>
        </Panel>
        <Panel aria-labelledby="h-stuck">
          <PanelHead id="h-stuck" title="Look at these first" sub={`Units waiting over ${STUCK_AFTER} days at one station, grouped so no single home is pointed at.`} />
          <div className="mt-4">
            {r.stuck.length ? <DataTable caption="Stuck units" head={["ZIP", ...(r.byCrew.length ? ["Crew"] : []), "Waiting at", "Units", "Oldest"]}
              rows={r.stuck.slice(0, 12).map((s) => [s.zip === "other" ? "Other ZIPs" : s.zip, ...(r.byCrew.length ? [s.crew || "-"] : []), s.stationLabel, n(s.units), `${s.oldestDays} days`])} /> : <div className="px-5 pb-5 sm:px-6"><Note tone="green">Nothing has waited over {STUCK_AFTER} days.</Note></div>}
          </div>
          {r.stuck.length > 12 ? <div className="p-5 sm:px-6"><Small>{r.stuck.length - 12} more groups not shown.</Small></div> : null}
        </Panel>
      </div>

      {r.byCrew.length ? (
        <Panel aria-labelledby="h-crew">
          <PanelHead id="h-crew" title="By crew" sub="This table appears when the data has a crew column." />
          <div className="mt-4"><DataTable caption="Units by crew" head={["Crew", "Units", "Finished", "In progress", "Over 90 days", "Median, start to finish"]} rows={r.byCrew.map((c) => [c.crew ?? "-", n(c.units), n(c.finished), n(c.open), n(c.stuck), d(c.medianDays)])} /></div>
        </Panel>
      ) : null}

      <Panel aria-labelledby="h-week">
        <PanelHead id="h-week" title="Units finished each week" sub={`Units reaching the last measured station (${measured[measured.length - 1]?.label.toLowerCase()}). Weeks start on Monday.`} />
        <div className="p-5 pt-4 sm:p-6 sm:pt-4"><Bars items={r.weeks} value={(w) => w.finished} label={(w, i) => (i % step === 0 ? shortDate(w.week) : null)} title={(w) => `Week of ${shortDate(w.week)}: ${w.finished} finished, ${w.started} started`} /></div>
      </Panel>
    </div>
  );
}

/** ZIP codes as circles at their average position. No streets and no homes: one point per ZIP code. */
function ZipMap({ zips, points }: { zips: FieldResult["byZip"]; points: Points }) {
  const shown = zips.filter((z) => points[z.zip]);
  if (!shown.length) return <Small>This data has no ZIP codes that are on the Austin map.</Small>;
  const lat = shown.map((z) => points[z.zip][0]), lon = shown.map((z) => points[z.zip][1]);
  const W = 520, H = 420, pad = 46, k = Math.cos((((Math.min(...lat) + Math.max(...lat)) / 2) * Math.PI) / 180);
  const spanX = (Math.max(...lon) - Math.min(...lon)) * k || 1, spanY = Math.max(...lat) - Math.min(...lat) || 1, s = Math.min((W - pad * 2) / spanX, (H - pad * 2) / spanY);
  const x = (v: number) => W / 2 + (v - (Math.min(...lon) + Math.max(...lon)) / 2) * k * s, y = (v: number) => H / 2 - (v - (Math.min(...lat) + Math.max(...lat)) / 2) * s;
  const top = Math.max(...shown.map((z) => z.units));
  const other = zips.find((z) => z.zip === "other");
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full rounded-lg bg-grey-5" role="img" aria-label={`Map of ${shown.length} Austin ZIP codes sized by number of units`}>
        <text x={W - 12} y={20} textAnchor="end" className="fill-grey-60 text-[11px]">north is up</text>
        {shown.slice().sort((a, b) => b.units - a.units).map((z) => {
          const [la, lo] = points[z.zip], rad = 7 + 20 * Math.sqrt(z.units / top);
          return (
            <g key={z.zip}>
              <circle cx={x(lo)} cy={y(la)} r={rad} fill={z.stuck > 0 ? "var(--bpc-color-orange-40)" : "var(--bpc-color-green-20)"} fillOpacity={0.85} stroke="var(--bpc-color-green-90)" strokeWidth={1}>
                <title>{`${z.zip}: ${z.units} units, ${z.open} in progress, ${z.stuck} over 90 days`}</title>
              </circle>
              <text x={x(lo)} y={y(la) + 3.5} textAnchor="middle" className="fill-green-100 text-[10px] font-semibold">{z.zip}</text>
            </g>
          );
        })}
      </svg>
      <Small className="mt-2">Each circle sits at the average position of that ZIP code's units, not at any home.{other ? ` ${other.units.toLocaleString("en-US")} units in ZIP codes with fewer than 15 are not on the map.` : ""}</Small>
    </div>
  );
}
