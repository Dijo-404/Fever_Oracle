import { useState, useMemo, useEffect, useCallback } from "react";
import { Search, Download, RefreshCw, ArrowUp, ArrowDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/chart";
import { Bar, BarChart, Line, LineChart as RechartsLineChart, XAxis, YAxis, CartesianGrid, Cell } from "recharts";
import { patientRiskData, riskDistribution, featureImportance } from "@/lib/mockData";
import { toast } from "sonner";
import { CHART_COLORS, HEAT_BG, HEAT_HEX, HEAT_TEXT, axisProps, chartContainerClass, chartTooltipClass, gridProps, heatHex, toHeat } from "@/lib/heat";

// Temperature bands: 38.0 and above is fever, 37.5 and above is elevated
const tempHex = (t: number) => (t >= 38.0 ? HEAT_HEX.high : t >= 37.5 ? HEAT_HEX.medium : CHART_COLORS.neutral);
// First patient is the accent line, the rest step down through neutrals
const TRAJECTORY_COLORS = ["#f2f3f5", CHART_COLORS.neutral, "#7b818b", CHART_COLORS.neutralDim];

const tempText = (t: number) => (t >= 38.0 ? HEAT_TEXT.high : t >= 37.5 ? HEAT_TEXT.medium : "text-foreground");

const PatientRisk = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "riskScore" | "age" | "temperature">("riskScore");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Filter and sort patients
  const filteredPatients = useMemo(() => {
    let filtered = patientRiskData;

    // Filter by search query
    if (debouncedQuery.trim()) {
      const query = debouncedQuery.toLowerCase().trim();
      filtered = filtered.filter((patient) => {
        // Search by ID
        if (patient.id.toLowerCase().includes(query)) return true;
        
        // Search by name
        if (patient.name.toLowerCase().includes(query)) return true;
        
        // Search by risk level
        if (patient.riskLevel.toLowerCase().includes(query)) return true;
        
        // Search by risk score
        if (patient.riskScore.toString().includes(query)) return true;
        
        // Search by age
        if (patient.age.toString().includes(query)) return true;
        
        // Search by temperature
        if (patient.lastTemperature.toString().includes(query)) return true;
        
        // Search in risk factors
        if (patient.factors.some(factor => factor.toLowerCase().includes(query))) return true;
        
        // Search in comorbidities
        if (patient.comorbidities.some(comorbidity => comorbidity.toLowerCase().includes(query))) return true;
        
        // Search in symptoms
        if (patient.symptoms.some(symptom => symptom.toLowerCase().includes(query))) return true;
        
        return false;
      });
    }

    // Sort patients
    const sorted = [...filtered].sort((a, b) => {
      let aValue: string | number;
      let bValue: string | number;

      switch (sortBy) {
        case "name":
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case "riskScore":
          aValue = a.riskScore;
          bValue = b.riskScore;
          break;
        case "age":
          aValue = a.age;
          bValue = b.age;
          break;
        case "temperature":
          aValue = a.lastTemperature;
          bValue = b.lastTemperature;
          break;
        default:
          return 0;
      }

      if (typeof aValue === "string" && typeof bValue === "string") {
        return sortOrder === "asc" 
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      } else {
        return sortOrder === "asc"
          ? (aValue as number) - (bValue as number)
          : (bValue as number) - (aValue as number);
      }
    });

    return sorted;
  }, [debouncedQuery, sortBy, sortOrder]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    // Simulate refresh
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsRefreshing(false);
    toast.success("Patient data refreshed");
  }, []);

  const handleExport = useCallback(() => {
    const csv = [
      ["ID", "Name", "Age", "Risk Score", "Risk Level", "Temperature", "Symptoms", "Comorbidities"].join(","),
      ...filteredPatients.map(p => [
        p.id,
        `"${p.name}"`,
        p.age,
        p.riskScore,
        p.riskLevel,
        p.lastTemperature,
        `"${p.symptoms.join("; ")}"`,
        `"${p.comorbidities.join("; ")}"`
      ].join(","))
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `patient-risk-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Patient data exported successfully");
  }, [filteredPatients]);

  return (
    <div className="min-h-screen bg-background">
      <div className="rise container mx-auto space-y-8 px-6 py-8 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h1 className="text-2xl font-medium">Patient risk modeling</h1>
            <p className="text-sm text-muted-foreground">Sequential ML-based individualized risk assessment</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
              aria-label="Refresh patient data"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              aria-label="Export patient data"
            >
              <Download className="h-4 w-4" />
              Export
            </Button>
          </div>
        </div>

        {/* Search and Sort */}
        <Card className="space-y-4 p-5">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Name, ID or symptom"
              className="h-9 pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search patients"
            />
          </div>
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Sort by</span>
              <Select value={sortBy} onValueChange={(value: "name" | "riskScore" | "age" | "temperature") => setSortBy(value)}>
                <SelectTrigger className="h-9 w-[140px] bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="riskScore">Risk score</SelectItem>
                  <SelectItem value="name">Name</SelectItem>
                  <SelectItem value="age">Age</SelectItem>
                  <SelectItem value="temperature">Temperature</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                aria-label={`Sort ${sortOrder === "asc" ? "descending" : "ascending"}`}
              >
                {sortOrder === "asc" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
              </Button>
            </div>
            {debouncedQuery && (
              <div className="text-sm text-muted-foreground">
                Found <span className="font-mono tabular-nums">{filteredPatients.length}</span> patient{filteredPatients.length !== 1 ? 's' : ''} matching "{debouncedQuery}"
              </div>
            )}
          </div>
        </Card>

        {/* Patient List */}
        {filteredPatients.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-sm text-muted-foreground">No patients found matching "{searchQuery}"</p>
            <p className="mt-2 text-xs text-faint">Try searching by ID, name, risk level, symptoms, or comorbidities</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {filteredPatients.map((patient) => {
              const heat = toHeat(patient.riskLevel);
              const tempColor = tempHex(patient.lastTemperature);
              return (
                <Card key={patient.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-4">
                      <div className="space-y-1">
                        <CardTitle>{patient.name}</CardTitle>
                        <p className="font-mono text-xs text-faint">{patient.id}</p>
                      </div>
                      <Badge variant={heat} className="capitalize">
                        {patient.riskLevel}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Risk Score */}
                    <div>
                      <p className="text-sm text-muted-foreground">Risk score</p>
                      <p className={`mt-1 text-3xl font-medium tabular-nums ${HEAT_TEXT[heat]}`}>{patient.riskScore}</p>
                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                        <div
                          className={`h-full transition-[width] duration-300 ease-out ${HEAT_BG[heat]}`}
                          style={{ width: `${patient.riskScore}%` }}
                        />
                      </div>
                    </div>

                    {/* Patient Details */}
                    <div className="grid grid-cols-2 gap-4 border-b pb-6">
                      <div className="space-y-1">
                        <p className="text-xs text-faint">Age</p>
                        <p className="font-mono text-base tabular-nums">{patient.age} years</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs text-faint">Temperature</p>
                        <div className={`flex items-center gap-2 font-mono text-base tabular-nums ${tempText(patient.lastTemperature)}`}>
                          <span>{patient.lastTemperature}°C</span>
                          {patient.lastTemperature >= 38.0 && (
                            <Badge variant="high" className="font-sans">
                              Fever
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Risk Factors */}
                    <div className="space-y-2">
                      <span className="text-sm font-medium">Key risk factors</span>
                      <div className="flex flex-wrap gap-2">
                        {patient.factors.map((factor, idx) => (
                          <Badge key={idx} variant="outline">
                            {factor}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Comorbidities */}
                    {patient.comorbidities.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-xs text-faint">Comorbidities</span>
                        <div className="flex flex-wrap gap-2">
                          {patient.comorbidities.map((comorbidity, idx) => (
                            <Badge key={idx} variant="outline">
                              {comorbidity}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Symptoms */}
                    {patient.symptoms.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-xs text-faint">Symptoms</span>
                        <div className="flex flex-wrap gap-2">
                          {patient.symptoms.map((symptom, idx) => (
                            <Badge key={idx} variant="outline">
                              {symptom}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Body Temperature Trend Graph */}
                    <div className="border-t pt-6">
                      <div className="mb-3 flex items-center justify-between gap-4">
                        <span className="text-sm font-medium">Body temperature trend (14 days)</span>
                        <span className="font-mono text-xs text-faint">Last updated {patient.lastUpdate}</span>
                      </div>
                      <ChartContainer
                        config={{
                          temperature: {
                            label: "Temperature (°C)",
                            color: tempColor
                          },
                          normal: {
                            label: "Normal range",
                            color: CHART_COLORS.neutralDim
                          }
                        }}
                        className={`h-[120px] ${chartContainerClass}`}
                      >
                        <RechartsLineChart data={patient.temperatureTrend || []}>
                          <CartesianGrid {...gridProps} />
                          <XAxis
                            dataKey="date"
                            tickFormatter={(value) => {
                              const date = new Date(value);
                              return `${date.getMonth() + 1}/${date.getDate()}`;
                            }}
                            {...axisProps}
                          />
                          <YAxis
                            domain={[35.5, 39.5]}
                            {...axisProps}
                            label={{ value: '°C', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: "#7b818b" } }}
                          />
                          <ChartTooltip
                            content={({ active, payload }) => {
                              if (active && payload && payload.length) {
                                return (
                                  <div className="rounded-md border bg-popover p-2">
                                    <p className="text-xs text-muted-foreground">{new Date(payload[0].payload.date).toLocaleDateString()}</p>
                                    <p className="font-mono text-xs tabular-nums">
                                      {payload[0].value}°C
                                    </p>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          <Line
                            type="monotone"
                            dataKey="value"
                            stroke={tempColor}
                            strokeWidth={2}
                            dot={{ r: 2, fill: tempColor }}
                            activeDot={{ r: 4 }}
                          />
                          {/* Normal temperature range reference line */}
                          <Line
                            type="monotone"
                            dataKey={() => 37.5}
                            stroke={CHART_COLORS.neutralDim}
                            strokeWidth={1}
                            strokeDasharray="3 3"
                            dot={false}
                          />
                        </RechartsLineChart>
                      </ChartContainer>
                      <div className="mt-2 flex items-center justify-between font-mono text-xs tabular-nums text-faint">
                        <span>Range: 35.5°C - 39.5°C</span>
                        <span className={patient.lastTemperature >= 37.5 ? tempText(patient.lastTemperature) : ''}>
                          Current: {patient.lastTemperature}°C
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Risk Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Risk level distribution</CardTitle>
            <CardDescription>Patient risk classification breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={{
              high: { label: "High risk", color: HEAT_HEX.high },
              medium: { label: "Medium risk", color: HEAT_HEX.medium },
              low: { label: "Low risk", color: HEAT_HEX.low }
            }} className={`h-[250px] ${chartContainerClass}`}>
              <BarChart data={[{ name: "Patients", high: riskDistribution.high, medium: riskDistribution.medium, low: riskDistribution.low }]}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="name" {...axisProps} />
                <YAxis {...axisProps} />
                <ChartTooltip content={<ChartTooltipContent className={chartTooltipClass} />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="high" stackId="a" fill={HEAT_HEX.high} radius={[0, 0, 4, 4]} />
                <Bar dataKey="medium" stackId="a" fill={HEAT_HEX.medium} />
                <Bar dataKey="low" stackId="a" fill={HEAT_HEX.low} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Feature Importance (SHAP Values) */}
        <Card>
          <CardHeader>
            <CardTitle>Feature importance (SHAP values)</CardTitle>
            <CardDescription>Model feature attribution for risk prediction, colored by impact</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={{
              importance: { label: "Importance", color: CHART_COLORS.neutral }
            }} className={`h-[300px] ${chartContainerClass}`}>
              <BarChart data={[...featureImportance].reverse()} layout="vertical">
                {/* Bars run sideways here, so the hairlines run vertically */}
                <CartesianGrid {...gridProps} vertical={true} horizontal={false} />
                <XAxis type="number" domain={[0, 0.4]} {...axisProps} />
                <YAxis dataKey="feature" type="category" width={150} {...axisProps} />
                <ChartTooltip content={<ChartTooltipContent className={chartTooltipClass} />} />
                <Bar dataKey="importance" fill="var(--color-importance)" radius={[0, 4, 4, 0]}>
                  {[...featureImportance].reverse().map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={heatHex(entry.impact)} />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Patient Risk Trends Over Time */}
        <Card>
          <CardHeader>
            <CardTitle>Patient risk trajectories (14 days)</CardTitle>
            <CardDescription>Individual patient risk score trends over time</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={{
              riskScore: { label: "Risk score", color: CHART_COLORS.neutral }
            }} className={`h-[300px] ${chartContainerClass}`}>
              <RechartsLineChart data={filteredPatients[0]?.trend?.map((d, i) => {
                const dataPoint: Record<string, string | number> = { date: d.date };
                filteredPatients.slice(0, 4).forEach((p) => {
                  dataPoint[p.name] = p.trend[i]?.value || 0;
                });
                return dataPoint;
              }) || []}>
                <CartesianGrid {...gridProps} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  {...axisProps}
                />
                <YAxis domain={[0, 100]} {...axisProps} />
                <ChartTooltip content={<ChartTooltipContent className={chartTooltipClass} />} />
                <ChartLegend content={<ChartLegendContent />} />
                {filteredPatients.slice(0, 4).map((patient, index) => (
                  <Line
                    key={patient.id}
                    type="monotone"
                    dataKey={patient.name}
                    stroke={TRAJECTORY_COLORS[index % TRAJECTORY_COLORS.length]}
                    strokeWidth={index === 0 ? 2 : 1.5}
                    strokeDasharray={index > 1 ? "4 4" : undefined}
                    dot={false}
                  />
                ))}
              </RechartsLineChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PatientRisk;
