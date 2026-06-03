import React, { useRef, useState, useEffect } from 'react';
import { SomaticMetrics, GeminiAnalysisResult } from '../types';
import { Camera, BrainCircuit, RefreshCw, AlertCircle, Sparkles, Sliders } from 'lucide-react';

interface SomaticPulseProps {
  somaticLogs: SomaticMetrics[];
  onAddSomatic: (log: SomaticMetrics) => void;
  onAnalysisResult: (result: GeminiAnalysisResult) => void;
  absentMinutes?: number;
  onSimulateAbsencePause?: () => void;
}

export default function SomaticPulse({ somaticLogs, onAddSomatic, onAnalysisResult, absentMinutes = 0, onSimulateAbsencePause }: SomaticPulseProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [moodText, setMoodText] = useState('');
  
  // Simulated environment sliders in case they want to adjust manual indicators
  const [manualBlink, setManualBlink] = useState(12);
  const [manualPosture, setManualPosture] = useState<'Excellent' | 'Good' | 'Slumped' | 'Leaning' | 'Absent'>('Good');
  const [manualLuminance, setManualLuminance] = useState(420);

  const [activeAnalysis, setActiveAnalysis] = useState<GeminiAnalysisResult | null>(null);

  // Initialize camera stream
  useEffect(() => {
    async function startCamera() {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: 'user' },
          audio: false
        });
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
        setStream(mediaStream);
        setCameraError(null);
      } catch (err: any) {
        console.warn("webcam capture rejected or unavailable:", err.message);
        setCameraError(err.message || "Device camera not found");
      }
    }
    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const triggerAnalysis = async () => {
    setIsAnalyzing(true);
    let base64Image = '';

    // If camera is working, capture the current frame
    if (stream && videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      if (context) {
        canvas.width = video.videoWidth || 320;
        canvas.height = video.videoHeight || 240;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Convert to base64 jpeg
        base64Image = canvas.toDataURL('image/jpeg', 0.7);
      }
    }

    try {
      const response = await fetch('/api/analyze-somatic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: base64Image,
          moodText: moodText,
          telemetry: {
            blinkRate: manualBlink,
            posture: manualPosture,
            luminance: manualLuminance,
          }
        })
      });

      if (!response.ok) {
        throw new Error('Somatic analyzer failed');
      }

      const result: GeminiAnalysisResult = await response.json();
      setActiveAnalysis(result);
      onAnalysisResult(result);
      
      // Clear input
      setMoodText('');
    } catch (err) {
      console.error("Error analyzing somatic factors:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'Focused':
        return 'text-emerald-400';
      case 'Stressed':
        return 'text-rose-400';
      case 'Distracted':
        return 'text-amber-400';
      case 'Fatigued':
        return 'text-purple-400';
      default:
        return 'text-indigo-400';
    }
  };

  // Get current state from latest log
  const latestLog = somaticLogs[somaticLogs.length - 1] || {
    sentiment: 'Focused',
    stressScore: 32,
    posture: 'Good',
    blinkRate: 12,
    luminance: 420,
    presenceDetected: true
  };

  return (
    <div className="flex flex-col h-full bg-[#0F0F12]/30 border border-white/5 rounded-xl p-4 overflow-hidden gap-4">
      {/* Vision stream viewport */}
      <section className="relative">
        <div className="flex justify-between items-center mb-2">
          <h2 className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold font-sans">The Pulse (Biometrics)</h2>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-ping" />
            <span className="text-[8px] font-mono text-slate-400">VISION-1 DEPLOYED</span>
          </div>
        </div>

        {/* Camera container or fallback visualizer */}
        <div className="relative aspect-[4/3] bg-black/90 rounded-lg overflow-hidden border border-white/10 flex items-center justify-center">
          {stream ? (
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              className="w-full h-full object-cover scale-x-[-1]"
            />
          ) : (
            // Hologram facial mesh fallback
            <div className="absolute inset-0 flex flex-col items-center justify-center opacity-40">
              <svg viewBox="0 0 100 100" className="w-32 h-32 stroke-indigo-400 fill-none animate-pulse">
                <circle cx="50" cy="45" r="32" strokeWidth="0.5" strokeDasharray="3 3" />
                <circle cx="50" cy="45" r="28" strokeWidth="0.75" />
                <path d="M50 15 L50 75 M15 45 L85 45" strokeWidth="0.25" strokeDasharray="2 2" />
                {/* Simulated posture grid */}
                <path d="M36 38 Q42 35 48 38 M52 38 Q58 35 64 38" strokeWidth="1" />
                <path d="M42 60 Q50 64 58 60" strokeWidth="1" />
              </svg>
              <span className="text-[7px] font-mono text-indigo-300 uppercase tracking-widest mt-2">{cameraError ? 'Mesh Overlay Active' : 'Connecting Camera...'}</span>
            </div>
          )}

          {/* Hologram Scanner Bar */}
          {isAnalyzing && (
            <div className="absolute inset-x-0 h-[2px] bg-indigo-400/80 shadow-[0_0_8px_indigo] animate-bounce top-0 pointer-events-none" style={{ animationDuration: '3s' }} />
          )}

          {/* Scan stats label overlay */}
          <div className="absolute bottom-2 left-2 bg-[#0F0F12]/80 border border-white/15 px-2 py-0.5 rounded text-[8px] tracking-widest font-mono text-slate-300 uppercase">
            FPS: 24 | CAMERA_OK: {stream ? 'TRUE' : 'FALSE'}
          </div>
        </div>
        <canvas ref={canvasRef} className="hidden" />
      </section>

      {/* Manual adjustments / sliders to test various environmental factors */}
      <section className="bg-white/[0.02] border border-white/5 rounded-lg p-2.5">
        <span className="text-[8px] uppercase tracking-wider text-slate-500 font-bold flex gap-1 items-center mb-2">
          <Sliders className="w-3 h-3 text-indigo-400" /> Somatic Testing Telemetry (Simulate Factors)
        </span>
        <div className="space-y-2">
          {/* Posture select */}
          <div className="flex justify-between items-center text-[10px]">
            <span className="text-slate-400 font-mono">Posture Check</span>
            <select
              value={manualPosture}
              onChange={(e: any) => setManualPosture(e.target.value)}
              className="bg-[#0A0A0C] border border-white/15 rounded text-[10px] text-white px-1"
            >
              <option value="Excellent">Excellent (Good back support)</option>
              <option value="Good">Good (Moderate alignment)</option>
              <option value="Slumped">Slumped (Bad slouch)</option>
              <option value="Leaning">Leaning (Off-center strain)</option>
              <option value="Absent">Absent (Empty Chair / No User)</option>
            </select>
          </div>
          {/* Blink count input */}
          <div className="flex justify-between items-center text-[10px]">
            <span className="text-slate-400 font-mono">Blink count/min ({manualBlink})</span>
            <input
              type="range"
              min="3"
              max="25"
              value={manualBlink}
              onChange={(e) => setManualBlink(Number(e.target.value))}
              className="w-24 accent-indigo-500"
            />
          </div>
          {/* Lux count */}
          <div className="flex justify-between items-center text-[10px]">
            <span className="text-slate-400 font-mono">Lighting lux ({manualLuminance} lx)</span>
            <input
              type="range"
              min="50"
              max="1000"
              step="50"
              value={manualLuminance}
              onChange={(e) => setManualLuminance(Number(e.target.value))}
              className="w-24 accent-indigo-500"
            />
          </div>
        </div>
      </section>

      {/* Mood input & Action Trigger */}
      <section className="space-y-3 shrink-0">
        <div>
          <label className="block text-[8px] uppercase tracking-wider text-slate-500 font-bold mb-1">Interactive Sentiment Check-in</label>
          <textarea
            value={moodText}
            onChange={(e) => setMoodText(e.target.value)}
            placeholder="Write a brief description of how you are feeling (e.g., in flow / tired / deadline anxiety)..."
            className="w-full h-12 bg-[#0C0C0E] border border-white/5 rounded-lg p-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 resize-none"
          />
        </div>

        <button
          onClick={triggerAnalysis}
          disabled={isAnalyzing}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-indigo-600 text-white font-bold text-xs uppercase tracking-widest cursor-default hover:bg-indigo-500 transition-colors disabled:opacity-50"
        >
          {isAnalyzing ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Analyzing Biometrics...</span>
            </>
          ) : (
            <>
              <BrainCircuit className="w-4 h-4" />
              <span>Capture & Analyze Focus</span>
            </>
          )}
        </button>
      </section>

      {/* Mini Telemetry Overview Card */}
      <section className="bg-white/[0.02] border border-white/5 rounded-lg p-3 space-y-2">
        <div className="grid grid-cols-2 gap-2 text-xs font-mono">
          <div className="bg-white/5 p-2 rounded">
            <span className="text-[7px] text-slate-500 block">BIOMETRIC SENTIMENT</span>
            <span className={`text-xs font-bold ${getSentimentColor(latestLog.sentiment)}`}>
              {latestLog.sentiment}
            </span>
          </div>
          <div className="bg-white/5 p-2 rounded">
            <span className="text-[7px] text-slate-500 block">BIO-STRESS INDEX</span>
            <span className={`text-xs font-bold ${latestLog.stressScore > 55 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {latestLog.stressScore}%
            </span>
          </div>
        </div>

        {/* Absence Auto-Pause Watcher */}
        {(latestLog.posture === 'Absent' || latestLog.presenceDetected === false) && (
          <div className="mt-2 text-[10px] bg-red-950/20 border border-red-500/30 p-2.5 rounded-lg flex flex-col gap-1.5 animate-pulse">
            <div className="flex justify-between items-center text-red-400 font-bold">
              <span>⚠️ ABSENCE IN PROGRESS</span>
              <span className="font-mono">{absentMinutes}m / 5m elapsed</span>
            </div>
            <p className="text-[9px] text-slate-400 leading-snug">
              workspace tracking suspends automatically after 5 minutes of empty chair detection.
            </p>
            {onSimulateAbsencePause && (
              <button
                type="button"
                onClick={onSimulateAbsencePause}
                className="mt-1 bg-red-600 hover:bg-red-500 text-white font-extrabold uppercase text-[8px] py-1 tracking-widest rounded transition-colors"
              >
                Fast-Forward 5m Absence (Auto-Pause)
              </button>
            )}
          </div>
        )}
      </section>

      {/* AI Analysis Narrative Log */}
      {activeAnalysis && (
        <section id="ai-narrative-result" className="p-3 bg-indigo-950/20 border border-indigo-500/20 rounded-xl space-y-1.5">
          <span className="text-[8px] uppercase tracking-widest text-indigo-400 font-bold flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> ChronosSense AI Analysis
          </span>
          <p className="text-[11px] text-slate-300 leading-relaxed font-sans">{activeAnalysis.analysisText}</p>
        </section>
      )}
    </div>
  );
}
