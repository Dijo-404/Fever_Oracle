import { Link } from "react-router-dom";
import { Activity, ShieldCheck, Link2, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";

/* Sample series for the hero preview: 14 observed days, then a 14-day forecast.
Wastewater rises first, pharmacy sales next, clinical cases last. */
const DAYS = 28;
const TODAY = 13;
const sigmoid = (d: number, mid: number, k: number) =>
  1 / (1 + Math.exp(-(d - mid) / k));
const series = [
  {
    key: "wastewater",
    label: "Wastewater viral load",
    color: "#4cc2d6",
    base: 16,
    amp: 62,
    mid: 9,
    k: 2.4,
  },
  {
    key: "pharmacy",
    label: "Fever-medicine sales",
    color: "#a99cf2",
    base: 14,
    amp: 52,
    mid: 14,
    k: 2.6,
  },
  {
    key: "cases",
    label: "Clinical cases",
    color: "#e5735f",
    base: 8,
    amp: 58,
    mid: 20,
    k: 2.4,
  },
].map((s, i) => ({
  ...s,
  values: Array.from(
    { length: DAYS },
    (_, d) =>
      s.base + s.amp * sigmoid(d, s.mid, s.k) + Math.sin(d * 1.7 + i) * 1.6,
  ),
}));

const regions = [
  {
    name: "Northeast",
    level: "High",
    tone: "bg-heat-high",
    text: "text-heat-high",
  },
  {
    name: "Central",
    level: "High",
    tone: "bg-heat-high",
    text: "text-heat-high",
  },
  {
    name: "West",
    level: "Medium",
    tone: "bg-heat-medium",
    text: "text-heat-medium",
  },
  {
    name: "South",
    level: "Medium",
    tone: "bg-heat-medium",
    text: "text-heat-medium",
  },
  {
    name: "Northwest",
    level: "Low",
    tone: "bg-heat-low",
    text: "text-heat-low",
  },
];

// Drawn close to 1:1 so 11px labels stay 11px on screen
const W = 460;
const H = 196;
const PAD = { top: 20, right: 6, bottom: 8, left: 6 };
const x = (d: number) =>
  PAD.left + (d / (DAYS - 1)) * (W - PAD.left - PAD.right);
const y = (v: number) => PAD.top + (1 - v / 100) * (H - PAD.top - PAD.bottom);

// Catmull-Rom to cubic Bezier, so the lines read as smooth trends
const smoothPath = (pts: [number, number][]) =>
  pts.reduce((path, p, i, a) => {
    if (i === 0) return `M${p[0].toFixed(1)},${p[1].toFixed(1)}`;
    const p0 = a[i - 2] ?? a[i - 1];
    const p1 = a[i - 1];
    const p3 = a[i + 1] ?? p;
    const c1 = [p1[0] + (p[0] - p0[0]) / 6, p1[1] + (p[1] - p0[1]) / 6];
    const c2 = [p[0] - (p3[0] - p1[0]) / 6, p[1] - (p3[1] - p1[1]) / 6];
    return `${path} C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  }, "");

const ticks = [
  { d: 0, label: "−14d" },
  { d: 7, label: "−7d" },
  { d: TODAY, label: "Today" },
  { d: 20, label: "+7d" },
  { d: DAYS - 1, label: "+14d" },
];
const pct = (px: number, total: number) =>
  `${((px / total) * 100).toFixed(2)}%`;

const SignalsChart = () => (
  <div className="relative">
    <span
      className="absolute font-mono text-[11px] leading-none text-faint"
      style={{
        left: `calc(${pct(x(TODAY), W)} + 8px)`,
        top: pct(PAD.top - 9, H),
      }}
    >
      Forecast
    </span>
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label="Sample chart: wastewater viral load rises first, fever-medicine sales follow, and clinical cases are forecast to rise last"
    >
      <rect
        x={x(TODAY)}
        y={PAD.top - 12}
        width={x(DAYS - 1) - x(TODAY)}
        height={H - PAD.bottom - PAD.top + 12}
        fill="hsl(var(--foreground) / 0.025)"
      />
      {[25, 50, 75].map((v) => (
        <line
          key={v}
          x1={PAD.left}
          x2={W - PAD.right}
          y1={y(v)}
          y2={y(v)}
          stroke="hsl(var(--border))"
        />
      ))}
      <line
        x1={PAD.left}
        x2={W - PAD.right}
        y1={y(0)}
        y2={y(0)}
        stroke="hsl(var(--input))"
      />
      <line
        x1={x(TODAY)}
        x2={x(TODAY)}
        y1={PAD.top - 12}
        y2={y(0)}
        stroke="hsl(var(--muted-foreground) / 0.5)"
        strokeDasharray="2 3"
      />
      {series.map((s, i) => {
        const pts = s.values.map((v, d) => [x(d), y(v)] as [number, number]);
        return (
          <g key={s.key}>
            <path
              d={smoothPath(pts.slice(0, TODAY + 1))}
              fill="none"
              stroke={s.color}
              strokeWidth={s.key === "cases" ? 2 : 1.5}
              strokeLinecap="round"
              pathLength={1}
              className="signal-draw"
              style={{ animationDelay: `${i * 240}ms` }}
            />
            <path
              d={smoothPath(pts.slice(TODAY))}
              fill="none"
              stroke={s.color}
              strokeWidth={s.key === "cases" ? 2 : 1.5}
              strokeDasharray="3 4"
              strokeLinecap="round"
              className="signal-fade"
              style={{ animationDelay: `${900 + i * 240}ms` }}
            />
            <circle
              cx={pts[DAYS - 1][0]}
              cy={pts[DAYS - 1][1]}
              r={3}
              fill={s.color}
              stroke="hsl(var(--card))"
              strokeWidth={2}
              className="signal-fade"
              style={{ animationDelay: `${900 + i * 240}ms` }}
            />
          </g>
        );
      })}
    </svg>
    <div className="relative mt-1 h-4 font-mono text-[11px] leading-none">
      {ticks.map((t) => (
        <span
          key={t.label}
          className={`absolute top-0 ${t.d === TODAY ? "text-muted-foreground" : "text-faint"}`}
          style={{
            left: pct(x(t.d), W),
            transform:
              t.d === 0
                ? "none"
                : t.d === DAYS - 1
                  ? "translateX(-100%)"
                  : "translateX(-50%)",
          }}
        >
          {t.label}
        </span>
      ))}
    </div>
  </div>
);

const OutlookPreview = () => (
  <figure className="overflow-hidden rounded-xl border bg-card">
    <figcaption className="flex h-11 items-center justify-between border-b px-4">
      <div className="flex items-center gap-3 text-sm">
        <span className="text-foreground">Outbreak outlook</span>
        <span className="text-faint">Northeast</span>
      </div>
      <span className="font-mono text-xs text-faint">Sample data</span>
    </figcaption>
    <div className="grid sm:grid-cols-[minmax(0,1fr)_176px]">
      <div className="p-4 sm:p-5">
        <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
          {series.map((s) => (
            <li key={s.key} className="flex items-center gap-2">
              <span
                className="h-0.5 w-3 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              {s.label}
            </li>
          ))}
        </ul>
        <SignalsChart />
      </div>
      <div className="hidden border-l sm:block">
        <p className="eyebrow px-4 pb-2 pt-5">Risk by region</p>
        <ul className="divide-y">
          {regions.map((r) => (
            <li
              key={r.name}
              className="flex h-10 items-center justify-between px-4 text-sm"
            >
              <span className="flex items-center gap-2 text-muted-foreground">
                <span className={`h-2 w-2 rounded-full ${r.tone}`} />
                {r.name}
              </span>
              <span className={`text-xs ${r.text}`}>{r.level}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
    <dl className="grid border-t sm:grid-cols-3">
      {[
        { label: "Wastewater", value: "+38%", note: "vs last week" },
        { label: "Fever-medicine sales", value: "+21%", note: "vs last week" },
        {
          label: "Cases, forecast",
          value: "+64%",
          note: "by day 14",
          hot: true,
        },
      ].map((m, i) => (
        <div
          key={m.label}
          className={
            i > 0
              ? "border-t px-4 py-3 sm:border-l sm:border-t-0 sm:px-5"
              : "px-4 py-3 sm:px-5"
          }
        >
          <dt className="truncate text-xs text-faint">{m.label}</dt>
          <dd
            className={`mt-1 font-mono text-lg tabular-nums ${m.hot ? "text-heat-high" : "text-foreground"}`}
          >
            {m.value}{" "}
            <span className="font-sans text-xs text-faint">{m.note}</span>
          </dd>
        </div>
      ))}
    </dl>
  </figure>
);

const stats = [
  {
    value: "14 days",
    label: "Forecast horizon",
    note: "Per region, updated daily",
  },
  {
    value: "5",
    label: "Regions on the map",
    note: "Northeast, Central, West, South, Northwest",
  },
  {
    value: "6",
    label: "Live data streams",
    note: "Wastewater, pharmacy, patients, vitals, alerts, forecasts",
  },
  { value: "3", label: "Role dashboards", note: "Doctor, pharma and patient" },
];

const features = [
  {
    title: "Signal fusion",
    description:
      "Wastewater viral load and pharmacy fever-medicine sales are combined per region into one outbreak forecast",
    tech: "Python, NumPy, time-series trend model",
  },
  {
    title: "Patient risk twin",
    description:
      "Each monitored patient gets a risk score and trajectory from temperature, symptoms and existing conditions",
    tech: "Patient twin model",
  },
  {
    title: "Symptom check-in",
    description:
      "Patients describe how they feel to a guided chat, and each completed check-in is saved as a symptom report",
    tech: "Rule-based chat, PostgreSQL",
  },
  {
    title: "Tamper-evident audit log",
    description:
      "Sign-ins and data changes are written to a hash-chained ledger, so an edited record breaks the chain",
    tech: "SHA-256 hash chain",
  },
  {
    title: "Streaming pipeline",
    description:
      "Six Kafka topics carry wastewater, pharmacy, patient, vitals, alert and forecast data into the API",
    tech: "Apache Kafka, Flask, PostgreSQL",
  },
  {
    title: "Role-based access",
    description:
      "Doctors, pharma teams and patients each sign in to their own dashboard with only the data they need",
    tech: "JWT sessions, bcrypt, rate limiting",
  },
];

const deployment = [
  {
    title: "Containers",
    description:
      "Every service runs in Docker Compose for local development: the API, the database, Kafka and the three portals",
  },
  {
    title: "Hosted demo",
    description:
      "The API runs on Render with a Supabase Postgres database, and the three portals are served from Vercel",
  },
  {
    title: "REST API",
    description:
      "JSON endpoints under /api, with a health check at /api/health for uptime monitors",
  },
];

const portals = [
  {
    label: "Patient portal",
    href: "https://fever-oracle-patient-portal.vercel.app",
  },
  {
    label: "Admin portal",
    href: "https://fever-oracle-admin-portal.vercel.app",
  },
  { label: "Source", href: "https://github.com/Dijo-404/Fever_Oracle" },
];

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <style>{`
        .signal-draw { stroke-dasharray: 1; stroke-dashoffset: 1; animation: signal-draw 1.1s var(--ease-out) forwards; }
        .signal-fade { opacity: 0; animation: signal-fade 0.5s var(--ease-out) forwards; }
        @keyframes signal-draw { to { stroke-dashoffset: 0; } }
        @keyframes signal-fade { to { opacity: 1; } }
      `}</style>

      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2 text-foreground">
            <Activity className="h-4 w-4" strokeWidth={1.75} />
            <span className="text-sm font-medium">Fever Oracle</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Sign in
            </Link>
            <Button asChild size="sm">
              <Link to="/register">Create account</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section>
        <div className="mx-auto grid min-h-[min(calc(100svh-3.5rem),760px)] max-w-[1280px] items-center gap-12 px-6 py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-16 lg:px-8 lg:py-20">
          <div className="rise max-w-xl">
            <h1 className="text-balance text-4xl font-medium leading-[1.08] tracking-[-0.02em] text-foreground sm:text-5xl">
              Forecast fever outbreaks 14 days ahead, region by region
            </h1>
            <p className="mt-6 text-base leading-relaxed text-muted-foreground">
              Wastewater viral load and pharmacy fever-medicine sales rise
              before clinics fill up. Fever Oracle reads both signals, forecasts
              the next two weeks for five regions of India, and scores the risk
              of every monitored patient.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link to="/dashboard">Open dashboard</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/alerts">View alerts</Link>
              </Button>
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-5 gap-y-3 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-faint" strokeWidth={1.5} />
                Role-based access
              </li>
              <li className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-faint" strokeWidth={1.5} />
                Hash-chained audit log
              </li>
              <li className="flex items-center gap-2">
                <Radio className="h-4 w-4 text-faint" strokeWidth={1.5} />
                Live alerts over Kafka
              </li>
            </ul>
          </div>
          <div className="rise" style={{ animationDelay: "120ms" }}>
            <OutlookPreview />
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y">
        <dl className="mx-auto grid max-w-[1280px] grid-cols-2 lg:grid-cols-4 lg:px-2">
          {stats.map((stat, idx) => (
            <div
              key={stat.label}
              className={[
                "px-6 py-8",
                idx % 2 === 1 ? "border-l" : "",
                idx >= 2 ? "border-t lg:border-t-0" : "",
                idx === 2 ? "lg:border-l" : "",
              ].join(" ")}
            >
              <dd className="text-3xl font-medium tabular-nums text-foreground">
                {stat.value}
              </dd>
              <dt className="mt-2 text-sm text-foreground">{stat.label}</dt>
              <p className="mt-1 text-xs leading-relaxed text-faint">
                {stat.note}
              </p>
            </div>
          ))}
        </dl>
      </section>

      {/* Technical architecture */}
      <section className="mx-auto grid max-w-[1280px] gap-10 px-6 py-20 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-16 lg:px-8 lg:py-28">
        <div>
          <h2 className="text-xl font-medium text-foreground">
            Technical architecture
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            The parts that turn raw signals into a forecast, a risk score and an
            alert
          </p>
        </div>
        <div className="grid gap-x-12 sm:grid-cols-2">
          {features.map((feature) => (
            <div key={feature.title} className="border-t pb-10 pt-5">
              <h3 className="text-sm font-medium text-foreground">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {feature.description}
              </p>
              <p className="mt-3 font-mono text-xs text-faint">
                {feature.tech}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Deployment and integration */}
      <section className="border-t bg-card">
        <div className="mx-auto grid max-w-[1280px] gap-10 px-6 py-20 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-16 lg:px-8">
          <div>
            <h2 className="text-xl font-medium text-foreground">
              Deployment and integration
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              How it runs, locally and in the hosted demo
            </p>
          </div>
          <div>
            <div className="grid gap-x-12 sm:grid-cols-3">
              {deployment.map((item) => (
                <div key={item.title} className="border-t pb-8 pt-5">
                  <h3 className="text-sm font-medium text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <Button asChild>
                <Link to="/dashboard">Open dashboard</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/alerts">View alerts</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-6 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4" strokeWidth={1.75} />
            <span className="text-foreground">Fever Oracle</span>
            <span className="font-mono text-xs text-faint">v1.0</span>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2">
            {portals.map((p) => (
              <a
                key={p.label}
                href={p.href}
                className="rounded-sm transition-colors hover:text-foreground"
              >
                {p.label}
              </a>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default Index;
