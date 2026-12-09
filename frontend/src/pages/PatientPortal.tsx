import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Chatbot from "@/components/Chatbot";
import OutbreakMap from "@/components/OutbreakMap";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiClient } from "@/lib/api";

const PatientPortal = () => {
  const [selectedFeverType, setSelectedFeverType] = useState<string>("all");
  const [localAlerts, setLocalAlerts] = useState<any[]>([]);

  const handleChatbotComplete = (analysis: any) => {
    // Refresh alerts after chatbot completion
    fetchAlerts();
  };

  const fetchAlerts = async () => {
    try {
      const response = await apiClient.getAlerts();
      if (response.alerts) {
        // Filter alerts relevant to patient's location
        setLocalAlerts(response.alerts.slice(0, 3)); // Show top 3
      }
    } catch (error) {
      console.error("Error fetching alerts:", error);
    }
  };

  useEffect(() => {
    fetchAlerts();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="rise container mx-auto space-y-8 px-6 py-8 lg:px-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-medium">Patient portal</h1>
        <p className="text-sm text-muted-foreground">
          Report symptoms, check local outbreaks, and get personalized health information
        </p>
      </div>

      {localAlerts.length > 0 && (
        <Alert className="bg-card">
          <AlertDescription>
            <span className="font-medium">Local alerts</span>
            <span className="ml-2 text-muted-foreground">{localAlerts.map(a => a.message).join(" | ")}</span>
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="chatbot" className="space-y-6">
        <TabsList>
          <TabsTrigger value="chatbot">Symptom checker</TabsTrigger>
          <TabsTrigger value="map">Outbreak map</TabsTrigger>
          <TabsTrigger value="info">Health information</TabsTrigger>
        </TabsList>

        <TabsContent value="chatbot" className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-medium">Symptom checker chatbot</h2>
            <p className="text-sm text-muted-foreground">
              Answer a few questions about your symptoms to get a preliminary assessment
            </p>
          </div>
          <Chatbot onComplete={handleChatbotComplete} />
        </TabsContent>

        <TabsContent value="map" className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-base font-medium">Local outbreak map</h2>
              <p className="text-sm text-muted-foreground">
                View fever outbreak cases in your region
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
          <OutbreakMap selectedFeverType={selectedFeverType === "all" ? undefined : selectedFeverType} />
        </TabsContent>

        <TabsContent value="info" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Prevention tips</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-2 pl-4 text-sm text-muted-foreground marker:text-faint">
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
                <ul className="list-disc space-y-2 pl-4 text-sm text-muted-foreground marker:text-faint">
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
    </div>
  );
};

export default PatientPortal;
