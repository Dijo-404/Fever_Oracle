import { KafkaMonitor } from "@/components/KafkaMonitor";
import { RealtimeDataStream } from "@/components/RealtimeDataStream";
import { ModelPredictions } from "@/components/ModelPredictions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const overview = [
  { title: "Kafka pipeline", description: "Monitor real-time message throughput and topic statistics" },
  { title: "Data stream", description: "View live messages flowing through Kafka topics" },
  { title: "ML predictions", description: "Run predictions using real-time Kafka data" },
];

const steps = [
  {
    title: "Kafka producer",
    body: "Generates realistic healthcare data (wastewater, pharmacy, patient vitals, alerts) and publishes to Kafka topics.",
  },
  {
    title: "Kafka consumer",
    body: "Backend service consumes messages from Kafka topics and processes them in real-time.",
  },
  {
    title: "Model predictions",
    body: "ML model analyzes the latest Kafka data to predict outbreak risk levels with confidence scores.",
  },
  {
    title: "Real-time updates",
    body: "All components update automatically to show the latest data and predictions.",
  },
];

const KafkaMonitorPage = () => {
  return (
    <div className="min-h-screen bg-background">
      <div className="rise container mx-auto space-y-8 px-6 py-8 lg:px-8">
        <div className="space-y-1">
          <h1 className="text-2xl font-medium">Kafka & model monitoring</h1>
          <p className="text-sm text-muted-foreground">
            Real-time data pipeline monitoring and ML model predictions
          </p>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {overview.map((item) => (
            <Card key={item.title} className="p-5">
              <h3 className="text-sm font-medium">{item.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
            </Card>
          ))}
        </div>

        {/* Main Components */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-2">
            <KafkaMonitor />
            <ModelPredictions />
          </div>
          <div className="lg:col-span-3">
            <RealtimeDataStream />
          </div>
        </div>

        {/* Information Card */}
        <Card>
          <CardHeader>
            <CardTitle>How it works</CardTitle>
            <CardDescription>Understanding the Kafka pipeline and model integration</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            {steps.map((step, index) => (
              <div key={step.title}>
                <span className="font-medium text-foreground">
                  <span className="font-mono tabular-nums">{index + 1}.</span> {step.title}:
                </span>{" "}
                {step.body}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default KafkaMonitorPage;
