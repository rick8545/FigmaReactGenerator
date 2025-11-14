import { useState, useCallback } from 'react';
import { WebcamFeed } from '@/components/WebcamFeed';
import { PredictionDisplay } from '@/components/PredictionDisplay';
import { useWebSocket } from '@/hooks/useWebSocket';
import { PredictionResponse } from '@shared/schema';
import { AlertCircle, Wifi, WifiOff } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function LiveDetection() {
  const [currentPrediction, setCurrentPrediction] = useState<PredictionResponse | null>(null);
  const [recentPredictions, setRecentPredictions] = useState<PredictionResponse[]>([]);
  const [isCapturing, setIsCapturing] = useState(false);

  const handleWebSocketMessage = useCallback((data: PredictionResponse) => {
    setCurrentPrediction(data);
    
    if (data.status === 'ok' && data.label) {
      setRecentPredictions((prev) => [data, ...prev].slice(0, 10));
    }
  }, []);

  const { isConnected, connectionStatus, sendBlob } = useWebSocket({
    url: '/ws',
    onMessage: handleWebSocketMessage,
    autoReconnect: true,
  });

  const handleFrameCapture = useCallback((blob: Blob) => {
    if (isConnected && isCapturing) {
      sendBlob(blob);
    }
  }, [isConnected, isCapturing, sendBlob]);

  const getConnectionBadge = () => {
    switch (connectionStatus) {
      case 'connected':
        return (
          <Badge variant="default" className="gap-1.5 bg-green-500/10 text-green-500 border-green-500/20" data-testid="badge-websocket-connected">
            <Wifi className="w-3 h-3" />
            Connected
          </Badge>
        );
      case 'connecting':
        return (
          <Badge variant="secondary" className="gap-1.5" data-testid="badge-websocket-connecting">
            <Wifi className="w-3 h-3 animate-pulse" />
            Connecting...
          </Badge>
        );
      case 'disconnected':
      case 'error':
        return (
          <Badge variant="destructive" className="gap-1.5" data-testid="badge-websocket-disconnected">
            <WifiOff className="w-3 h-3" />
            Disconnected
          </Badge>
        );
    }
  };

  return (
    <div className="min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold mb-2">Live Detection</h1>
              <p className="text-muted-foreground">
                Real-time sign language recognition using your webcam
              </p>
            </div>
            {getConnectionBadge()}
          </div>

          {!isConnected && (
            <Alert variant="destructive" className="mb-6" data-testid="alert-websocket-error">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>WebSocket Disconnected</AlertTitle>
              <AlertDescription>
                Unable to connect to the detection server. Please ensure the FastAPI backend is running on http://127.0.0.1:8000
              </AlertDescription>
            </Alert>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <WebcamFeed
              onFrameCapture={handleFrameCapture}
              captureInterval={120}
              isActive={isCapturing}
              onCaptureStateChange={setIsCapturing}
            />
          </div>

          <div>
            <PredictionDisplay
              prediction={currentPrediction}
              recentPredictions={recentPredictions}
            />
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-6 rounded-lg bg-card border border-card-border text-center">
            <div className="text-2xl font-bold text-primary mb-1" data-testid="text-frame-rate">30 FPS</div>
            <p className="text-sm text-muted-foreground">Target Frame Rate</p>
          </div>
          <div className="p-6 rounded-lg bg-card border border-card-border text-center">
            <div className="text-2xl font-bold text-primary mb-1" data-testid="text-capture-interval">120ms</div>
            <p className="text-sm text-muted-foreground">Capture Interval</p>
          </div>
          <div className="p-6 rounded-lg bg-card border border-card-border text-center">
            <div className="text-2xl font-bold text-primary mb-1" data-testid="text-predictions-count">
              {recentPredictions.length}
            </div>
            <p className="text-sm text-muted-foreground">Predictions Made</p>
          </div>
        </div>
      </div>
    </div>
  );
}
