import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { captureFrameAsBlob } from '@/utils/frameToBlob';

interface WebcamFeedProps {
  onFrameCapture?: (blob: Blob) => void;
  captureInterval?: number;
  isActive?: boolean;
  onCaptureStateChange?: (isActive: boolean) => void;
}

export function WebcamFeed({ 
  onFrameCapture, 
  captureInterval = 120, 
  isActive = false,
  onCaptureStateChange
}: WebcamFeedProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<NodeJS.Timeout>();
  
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const startWebcam = async () => {
    setIsLoading(true);
    setError('');
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
      });
      
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setIsStreaming(true);
        
        if (onCaptureStateChange) {
          onCaptureStateChange(true);
        }
      }
    } catch (err) {
      setError('Failed to access webcam. Please ensure camera permissions are granted.');
      console.error('Webcam error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    
    setIsStreaming(false);
    
    if (onCaptureStateChange) {
      onCaptureStateChange(false);
    }
  };

  useEffect(() => {
    if (isActive && isStreaming && onFrameCapture && videoRef.current && canvasRef.current) {
      intervalRef.current = setInterval(async () => {
        if (videoRef.current && canvasRef.current) {
          const blob = await captureFrameAsBlob(videoRef.current, canvasRef.current);
          if (blob) {
            onFrameCapture(blob);
          }
        }
      }, captureInterval);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isActive, isStreaming, onFrameCapture, captureInterval]);

  useEffect(() => {
    return () => {
      stopWebcam();
    };
  }, []);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4">
        <CardTitle className="text-xl font-semibold">Webcam Feed</CardTitle>
        <div className="flex items-center gap-2">
          {isStreaming && (
            <Badge variant="default" className="gap-1.5 bg-green-500/10 text-green-500 border-green-500/20" data-testid="badge-webcam-live">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              Live
            </Badge>
          )}
          <Button
            size="sm"
            variant={isStreaming ? 'destructive' : 'default'}
            onClick={isStreaming ? stopWebcam : startWebcam}
            disabled={isLoading}
            data-testid={isStreaming ? 'button-stop-webcam' : 'button-start-webcam'}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" data-testid="icon-webcam-loading" />
            ) : isStreaming ? (
              <>
                <CameraOff className="w-4 h-4 mr-2" />
                Stop
              </>
            ) : (
              <>
                <Camera className="w-4 h-4 mr-2" />
                Start
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="relative aspect-video bg-muted flex items-center justify-center overflow-hidden">
          {!isStreaming && !error && (
            <div className="text-center p-8">
              <Camera className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">Click "Start" to begin webcam feed</p>
            </div>
          )}
          
          {error && (
            <div className="text-center p-8">
              <CameraOff className="w-16 h-16 mx-auto mb-4 text-destructive" />
              <p className="text-destructive text-sm max-w-md" data-testid="text-webcam-error">{error}</p>
            </div>
          )}
          
          <video
            ref={videoRef}
            className={`w-full h-full object-cover ${isStreaming ? 'block' : 'hidden'}`}
            playsInline
            muted
            data-testid="video-webcam"
          />
          
          <canvas ref={canvasRef} className="hidden" />
        </div>
      </CardContent>
    </Card>
  );
}
