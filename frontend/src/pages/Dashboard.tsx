import { RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/chart";
import { Area, AreaChart, Bar, BarChart, Line, LineChart as RechartsLineChart, XAxis, YAxis, CartesianGrid, Cell } from "recharts";
import { useEffect, useState, useCallback } from "react";
import { 
  outbreakPredictions, 
  regionalOutbreakData, 
  wastewaterData, 
  pharmacyData, 
  dailyCasePredictions,
  alertData,
  modelMetrics,
  forecastAccuracy
} from "@/lib/mockData";
import { blockchainClient, BlockchainInfo } from "@/lib/blockchain";
import { toast } from "sonner";
import OutbreakMap from "@/components/OutbreakMap";
import StatCard from "@/components/StatCard";
import {
  CHART_COLORS,
  HEAT_TEXT,
  axisProps,
  chartContainerClass,
  chartTooltipClass,
  gridProps,
  heatHex,
  toHeat,
  type HeatLevel,
} from "@/lib/heat";

const Dashboard = () => {
  const [blockchainInfo, setBlockchainInfo] = useState<BlockchainInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBlockchainInfo = useCallback(async () => {
    try {
      setError(null);
      setIsLoading(true);
      const info = await blockchainClient.getBlockchainInfo();
      setBlockchainInfo(info);
      setIsLoading(false);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to fetch blockchain info";
      setError(errorMessage);
      if (import.meta.env.DEV) {
        console.error("Error fetching blockchain info:", err);
      }
      // Only show toast for non-network errors (network errors are expected if backend is down)
      if (!errorMessage.includes('Network error')) {
        toast.error("Failed to load blockchain status");
      }
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBlockchainInfo();
  }, [fetchBlockchainInfo]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await fetchBlockchainInfo();
    setIsRefreshing(false);
    toast.success("Dashboard refreshed");
  }, [fetchBlockchainInfo]);

  const metrics: { title: string; value: string; change: string; description: string; heat?: HeatLevel }[] = [
    {
      title: "Outbreak risk",
      value: "Medium",
      change: "+12%",
      description: "Regional risk assessment",
      heat: "medium",
    },
    {
      title: "Active alerts",
      value: alertData.length.toString(),
      change: "+3",
      description: "Real-time alerts",
    },
    {
      title: "Monitored regions",
      value: regionalOutbreakData.length.toString(),
      change: "0",
      description: "Active monitoring",
    },
    {
      title: "At-risk patients",
      value: "142",
      change: "+18",
      description: "High-risk individuals",
    },
  ];

  const outbreakChartConfig = {
    predicted: {
      label: "Predicted cases",
      color: CHART_COLORS.cases,
    },
    actual: {
      label: "Actual cases",
      color: CHART_COLORS.neutral,
    },
  };

  const wastewaterChartConfig = {
    viralLoad: {
      label: "Viral load",
      color: CHART_COLORS.wastewater,
    },
    threshold: {
      label: "Threshold",
      color: CHART_COLORS.neutral,
    },
  };

  const caseChartConfig = {
    value: {
      label: "Daily cases",
      color: CHART_COLORS.cases,
    },
    predicted: {
      label: "Predicted",
      color: CHART_COLORS.neutralDim,
    },
  };

  const formatDay = (value: string) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  const performance = [
    { label: "Accuracy", value: modelMetrics.accuracy },
    { label: "Precision", value: modelMetrics.precision },
    { label: "Recall", value: modelMetrics.recall },
    { label: "F1 score", value: modelMetrics.f1Score },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="rise container mx-auto space-y-8 px-6 py-8 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h1 className="text-2xl font-medium">Clinical intelligence dashboard</h1>
            <p className="text-sm text-muted-foreground">Real-time outbreak prediction and patient risk monitoring</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {blockchainInfo && !error && (
              <span className="flex items-center gap-2 font-mono text-xs tabular-nums text-faint">
                {blockchainInfo.is_valid && (
                  <span className="h-2 w-2 rounded-full bg-success" title="Chain valid" aria-label="Chain valid" />
                )}
                Blockchain: {blockchainInfo.chain_length} blocks
              </span>
            )}
            {error && (
              <Badge variant="destructive" title={error}>
                Blockchain: {error.includes('Network error') ? 'Offline' : 'Error'}
              </Badge>
            )}
            <span className="font-mono text-xs tabular-nums text-faint">
              Last updated {new Date().toLocaleTimeString()}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
              aria-label="Refresh dashboard"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((metric) => (
            <StatCard
              key={metric.title}
              label={metric.title}
              value={metric.value}
              context={`${metric.change} from last week · ${metric.description}`}
              valueClassName={metric.heat ? HEAT_TEXT[metric.heat] : undefined}
            />
          ))}
        </div>

        {/* Outbreak Predictions Chart */}
        <Card>
          <CardHeader>
            <CardTitle>14-day outbreak forecast</CardTitle>
            <CardDescription>Predicted vs actual cases</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={outbreakChartConfig} className={`h-[300px] ${chartContainerClass}`}>
              <RechartsLineChart data={outbreakPredictions.slice(-14)}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="date" tickFormatter={formatDay} {...axisProps} />
                <YAxis {...axisProps} />
                <ChartTooltip content={<ChartTooltipContent className={chartTooltipClass} />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Line
                  type="monotone"
                  dataKey="predicted"
                  stroke="var(--color-predicted)"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="actual"
                  stroke="var(--color-actual)"
                  strokeWidth={1.5}
                  strokeDasharray="5 5"
                  dot={{ fill: "var(--color-actual)", r: 3 }}
                />
              </RechartsLineChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Outbreak Map */}
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-medium">Outbreak map</h2>
            <p className="text-sm text-muted-foreground">Interactive map showing fever outbreak cases by region</p>
          </div>
          <OutbreakMap height="500px" />
        </section>

        {/* Regional Outbreak Analysis */}
        <Card>
          <CardHeader>
            <CardTitle>Regional case distribution</CardTitle>
            <CardDescription>Active cases by region, colored by risk level</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={{ cases: { label: "Cases", color: CHART_COLORS.neutral } }} className={`h-[300px] ${chartContainerClass}`}>
              <BarChart data={regionalOutbreakData}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="region" {...axisProps} />
                <YAxis {...axisProps} />
                <ChartTooltip content={<ChartTooltipContent className={chartTooltipClass} />} />
                <Bar dataKey="cases" fill="var(--color-cases)" radius={[4, 4, 0, 0]}>
                  {regionalOutbreakData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={heatHex(entry.risk)} />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Wastewater & Pharmacy Data */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Wastewater viral load (30 days)</CardTitle>
              <CardDescription>Viral load concentration over time</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={wastewaterChartConfig} className={`h-[250px] ${chartContainerClass}`}>
                <AreaChart data={wastewaterData.slice(-14)}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="date" tickFormatter={formatDay} {...axisProps} />
                  <YAxis {...axisProps} />
                  <ChartTooltip content={<ChartTooltipContent className={chartTooltipClass} />} />
                  <Area
                    type="monotone"
                    dataKey="viralLoad"
                    fill="var(--color-viralLoad)"
                    fillOpacity={0.15}
                    stroke="var(--color-viralLoad)"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="threshold"
                    stroke="var(--color-threshold)"
                    strokeWidth={1.5}
                    strokeDasharray="5 5"
                    dot={false}
                  />
                </AreaChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pharmacy OTC sales (30 days)</CardTitle>
              <CardDescription>Over-the-counter medication sales trends</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer
                config={{
                  sales: { label: "Sales index", color: CHART_COLORS.pharmacy },
                  baseline: { label: "Baseline", color: CHART_COLORS.neutral },
                }}
                className={`h-[250px] ${chartContainerClass}`}
              >
                <AreaChart data={pharmacyData.slice(-14)}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="date" tickFormatter={formatDay} {...axisProps} />
                  <YAxis {...axisProps} />
                  <ChartTooltip content={<ChartTooltipContent className={chartTooltipClass} />} />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    fill="var(--color-sales)"
                    fillOpacity={0.15}
                    stroke="var(--color-sales)"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="baseline"
                    stroke="var(--color-baseline)"
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                    dot={false}
                  />
                </AreaChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </div>

        {/* Daily Cases & Alert Feed */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Daily case predictions</CardTitle>
              <CardDescription>Actual vs predicted daily cases</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={caseChartConfig} className={`h-[300px] ${chartContainerClass}`}>
                <BarChart data={dailyCasePredictions}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="date" tickFormatter={formatDay} {...axisProps} />
                  <YAxis {...axisProps} />
                  <ChartTooltip content={<ChartTooltipContent className={chartTooltipClass} />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar dataKey="value" fill="var(--color-value)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="predicted" fill="var(--color-predicted)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          {/* Alert Feed */}
          <Card>
            <CardHeader>
              <CardTitle>Active alerts</CardTitle>
              <CardDescription>Real-time system alerts and notifications</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="max-h-[300px] divide-y overflow-y-auto">
                {alertData.slice(0, 4).map((alert) => (
                  <div key={alert.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <Badge variant={toHeat(alert.severity)} className="capitalize">
                        {alert.severity}
                      </Badge>
                      <span className="font-mono text-xs text-faint">{alert.timestamp}</span>
                    </div>
                    <h4 className="text-sm font-medium">{alert.region}</h4>
                    <p className="mt-1 text-sm text-muted-foreground">{alert.message}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-faint">
                      <span>
                        Confidence <span className="font-mono tabular-nums text-muted-foreground">{alert.confidence}%</span>
                      </span>
                      <span>
                        Affected <span className="font-mono tabular-nums text-muted-foreground">{alert.affectedPopulation.toLocaleString()}</span>
                      </span>
                      <span className="ml-auto capitalize">{alert.trend}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Model Performance & Forecast Accuracy */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Model performance metrics</CardTitle>
              <CardDescription>ML model evaluation metrics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {performance.map((metric) => (
                  <div key={metric.label} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">{metric.label}</span>
                      <span className="font-mono text-sm tabular-nums">{metric.value}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-secondary">
                      <div className="h-full rounded-full bg-foreground" style={{ width: `${metric.value}%` }}></div>
                    </div>
                  </div>
                ))}
                <div className="flex items-center justify-between border-t pt-4">
                  <span className="text-sm text-muted-foreground">ROC AUC</span>
                  <span className="font-mono text-sm tabular-nums">{modelMetrics.rocAuc.toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Forecast accuracy over time</CardTitle>
              <CardDescription>30-day accuracy trend</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer
                config={{
                  accuracy: { label: "Accuracy %", color: "#f2f3f5" },
                  target: { label: "Target", color: CHART_COLORS.neutralDim },
                }}
                className={`h-[250px] ${chartContainerClass}`}
              >
                <AreaChart data={forecastAccuracy.slice(-30)}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="date" tickFormatter={formatDay} {...axisProps} />
                  <YAxis domain={[75, 95]} {...axisProps} />
                  <ChartTooltip content={<ChartTooltipContent className={chartTooltipClass} />} />
                  <Area
                    type="monotone"
                    dataKey="accuracy"
                    fill="var(--color-accuracy)"
                    fillOpacity={0.08}
                    stroke="var(--color-accuracy)"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="target"
                    stroke="var(--color-target)"
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                    dot={false}
                  />
                </AreaChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
