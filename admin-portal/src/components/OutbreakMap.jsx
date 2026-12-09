import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { adminAPI } from '@/lib/api'
import { INDIA_REGIONS, INDIA_CENTER } from '@/lib/indiaRegions'
import { Loader2 } from 'lucide-react'
import RiskBadge from '@/components/RiskBadge'

// Fix for default marker icons in React-Leaflet
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})

const MapController = ({ center }) => {
  const map = useMap()
  useEffect(() => {
    map.setView(center, map.getZoom())
  }, [center, map])
  return null
}

// Heat scale hex values (Leaflet needs literal colors, mirrors --heat-* tokens)
const getMarkerColor = (riskLevel) => {
  switch (riskLevel?.toLowerCase()) {
    case 'critical':
      return '#ed4766'
    case 'high':
      return '#e5735f'
    case 'medium':
      return '#e8a84e'
    case 'low':
      return '#8d96a3'
    default:
      return '#7b818b' // faint
  }
}

export default function OutbreakMap({ height = '500px', selectedFeverType }) {
  const [cases, setCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchMapData = async () => {
      try {
        setLoading(true)
        setError(null)
        
        // Fetch hotspots data from admin API
        const response = await adminAPI.getHotspots()
        const hotspots = response.data?.hotspots || response.data || []
        
        // Transform hotspots into map cases
        const casesArray = hotspots.map((hotspot) => ({
          region: hotspot.area || hotspot.region,
          case_count: hotspot.cases || 0,
          risk_level: hotspot.predicted_risk?.toLowerCase() || 'low',
          trend: hotspot.trend || 'stable',
          lead_time_days: hotspot.lead_time_days,
        }))
        
        // Filter by fever type if selected
        let filteredCases = casesArray
        if (selectedFeverType && selectedFeverType !== 'all') {
          filteredCases = casesArray.filter(c => c.fever_type === selectedFeverType)
        }
        
        setCases(filteredCases)
      } catch (err) {
        console.error('Error fetching map data:', err)
        setError('Failed to load map data')
        // Use mock data as fallback
        setCases([
          { region: 'Northeast', case_count: 142, risk_level: 'high', trend: 'increasing' },
          { region: 'West', case_count: 156, risk_level: 'high', trend: 'increasing' },
          { region: 'Central', case_count: 98, risk_level: 'medium', trend: 'stable' },
          { region: 'South', case_count: 87, risk_level: 'low', trend: 'decreasing' },
          { region: 'Northwest', case_count: 73, risk_level: 'low', trend: 'stable' },
        ])
      } finally {
        setLoading(false)
      }
    }

    fetchMapData()
  }, [selectedFeverType])

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-lg border" style={{ height }}>
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {error && (
        <div className="rounded-lg border bg-card px-4 py-3 text-sm text-muted-foreground">
          {error}, using mock data
        </div>
      )}
      
      <div style={{ height, width: '100%' }} className="overflow-hidden rounded-lg border">
        <MapContainer
          center={INDIA_CENTER}
          zoom={5}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          {cases.map((outbreakCase, index) => {
            const regionCoords = INDIA_REGIONS.find(r => r.name === outbreakCase.region)
            if (!regionCoords) return null
            
            const [lat, lng] = [regionCoords.latitude, regionCoords.longitude]
            const color = getMarkerColor(outbreakCase.risk_level)
            
            // Circle radius based on case count
            const radius = Math.max(20000, Math.min(200000, outbreakCase.case_count * 1000))
            
            return (
              <div key={`${outbreakCase.region}-${index}`}>
                <Circle
                  center={[lat, lng]}
                  radius={radius}
                  pathOptions={{
                    color,
                    fillColor: color,
                    fillOpacity: 0.35,
                    weight: 1.5,
                  }}
                />
                <Marker
                  position={[lat, lng]}
                  icon={L.divIcon({
                    className: 'custom-marker',
                    html: `<div style="background-color: ${color}; width: 12px; height: 12px; border-radius: 50%; border: 2px solid #08090a;"></div>`,
                    iconSize: [12, 12],
                  })}
                >
                  <Popup>
                    <div className="min-w-48">
                      <h3 className="pr-4 text-sm font-medium">{outbreakCase.region}</h3>
                      <dl className="mt-3 space-y-2">
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-faint">Cases</dt>
                          <dd className="font-mono tabular-nums">{outbreakCase.case_count}</dd>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-faint">Risk level</dt>
                          <dd><RiskBadge level={outbreakCase.risk_level} /></dd>
                        </div>
                        {outbreakCase.trend && (
                          <div className="flex items-center justify-between gap-4">
                            <dt className="text-faint">Trend</dt>
                            <dd className="capitalize text-muted-foreground">{outbreakCase.trend}</dd>
                          </div>
                        )}
                        {outbreakCase.lead_time_days && (
                          <div className="flex items-center justify-between gap-4">
                            <dt className="text-faint">Lead time</dt>
                            <dd className="font-mono tabular-nums">{outbreakCase.lead_time_days} days</dd>
                          </div>
                        )}
                      </dl>
                    </div>
                  </Popup>
                </Marker>
              </div>
            )
          })}
        </MapContainer>
      </div>
      
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-heat-high"></div>
          <span>High risk</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-heat-medium"></div>
          <span>Medium risk</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-heat-low"></div>
          <span>Low risk</span>
        </div>
      </div>
    </div>
  )
}

