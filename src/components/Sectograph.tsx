import React, { useState, useEffect } from 'react';
import { ScheduleItem, TrackingEvent, SomaticMetrics } from '../types';

interface SectographProps {
  schedule: ScheduleItem[];
  tracking: TrackingEvent[];
  somatic: SomaticMetrics[];
  currentTime: Date;
}

// Converts "HH:MM" to decimal hours (e.g. "13:30" -> 13.5)
function parseHour(timeStr: string): number {
  const parts = timeStr.split(':');
  const h = parseInt(parts[0], 10) || 0;
  const m = parseInt(parts[1], 10) || 0;
  return h + m / 60;
}

// Helper to calculate SVG arc path
function getArcPath(
  cx: number,
  cy: number,
  r: number,
  startHour: number,
  endHour: number
): { d: string; isLargeArc: boolean } {
  // Translate hours (0-24) to angles (degrees)
  // -90 is shifted so 00:00 starts at the top (pointing up)
  const startAngle = (startHour * 15 - 90) * (Math.PI / 180);
  let endAngle = (endHour * 15 - 90) * (Math.PI / 180);

  // Avoid overlap or wrap around
  if (endHour <= startHour) {
    endAngle += 2 * Math.PI;
  }

  const x1 = cx + r * Math.cos(startAngle);
  const y1 = cy + r * Math.sin(startAngle);
  const x2 = cx + r * Math.cos(endAngle);
  const y2 = cy + r * Math.sin(endAngle);

  const deltaAngle = endHour - startHour;
  const isLargeArc = deltaAngle > 12 ? 1 : 0;

  // Draw arc path
  const d = `M ${x1} ${y1} A ${r} ${r} 0 ${isLargeArc} 1 ${x2} ${y2}`;
  return { d, isLargeArc: deltaAngle > 12 };
}

