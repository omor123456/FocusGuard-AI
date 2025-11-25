import React from 'react';
import { FocusState } from '../types';

interface TimerDisplayProps {
  seconds: number;
  status: FocusState;
  message: string;
}

export const TimerDisplay: React.FC<TimerDisplayProps> = ({ seconds, status, message }) => {
  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs > 0 ? `${hrs}:` : ''}${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusColor = () => {
    switch (status) {
      case FocusState.FOCUSED: return 'text-emerald-400';
      case FocusState.DISTRACTED: return 'text-red-500';
      case FocusState.ABSENT: return 'text-slate-300'; // Absent is neutral now as timer runs
      case FocusState.IDLE: return 'text-slate-400';
      default: return 'text-slate-100';
    }
  };

  // Dynamic container styling
  const getContainerStyle = () => {
     switch (status) {
      case FocusState.FOCUSED: 
        return 'bg-emerald-500/5 border-emerald-500/30 shadow-[0_0_40px_-10px_rgba(16,185,129,0.4)]';
      case FocusState.DISTRACTED: 
        return 'bg-red-500/10 border-red-500/50 shadow-[0_0_50px_-10px_rgba(239,68,68,0.5)] animate-shake';
      case FocusState.ABSENT: 
        return 'bg-slate-700/30 border-slate-600/50 border-dashed';
      default: 
        return 'bg-slate-800 border-slate-700';
    }
  }

  return (
    <div className="flex flex-col items-center justify-center p-8 z-10">
      {/* Timer Circle */}
      <div className={`relative flex items-center justify-center w-64 h-64 md:w-80 md:h-80 rounded-full border-8 transition-all duration-500 ${getContainerStyle()}`}>
         <div className="text-center z-10">
            <div className={`text-6xl md:text-7xl font-bold font-mono tracking-tighter transition-colors duration-300 ${getStatusColor()}`}>
              {formatTime(seconds)}
            </div>
            <div className="text-sm font-medium text-slate-400 mt-2 uppercase tracking-widest">
              {status === FocusState.FOCUSED ? 'Focusing' : 
               status === FocusState.DISTRACTED ? 'Paused' :
               status === FocusState.ABSENT ? 'Auto-Pilot' : 'Ready'}
            </div>
         </div>
         
         {/* Focus Pulse Ring */}
         {status === FocusState.FOCUSED && (
            <>
              <div className="absolute inset-0 rounded-full border border-emerald-400/30 animate-[ping_2s_cubic-bezier(0,0,0.2,1)_infinite]" />
              <div className="absolute inset-4 rounded-full border border-emerald-400/20 animate-[pulse_3s_ease-in-out_infinite]" />
            </>
         )}

         {/* Distraction Ripple */}
         {status === FocusState.DISTRACTED && (
           <div className="absolute inset-0 rounded-full bg-red-500/10 animate-pulse" />
         )}
      </div>

      {/* Dynamic Message Card */}
      <div className={`mt-10 px-8 py-4 rounded-xl border backdrop-blur-md transition-all duration-300 flex items-center gap-4 shadow-lg
        ${status === FocusState.DISTRACTED ? 'bg-red-600/20 border-red-500 text-red-200 translate-y-2' : 'bg-slate-900/50 border-slate-700/50 text-slate-300'}
      `}>
          {status === FocusState.FOCUSED && (
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
          )}
          
          {status === FocusState.DISTRACTED && (
            <svg className="w-6 h-6 text-red-500 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          )}

          <p className="text-lg font-medium tracking-wide">
            {message}
          </p>
      </div>
    </div>
  );
};