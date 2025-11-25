import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { SessionStats, AnalysisLog, FocusState } from '../types';

interface StatsPanelProps {
  stats: SessionStats;
  logs: AnalysisLog[];
}

export const StatsPanel: React.FC<StatsPanelProps> = ({ stats, logs }) => {
  // Aggregate logs into recent activity for the chart
  const chartData = logs.slice(-20).map((log, idx) => ({
    id: idx,
    time: log.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    focused: log.result.isFocused ? 1 : 0,
    state: log.result.state
  }));

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
      <div className="bg-slate-800/50 border border-slate-700 p-4 rounded-xl">
        <h3 className="text-slate-400 text-sm font-medium mb-1">Total Focus Time</h3>
        <p className="text-2xl font-bold text-slate-100">
          {Math.floor(stats.totalStudyTime / 60)}m {stats.totalStudyTime % 60}s
        </p>
      </div>
      <div className="bg-slate-800/50 border border-slate-700 p-4 rounded-xl">
        <h3 className="text-slate-400 text-sm font-medium mb-1">Distractions</h3>
        <p className="text-2xl font-bold text-orange-400">{stats.distractionCount}</p>
      </div>
      <div className="bg-slate-800/50 border border-slate-700 p-4 rounded-xl">
        <h3 className="text-slate-400 text-sm font-medium mb-1">Phone Detections</h3>
        <p className="text-2xl font-bold text-red-400">{stats.phoneDetectionCount}</p>
      </div>
      
      <div className="col-span-1 md:col-span-3 bg-slate-800/50 border border-slate-700 p-4 rounded-xl h-48 mt-2">
        <h3 className="text-slate-400 text-sm font-medium mb-4">Recent Focus Activity</h3>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
             <XAxis dataKey="time" hide />
             <Tooltip 
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                itemStyle={{ color: '#e2e8f0' }}
                labelStyle={{ color: '#94a3b8' }}
             />
             <Bar dataKey="focused" radius={[4, 4, 0, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.state === FocusState.FOCUSED ? '#10b981' : entry.state === FocusState.DISTRACTED ? '#f97316' : '#ef4444'} />
              ))}
             </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};