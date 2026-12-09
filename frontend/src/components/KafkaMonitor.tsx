import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertCircle } from "lucide-react";

interface TopicStats {
  name: string;
  messages_per_minute: number;
  total_messages: number;
  status: "active" | "idle";
}

interface KafkaStats {
  topics: TopicStats[];
  total_throughput: number;
  consumer_lag: number;
  kafka_available?: boolean;
  bootstrap_servers?: string;
}

export const KafkaMonitor = () => {
  const [stats, setStats] = useState<KafkaStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/kafka/stats`);
        if (!response.ok) {
          const errorText = await response.text();
          // Check if response is HTML (error page)
          if (errorText.trim().startsWith('<!')) {
            throw new Error('Backend server error - received HTML instead of JSON');
          }
          throw new Error(`HTTP ${response.status}: ${errorText}`);
        }
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          throw new Error('Invalid response format - expected JSON');
        }
        const data = await response.json();
        setStats(data);
        setError(null);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to load Kafka stats';
        setError(errorMessage);
        if (import.meta.env.DEV) {
          console.error('Failed to fetch Kafka stats:', err);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, 5000); // Update every 5 seconds
    
    return () => clearInterval(interval);
  }, []);
  
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Kafka data pipeline</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground">Loading Kafka statistics</div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Kafka data pipeline</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="text-sm">{error}</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const isConnected = stats !== null && stats.kafka_available !== false;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-4">
          <CardTitle>Kafka data pipeline</CardTitle>
          {isConnected && (
            <span className="flex items-center gap-2 text-xs text-faint">
              <span className="live-dot" />
              Connected
            </span>
          )}
        </div>
        <CardDescription>Real-time message throughput and topic statistics</CardDescription>
      </CardHeader>
      <CardContent>
        {stats && (
          <div className="space-y-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Total throughput</p>
                <p className="mt-1 text-3xl font-medium tabular-nums">
                  {stats.total_throughput}
                  <span className="ml-2 text-sm font-normal text-faint">msg/min</span>
                </p>
              </div>
              {stats.kafka_available === false && (
                <Badge variant="high">Kafka unavailable</Badge>
              )}
            </div>
            <div>
              <h4 className="mb-1 text-sm font-medium">Topic statistics</h4>
              <div className="divide-y">
                {stats.topics.map(topic => (
                  <div key={topic.name} className="flex items-center justify-between gap-4 py-3">
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${topic.status === 'active' ? 'bg-success' : 'bg-faint'}`}
                        title={topic.status}
                      />
                      <span className="truncate text-sm">
                        {topic.name.replace('fever-oracle-', '').replace(/-/g, ' ').replace(/^\w/, l => l.toUpperCase())}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-baseline gap-4 font-mono text-xs tabular-nums">
                      <span className="text-muted-foreground">{topic.messages_per_minute}/min</span>
                      <span className="text-faint">{topic.total_messages.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
