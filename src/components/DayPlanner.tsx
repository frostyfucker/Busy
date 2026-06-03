import React, { useState } from 'react';
import { ScheduleItem } from '../types';
import { Plus, X, CheckSquare, Square, RefreshCw, CalendarRange } from 'lucide-react';

interface DayPlannerProps {
  schedule: ScheduleItem[];
  onAdd: (title: string, startTime: string, endTime: string, category: 'work' | 'personal' | 'sync' | 'break') => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  isLoading: boolean;
}

export default function DayPlanner({ schedule, onAdd, onToggle, onDelete, isLoading }: DayPlannerProps) {
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [category, setCategory] = useState<'work' | 'personal' | 'sync' | 'break'>('work');
  const [isFormOpen, setIsFormOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startTime || !endTime) return;
    onAdd(title, startTime, endTime, category);
    setTitle('');
    setIsFormOpen(false);
  };

  const getCategoryTheme = (cat: string) => {
    switch (cat) {
      case 'work':
        return 'border-indigo-500 text-indigo-400';
      case 'sync':
        return 'border-orange-500 text-orange-400';
      case 'personal':
        return 'border-rose-500 text-rose-400';
      case 'break':
        return 'border-emerald-500 text-emerald-400';
      default:
        return 'border-slate-500 text-slate-400';
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0F0F12]/30 border border-white/5 rounded-xl p-4 overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <CalendarRange className="w-4 h-4 text-indigo-400" />
          <h2 className="text-[11px] uppercase tracking-[0.2em] text-slate-400 font-bold">Planned Blueprint</h2>
        </div>
        <button
          onClick={() => setIsFormOpen(!isFormOpen)}
          className="text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded bg-[#818cf8]/10 hover:bg-[#818cf8]/20 text-[#818cf8] border border-[#818cf8]/20 transition-all cursor-default"
        >
          {isFormOpen ? 'Close' : '+ Add Plan'}
        </button>
      </div>

      {isFormOpen && (
        <form onSubmit={handleSubmit} className="bg-white/5 border border-white/5 rounded-lg p-3 mb-4 space-y-3">
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-slate-500 font-bold mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Code database integrations"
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
          <div>
            <label className="block text-[8px] uppercase tracking-wider text-slate-500 font-bold mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              className="w-full bg-[#0A0A0C] border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="work">Work (Indigo)</option>
              <option value="sync">Team Sync (Orange)</option>
              <option value="personal">Personal Goal (Rose)</option>
              <option value="break">Health Break (Emerald)</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white rounded py-1.5 text-xs font-bold transition-colors cursor-default"
          >
            Saves to Blueprint
          </button>
        </form>
      )}

      {/* List Scroll */}
      <div className="flex-1 overflow-y-auto scroll-none space-y-3 pr-1">
        {isLoading ? (
          <div className="flex items-center justify-center py-10 text-xs text-slate-500 gap-2">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-400" />
            <span>Syncing schedule...</span>
          </div>
        ) : schedule.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-xs italic">
            Blueprint is empty. Add a planned interval to overlay on the sectograph.
          </div>
        ) : (
          schedule
            .sort((a, b) => a.startTime.localeCompare(b.startTime))
            .map((item) => (
              <div
                key={item.id}
                id={`plan-item-${item.id}`}
                className={`group p-3 bg-white/[0.03] border border-white/5 hover:bg-white/[0.05] rounded-lg border-l-2 transition-all duration-300 relative ${getCategoryTheme(
                  item.category
                )} ${item.completed ? 'opacity-50' : ''}`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <div className="text-xs font-mono font-medium text-slate-400">
                      {item.startTime} — {item.endTime}
                    </div>
                    <div className={`text-sm text-white font-medium mt-1 ${item.completed ? 'line-through' : ''}`}>
                      {item.title}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 ml-2">
                    <button
                      onClick={() => onToggle(item.id)}
                      className="text-slate-400 hover:text-white transition-colors cursor-default"
                      title={item.completed ? 'Mark Incomplete' : 'Mark Completed'}
                    >
                      {item.completed ? (
                        <CheckSquare className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                    <button
                      onClick={() => onDelete(item.id)}
                      className="text-slate-400 hover:text-red-400 transition-colors cursor-default opacity-0 group-hover:opacity-100"
                      title="Delete plan"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="absolute top-1 right-12 text-[7px] uppercase font-bold tracking-widest text-[#818cf8]/40">
                  {item.category}
                </div>
              </div>
            ))
        )}
      </div>

      {/* Completion metric */}
      {schedule.length > 0 && (
        <div className="mt-4 p-3 bg-indigo-500/5 border border-indigo-500/10 rounded-xl shrink-0">
          <div className="flex justify-between text-[10px] text-indigo-300 font-semibold mb-1">
            <span>PLAN EFFICIENCY</span>
            <span className="font-mono">
              {Math.round((schedule.filter((s) => s.completed).length / schedule.length) * 100)}%
            </span>
          </div>
          <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-500 transition-all duration-500"
              style={{
                width: `${(schedule.filter((s) => s.completed).length / schedule.length) * 100}%`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
