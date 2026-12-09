import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertCircle, Play, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { HEAT_BG, HEAT_TEXT, heatFromScore, toHeat } from "@/lib/heat";

interface PredictionResult {
  risk_level: 'high' | 'medium' | 'low';
  risk_score: number;
  confidence: number;
  factors: {
    wastewater_trend: string;
    pharmacy_trend: string;
  };
  timestamp: string;
}

export const ModelPredictions = () => {
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAutoRunning, setIsAutoRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runPrediction = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // First fetch latest Kafka data
      const dataResponse = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/kafka/latest-data?topics=wastewater,pharmacy`);
      if (!dataResponse.ok) {
        const errorText = await dataResponse.text();
        if (errorText.trim().startsWith('<!')) {
          throw new Error('Backend server error - received HTML instead of JSON');
        }
        throw new Error(`Failed to fetch Kafka data: ${errorText}`);
      }
      const contentType = dataResponse.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Invalid response format - expected JSON');
      }
      const kafkaData = await dataResponse.json();

      // Then run prediction
      const predictionResponse = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/model/predict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(kafkaData.data || {}),
      });

      if (!predictionResponse.ok) {
        const errorText = await predictionResponse.text();
        if (errorText.trim().startsWith('<!')) {
          throw new Error('Backend server error - received HTML instead of JSON');
        }
        throw new Error(`Failed to run prediction: ${errorText}`);
      }
      const predContentType = predictionResponse.headers.get('content-type');
      if (!predContentType || !predContentType.includes('application/json')) {
        throw new Error('Invalid response format - expected JSON');
      }

      const result = await predictionResponse.json();
      setPrediction(result);
      toast.success('Prediction completed successfully');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to run prediction';
      setError(errorMessage);
      toast.error(errorMessage);
      if (import.meta.env.DEV) {
        console.error('Prediction error:', err);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAutoRunning) {
      runPrediction();
      const interval = setInterval(runPrediction, 30000); // Run every 30 seconds
      return () => clearInterval(interval);
    }
  }, [isAutoRunning, runPrediction]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Model predictions</CardTitle>
        <CardDescription>
          ML model predictions based on real-time Kafka data
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex gap-2">
          <Button
            onClick={runPrediction}
            disabled={isLoading}
            className="flex-1"
          >
            {isLoading ? (
              <>
                <RefreshCw className="animate-spin" />
                Running
              </>
            ) : (
              <>
                <Play />
                Run prediction
              </>
            )}
          </Button>
          <Button
            variant={isAutoRunning ? "secondary" : "outline"}
            onClick={() => setIsAutoRunning(!isAutoRunning)}
          >
            {isAutoRunning ? "Stop auto" : "Auto run"}
          </Button>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-md bg-destructive/10 p-3 text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        {prediction && (
          <div className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Risk level</span>
                <Badge variant={toHeat(prediction.risk_level)} className="capitalize">
                  {prediction.risk_level}
                </Badge>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Risk score</p>
                <p className={`mt-1 text-3xl font-medium tabular-nums ${HEAT_TEXT[heatFromScore(prediction.risk_score)]}`}>
                  {prediction.risk_score.toFixed(1)}
                </p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className={`h-full transition-[width] duration-300 ease-out ${HEAT_BG[heatFromScore(prediction.risk_score)]}`}
                    style={{ width: `${prediction.risk_score}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Confidence</span>
                <span className="font-mono text-sm tabular-nums">{prediction.confidence}%</span>
              </div>
            </div>

            <div className="space-y-3 border-t pt-6">
              <h4 className="text-sm font-medium">Contributing factors</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-faint">Wastewater trend</div>
                  <div className="text-sm capitalize">
                    {prediction.factors.wastewater_trend}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-xs text-faint">Pharmacy trend</div>
                  <div className="text-sm capitalize">
                    {prediction.factors.pharmacy_trend}
                  </div>
                </div>
              </div>
            </div>

            <div className="font-mono text-xs text-faint">
              Last updated {new Date(prediction.timestamp).toLocaleString()}
            </div>
          </div>
        )}

        {!prediction && !error && !isLoading && (
          <div className="py-8 text-center text-sm text-muted-foreground">
            Click "Run prediction" to analyze Kafka data
          </div>
        )}
      </CardContent>
    </Card>
  );
};
