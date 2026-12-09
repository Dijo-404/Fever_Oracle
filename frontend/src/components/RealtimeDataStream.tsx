import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertCircle } from "lucide-react";

interface StreamMessage {
  topic: string;
  data: any;
  timestamp: Date;
}

export const RealtimeDataStream = () => {
  const [messages, setMessages] = useState<StreamMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(false);
  
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/kafka/latest-data?topics=wastewater,pharmacy,alerts,vitals,patients,outbreak`);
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
        
        // Handle error messages in response
        if (data.error) {
          setError(data.message || data.error);
          setIsActive(false);
          return;
        }
        
        // Add new messages to the stream
        const newMessages: StreamMessage[] = [];
        Object.entries(data.data || {}).forEach(([topic, values]: [string, any]) => {
          if (Array.isArray(values)) {
            values.forEach((v: any) => {
              newMessages.push({
                topic: topic.replace('fever-oracle-', ''),
                data: v,
                timestamp: new Date()
              });
            });
          }
        });
        
        if (newMessages.length > 0) {
          setIsActive(true);
          setMessages(prev => [...newMessages, ...prev].slice(0, 50)); // Keep last 50
        }
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load real-time data');
        setIsActive(false);
        if (import.meta.env.DEV) {
          console.error('Failed to fetch real-time data:', err);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 3000); // Update every 3 seconds
    
    return () => clearInterval(interval);
  }, []);
  
  const formatMessage = (msg: StreamMessage) => {
    const dataStr = JSON.stringify(msg.data);
    if (dataStr.length > 100) {
      return dataStr.substring(0, 100) + '...';
    }
    return dataStr;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {isActive && <span className="live-dot" aria-label="Receiving messages" />}
          Real-time data stream
        </CardTitle>
        <CardDescription>
          Live messages from Kafka topics (updates every 3 seconds)
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-sm text-muted-foreground">Loading stream data</div>
        ) : error ? (
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="text-sm">{error}</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="space-y-2 py-8 text-center text-sm text-muted-foreground">
            <p>No messages received yet.</p>
            <p className="text-xs text-faint">Make sure Kafka producer is running and generating data.</p>
          </div>
        ) : (
          <div className="max-h-96 divide-y overflow-y-auto">
            {messages.map((msg, idx) => (
              <div key={idx} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="font-mono">
                    {msg.topic}
                  </Badge>
                  <span className="font-mono text-xs tabular-nums text-faint">
                    {msg.timestamp.toLocaleTimeString()}
                  </span>
                </div>
                <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs text-muted-foreground">
                  {formatMessage(msg)}
                </pre>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
