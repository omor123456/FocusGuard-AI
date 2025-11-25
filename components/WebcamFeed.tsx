import React, { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';

interface WebcamFeedProps {
  isActive: boolean;
  onStreamReady?: (ready: boolean) => void;
}

export interface WebcamHandle {
  captureFrame: () => string | null;
}

export const WebcamFeed = forwardRef<WebcamHandle, WebcamFeedProps>(({ isActive, onStreamReady }, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Expose capture method to parent
  useImperativeHandle(ref, () => ({
    captureFrame: () => {
      if (!videoRef.current || !canvasRef.current) return null;
      
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      if (!context) return null;

      // Set canvas dimensions to match video
      if (video.videoWidth && video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Return base64 string without the data url prefix for the API
        const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
        return dataUrl.split(',')[1]; 
      }
      return null;
    }
  }));

  useEffect(() => {
    let stream: MediaStream | null = null;

    const startWebcam = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: "user" 
          } 
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          if (onStreamReady) onStreamReady(true);
        }
      } catch (err) {
        console.error("Error accessing webcam:", err);
        if (onStreamReady) onStreamReady(false);
      }
    };

    if (isActive) {
      startWebcam();
    } else {
      // Cleanup if inactive
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [isActive, onStreamReady]);

  return (
    <div className="relative rounded-xl overflow-hidden shadow-2xl border border-slate-700 bg-black aspect-video w-full max-w-md mx-auto">
      {/* Hidden canvas for processing */}
      <canvas ref={canvasRef} className="hidden" />
      
      {isActive ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover transform scale-x-[-1]" // Mirror effect
        />
      ) : (
        <div className="flex items-center justify-center h-full text-slate-500 bg-slate-900">
          <div className="text-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            <p>Camera Off</p>
          </div>
        </div>
      )}
      
      {/* Live Indicator Overlay */}
      {isActive && (
        <div className="absolute top-4 right-4 flex items-center gap-2 bg-black/50 backdrop-blur-md px-3 py-1 rounded-full">
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <span className="text-xs font-medium text-white">LIVE</span>
        </div>
      )}
    </div>
  );
});

WebcamFeed.displayName = 'WebcamFeed';