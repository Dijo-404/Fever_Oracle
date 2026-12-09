import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import OutbreakMap from "@/components/OutbreakMap";
import StatCard from "@/components/StatCard";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toHeat } from "@/lib/heat";
import { Loader2 } from "lucide-react";

const PharmaDashboard = () => {
  const [hotspots, setHotspots] = useState<any[]>([]);
  const [demandForecast, setDemandForecast] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch hotspots data
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/admin/hotspots`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('fever_oracle_auth') ? JSON.parse(localStorage.getItem('fever_oracle_auth')!).token : ''}`
        }
      });
      const data = await response.json();
      setHotspots(data.hotspots || []);
      
      // Generate demand forecast based on hotspots
      const forecast = (data.hotspots || []).map((hotspot: any) => ({
        region: hotspot.area,
        risk: hotspot.predicted_risk,
        leadTime: hotspot.lead_time_days,
        cases: hotspot.cases,
        recommendedStock: calculateRecommendedStock(hotspot),
        currentStock: Math.floor(Math.random() * 500) + 100, // Mock current stock
      }));
      setDemandForecast(forecast);
    } catch (error) {
      console.error("Error fetching data:", error);
      // Mock data fallback
      setHotspots([
        { area: "Northeast", predicted_risk: "High", lead_time_days: 3, cases: 142 },
        { area: "West", predicted_risk: "High", lead_time_days: 4, cases: 156 },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const calculateRecommendedStock = (hotspot: any): number => {
    const baseStock = 500;
    const riskMultiplier = hotspot.predicted_risk === "High" ? 2 : hotspot.predicted_risk === "Medium" ? 1.5 : 1;
    return Math.floor(baseStock * riskMultiplier * (hotspot.cases / 100));
  };

  if (loading) {
    return (
      <div className="container mx-auto flex min-h-screen items-center justify-center px-6 lg:px-8">
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="rise container mx-auto space-y-8 px-6 py-8 lg:px-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-medium">Pharma supply chain dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Monitor outbreak hotspots and forecast medication demand for proactive supply management
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Active hotspots" value={hotspots.length} context="Regions at risk" />
        <StatCard
          label="High risk areas"
          value={hotspots.filter(h => h.predicted_risk === "High").length}
          context="Require immediate action"
        />
        <StatCard
          label="Total forecast demand"
          value={demandForecast.reduce((sum, f) => sum + f.recommendedStock, 0).toLocaleString()}
          context="Units recommended"
        />
      </div>

      <Tabs defaultValue="forecast" className="space-y-6">
        <TabsList>
          <TabsTrigger value="forecast">Demand forecast</TabsTrigger>
          <TabsTrigger value="map">Hotspot map</TabsTrigger>
          <TabsTrigger value="inventory">Inventory status</TabsTrigger>
        </TabsList>

        <TabsContent value="forecast" className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-medium">Medication demand forecast</h2>
            <p className="text-sm text-muted-foreground">
              Recommended stock levels based on predicted outbreaks
            </p>
          </div>
          <div className="rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Region</TableHead>
                  <TableHead>Risk level</TableHead>
                  <TableHead>Lead time (days)</TableHead>
                  <TableHead>Predicted cases</TableHead>
                  <TableHead>Recommended stock</TableHead>
                  <TableHead>Current stock</TableHead>
                  <TableHead>Gap</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {demandForecast.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      No forecast data available
                    </TableCell>
                  </TableRow>
                ) : (
                  demandForecast.map((forecast, idx) => {
                    const gap = forecast.recommendedStock - forecast.currentStock;
                    return (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{forecast.region}</TableCell>
                        <TableCell>
                          <Badge variant={toHeat(forecast.risk)} className="capitalize">
                            {forecast.risk}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono tabular-nums">{forecast.leadTime}</TableCell>
                        <TableCell className="font-mono tabular-nums">{forecast.cases}</TableCell>
                        <TableCell className="font-mono tabular-nums">{forecast.recommendedStock.toLocaleString()}</TableCell>
                        <TableCell className="font-mono tabular-nums">{forecast.currentStock.toLocaleString()}</TableCell>
                        <TableCell>
                          <span className={`font-mono tabular-nums ${gap > 0 ? "text-heat-high" : "text-success"}`}>
                            {gap > 0 ? `+${gap.toLocaleString()}` : gap.toLocaleString()}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="map" className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-medium">Outbreak hotspots map</h2>
            <p className="text-sm text-muted-foreground">
              Visual representation of predicted outbreak hotspots
            </p>
          </div>
          <OutbreakMap height="700px" />
        </TabsContent>

        <TabsContent value="inventory" className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-medium">Inventory status</h2>
            <p className="text-sm text-muted-foreground">
              Current medication inventory by region
            </p>
          </div>
          <div className="divide-y rounded-lg border bg-card">
            {demandForecast.map((forecast, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 p-5">
                <div className="space-y-1">
                  <div className="text-sm font-medium">{forecast.region}</div>
                  <div className="text-xs text-faint">
                    Current <span className="font-mono tabular-nums text-muted-foreground">{forecast.currentStock.toLocaleString()}</span> units
                  </div>
                </div>
                <div className="space-y-1 text-right">
                  <div className="text-xs text-faint">Recommended</div>
                  <div className="text-sm">
                    <span className="font-mono tabular-nums">{forecast.recommendedStock.toLocaleString()}</span> units
                  </div>
                  {forecast.recommendedStock > forecast.currentStock && (
                    <Badge variant="high">Low stock</Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PharmaDashboard;
