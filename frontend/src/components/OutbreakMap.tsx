import { Fragment, useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Badge } from "@/components/ui/badge";
import { INDIA_REGIONS, INDIA_CENTER } from "@/lib/indiaRegions";
import { HEAT_BG, heatHex, toHeat } from "@/lib/heat";
import { apiClient } from "@/lib/api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2 } from "lucide-react";

// Fix for default marker icons in React-Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

interface OutbreakCase {
  region: string;
  fever_type?: string;
  case_count: number;
  risk_level: "high" | "medium" | "low";
  trend?: "increasing" | "stable" | "decreasing";
}

interface OutbreakMapProps {
  selectedFeverType?: string;
  onRegionClick?: (region: string) => void;
  height?: string;
}

const MapController = ({ center }: { center: [number, number] }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
};

export const OutbreakMap = ({ selectedFeverType, onRegionClick, height = "600px" }: OutbreakMapProps) => {
  const [cases, setCases] = useState<OutbreakCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMapData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch outbreak data
        const predictions = await apiClient.getOutbreakPredictions(14);
        const alerts = await apiClient.getAlerts();
        
        // Transform data into map cases
        const regionCases: Record<string, OutbreakCase> = {};
        
        // Process predictions
        if (predictions.predictions) {
          predictions.predictions.forEach((pred: any) => {
            const region = pred.region || "Central";
            if (!regionCases[region]) {
              regionCases[region] = {
                region,
                case_count: 0,
                risk_level: "low",
              };
            }
            regionCases[region].case_count += pred.predicted || 0;
          });
        }
        
        // Process alerts to determine risk levels
        if (alerts.alerts) {
          alerts.alerts.forEach((alert: any) => {
            const region = alert.region?.split(" ")[0] || "Central";
            if (!regionCases[region]) {
              regionCases[region] = {
                region,
                case_count: 0,
                risk_level: "low",
              };
            }
            if (alert.severity === "high") {
              regionCases[region].risk_level = "high";
            } else if (alert.severity === "medium" && regionCases[region].risk_level !== "high") {
              regionCases[region].risk_level = "medium";
            }
            regionCases[region].trend = alert.trend;
            regionCases[region].fever_type = alert.fever_type;
          });
        }
        
        // Convert to array and filter by fever type if selected
        let casesArray = Object.values(regionCases);
        if (selectedFeverType && selectedFeverType !== "all") {
          casesArray = casesArray.filter(c => c.fever_type === selectedFeverType);
        }
        
        setCases(casesArray);
      } catch (err) {
        console.error("Error fetching map data:", err);
        setError("Failed to load map data");
        // Use mock data as fallback
        setCases([
          { region: "Northeast", case_count: 142, risk_level: "high", trend: "increasing" },
          { region: "West", case_count: 156, risk_level: "high", trend: "increasing" },
          { region: "Central", case_count: 98, risk_level: "medium", trend: "stable" },
          { region: "South", case_count: 87, risk_level: "low", trend: "decreasing" },
          { region: "Northwest", case_count: 73, risk_level: "low", trend: "stable" },
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchMapData();
  }, [selectedFeverType]);

  if (loading) {
    return (
      <div
        className="flex items-center justify-center gap-2 rounded-lg border bg-card text-sm text-muted-foreground"
        style={{ height }}
      >
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading map data
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <Alert>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div style={{ height, width: "100%" }} className="overflow-hidden rounded-lg border">
        <MapContainer
          center={INDIA_CENTER}
          zoom={5}
          style={{ height: "100%", width: "100%" }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {cases.map((outbreakCase) => {
            const regionCoords = INDIA_REGIONS.find(r => r.name === outbreakCase.region);
            if (!regionCoords) return null;

            const [lat, lng] = [regionCoords.latitude, regionCoords.longitude];
            const color = heatHex(outbreakCase.risk_level);

            // Circle radius based on case count
            const radius = Math.max(20000, Math.min(200000, outbreakCase.case_count * 1000));

            return (
              <Fragment key={outbreakCase.region}>
                <Circle
                  center={[lat, lng]}
                  radius={radius}
                  pathOptions={{
                    color,
                    weight: 1.5,
                    fillColor: color,
                    fillOpacity: 0.35,
                  }}
                />
                <Marker
                  position={[lat, lng]}
                  icon={L.divIcon({
                    className: "custom-marker",
                    html: `<div style="background-color: ${color}; width: 10px; height: 10px; border-radius: 50%; border: 1.5px solid #08090a;"></div>`,
                    iconSize: [10, 10],
                  })}
                  eventHandlers={{
                    click: () => {
                      if (onRegionClick) {
                        onRegionClick(outbreakCase.region);
                      }
                    },
                  }}
                >
                  <Popup>
                    <div className="min-w-[10rem] space-y-2 p-1">
                      <h3 className="text-base font-medium">{outbreakCase.region}</h3>
                      <dl className="space-y-1 text-sm">
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-muted-foreground">Cases</dt>
                          <dd className="font-mono tabular-nums">{outbreakCase.case_count}</dd>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-muted-foreground">Risk level</dt>
                          <dd>
                            <Badge variant={toHeat(outbreakCase.risk_level)} className="capitalize">
                              {outbreakCase.risk_level}
                            </Badge>
                          </dd>
                        </div>
                        {outbreakCase.trend && (
                          <div className="flex items-center justify-between gap-4">
                            <dt className="text-muted-foreground">Trend</dt>
                            <dd className="capitalize">{outbreakCase.trend}</dd>
                          </div>
                        )}
                        {outbreakCase.fever_type && (
                          <div className="flex items-center justify-between gap-4">
                            <dt className="text-muted-foreground">Fever type</dt>
                            <dd>{outbreakCase.fever_type}</dd>
                          </div>
                        )}
                      </dl>
                    </div>
                  </Popup>
                </Marker>
              </Fragment>
            );
          })}
        </MapContainer>
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        {(["high", "medium", "low"] as const).map((level) => (
          <div key={level} className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${HEAT_BG[level]}`} />
            <span className="capitalize">{level} risk</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default OutbreakMap;


