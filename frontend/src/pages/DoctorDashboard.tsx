import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import OutbreakMap from "@/components/OutbreakMap";
import StatCard from "@/components/StatCard";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiClient } from "@/lib/api";
import { toHeat } from "@/lib/heat";
import { Loader2 } from "lucide-react";

const DoctorDashboard = () => {
  const [selectedFeverType, setSelectedFeverType] = useState<string>("all");
  const [alerts, setAlerts] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [alertsRes, patientsRes] = await Promise.all([
        apiClient.getAlerts(),
        apiClient.getPatients()
      ]);
      
      setAlerts(alertsRes.alerts || []);
      setPatients((patientsRes.patients || []).slice(0, 10)); // Show top 10
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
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
        <h1 className="text-2xl font-medium">Doctor dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Monitor regional outbreaks, view patient trends, and manage clinical alerts
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Active alerts" value={alerts.length} context="Requires attention" />
        <StatCard label="Total patients" value={patients.length} context="In monitoring" />
        <StatCard
          label="High risk cases"
          value={patients.filter(p => p.riskLevel === "high").length}
          context="Need immediate care"
        />
      </div>

      <Tabs defaultValue="map" className="space-y-6">
        <TabsList>
          <TabsTrigger value="map">Outbreak map</TabsTrigger>
          <TabsTrigger value="alerts">Clinical alerts</TabsTrigger>
          <TabsTrigger value="patients">Patient trends</TabsTrigger>
        </TabsList>

        <TabsContent value="map" className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-base font-medium">Regional outbreak map</h2>
              <p className="text-sm text-muted-foreground">
                Interactive map showing fever cases by region and type
              </p>
            </div>
            <div className="w-full space-y-1.5 sm:w-48">
              <label htmlFor="fever-type" className="text-xs text-faint">Fever type</label>
              <Select value={selectedFeverType} onValueChange={setSelectedFeverType}>
                <SelectTrigger id="fever-type" className="h-9 bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All types</SelectItem>
                  <SelectItem value="Dengue">Dengue</SelectItem>
                  <SelectItem value="Malaria">Malaria</SelectItem>
                  <SelectItem value="Typhoid">Typhoid</SelectItem>
                  <SelectItem value="Viral Fever">Viral Fever</SelectItem>
                  <SelectItem value="COVID-19">COVID-19</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <OutbreakMap
            selectedFeverType={selectedFeverType === "all" ? undefined : selectedFeverType}
            height="700px"
          />
        </TabsContent>

        <TabsContent value="alerts" className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-medium">Clinical alerts</h2>
            <p className="text-sm text-muted-foreground">Important alerts requiring your attention</p>
          </div>
          <div className="divide-y rounded-lg border bg-card">
            {alerts.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">No alerts at this time</p>
            ) : (
              alerts.map((alert) => (
                <div key={alert.id} className="flex items-start justify-between gap-4 p-5">
                  <div className="space-y-1">
                    <p className="text-sm font-medium">{alert.message}</p>
                    <p className="text-xs text-faint">
                      {alert.region} · <span className="font-mono">{new Date(alert.timestamp).toLocaleString()}</span>
                    </p>
                  </div>
                  <Badge variant={toHeat(alert.severity)} className="capitalize">
                    {alert.severity}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="patients" className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-medium">Patient trends</h2>
            <p className="text-sm text-muted-foreground">Recent patient cases and risk assessments</p>
          </div>
          <div className="rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Age</TableHead>
                  <TableHead>Temperature</TableHead>
                  <TableHead>Risk level</TableHead>
                  <TableHead>Risk score</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {patients.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground">
                      No patients found
                    </TableCell>
                  </TableRow>
                ) : (
                  patients.map((patient) => (
                    <TableRow key={patient.id}>
                      <TableCell className="font-mono text-xs">{patient.id}</TableCell>
                      <TableCell className="font-medium">{patient.name}</TableCell>
                      <TableCell className="tabular-nums">{patient.age}</TableCell>
                      <TableCell className="font-mono tabular-nums">{patient.lastTemperature}°C</TableCell>
                      <TableCell>
                        <Badge variant={toHeat(patient.riskLevel)} className="capitalize">
                          {patient.riskLevel}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono tabular-nums">{patient.riskScore}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DoctorDashboard;
