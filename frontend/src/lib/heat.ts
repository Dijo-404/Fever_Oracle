// One heat scale colors every risk, severity and outbreak-intensity value.
export type HeatLevel = "low" | "medium" | "high" | "critical";

export const HEAT_HEX: Record<HeatLevel, string> = {
  low: "#8d96a3",
  medium: "#e8a84e",
  high: "#e5735f",
  critical: "#ed4766",
};

export const HEAT_TEXT: Record<HeatLevel, string> = {
  low: "text-heat-low",
  medium: "text-heat-medium",
  high: "text-heat-high",
  critical: "text-heat-critical",
};

export const HEAT_BG: Record<HeatLevel, string> = {
  low: "bg-heat-low",
  medium: "bg-heat-medium",
  high: "bg-heat-high",
  critical: "bg-heat-critical",
};

// Accepts "High", "high", "critical"; anything unknown reads as low.
export const toHeat = (level?: string): HeatLevel => {
  const value = (level ?? "").toLowerCase();
  return value === "critical" || value === "high" || value === "medium" ? value : "low";
};

export const heatHex = (level?: string): string => HEAT_HEX[toHeat(level)];

// 0-100 risk score to heat level, same cut-offs the model panel always used.
export const heatFromScore = (score: number): HeatLevel => (score > 70 ? "high" : score > 40 ? "medium" : "low");

// Series colors for charts. One accent per chart, the rest neutral.
export const CHART_COLORS = {
  wastewater: "#4cc2d6",
  pharmacy: "#a99cf2",
  cases: "#e5735f",
  neutral: "#9da2ab",
  neutralDim: "#5e636d",
} as const;

const MONO = '"Geist Mono Variable", ui-monospace, monospace';

// Spread onto XAxis / YAxis: 11px mono ticks, no axis or tick lines.
export const axisProps = {
  axisLine: false,
  tickLine: false,
  tick: { fontSize: 11, fontFamily: MONO, fill: "#7b818b" },
} as const;

// Spread onto CartesianGrid: hairline horizontal rules only.
export const gridProps = {
  vertical: false,
  stroke: "hsl(var(--border))",
} as const;

// ChartContainer paints tick text muted by default; this steps it to the faint role.
// w-full aspect-auto: ChartContainer defaults to aspect-video, which caps width at 16/9 of the fixed height
export const chartContainerClass = "w-full aspect-auto [&_.recharts-cartesian-axis-tick_text]:fill-faint";

// ChartTooltipContent: popover surface, hairline border, 10px radius, no shadow.
export const chartTooltipClass = "rounded-md border-border bg-popover shadow-none";