export default function Sectograph({ schedule, tracking, somatic, currentTime }: SectographProps) {
  const [hoveredSlice, setHoveredSlice] = useState<{
    type: 'planned' | 'actual' | 'somatic';
    title: string;
    details: string;
    color: string;
  } | null>(null);

  // Radial hand angle calculation for active hour
  const currentHourDecimal = currentTime.getHours() + currentTime.getMinutes() / 60 + currentTime.getSeconds() / 3600;
  const clockHandRotation = currentHourDecimal * 15; // 360 / 24 = 15 deg per hr

  // Categories and matching colors
  const getCategoryColor = (category: string, type: 'planned' | 'actual'): string => {
    switch (category) {
      case 'work':
      case 'coding':
        return type === 'planned' ? 'rgba(99, 102, 241, 0.45)' : '#818cf8'; // Indigo
      case 'sync':
      case 'meeting':
        return type === 'planned' ? 'rgba(235, 120, 20, 0.45)' : '#fb923c'; // Orange
      case 'personal':
      case 'social':
        return type === 'planned' ? 'rgba(244, 63, 94, 0.40)' : '#fb7171'; // Rose
      case 'break':
      case 'entertainment':
        return type === 'planned' ? 'rgba(16, 185, 129, 0.40)' : '#34d399'; // Emerald
      default:
        return 'rgba(148, 163, 184, 0.3)'; // Slate
    }
  };

  const getSomaticColor = (sentiment: string): string => {
    switch (sentiment) {
      case 'Focused':
        return '#10b981'; // Emerald
      case 'Stressed':
        return '#f43f5e'; // Rose
      case 'Distracted':
        return '#fbbf24'; // Amber
      case 'Fatigued':
        return '#8b5cf6'; // Violet
      default:
        return '#64748b'; // Slate
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center p-4 bg-radial-gradient">
      {/* Background soft glow */}
      <div 
        className="absolute inset-0 opacity-15 pointer-events-none" 
        style={{ backgroundImage: 'radial-gradient(circle at center, #4f46e5 0%, transparent 70%)' }}
      />

      {/* Main interactive circular visualization */}
      <div className="relative w-[480px] h-[480px] select-none flex items-center justify-center">
        <svg id="sectograph-dial" className="absolute inset-0 w-full h-full transform" viewBox="0 0 500 500">
          <defs>
            <radialGradient id="center-shadow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#0B0B0E" stopOpacity="0.9" />
              <stop offset="85%" stopColor="#0F0F12" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#0A0A0C" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Reference dial circles */}
          <circle cx="250" cy="250" r="230" fill="none" stroke="rgba(255,255,255,0.02)" strokeWidth="42" />
          <circle cx="250" cy="250" r="185" fill="none" stroke="rgba(255,255,255,0.02)" strokeWidth="32" />
          <circle cx="250" cy="250" r="140" fill="none" stroke="rgba(255,255,255,0.02)" strokeWidth="14" />

          {/* 24h dial ticks & hour labels */}
          {[...Array(24)].map((_, i) => {
            const angle = (i * 15 - 90) * (Math.PI / 180);
            const isQuarter = i % 6 === 0;
            const len = isQuarter ? 14 : 7;
            const rOuter = 245;
            const rInner = rOuter - len;
            const x1 = 250 + rOuter * Math.cos(angle);
            const y1 = 250 + rOuter * Math.sin(angle);
            const x2 = 250 + rInner * Math.cos(angle);
            const y2 = 250 + rInner * Math.sin(angle);

            // Labels placement
            const rLabel = 258;
            const xl = 250 + rLabel * Math.cos(angle);
            const yl = 250 + rLabel * Math.sin(angle);

            return (
              <g key={`tick-${i}`}>
                <line 
                  x1={x1} y1={y1} x2={x2} y2={y2} 
                  stroke={isQuarter ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.1)"} 
                  strokeWidth={isQuarter ? 2 : 1} 
                />
                {i % 2 === 0 && (
                  <text
                    x={xl}
                    y={yl}
                    fill="rgba(148, 163, 184, 0.45)"
                    fontSize="9px"
                    fontFamily="monospace"
                    textAnchor="middle"
                    alignmentBaseline="middle"
                  >
                    {String(i).padStart(2, '0')}
                  </text>
                )}
              </g>
            );
          })}

          {/* -------------------- LEVEL 1: PLANNED SCHEDULES (Outer Band, R=230) -------------------- */}
          {schedule.map((item) => {
            const start = parseHour(item.startTime);
            const end = parseHour(item.endTime);
            if (end <= start) return null;
            const { d } = getArcPath(250, 250, 230, start, end);
            const color = getCategoryColor(item.category, 'planned');
            const activeColor = color.replace('0.45', '0.85').replace('0.40', '0.85');

            return (
              <path
                key={item.id}
                id={`arc-planned-${item.id}`}
                d={ d }
                fill="none"
                stroke={color}
                strokeWidth="36"
                strokeLinecap="round"
                className="cursor-pointer transition-all duration-200 hover:stroke-[39px]"
                style={{ transition: 'stroke-width 200ms' }}
                onMouseEnter={() => setHoveredSlice({
                  type: 'planned',
                  title: `Blueprint: ${item.title}`,
                  details: `Planned Schedule: ${item.startTime} — ${item.endTime} (${item.category.toUpperCase()})`,
                  color: activeColor
                })}
                onMouseLeave={() => setHoveredSlice(null)}
              />
            );
          })}

          {/* -------------------- LEVEL 2: ACTUAL ACTIVITYWATCH (Middle Band, R=185) -------------------- */}
          {tracking.map((event) => {
            const start = parseHour(event.startTime);
            const end = parseHour(event.endTime);
            if (end <= start) return null;
            const { d } = getArcPath(250, 250, 185, start, end);
            const color = getCategoryColor(event.category, 'actual');

            return (
              <path
                key={event.id}
                id={`arc-actual-${event.id}`}
                d={ d }
                fill="none"
                stroke={color}
                strokeWidth="28"
                strokeLinecap="round"
                className="cursor-pointer transition-all duration-200 hover:stroke-[31px]"
                onMouseEnter={() => setHoveredSlice({
                  type: 'actual',
                  title: `ActivityWatch: ${event.app}`,
                  details: `"${event.title}" from ${event.startTime} to ${event.endTime} (${event.category})`,
                  color: color
                })}
                onMouseLeave={() => setHoveredSlice(null)}
              />
            );
          })}

          {/* -------------------- LEVEL 3: SOMATIC & MOOD CHECKPOINTS (Inner Band, R=140) -------------------- */}
          {somatic.map((log, index) => {
            // Find placement based on its parsed timestamp hour
            const logHour = parseHour(log.timestamp);
            const angle = (logHour * 15 - 90) * (Math.PI / 180);
            const rValue = 140;
            const cxCircle = 250 + rValue * Math.cos(angle);
            const cyCircle = 250 + rValue * Math.sin(angle);
            const color = getSomaticColor(log.sentiment);

            return (
              <circle
                key={`somatic-${index}`}
                id={`somatic-node-${index}`}
                cx={cxCircle}
                cy={cyCircle}
                r="7"
                fill={color}
                stroke="white"
                strokeWidth="1.5"
                className="cursor-pointer hover:r-[9px] transition-all duration-150"
                onMouseEnter={() => setHoveredSlice({
                  type: 'somatic',
                  title: `Biological Pulse: ${log.sentiment}`,
                  details: `@${log.timestamp} | Stress: ${log.stressScore}% | Posture: ${log.posture} | Blink Rate: ${log.blinkRate}/m | ${log.luminance} lux`,
                  color: color
                })}
                onMouseLeave={() => setHoveredSlice(null)}
              />
            );
          })}

          {/* Shadow behind center dial */}
          <circle cx="250" cy="250" r="120" fill="url(#center-shadow)" />

          {/* 24-Hour Analog Clock Hand (Active track overlay) */}
          <line
            x1="250"
            y1="250"
            x2={250 + 240 * Math.cos((clockHandRotation - 90) * (Math.PI / 180))}
            y2={250 + 240 * Math.sin((clockHandRotation - 90) * (Math.PI / 180))}
            stroke="rgba(255, 255, 255, 0.15)"
            strokeWidth="1"
            pointerEvents="none"
          />
          
          <line
            x1="250"
            y1="250"
            x2={250 + 220 * Math.cos((clockHandRotation - 90) * (Math.PI / 180))}
            y2={250 + 220 * Math.sin((clockHandRotation - 90) * (Math.PI / 180))}
            stroke="rgba(99, 102, 241, 0.75)"
            strokeWidth="2.5"
            strokeLinecap="round"
            pointerEvents="none"
          />

          {/* Center Point knob */}
          <circle cx="250" cy="250" r="6" fill="#FFFFFF" className="shadow-lg" />
          <circle cx="250" cy="250" r="2.5" fill="#4F46E5" />
        </svg>

        {/* Center Digital Clock Overlay */}
        <div id="center-clock-overlay" className="absolute flex flex-col items-center justify-center pointer-events-none mt-2">
          <div className="text-[10px] uppercase font-bold tracking-[0.25em] text-slate-500">Current Time</div>
          <div className="text-4xl font-mono font-light text-white tracking-widest leading-none my-1">
            {currentTime.toTimeString().split(' ')[0].substring(0, 5)}
          </div>
          <div className="text-[10px] font-mono font-medium text-indigo-400">
            {currentTime.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
          </div>
        </div>
      </div>

      {/* Dynamic Hover/In-Focus Status Banner */}
      <div id="stat-banner" className="h-14 w-full max-w-md bg-[#0F0F12]/80 border border-white/5 backdrop-blur-md rounded-lg p-3 flex items-center justify-start gap-3 mt-4 overflow-hidden relative transition-all duration-300">
        {hoveredSlice ? (
          <>
            <div className="w-2.5 h-full rounded-full shrink-0" style={{ backgroundColor: hoveredSlice.color }} />
            <div className="flex flex-col text-left">
              <span className="text-[11px] font-bold text-white tracking-wide">{hoveredSlice.title}</span>
              <span className="text-[10px] text-slate-400 font-mono truncate max-w-sm mt-0.5">{hoveredSlice.details}</span>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-3 w-full text-slate-400">
            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping" />
            <span className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">Hover sector rings or checkpoints to probe chronos logs</span>
          </div>
        )}
      </div>

      {/* Map Legend */}
      <div id="sectograph-legend" className="flex justify-center items-center gap-6 mt-6 flex-wrap">
        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-medium">
          <div className="w-2.5 h-2.5 rounded-full bg-indigo-400/50 border border-indigo-500/80" />
          <span>BLUEPRINT (PLANNED)</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-medium">
          <div className="w-2.5 h-2.5 rounded-full bg-[#818cf8]" />
          <span>ACTIVITYWATCH (ACTUAL)</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-medium">
          <div className="w-2 h-2 rounded-full bg-emerald-500 border border-white" />
          <span>Focused</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-medium">
          <div className="w-2 h-2 rounded-full bg-rose-500 border border-white" />
          <span>Stressed</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-medium">
          <div className="w-2 h-2 rounded-full bg-amber-400 border border-white" />
          <span>Distracted</span>
        </div>
      </div>
    </div>
  );
}
