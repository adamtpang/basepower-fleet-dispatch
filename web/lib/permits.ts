import { readFileSync } from "node:fs";
import { join } from "node:path";

// data/permit-clock.json is written by scripts/permit-clock.py from the City of Austin's open permit records.
// It is read once, at build time, so the page ships as plain HTML with the numbers already in it.
type Within = { eligible: number; done: number; share: number | null };
type Summary = { permits: number; step1: { median: number | null; p90: number | null }; step2Finished: { n: number; median: number | null; p90: number | null }; within: Record<string, Within> };
export type PermitClock = {
  asOf: string; built: string; start: string; baseEarlier: number;
  source: { title: string; url: string; filter: string };
  base: Summary;
  open: { total: number; medianAge: number | null; buckets: { label: string; n: number }[] };
  weeks: { week: string; issued: number }[];
  months: { month: string; issued: number; step1Median: number | null; step1P90: number | null; final: number; within45: Within; within60: Within }[];
  zips: { zip: string; permits: number; step1Median: number | null; within45: Within; open: number }[];
  step1Histogram: { days: number; n: number }[];
  peers: Summary & { label: string; installers: number; largest: { name: string; permits: number }[] };
};

export const MIN_SHARE = 15; // a percentage from fewer permits than this is not worth printing
export const MIN_ZIP = 15;

export function loadPermits(): PermitClock {
  return JSON.parse(readFileSync(join(process.cwd(), "..", "data", "permit-clock.json"), "utf8"));
}

export const count = (n: number) => n.toLocaleString("en-US");
export const days = (v: number | null) => (v == null ? "none yet" : `${Number.isInteger(v) ? v : v.toFixed(1)} days`);
export const whole = (v: number | null) => (v == null ? "-" : Number.isInteger(v) ? String(v) : v.toFixed(1));
export const share = (w: Within) => (w.share == null || w.eligible < MIN_SHARE ? "too few yet" : `${Math.round(w.share * 100)}%`);
const utc = (iso: string) => new Date(iso + "T12:00:00Z");
export const longDate = (iso: string) => utc(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const shortDate = (iso: string) => utc(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
export const monthName = (ym: string) => utc(ym + "-01").toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" });
