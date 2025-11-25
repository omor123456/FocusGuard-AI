import React, { useState, useEffect, useRef, useCallback } from 'react';
import { WebcamFeed, WebcamHandle } from './components/WebcamFeed';
import { TimerDisplay } from './components/TimerDisplay';
import { StatsPanel } from './components/StatsPanel';
import { analyzeFrame } from './services/geminiService';
import { FocusState, SessionStats, AnalysisLog } from './types';

const ANALYSIS_INTERVAL_MS = 3000; // Faster checks for better responsiveness (3s)

const App: React.FC = () => {
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [studyTime, setStudyTime] = useState(0);
  const [currentState, setCurrentState] = useState<FocusState>(FocusState.IDLE);
  const [currentMessage, setCurrentMessage] = useState("Ready to focus?");
  const [logs, setLogs] = useState<AnalysisLog[]>([]);
  
  const [stats, setStats] = useState<SessionStats>({
    totalStudyTime: 0,
    distractionCount: 0,
    phoneDetectionCount: 0,
    lastFocusCheck: null,
  });

  const webcamRef = useRef<WebcamHandle>(null);
  const timerRef = useRef<number | null>(null);
  const analysisTimerRef = useRef<number | null>(null);
  const lastAnalysisRef = useRef<number>(0);

  // --- TIMER LOGIC ---
  useEffect(() => {
    if (isSessionActive) {
      timerRef.current = window.setInterval(() => {
        // CORE LOGIC REQUESTED BY USER:
        // 1. FOCUSED (Looking at screen/down) -> RUN
        // 2. ABSENT (Face not detected) -> RUN (Assume reading book off-camera)
        // 3. DISTRACTED (Phone OR Eyes looking far away) -> PAUSE
        const shouldTimerRun = currentState !== FocusState.DISTRACTED;

        if (shouldTimerRun) {
          setStudyTime(prev => prev + 1);
          setStats(prev => ({...prev, totalStudyTime: prev.totalStudyTime + 1}));
        }
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isSessionActive, currentState]);

  // --- ANALYSIS LOOP ---
  const performAnalysis = useCallback(async () => {
    if (!webcamRef.current || !isSessionActive) return;

    const now = Date.now();
    if (now - lastAnalysisRef.current < 2000) return; // Minimum 2s spacing
    lastAnalysisRef.current = now;

    const base64Frame = webcamRef.current.captureFrame();
    
    if (base64Frame) {
      try {
        const result = await analyzeFrame(base64Frame);
        
        setCurrentState(result.state);
        setCurrentMessage(result.message);

        // Update stats only if actually distracted
        if (result.state === FocusState.DISTRACTED) {
           setStats(prev => ({
            ...prev,
            distractionCount: prev.distractionCount + 1,
            phoneDetectionCount: result.phoneDetected ? prev.phoneDetectionCount + 1 : prev.phoneDetectionCount,
          }));
        }
        
        setStats(prev => ({ ...prev, lastFocusCheck: new Date() }));

        // Log entry
        const newLog: AnalysisLog = {
          id: crypto.randomUUID(),
          timestamp: new Date(),
          result: result
        };
        setLogs(prev => [...prev.slice(-49), newLog]); 

      } catch (error) {
        console.error("Analysis loop error:", error);
      }
    }
  }, [isSessionActive]);

  // --- LIFECYCLE ---
  useEffect(() => {
    if (isSessionActive) {
      setCurrentMessage("Initializing Vision AI...");
      performAnalysis();
      analysisTimerRef.current = window.setInterval(performAnalysis, ANALYSIS_INTERVAL_MS);
    } else {
      if (analysisTimerRef.current) clearInterval(analysisTimerRef.current);
      setCurrentState(FocusState.IDLE);
      setCurrentMessage("Session Paused");
    }

    return () => {
      if (analysisTimerRef.current) clearInterval(analysisTimerRef.current);
    };
  }, [isSessionActive, performAnalysis]);

  const toggleSession = () => {
    setIsSessionActive(!isSessionActive);
    if (!isSessionActive) {
       setCurrentState(FocusState.IDLE);
    }
  };

  const getBackgroundClass = () => {
    switch (currentState) {
      case FocusState.DISTRACTED: return 'bg-red-950';
      case FocusState.FOCUSED: return 'bg-slate-900';
      case FocusState.ABSENT: return 'bg-slate-900'; // Absent runs timer, so keep neutral/calm
      default: return 'bg-slate-900';
    }
  };

  return (
    <div className={`min-h-screen transition-colors duration-700 p-4 md:p-8 overflow-y-auto ${getBackgroundClass()} text-slate-100`}>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center shadow-lg transition-all duration-500 ${
              currentState === FocusState.FOCUSED ? 'bg-emerald-500 shadow-emerald-500/20 scale-105' : 
              currentState === FocusState.DISTRACTED ? 'bg-red-500 shadow-red-500/20' : 'bg-brand-500'
            }`}>
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">FocusGuard AI</h1>
              <p className="text-xs text-slate-400">Gemini Vision • Eye & Phone Tracking</p>
            </div>
          </div>
          
          <button 
            onClick={toggleSession}
            className={`px-6 py-2.5 rounded-lg font-semibold transition-all duration-300 shadow-lg ${
              isSessionActive 
                ? 'bg-slate-800 text-red-400 border border-red-900/50 hover:bg-slate-700 hover:text-red-300' 
                : 'bg-brand-600 text-white hover:bg-brand-500 hover:scale-105'
            }`}
          >
            {isSessionActive ? 'End Session' : 'Start Focusing'}
          </button>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Col: Camera & Stats */}
          <div className="lg:col-span-5 space-y-6">
            <div className={`backdrop-blur-sm border p-4 rounded-2xl shadow-xl transition-all duration-500 ${
              currentState === FocusState.DISTRACTED ? 'border-red-500/50 bg-red-900/20 shadow-red-900/50' : 'border-slate-700 bg-slate-800/50'
            }`}>
              <WebcamFeed 
                ref={webcamRef} 
                isActive={isSessionActive} 
              />
              <div className="mt-4 px-2 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                    AI Analysis
                  </h3>
                  <p className={`text-xs font-mono mt-1 ${
                    currentState === FocusState.DISTRACTED ? 'text-red-400 animate-pulse' : 'text-slate-500'
                  }`}>
                    {currentState === FocusState.IDLE ? 'WAITING...' : currentState}
                  </p>
                </div>
                <div className="text-right">
                   {currentState === FocusState.DISTRACTED && (
                     <span className="inline-block px-2 py-1 rounded bg-red-500/20 text-red-300 text-xs border border-red-500/30">
                       TIMER PAUSED
                     </span>
                   )}
                   {(currentState === FocusState.FOCUSED || currentState === FocusState.ABSENT) && isSessionActive && (
                     <span className="inline-block px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 text-xs border border-emerald-500/30">
                       TIMER RUNNING
                     </span>
                   )}
                </div>
              </div>
            </div>

            <div className="hidden lg:block">
               <StatsPanel stats={stats} logs={logs} />
            </div>
          </div>

          {/* Right Col: Timer & Focus UI */}
          <div className="lg:col-span-7">
            <div className="h-full flex flex-col gap-6">
              <div className={`flex-1 border rounded-3xl shadow-2xl flex flex-col justify-center relative overflow-hidden transition-all duration-700 ${
                  currentState === FocusState.FOCUSED ? 'bg-emerald-900/10 border-emerald-500/30' : 
                  currentState === FocusState.DISTRACTED ? 'bg-red-950/40 border-red-500/50' : 
                  'bg-slate-800/30 border-slate-700/50'
              }`}>
                
                {/* Background Ambient Effects */}
                <div className={`absolute inset-0 opacity-40 blur-3xl transition-all duration-1000 ${
                    currentState === FocusState.FOCUSED ? 'bg-emerald-500/20 scale-100' : 
                    currentState === FocusState.DISTRACTED ? 'bg-red-600/30 scale-110' : 
                    'bg-transparent'
                }`} />
                
                <TimerDisplay 
                  seconds={studyTime} 
                  status={currentState} 
                  message={currentMessage} 
                />
              </div>

              <div className="lg:hidden">
                <StatsPanel stats={stats} logs={logs} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;