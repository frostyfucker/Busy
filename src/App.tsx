import React, { useState, useEffect } from 'react';
import Sectograph from './components/Sectograph';
import DayPlanner from './components/DayPlanner';
import ActualTracker from './components/ActualTracker';
import SomaticPulse from './components/SomaticPulse';
import HypnoIncentive from './components/HypnoIncentive';
import { ScheduleItem, TrackingEvent, SomaticMetrics, GeminiAnalysisResult } from './types';
import { Play, Pause, Activity, ShieldAlert, Heart, RefreshCw, Sparkles, Layout, Download, PanelLeft, PanelRight } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';

export default function App() {
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [tracking, setTracking] = useState<TrackingEvent[]>([]);
  const [somaticLogs, setSomaticLogs] = useState<SomaticMetrics[]>([]);
  
  const [currentTime, setCurrentTime] = useState(new Date());
  const [focusModeDesc, setFocusModeDesc] = useState('Deep Work: UI Architecture');
  const [isLoggingActive, setIsLoggingActive] = useState(true);
  
  // Absence Auto-Pause States
  const [absentStartTime, setAbsentStartTime] = useState<number | null>(null);
  const [absentMinutes, setAbsentMinutes] = useState<number>(0);
  
  // Sidebar open/collapse navigation toggles
  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(true);
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(true);

  // Hypno-Somatic Sync & Rewards Systems
  const [dashboardMode, setDashboardMode] = useState<'sectograph' | 'mindSync'>('sectograph');
  const [userCredits, setUserCredits] = useState<number>(385);

  const handleAddCredits = (amount: number) => {
    setUserCredits((prev) => Math.max(0, prev + amount));
  };
  
  const [isLoadingPlans, setIsLoadingPlans] = useState(false);
  const [isLoadingTracking, setIsLoadingTracking] = useState(false);
  const [isLoadingSomatic, setIsLoadingSomatic] = useState(false);

  // Latest analysis narrative from Gemini
  const [geminiAdvice, setGeminiAdvice] = useState<string>(
    "Welcome to ChronosSense. The somatic scanners are standing by. Perform a biometrics capture to fetch AI focus suggestions!"
  );

  // Fetch all states from Express API
  const fetchSchedule = async () => {
    setIsLoadingPlans(true);
    try {
      const res = await fetch('/api/schedule');
      if (res.ok) {
        const data = await res.ok ? await res.json() : [];
        setSchedule(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingPlans(false);
    }
  };

  const fetchTracking = async () => {
    setIsLoadingTracking(true);
    try {
      const res = await fetch('/api/tracking');
      if (res.ok) {
        const data = await res.json();
        setTracking(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingTracking(false);
    }
  };

  const fetchSomatic = async () => {
    setIsLoadingSomatic(true);
    try {
      const res = await fetch('/api/somatic');
      if (res.ok) {
        const data = await res.json();
        setSomaticLogs(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingSomatic(false);
    }
  };

  useEffect(() => {
    fetchSchedule();
    fetchTracking();
    fetchSomatic();
  }, []);

  // Set up clock ticker
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Automated background absence timer
  useEffect(() => {
    if (!isLoggingActive) {
      setAbsentStartTime(null);
      setAbsentMinutes(0);
      return;
    }

    const latest = somaticLogs[somaticLogs.length - 1];
    const isAbsent = latest ? (latest.posture === 'Absent' || latest.presenceDetected === false) : false;

    if (isAbsent) {
      if (!absentStartTime) {
        setAbsentStartTime(Date.now());
      } else {
        const timer = setInterval(() => {
          const deltaMs = Date.now() - absentStartTime;
          const elapsedMins = Math.floor(deltaMs / (60 * 1000));
          setAbsentMinutes(elapsedMins);

          // If more than 5 minutes of continuous absence, auto-pause
          if (deltaMs >= 5 * 60 * 1000) {
            setIsLoggingActive(false);
            setAbsentStartTime(null);
            setAbsentMinutes(0);
            setGeminiAdvice(
              "AUTO-PAUSED: 5 continuous minutes of empty chair (User Absence) detected by our somatic scanner. Focused logs and ActivityWatch captures have been safely paused, safeguarding power."
            );
          }
        }, 1000);
        return () => clearInterval(timer);
      }
    } else {
      setAbsentStartTime(null);
      setAbsentMinutes(0);
    }
  }, [somaticLogs, isLoggingActive, absentStartTime]);

  // Master combined report downloader
  const downloadCombinedJSONSummary = () => {
    const summary = {
      product: "ChronosSense Space-Grid",
      exportedAt: new Date().toISOString(),
      user: "frostyf478@gmail.com",
      focusMetrics: {
        totalPlansCount: schedule.length,
        completedPlansCount: schedule.filter((s) => s.completed).length,
        blueprintEfficiencyPercentage: schedule.length > 0 ? `${Math.round((schedule.filter((s) => s.completed).length / schedule.length) * 100)}%` : "0%",
        totalTrackedEvents: tracking.length,
        totalSomaticLogsCount: somaticLogs.length,
        activeProcessWatcher: getTopAppAndDuration(),
        focusDeviationsRecorded: getDeviationsStatus(),
      },
      blueprintSchedule: schedule,
      activityWatchTracking: tracking,
      biometricSomaticLogs: somaticLogs,
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(summary, null, 2));
    const rawAnchor = document.createElement('a');
    rawAnchor.setAttribute("href", dataStr);
    rawAnchor.setAttribute("download", `ChronosSense_MasterFocusReport_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(rawAnchor);
    rawAnchor.click();
    rawAnchor.remove();
  };

  // Instant simulation fast-forward
  const handleSimulateAbsencePause = () => {
    setIsLoggingActive(false);
    setAbsentStartTime(null);
    setAbsentMinutes(0);
    setGeminiAdvice(
      "FAST-PAUSED: Fast-forward simulation of 5+ minutes user absence was triggered. System tracking records have been paused."
    );
  };

  // Update header Focus Mode label depending on what the active planned item is by hours
  useEffect(() => {
    if (schedule.length === 0) return;
    const currentHour = currentTime.getHours() + currentTime.getMinutes() / 60;
    
    // Find matching active plan
    const activeItem = schedule.find((item) => {
      const [sh, sm] = item.startTime.split(':').map(Number);
      const [eh, em] = item.endTime.split(':').map(Number);
      const sDec = sh + sm / 60;
      const eDec = eh + em / 60;
      return currentHour >= sDec && currentHour < eDec;
    });

    if (activeItem) {
      setFocusModeDesc(`Active: ${activeItem.title} (${activeItem.category.toUpperCase()})`);
    } else {
      setFocusModeDesc('Active: Un-scheduled / Idle');
    }
  }, [currentTime, schedule]);

  // Adding planners
  const handleAddPlan = async (
    title: string,
    startTime: string,
    endTime: string,
    category: 'work' | 'personal' | 'sync' | 'break'
  ) => {
    try {
      const res = await fetch('/api/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, startTime, endTime, category }),
      });
      if (res.ok) {
        fetchSchedule();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleTogglePlan = async (id: string) => {
    try {
      const res = await fetch(`/api/schedule/toggle/${id}`, { method: 'POST' });
      if (res.ok) {
        fetchSchedule();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeletePlan = async (id: string) => {
    try {
      const res = await fetch(`/api/schedule/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchSchedule();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Adding tracking
  const handleAddActivity = async (
    app: string,
    title: string,
    startTime: string,
    endTime: string,
    category: 'coding' | 'social' | 'entertainment' | 'meeting' | 'unknown'
  ) => {
    try {
      const res = await fetch('/api/tracking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ app, title, startTime, endTime, category }),
      });
      if (res.ok) {
        fetchTracking();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteActivity = async (id: string) => {
    try {
      const res = await fetch(`/api/tracking/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchTracking();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Somatic handlers
  const handleAddNewSomaticLog = (log: SomaticMetrics) => {
    setSomaticLogs((prev) => [...prev, log]);
  };

  const handleGeminiAnalysisResult = (result: GeminiAnalysisResult) => {
    setGeminiAdvice(result.analysisText);
    fetchSomatic(); // Refresh logs database
  };

  // Calculate stats for footer diagnostics
  // 1. Top App Name and usage duration
  const getTopAppAndDuration = () => {
    if (tracking.length === 0) return "Idle Workspace";
    const appDurations: Record<string, number> = {};
    tracking.forEach((ev) => {
      const [sh, sm] = ev.startTime.split(':').map(Number);
      const [eh, em] = ev.endTime.split(':').map(Number);
      const durationHours = (eh + em / 60) - (sh + sm / 60);
      appDurations[ev.app] = (appDurations[ev.app] || 0) + durationHours;
    });

    let topApp = "VS Code";
    let maxDur = 0;
    Object.entries(appDurations).forEach(([appName, dur]) => {
      if (dur > maxDur) {
        maxDur = dur;
        topApp = appName;
      }
    });

    const hours = Math.floor(maxDur);
    const mins = Math.round((maxDur - hours) * 60);
    return `${topApp} (${hours > 0 ? `${hours}h ` : ''}${mins}m)`;
  };

  // 2. Focused deviations count / summary
  const getDeviationsStatus = () => {
    // Count entertainment / social spans during work
    let count = 0;
    tracking.forEach((ev) => {
      if (ev.category === 'entertainment' || ev.category === 'social') {
        const evStart = parseFloat(ev.startTime);
        const evEnd = parseFloat(ev.endTime);

        schedule.forEach((plan) => {
          if (plan.category === 'work') {
            const planStart = parseFloat(plan.startTime);
            const planEnd = parseFloat(plan.endTime);
            if (evStart < planEnd && evEnd > planStart) {
              count++;
            }
          }
        });
      }
    });

    if (count === 0) return "0 Spans Recorded";
    return `${count} Distraction Divergences`;
  };

  // 3. Health Score indicator bars (0 to 5 bars)
  const getHealthScoreBars = () => {
    let score = 5;
    const latestLog = somaticLogs[somaticLogs.length - 1];
    
    // Deduct score if latest posture is negative
    if (latestLog) {
      if (latestLog.posture === 'Slumped' || latestLog.posture === 'Leaning') {
        score -= 1;
      }
      if (latestLog.stressScore > 50) {
        score -= 1;
      }
      if (latestLog.blinkRate < 7 || latestLog.blinkRate > 18) {
        score -= 1;
      }
    }

    // Deduct based on distraction divergences
    const topDeviationDesc = getDeviationsStatus();
    if (topDeviationDesc !== "0 Spans Recorded") {
      score -= 1;
    }

    return Math.max(1, score);
  };

  const healthScore = getHealthScoreBars();

  // Historical health score logs over the course of the day
  const healthTrendData = somaticLogs.map((log) => {
    let score = 5;
    if (log.posture === 'Slumped' || log.posture === 'Leaning') {
      score -= 1;
    }
    if (log.stressScore > 50) {
      score -= 1;
    }
    if (log.blinkRate < 7 || log.blinkRate > 18) {
      score -= 1;
    }
    
    const topDeviationDesc = getDeviationsStatus();
    if (topDeviationDesc !== "0 Spans Recorded") {
      score -= 1;
    }
    
    return {
      time: log.timestamp && log.timestamp.includes(":") ? log.timestamp.substring(0, 5) : (log.timestamp || "00:00"),
      score: Math.max(1, score),
      stress: log.stressScore,
      posture: log.posture,
      blinkRate: log.blinkRate,
    };
  });

  const latestLog = somaticLogs[somaticLogs.length - 1] || {
    sentiment: "Focused",
    stressScore: 25,
    posture: "Excellent",
    blinkRate: 11,
    luminance: 410
  };

  return (
    <div className="w-full h-screen bg-[#07070a] text-slate-200 flex flex-col overflow-hidden font-sans relative">
      {/* Top Header Bar */}
      <header className="h-16 border-b border-white/10 flex items-center justify-between px-6 bg-[#0B0B0E] shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/30 border border-indigo-400/20">
            <Layout className="w-4 h-4 text-white animate-spin-slow" />
          </div>
          <div>
            <h1 className="text-lg font-black tracking-wider text-white m-0">
              CHRONOS<span className="text-indigo-400 font-extrabold">SENSE</span>
            </h1>
            <p className="text-[7.5px] uppercase tracking-[0.3em] text-[#818cf8] font-black">Bio-Telemetry & Plan Auditor</p>
          </div>
        </div>

        {/* Central Focus Context Mode */}
        <div className="hidden md:flex flex-col items-center justify-center text-center">
          <div className="flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="text-xs text-indigo-300 font-mono tracking-wide font-medium">
              {focusModeDesc}
            </span>
          </div>
          <span className="text-[7px] uppercase tracking-[0.2em] text-slate-500 font-semibold mt-1">Audit Sync Status</span>
        </div>

        {/* Time and Date & Export Action */}
        <div className="flex items-center gap-6">
          <button
            onClick={downloadCombinedJSONSummary}
            className="hidden lg:flex items-center gap-2 bg-indigo-600/15 hover:bg-indigo-600/25 border border-indigo-500/20 text-indigo-300 hover:text-white px-3.5 py-1.5 rounded-lg text-[9px] font-black transition-all shrink-0 cursor-default uppercase tracking-wider"
            title="Download full schedule, tracked nodes, and somatic factors"
          >
            <Download className="w-3.5 h-3.5 text-indigo-400 font-bold" /> Download Report
          </button>
          
          <div className="text-right">
            <div className="text-sm font-mono text-white font-medium font-sans">
              {currentTime.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
            </div>
            <div className="text-[11px] text-indigo-400 font-mono tracking-widest leading-none mt-0.5">
              {currentTime.toTimeString().split(' ')[0]}
            </div>
          </div>
        </div>
      </header>

      {/* Main Viewport Grid */}
      <main className="flex-1 flex overflow-hidden">
        {/* Left Sidebar: The Blueprint Planned Schedule & ActivityWatch actual events */}
        <aside className={`bg-[#0A0A0D]/50 flex flex-col gap-4 overflow-hidden shrink-0 transition-all duration-300 ease-in-out ${
          isLeftSidebarOpen 
            ? 'w-76 p-4 border-r border-white/5 opacity-100' 
            : 'w-0 p-0 border-r-0 opacity-0'
        }`}>
          <div className="flex-1 overflow-hidden">
            <DayPlanner
              schedule={schedule}
              onAdd={handleAddPlan}
              onToggle={handleTogglePlan}
              onDelete={handleDeletePlan}
              isLoading={isLoadingPlans}
            />
          </div>
          <div className="flex-1 overflow-hidden">
            <ActualTracker
              tracking={tracking}
              schedule={schedule}
              onAddActivity={handleAddActivity}
              onDeleteActivity={handleDeleteActivity}
              isLoading={isLoadingTracking}
            />
          </div>
        </aside>

        {/* Outer Sectograph Circle Dashboard Display */}
        <section className="flex-1 relative flex flex-col items-center justify-between p-4 overflow-hidden bg-radial-gradient">
          {/* Top Informative Header Toggles */}
          <div className="w-full flex justify-between items-center bg-white/[0.02]/80 border border-white/5 rounded-xl p-1.5 text-xs font-mono shrink-0 select-none backdrop-blur-md">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsLeftSidebarOpen(!isLeftSidebarOpen)}
                className={`p-1.5 rounded-lg transition-all hover:bg-white/5 cursor-default ${
                  !isLeftSidebarOpen 
                    ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/20' 
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
                title={isLeftSidebarOpen ? "Collapse Planner Sidebar" : "Expand Planner Sidebar"}
              >
                <PanelLeft className="w-4 h-4" />
              </button>
              
              <div className="h-4 w-[1px] bg-white/10" />

              <button
                type="button"
                onClick={() => setDashboardMode('sectograph')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all text-[9.5px] uppercase tracking-wider flex items-center gap-1.5 cursor-default ${
                  dashboardMode === 'sectograph'
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/10'
                    : 'bg-transparent text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Layout className="w-3.5 h-3.5" /> Space-Grid Dial
              </button>
              <button
                type="button"
                onClick={() => setDashboardMode('mindSync')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all text-[9.5px] uppercase tracking-wider flex items-center gap-1.5 cursor-default ${
                  dashboardMode === 'mindSync'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/10'
                    : 'bg-transparent text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Mind-Sync Protocol
              </button>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-[9px] text-slate-500 font-mono italic">
                {dashboardMode === 'sectograph' ? "24-Hour Dial view" : "Incentive mind sync active"}
              </span>
              
              <div className="hidden sm:block h-4 w-[1px] bg-white/10" />

              <button
                type="button"
                onClick={() => setIsRightSidebarOpen(!isRightSidebarOpen)}
                className={`p-1.5 rounded-lg transition-all hover:bg-white/5 cursor-default ${
                  !isRightSidebarOpen 
                    ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/20' 
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
                title={isRightSidebarOpen ? "Collapse Somatic Sidebar" : "Expand Somatic Sidebar"}
              >
                <PanelRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Center visual display container */}
          <div className="flex-1 w-full flex items-center justify-center overflow-hidden">
            {dashboardMode === 'sectograph' ? (
              <Sectograph
                schedule={schedule}
                tracking={tracking}
                somatic={somaticLogs}
                currentTime={currentTime}
              />
            ) : (
              <HypnoIncentive
                schedule={schedule}
                onTogglePlan={handleTogglePlan}
                userCredits={userCredits}
                onAddCredits={handleAddCredits}
                onSetGeminiAdvice={setGeminiAdvice}
              />
            )}
          </div>

          {/* AI Biofeedback narrative response footer */}
          <div id="biofeedback-banner" className="w-full bg-[#111115]/90 border border-indigo-500/10 rounded-xl p-3 flex gap-3 items-start shrink-0 relative overflow-hidden backdrop-blur-md">
            <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500" />
            <div className="text-indigo-400 bg-indigo-500/10 p-1.5 rounded-lg shrink-0 select-none">
              <Sparkles className="w-4 h-4 animate-pulse" />
            </div>
            <div className="flex-1">
              <p className="text-[10px] uppercase tracking-widest text-[#818cf8] font-bold">ChronosSense Biofeedback Recommendations</p>
              <p id="gemini-comment" className="text-[11px] text-slate-300 leading-normal mt-1 font-sans">{geminiAdvice}</p>
            </div>
          </div>
        </section>

        {/* Right Sidebar: webcam stream analysis, environment telemetry, and status summary */}
        <aside className={`bg-[#0A0A0D]/50 flex flex-col gap-4 overflow-hidden shrink-0 transition-all duration-300 ease-in-out ${
          isRightSidebarOpen 
            ? 'w-76 p-4 border-l border-white/5 opacity-100' 
            : 'w-0 p-0 border-l-0 opacity-0'
        }`}>
          <div className="flex-1 overflow-hidden">
            {isLoggingActive ? (
              <SomaticPulse
                somaticLogs={somaticLogs}
                onAddSomatic={handleAddNewSomaticLog}
                onAnalysisResult={handleGeminiAnalysisResult}
                absentMinutes={absentMinutes}
                onSimulateAbsencePause={handleSimulateAbsencePause}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-6 text-slate-500 border border-white/5 rounded-xl bg-black/40">
                <ShieldAlert className="w-8 h-8 text-indigo-500/60 animate-bounce mb-3" />
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Somatic Sensors Idle</p>
                <p className="text-[10px] text-slate-500 mt-1 max-w-xs px-2 leading-relaxed font-sans">Webcam stream, stress monitoring, and telemetry logging have been paused for strict privacy mode.</p>
              </div>
            )}
          </div>

          {/* Live System Telemetry stats panel */}
          <section className="bg-white/[0.02] border border-white/5 rounded-xl p-3 shrink-0">
            <h3 className="text-[9px] uppercase tracking-[0.2em] text-slate-500 mb-3 font-bold font-sans">Live Environment Telemetry</h3>
            <div className="space-y-2 font-mono text-[10px]">
              <div className="flex justify-between items-center text-slate-400">
                <span>Luminance (lx)</span>
                <span className="text-white font-bold">{latestLog.luminance} lux</span>
              </div>
              <div className="h-[1px] bg-white/5" />
              <div className="flex justify-between items-center text-slate-400">
                <span>Posture</span>
                <span className={`font-bold ${latestLog.posture === 'Excellent' || latestLog.posture === 'Good' ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {latestLog.posture}
                </span>
              </div>
              <div className="h-[1px] bg-white/5" />
              <div className="flex justify-between items-center text-slate-400">
                <span>Blink Rate</span>
                <span className="text-white font-bold">{latestLog.blinkRate} / min</span>
              </div>
            </div>
          </section>

          {/* Session Controller button (Pause Log Session) */}
          <button
            onClick={() => setIsLoggingActive(!isLoggingActive)}
            className={`w-full py-2.5 rounded-lg text-center font-bold uppercase tracking-widest text-[10px] transition-all cursor-default shrink-0 ${
              isLoggingActive 
                ? 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20' 
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg'
            }`}
          >
            {isLoggingActive ? 'Pause Log Session' : 'Resume Log Session'}
          </button>
        </aside>
      </main>

      {/* Bottom Analytics Status bar */}
      <footer className="h-14 border-t border-white/5 bg-[#0B0B0D] flex items-center px-8 gap-8 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Active Client:</span>
          <span className="text-[10px] px-2 py-0.5 bg-slate-800/60 rounded text-slate-300 font-mono select-none">
            {getTopAppAndDuration()}
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Deviations:</span>
          <span className="text-[10px] px-2 py-0.5 bg-amber-950/20 text-amber-500 border border-amber-950/10 rounded font-mono select-none">
            {getDeviationsStatus()}
          </span>
        </div>

        <div className="flex items-center gap-4 ml-auto h-full py-1">
          <div className="flex flex-col text-right justify-center">
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest leading-none">System Health Status</span>
            <span className="text-[10px] font-mono text-emerald-400 font-black mt-1 leading-none">{healthScore} / 5 Score</span>
          </div>
          <div className="w-48 h-9 bg-white/[0.01] border border-white/5 rounded px-1.5 flex items-center justify-center relative overflow-hidden select-none">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={healthTrendData} margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
                <XAxis dataKey="time" hide />
                <YAxis domain={[0, 5]} hide />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-[#09090d] border border-indigo-500/30 text-[9px] font-mono p-1.5 rounded shadow-xl text-left leading-tight z-50">
                          <p className="text-slate-400 font-bold">{data.time}</p>
                          <p className="text-emerald-400 font-bold">Health Score: {data.score}/5</p>
                          <p className="text-indigo-300">Stress: {data.stress}%</p>
                          <p className="text-slate-300">Posture: {data.posture}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                  cursor={{ stroke: 'rgba(99, 102, 241, 0.15)', strokeWidth: 1 }}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ r: 2, fill: '#10b981', strokeWidth: 0 }}
                  activeDot={{ r: 4.5, strokeWidth: 1, stroke: '#fff' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </footer>
    </div>
  );
}
