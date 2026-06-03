export interface ScheduleItem {
  id: string;
  title: string;
  startTime: string; // "HH:MM" format
  endTime: string;   // "HH:MM" format
  category: 'work' | 'personal' | 'sync' | 'break';
  completed?: boolean;
}

export interface TrackingEvent {
  id: string;
  app: string;
  title: string;
  startTime: string; // "HH:MM"
  endTime: string;   // "HH:MM"
  category: 'coding' | 'social' | 'entertainment' | 'meeting' | 'unknown';
}

export interface SomaticMetrics {
  sentiment: 'Focused' | 'Distracted' | 'Stressed' | 'Fatigued' | 'Neutral';
  stressScore: number;     // 0 - 100
  posture: 'Excellent' | 'Good' | 'Slumped' | 'Leaning' | 'Absent';
  blinkRate: number;       // blinks per minute
  luminance: number;       // lux
  timestamp: string;       // ISO or HH:MM:SS
  presenceDetected?: boolean;
}

export interface GeminiAnalysisResult {
  sentiment: 'Focused' | 'Distracted' | 'Stressed' | 'Fatigued' | 'Neutral';
  stressScore: number;
  posture: 'Excellent' | 'Good' | 'Slumped' | 'Leaning' | 'Absent';
  blinkRate: number;
  luminance: number;
  analysisText: string;
  presenceDetected?: boolean;
}
