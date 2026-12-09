import { useState, useMemo, useCallback } from "react";
import { Search, RefreshCw, Download } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/chart";
import { Bar, BarChart, XAxis, YAxis, CartesianGrid, Cell, PieChart, Pie } from "recharts";
import { alertData, regionalOutbreakData, AlertData } from "@/lib/mockData";
import StatCard from "@/components/StatCard";
import { CHART_COLORS, HEAT_HEX, axisProps, chartContainerClass, chartTooltipClass, gridProps, toHeat } from "@/lib/heat";
import { toast } from "sonner";

const Alerts = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState<"all" | "high" | "medium" | "low">("all");
  const [sourceFilter, setSourceFilter] = useState<"all" | string>("all");
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Get unique sources for filter
  const uniqueSources = useMemo(() => {
    return Array.from(new Set(alertData.map(a => a.source)));
  }, []);

  // Filter alerts
  const filteredAlerts = useMemo(() => {
    let filtered = alertData;

    // Filter by severity
    if (severityFilter !== "all") {
      filtered = filtered.filter(a => a.severity === severityFilter);
    }

    // Filter by source
    if (sourceFilter !== "all") {
      filtered = filtered.filter(a => a.source === sourceFilter);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(a => 
        a.id.toLowerCase().includes(query) ||
        a.region.toLowerCase().includes(query) ||
        a.message.toLowerCase().includes(query) ||
        a.source.toLowerCase().includes(query)
      );
    }

    return filtered;
  }, [searchQuery, severityFilter, sourceFilter]);

  const crossInstitutionalAlerts = filteredAlerts.filter(a => a.source === "Federated Learning") as Array<AlertData & { institutions: string[]; pattern: string }>;
  const localAlerts = filteredAlerts.filter(a => a.source !== "Federated Learning");

  // Alert statistics (based on filtered alerts)
  const alertStats = useMemo(() => ({
    total: filteredAlerts.length,
    high: filteredAlerts.filter(a => a.severity === "high").length,
    medium: filteredAlerts.filter(a => a.severity === "medium").length,
    low: filteredAlerts.filter(a => a.severity === "low").length,
    totalAffected: filteredAlerts.reduce((sum, a) => sum + a.affectedPopulation, 0),
    avgConfidence: filteredAlerts.length > 0 
      ? Math.round(filteredAlerts.reduce((sum, a) => sum + a.confidence, 0) / filteredAlerts.length)
      : 0,
  }), [filteredAlerts]);

  // Alert trends over time (last 7 days)
  const alertTrendData = [
    { day: "Mon", alerts: 3, high: 1, medium: 2, low: 0 },
    { day: "Tue", alerts: 5, high: 2, medium: 2, low: 1 },
    { day: "Wed", alerts: 4, high: 1, medium: 2, low: 1 },
    { day: "Thu", alerts: 6, high: 3, medium: 2, low: 1 },
    { day: "Fri", alerts: 4, high: 1, medium: 2, low: 1 },
    { day: "Sat", alerts: 3, high: 1, medium: 1, low: 1 },
    { day: "Sun", alerts: alertStats.total, high: alertStats.high, medium: alertStats.medium, low: alertStats.low },
  ];

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsRefreshing(false);
    toast.success("Alerts refreshed");
  }, []);

  const handleExport = useCallback(() => {
    const csv = [
      ["ID", "Severity", "Region", "Message", "Source", "Confidence", "Affected Population", "Trend", "Timestamp"].join(","),
      ...filteredAlerts.map(a => [
        a.id,
        a.severity,
        `"${a.region}"`,
        `"${a.message}"`,
        `"${a.source}"`,
        a.confidence,
        a.affectedPopulation,
        a.trend,
        a.timestamp
      ].join(","))
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `alerts-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Alerts exported successfully");
  }, [filteredAlerts]);

  // Source distribution - filter out zero values
  const sourceDistribution = [
    { name: "Federated Learning", value: crossInstitutionalAlerts.length, color: CHART_COLORS.neutral },
    { name: "Wastewater", value: localAlerts.filter(a => a.source.includes("Wastewater")).length, color: CHART_COLORS.wastewater },
    { name: "Pharmacy", value: localAlerts.filter(a => a.source.includes("Pharmacy")).length, color: CHART_COLORS.pharmacy },
    { name: "Climate", value: localAlerts.filter(a => a.source.includes("Climate")).length, color: CHART_COLORS.neutralDim },
  ].filter(item => item.value > 0);

  return (
    <div className="min-h-screen bg-background">
      <div className="rise container mx-auto space-y-8 px-6 py-8 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h1 className="text-2xl font-medium">Alert system</h1>
            <p className="text-sm text-muted-foreground">Early warnings from wastewater, pharmacy and clinical signals across institutions</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">Audit logged</Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
              aria-label="Refresh alerts"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              aria-label="Export alerts"
            >
              <Download className="h-4 w-4" />
              Export
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card className="p-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search"
                className="h-9 pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search alerts"
              />
            </div>
            <Select value={severityFilter} onValueChange={(value: "all" | "high" | "medium" | "low") => setSeverityFilter(value)}>
              <SelectTrigger className="h-9 bg-card" aria-label="Filter by severity">
                <SelectValue placeholder="Severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All severities</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sourceFilter} onValueChange={setSourceFilter}>
              <SelectTrigger className="h-9 bg-card" aria-label="Filter by source">
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All sources</SelectItem>
                {uniqueSources.map(source => (
                  <SelectItem key={source} value={source}>{source}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {searchQuery || severityFilter !== "all" || sourceFilter !== "all" ? (
            <div className="mt-3 text-xs text-faint">
              Showing <span className="font-mono tabular-nums">{filteredAlerts.length}</span> of <span className="font-mono tabular-nums">{alertData.length}</span> alerts
            </div>
          ) : null}
        </Card>

        {/* Alert Statistics */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <StatCard
            label="Total alerts"
            value={alertStats.total}
            context={`of ${alertData.length} total`}
          />
          <StatCard
            label="High severity"
            value={alertStats.high}
            context={`${alertStats.medium} medium, ${alertStats.low} low`}
            valueClassName="text-heat-high"
          />
          <StatCard
            label="Affected population"
            value={`${(alertStats.totalAffected / 1000).toFixed(1)}K`}
            context={`Across ${alertStats.total} alerts`}
          />
          <StatCard
            label="Avg confidence"
            value={`${alertStats.avgConfidence}%`}
            context={`Mean of ${alertStats.total} alerts`}
          />
        </div>

        {/* Alert Trends Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Alert trends (7 days)</CardTitle>
            <CardDescription>Daily alert distribution by severity</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={{
              alerts: { label: "Total alerts", color: CHART_COLORS.neutral },
              high: { label: "High", color: HEAT_HEX.high },
              medium: { label: "Medium", color: HEAT_HEX.medium },
              low: { label: "Low", color: HEAT_HEX.low }
            }} className={`h-[300px] ${chartContainerClass}`}>
              <BarChart data={alertTrendData}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="day" {...axisProps} />
                <YAxis {...axisProps} />
                <ChartTooltip content={<ChartTooltipContent className={chartTooltipClass} />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="low" stackId="a" fill={HEAT_HEX.low} radius={[0, 0, 4, 4]} />
                <Bar dataKey="medium" stackId="a" fill={HEAT_HEX.medium} />
                <Bar dataKey="high" stackId="a" fill={HEAT_HEX.high} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Tabs defaultValue="cross-institutional" className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="cross-institutional">
              <span className="hidden sm:inline">Cross-institutional</span>
              <span className="sm:hidden">Cross</span>
            </TabsTrigger>
            <TabsTrigger value="local">Local alerts</TabsTrigger>
          </TabsList>

          <TabsContent value="cross-institutional" className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>Cross-institutional patterns</CardTitle>
                  <CardDescription>Alerts that match across more than one institution</CardDescription>
                </CardHeader>
                <CardContent className="divide-y">
                  {crossInstitutionalAlerts.map((alert) => (
                    <div key={alert.id} className="space-y-3 py-4 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-4">
                        <Badge variant={toHeat(alert.severity)} className="capitalize">
                          {alert.severity}
                        </Badge>
                        <span className="font-mono text-xs text-faint">{alert.timestamp}</span>
                      </div>

                      <div>
                        <span className="text-xs text-faint">Alert ID </span>
                        <span className="font-mono text-xs text-muted-foreground">{alert.id}</span>
                      </div>

                      <div className="space-y-2">
                        <h4 className="text-sm font-medium">{alert.pattern || alert.message}</h4>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-faint">
                          <span>
                            Confidence <span className="font-mono tabular-nums text-muted-foreground">{alert.confidence}%</span>
                          </span>
                          <span>
                            Affected <span className="font-mono tabular-nums text-muted-foreground">{alert.affectedPopulation.toLocaleString()}</span>
                          </span>
                          <span className="capitalize">{alert.trend}</span>
                        </div>
                      </div>

                      {alert.institutions && (
                        <div className="space-y-2">
                          <p className="text-xs text-faint">Participating institutions</p>
                          <div className="flex flex-wrap gap-2">
                            {alert.institutions.map((inst, idx) => (
                              <Badge key={idx} variant="secondary">
                                {inst}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      {!alert.institutions && (
                        <div className="space-y-2">
                          <p className="text-xs text-faint">Region</p>
                          <Badge variant="secondary">
                            {alert.region}
                          </Badge>
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Alert sources</CardTitle>
                  <CardDescription>Distribution by source type</CardDescription>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={sourceDistribution.reduce((acc, item) => {
                    acc[item.name.replace(/\s+/g, '')] = { label: item.name, color: item.color };
                    return acc;
                  }, {} as Record<string, { label: string; color: string }>)} className="h-[250px]">
                    <PieChart>
                      <Pie
                        data={sourceDistribution}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={70}
                        stroke="hsl(var(--card))"
                        strokeWidth={2}
                        label={({ cx, cy, midAngle, innerRadius, outerRadius, name, value }) => {
                          const RADIAN = Math.PI / 180;
                          // Position label outside the pie
                          const radius = outerRadius + 20;
                          const x = cx + radius * Math.cos(-midAngle * RADIAN);
                          const y = cy + radius * Math.sin(-midAngle * RADIAN);

                          // Determine text anchor based on position
                          const textAnchor = x > cx ? 'start' : 'end';
                          
                          return (
                            <text
                              x={x}
                              y={y}
                              textAnchor={textAnchor}
                              dominantBaseline="middle"
                              className="pointer-events-none fill-muted-foreground text-xs"
                            >
                              {`${name}: ${value}`}
                            </text>
                          );
                        }}
                        labelLine={{
                          stroke: CHART_COLORS.neutralDim,
                          strokeWidth: 1,
                        }}
                      >
                        {sourceDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <ChartTooltip 
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="rounded-md border bg-popover p-3">
                                <p className="text-xs font-medium">{data.name}</p>
                                <p className="text-xs text-muted-foreground">
                                  Alerts: <span className="font-mono tabular-nums text-foreground">{data.value}</span>
                                </p>
                                <p className="mt-1 text-xs text-faint">
                                  {((data.value / alertStats.total) * 100).toFixed(1)}% of total
                                </p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                    </PieChart>
                  </ChartContainer>
                  {/* Legend */}
                  <div className="mt-4 space-y-2">
                    {sourceDistribution.map((item, index) => {
                      const percentage = ((item.value / alertStats.total) * 100).toFixed(0);
                      return (
                        <div key={index} className="flex items-center justify-between text-xs">
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <div 
                              className="h-2 w-2 shrink-0 rounded-full" 
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="truncate">{item.name}</span>
                          </div>
                          <div className="ml-2 flex shrink-0 items-center gap-2 font-mono tabular-nums text-muted-foreground">
                            <span className="whitespace-nowrap">{item.value} alert{item.value !== 1 ? 's' : ''}</span>
                            <span className="whitespace-nowrap">({percentage}%)</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="p-5">
              <h4 className="mb-1 text-sm font-medium">
                Audit trail
              </h4>
              <p className="text-xs text-muted-foreground">
                Alert views and changes are written to a hash-chained audit log, so an edited record breaks the
                chain. Each role only sees the data its dashboard needs.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge variant="outline">Hash-chained audit log</Badge>
                <Badge variant="outline">SHA-256</Badge>
                <Badge variant="outline">Role-based access</Badge>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="local" className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Environmental & data alerts</CardTitle>
                  <CardDescription>Local alerts from data sources</CardDescription>
                </CardHeader>
                <CardContent className="divide-y">
                  {localAlerts.map((alert) => (
                    <div key={alert.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="mb-2 flex items-start justify-between gap-4">
                        <div className="flex items-center gap-2">
                          <Badge variant={toHeat(alert.severity)} className="capitalize">
                            {alert.severity}
                          </Badge>
                          <span className="font-mono text-xs text-faint">{alert.id}</span>
                        </div>
                        <span className="font-mono text-xs text-faint">{alert.timestamp}</span>
                      </div>
                      <Badge variant="secondary" className="mb-2">
                        {alert.source}
                      </Badge>
                      <p className="mb-2 text-sm">{alert.message}</p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-faint">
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
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Regional risk analysis</CardTitle>
                  <CardDescription>Risk levels by region</CardDescription>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={{
                    cases: { label: "Cases", color: CHART_COLORS.cases },
                    wastewater: { label: "Wastewater", color: CHART_COLORS.wastewater },
                    pharmacy: { label: "Pharmacy", color: CHART_COLORS.pharmacy }
                  }} className={`h-[300px] ${chartContainerClass}`}>
                    <BarChart data={regionalOutbreakData}>
                      <CartesianGrid {...gridProps} />
                      <XAxis dataKey="region" angle={-45} textAnchor="end" height={60} {...axisProps} />
                      <YAxis {...axisProps} />
                      <ChartTooltip content={<ChartTooltipContent className={chartTooltipClass} />} />
                      <ChartLegend content={<ChartLegendContent />} />
                      <Bar dataKey="cases" fill="var(--color-cases)" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="wastewater" fill="var(--color-wastewater)" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="pharmacy" fill="var(--color-pharmacy)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Alerts;
