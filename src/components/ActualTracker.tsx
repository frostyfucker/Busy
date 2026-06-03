import React, { useState, useEffect } from 'react';
import { TrackingEvent, ScheduleItem } from '../types';
import { Monitor, Plus, X, Radio, ArrowRightLeft, Sparkles, Download, Settings, RefreshCw, Check, AlertTriangle } from 'lucide-react';

interface ActualTrackerProps {
  tracking: TrackingEvent[];
  schedule: ScheduleItem[];
  onAddActivity: (app: string, title: string, startTime: string, endTime: string, category: 'coding' | 'social' | 'entertainment' | 'meeting' | 'unknown') => void;
  onDeleteActivity: (id: string) => void;
  isLoading: boolean;
}

export default function ActualTracker({ tracking, schedule, onAddActivity, onDeleteActivity, isLoading }: ActualTrackerProps) {
  const [app, setApp] = useState('VS Code');
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('15:00');
  const [category, setCategory] = useState<'coding' | 'social' | 'entertainment' | 'meeting' | 'unknown'>('coding');
  const [isFormOpen, setIsFormOpen] = useState(false);

  // ActivityWatch Connection Configuration Settings
  const [awHost, setAwHost] = useState('http://localhost:5600');
  const [showConfig, setShowConfig] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'success' | 'failed'>('idle');
  const [discoveredBuckets, setDiscoveredBuckets] = useState<string[]>([]);
  const [isSyncingLocal, setIsSyncingLocal] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!app.trim() || !title.trim() || !startTime || !endTime) return;
    onAddActivity(app, title, startTime, endTime, category);
    setTitle('');
    setIsFormOpen(false);
  };

  // Test client-side connection with local ActivityWatch daemon
  const testAWConnection = async () => {
    setConnectionStatus('idle');
    try {
      const res = await fetch(`${awHost}/api/v1/buckets`, { mode: 'cors' });
      if (!res.ok) throw new Error('Daemon returned invalid status');
      
      const buckets = await res.json();
      const bucketKeys = Object.keys(buckets);
      
      setDiscoveredBuckets(bucketKeys);
      setConnectionStatus('success');
    } catch (e) {
      console.warn('Could not reach local aw-server daemon:', e);
      setConnectionStatus('failed');
    }
  };

  // Automatically fetch from local window watcher bucket
  const pullLocalActivityWatchData = async () => {
    setIsSyncingLocal(true);
    let successCount = 0;
    try {
      // Find window watcher bucket first
      const bucketsRes = await fetch(`${awHost}/api/v1/buckets`, { mode: 'cors' });
      const buckets = await bucketsRes.json();
      const windowBucketKey = Object.keys(buckets).find(key => key.includes('window'));
      
      if (!windowBucketKey) {
        alert('Could not find active Window Watcher bucket. Make sure aw-watcher-window is running locally.');
        setIsSyncingLocal(false);
        return;
      }

      // Fetch latest 10 windows events
      const eventsRes = await fetch(`${awHost}/api/v1/buckets/${windowBucketKey}/events?limit=10`, { mode: 'cors' });
      const events = await eventsRes.json();
      
      for (const ev of events) {
        if (ev.data && ev.data.app) {
          // Parse event times to local HH:MM format
          const d = new Date(ev.timestamp);
          const startHr = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
          
          // Estimate end time based on event duration helper
          const endD = new Date(d.getTime() + (ev.duration || 60) * 1000);
          const endHr = String(endD.getHours()).padStart(2, '0') + ':' + String(endD.getMinutes()).padStart(2, '0');
          
          // Category heuristics
          let cat: 'coding' | 'social' | 'entertainment' | 'meeting' | 'unknown' = 'unknown';
          const titleLower = (ev.data.title || '').toLowerCase();
          const appLower = ev.data.app.toLowerCase();
          
          if (appLower.includes('code') || appLower.includes('studio') || appLower.includes('terminal') || appLower.includes('git')) {
            cat = 'coding';
          } else if (appLower.includes('slack') || appLower.includes('discord') || appLower.includes('twitter') || appLower.includes('messenger')) {
            cat = 'social';
          } else if (appLower.includes('youtube') || appLower.includes('spotify') || appLower.includes('netflix')) {
            cat = 'entertainment';
          } else if (appLower.includes('zoom') || appLower.includes('meet') || appLower.includes('teams')) {
            cat = 'meeting';
          }

          // Append dynamically to server memory tracking
          await onAddActivity(ev.data.app, ev.data.title || 'In-focus activity', startHr, endHr, cat);
          successCount++;
        }
      }
      alert(`Synchronized ${successCount} events from your local ActivityWatch bucket!`);
    } catch (err) {
      console.error('Failed to sync ActivityWatch data:', err);
      alert('Sync failed. Check console error logs. You may need to enable CORS inside aw-server if blocked.');
    } finally {
      setIsSyncingLocal(false);
    }
  };

  // Export combined data as visually structured report for visualization overlays
  const exportFocusReport = () => {
    const reportData = {
      exportedAt: new Date().toISOString(),
      theme: "ChronosSense Space-Grid",
      metricsSummary: {
        totalPlannedItems: schedule.length,
        totalTrackedItems: tracking.length,
        deviationsDetected: deviations.length
      },
      blueprintPlannedSchedule: schedule,
      activityWatchTracking: tracking,
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(reportData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `ChronosSense_AuditReport_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Detect Deviations between scheduled events and actual tracked occurrences
  const detectDeviations = () => {
    const deviationsList: { type: string; details: string; impact: string }[] = [];

    // Analyze if there was entertainment / social events during intended work hours
    tracking.forEach((event) => {
      if (event.category === 'entertainment' || event.category === 'social') {
        const evStart = parseFloat(event.startTime);
        const evEnd = parseFloat(event.endTime);

        // Find work allocations that overlap
        schedule.forEach((plan) => {
          if (plan.category === 'work') {
            const planStart = parseFloat(plan.startTime);
            const planEnd = parseFloat(plan.endTime);

            // Simple hour overlap checks
            if (evStart < planEnd && evEnd > planStart) {
              deviationsList.push({
                type: 'Flow Interruption',
                details: `Digital disruption in "${plan.title}": Used ${event.app} instead.`,
                impact: `-${Math.round((evEnd - evStart) * 60)} min Focus Loss`
              });
            }
          }
        });
      }
    });

    return deviationsList;
  };

  const deviations = detectDeviations();

  return (
    <div className="flex flex-col h-full bg-[#0F0F12]/30 border border-white/5 rounded-xl p-4 overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Monitor className="w-4 h-4 text-[#818cf8]" />
          <h2 className="text-[11px] uppercase tracking-[0.2em] text-slate-400 font-bold font-sans">ActivityWatch Timeline</h2>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowConfig(!showConfig)}
            className="p-1 px-1.5 rounded bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all text-[8px] uppercase tracking-wider font-bold flex items-center gap-1 cursor-default"
            title="Integrate Local ActivityWatch Daemon"
          >
            <Settings className="w-2.5 h-2.5" /> Core Setup
          </button>
          <button
            onClick={() => setIsFormOpen(!isFormOpen)}
            className="text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded bg-[#818cf8]/10 hover:bg-[#818cf8]/20 text-[#818cf8] border border-[#818cf8]/20 transition-all cursor-default"
          >
            {isFormOpen ? 'Cancel' : '+ Track'}
          </button>
        </div>
      </div>

      {/* Local ActivityWatch Setup Configuration Panel */}
      {showConfig && (
        <div className="bg-[#111115] border border-[#818cf8]/20 rounded-lg p-3 mb-4 space-y-3 font-sans relative shrink-0">
          <span className="text-[9px] uppercase tracking-wider text-indigo-400 font-bold block">Local Daemon Connection</span>
          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={awHost}
                onChange={(e) => setAwHost(e.target.value)}
                placeholder="http://localhost:5600"
                className="flex-1 bg-[#0A0A0C] border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={testAWConnection}
                className="bg-indigo-600 hover:bg-indigo-500 text-white rounded px-2.5 py-0.5 text-[10px] font-bold cursor-default"
              >
                Test URL
              </button>
            </div>

            {/* Connection feedback indicator */}
            {connectionStatus === 'success' && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] p-2 rounded flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                <span>Connected! Discovered {discoveredBuckets.length} activity buckets.</span>
              </div>
            )}
            {connectionStatus === 'failed' && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] p-2 rounded flex flex-col gap-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                  <span>Daemon host unreachable</span>
                </div>
                <p className="text-[8px] leading-relaxed text-slate-400">
                  To connect your real logs: Download & run <strong>ActivityWatch Desktop CLI</strong> on your machine, launch <code>aw-qt</code> or `aw-server`, then hit test.
                </p>
              </div>
            )}

            {connectionStatus === 'success' && (
              <button
                type="button"
                onClick={pullLocalActivityWatchData}
                disabled={isSyncingLocal}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-1.5 rounded text-[10px] font-extrabold uppercase tracking-widest cursor-default disabled:opacity-50"
              >
                {isSyncingLocal ? 'Pumping events...' : 'Auto-Log From Local Host'}
              </button>
            )}
          </div>
        </div>
      )}

      {isFormOpen && (
        <form onSubmit={handleSubmit} className="bg-white/5 border border-white/5 rounded-lg p-3 mb-4 space-y-3 shrink-0">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-slate-500 font-bold mb-1">App / Client</label>
              <input
                type="text"
                required
                value={app}
                onChange={(e) => setApp(e.target.value)}
                placeholder="e.g. Firefox, Slack"
                className="w-full bg-[#0A0A0C] border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-slate-500 font-bold mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full bg-[#0A0A0C] border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="coding">Coding (VS Code)</option>
                <option value="meeting">Meetings (Zoom)</option>
                <option value="entertainment">Media (YouTube/Spotify)</option>
                <option value="social">Social Media (Twitter/Slack)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-slate-500 font-bold mb-1">Activity Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. index.css - compiling typography"
              className="w-full bg-[#0A0A0C] border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-slate-500 font-bold mb-1">Start Time</label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-[#0A0A0C] border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[8px] uppercase tracking-wider text-slate-500 font-bold mb-1">End Time</label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full bg-[#0A0A0C] border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white rounded py-1.5 text-xs font-bold transition-colors cursor-default"
          >
            Append to Watch Log
          </button>
        </form>
      )}

      {/* List Active timeline */}
      <div className="flex-1 overflow-y-auto scroll-none space-y-3 pr-1">
        {isLoading ? (
          <div className="flex items-center justify-center py-10 text-xs text-slate-500 gap-2">
            <Radio className="w-4 h-4 text-rose-500 animate-pulse" />
            <span>Parsing ActivityWatch processes...</span>
          </div>
        ) : (
          tracking
            .sort((a, b) => b.startTime.localeCompare(a.startTime)) // Newest first
            .map((event) => (
              <div
                key={event.id}
                id={`track-item-${event.id}`}
                className="group p-2.5 bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] rounded-lg relative transition-all duration-200"
              >
                <div className="flex justify-between items-start">
                  <div className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 bg-[#818cf8] rounded-full mt-1.5 shrink-0" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                          {event.app}
                        </span>
                        <span className="text-[9px] font-mono text-slate-500">
                          {event.startTime} — {event.endTime}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1 font-mono break-all">{event.title}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => onDeleteActivity(event.id)}
                    className="text-slate-400 hover:text-red-400 transition-colors cursor-default opacity-0 group-hover:opacity-100 shrink-0 ml-1.5"
                    title="Remove recorded node"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="absolute bottom-1 right-2.5 text-[7px] uppercase font-bold text-slate-600 tracking-wider font-mono">
                  {event.category}
                </div>
              </div>
            ))
        )}
      </div>

      {/* Export to Overlays button */}
      <button
        onClick={exportFocusReport}
        className="w-full bg-white/[0.04] text-slate-300 border border-white/10 hover:bg-white/[0.08] text-[9px] uppercase tracking-widest font-extrabold flex items-center justify-center gap-1.5 py-2.5 mt-3 shrink-0 rounded-lg cursor-default"
      >
        <Download className="w-3.5 h-3.5 text-indigo-400" /> Export Schedule & Tracks (.json)
      </button>

      {/* Deviations Audit Panel */}
      {deviations.length > 0 && (
        <div className="mt-4 p-3 bg-red-500/5 border border-red-500/10 rounded-xl shrink-0">
          <div className="flex items-center gap-1.5 text-[10px] text-red-400 font-bold mb-2">
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span className="uppercase tracking-wider">FOCUS DEVIATION ALERTS ({deviations.length})</span>
          </div>
          <div className="max-h-20 overflow-y-auto scroll-none space-y-2">
            {deviations.map((dev, i) => (
              <div key={i} className="text-[10px] bg-red-950/20 border border-red-900/10 rounded p-1.5 flex justify-between gap-1">
                <span className="text-slate-400 truncate max-w-xs">{dev.details}</span>
                <span className="font-mono text-rose-400 shrink-0 font-semibold">{dev.impact}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
