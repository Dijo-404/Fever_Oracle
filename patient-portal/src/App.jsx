import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs'
import Chatbot from './components/Chatbot'
import OutbreakMap from './components/OutbreakMap'
import { Alert, AlertDescription } from './components/ui/alert'
import { AlertCircle, Activity } from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const SectionHeading = ({ title, description }) => (
  <div className="mb-4 space-y-1">
    <h2 className="text-base font-medium">{title}</h2>
    <p className="text-base text-muted-foreground">{description}</p>
  </div>
)

function App() {
  const [selectedFeverType, setSelectedFeverType] = useState('all')
  const [localAlerts, setLocalAlerts] = useState([])

  const handleChatbotComplete = (analysis) => {
    fetchAlerts()
  }

  const fetchAlerts = async () => {
    try {
      const response = await fetch(`${API_URL}/api/alerts`)
      if (response.ok) {
        const data = await response.json()
        if (data.alerts) {
          setLocalAlerts(data.alerts.slice(0, 3))
        }
      }
    } catch (error) {
      console.error('Error fetching alerts:', error)
      // Use mock data on error
      setLocalAlerts([
        { message: 'Elevated fever cases detected - 10 day forecast' },
        { message: 'Wastewater viral load threshold exceeded' },
        { message: 'Pharmacy OTC sales spike detected' },
      ])
    }
  }

  useEffect(() => {
    fetchAlerts()
  }, [])

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-2 px-6 py-4 lg:px-8">
          <Activity className="h-4 w-4 text-foreground" aria-hidden="true" />
          <span className="font-medium">Fever Oracle</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="rise mx-auto w-full max-w-5xl space-y-6 px-6 py-8 lg:px-8 lg:py-12">
        <div className="space-y-2">
          <h1 className="text-2xl font-medium">Patient portal</h1>
          <p className="text-base text-muted-foreground">
            Report symptoms, check local outbreaks, and get personalized health information
          </p>
        </div>

        {localAlerts.length > 0 && (
          <Alert>
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            <AlertDescription>
              <p className="font-medium">Local alerts</p>
              <ul className="mt-1 space-y-1 text-muted-foreground">
                {localAlerts.map((a, i) => (
                  <li key={i}>{a.message}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="chatbot">
          <TabsList className="grid w-full grid-cols-3 sm:inline-flex sm:w-auto">
            <TabsTrigger value="chatbot">Symptom checker</TabsTrigger>
            <TabsTrigger value="map">Outbreak map</TabsTrigger>
            <TabsTrigger value="info">Health information</TabsTrigger>
          </TabsList>

          <TabsContent value="chatbot">
            <SectionHeading
              title="Symptom checker"
              description="Answer a few questions about your symptoms to get a preliminary assessment"
            />
            <Chatbot onComplete={handleChatbotComplete} />
          </TabsContent>

          <TabsContent value="map">
            <SectionHeading title="Local outbreak map" description="View fever outbreak cases in your region" />
            <div className="mb-4 sm:max-w-xs">
              <label htmlFor="fever-type" className="mb-2 block text-sm text-muted-foreground">
                Fever type
              </label>
              <select
                id="fever-type"
                value={selectedFeverType}
                onChange={(e) => setSelectedFeverType(e.target.value)}
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-base ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <option value="all">All types</option>
                <option value="Dengue">Dengue</option>
                <option value="Malaria">Malaria</option>
                <option value="Typhoid">Typhoid</option>
                <option value="Viral Fever">Viral fever</option>
                <option value="COVID-19">COVID-19</option>
              </select>
            </div>
            <OutbreakMap selectedFeverType={selectedFeverType === 'all' ? undefined : selectedFeverType} />
          </TabsContent>

          <TabsContent value="info">
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Prevention tips</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="list-disc space-y-2 pl-5 text-base marker:text-faint">
                    <li>Wash hands frequently with soap and water</li>
                    <li>Use mosquito repellent and nets</li>
                    <li>Drink plenty of fluids</li>
                    <li>Get adequate rest</li>
                    <li>Seek medical attention if symptoms worsen</li>
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>When to see a doctor</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="list-disc space-y-2 pl-5 text-base marker:text-faint">
                    <li>Fever above 39°C (102°F)</li>
                    <li>Difficulty breathing</li>
                    <li>Severe headache or body aches</li>
                    <li>Symptoms lasting more than 3 days</li>
                    <li>Signs of dehydration</li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}

export default App
