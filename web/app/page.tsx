import type { Metadata } from "next";

import { Page } from "@/components/mw/site";
import { Panel, Small } from "@/components/mw/ui";
import { count, loadPermits, shortDate, whole } from "@/lib/permits";
import { AUTHOR } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { title: "megawatt.fun: five things that slow down a home battery company", url: "/" },
};

const CHAIN = [
  ["Five frictions", "where to go, who to convince, parts, money, onboarding"],
  ["Batteries installed sooner", "each day removed is a battery working a day earlier"],
  ["A grid that delivers more", "stored at midday, used at the evening peak"],
  ["Up the scale", "more energy for every person"],
];

export default function Home() {
  const p = loadPermits();
  const w60 = Math.round((p.base.within["60"].share ?? 0) * 100);
  const tools = [
    { href: "/markets", title: "Markets: where to launch next",
      today: "Each new state costs a launch, and choosing the order means weighing prices, rules and outage risk state by state.",
      tool: "Every state is scored on one public-data scale. At equal weights the strongest outside Base's public footprint are Michigan, California and Maryland.",
      why: "Batteries go first where the grid needs them most. Data as of 29 Oct 2026." },
    { href: "/utilities", title: "Utilities: the case to a utility",
      today: "Where homes cannot choose their power supplier, the only way in is a program with the utility, and each pitch starts from a blank page.",
      tool: "Pick any of 897 US utilities with at least 10,000 homes. One button builds a one-page case from that utility's own filed numbers.",
      why: "It reaches the homes a retail offer cannot. From EIA-861 2025." },
    { href: "/supplychain", title: "Supply chain: what could stop the next install",
      today: "One short part holds up a whole battery, and a shortage is often found when the part fails to arrive.",
      tool: "Eight parts are watched for lead time, price and 2026 US rules. Power chips are the longest wait: order most of a year ahead.",
      why: "The factory keeps shipping. Data as of 4 Nov 2026." },
    { href: "/financing", title: "Financing: how much a lender would lend",
      today: "Batteries are paid for with debt, so growth is capped by how much a lender will advance against each one.",
      tool: "Change any input and see the loan one battery, or a fleet, can carry. On the page's generic inputs the battery's yearly cash, not its cost, sets the limit.",
      why: "Debt is what turns thousands of batteries into millions. Generic inputs, not Base's numbers." },
    { href: "/permits", title: "Onboarding: from signing up to a working battery",
      today: "Between a customer signing and a working battery sit a city permit, an install and an inspection, with back-and-forth at each step.",
      tool: `A clock built from Austin's public permit records: ${count(p.base.permits)} Base Power permits since July, a median of ${whole(p.base.step1.median)} days to get one, and ${w60}% through final inspection within 60 days.`,
      why: `Each day removed is a battery working a day sooner. Records as of ${shortDate(p.asOf)} 2026.` },
  ];
  return (
    <Page>
      <h1 className="max-w-[20ch] text-[34px] leading-[1.12] font-medium tracking-[-0.025em] text-balance sm:text-[52px]">Five things that slow down a home battery company.</h1>
      <div className="mt-5 max-w-[42rem] space-y-3 text-[17px] leading-[1.55] text-foreground/90">
        <p>A civilization advances by using more energy. Humanity sits at about 0.73 on the Kardashev scale, and the grid is one of the things holding it there: it is built for its busiest hour and sits part idle the rest. A battery on a home lets the same wires deliver more.</p>
        <p>So every home battery installed sooner is a small step up. Base Power is installing them fast, and five things slow that down. I built a working tool for each one, from public data.</p>
      </div>
      <Small className="mt-4">
        Built by <a className="font-medium text-foreground underline underline-offset-2" href={AUTHOR.url}>{AUTHOR.name}</a>. Independent project. Not affiliated with or endorsed by Base Power. These are proofs of concept: Base has data I do not. <a className="underline underline-offset-2" href="/roadmap">How the 0.73 is worked out</a>.
      </Small>

      <ol aria-label="How the five tools connect to the climb" className="mt-8 grid gap-2 md:grid-cols-4">
        {CHAIN.map(([t, s], i) => (
          <li key={t} className={i === 3 ? "rounded-[16px] bg-foreground px-5 py-4 text-background" : "rounded-[16px] bg-card px-5 py-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-foreground/[0.06]"}>
            <p className={i === 3 ? "text-[11.5px] leading-4 text-background/60 tabular-nums" : "text-[11.5px] leading-4 text-muted-foreground tabular-nums"}>{i + 1} of 4</p>
            <p className="mt-1 text-[15.5px] leading-5 font-medium">{t}</p>
            <p className={i === 3 ? "mt-1 text-[12.5px] leading-[1.4] text-background/70" : "mt-1 text-[12.5px] leading-[1.4] text-muted-foreground"}>{s}</p>
          </li>
        ))}
      </ol>

      <ol className="mt-4 space-y-2">
        {tools.map((t, i) => (
          <li key={t.href}>
            <a href={t.href} className="group block rounded-[16px] bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-foreground/[0.06] transition-shadow hover:shadow-md hover:ring-foreground/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-6">
              <div className="flex items-baseline gap-3">
                <span className="text-[13px] leading-5 text-muted-foreground tabular-nums">{i + 1}</span>
                <h2 className="text-[19px] leading-6 font-medium tracking-[-0.01em] group-hover:underline group-hover:underline-offset-4">{t.title}</h2>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-2 md:gap-4">
                <div className="rounded-xl bg-muted/60 px-4 py-3">
                  <p className="text-[11.5px] leading-4 font-medium text-muted-foreground">Today</p>
                  <p className="mt-1 text-[14.5px] leading-[1.5] text-foreground/80">{t.today}</p>
                </div>
                <div className="rounded-xl bg-tone-green-bg px-4 py-3 ring-1 ring-inset ring-tone-green-border">
                  <p className="text-[11.5px] leading-4 font-medium text-tone-green-fg">With this tool</p>
                  <p className="mt-1 text-[14.5px] leading-[1.5]">{t.tool}</p>
                </div>
              </div>
              <p className="mt-3 text-[12.5px] leading-5 text-muted-foreground">Why it matters for the climb: {t.why}</p>
            </a>
          </li>
        ))}
      </ol>

      <Panel className="mt-4 p-5 sm:p-6" aria-labelledby="h-next">
        <h2 id="h-next" className="text-[18.5px] leading-6 font-medium tracking-[-0.01em]">Three things I would test on day one with Base's data</h2>
        <ol className="mt-3 max-w-[42rem] list-decimal space-y-1.5 pl-5 text-[14.5px] leading-[1.5]">
          <li>Which missing item causes most of the back-and-forth between a customer signing and the permit application.</li>
          <li>What separates the permits that reach final inspection in 30 days from the ones still open at 90.</li>
          <li>Where on the grid one more battery is worth the most, down to the feeder.</li>
        </ol>
      </Panel>

      <Small className="mt-6">Every figure is public data or a labelled estimate, with its source on the tool's page. Base's numbers are Base's claims and are labelled that way.</Small>
    </Page>
  );
}
