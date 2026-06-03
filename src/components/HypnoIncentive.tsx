import React, { useState, useEffect, useRef } from 'react';
import { 
  Eye, Volume2, Trophy, Play, Pause, Flame, RefreshCw, Sparkles, Zap, Award, ShieldAlert
} from 'lucide-react';
import { ScheduleItem } from '../types';

interface HypnoIncentiveProps {
  schedule: ScheduleItem[];
  onTogglePlan: (id: string) => void;
  userCredits: number;
  onAddCredits: (amount: number) => void;
  onSetGeminiAdvice: (advice: string) => void;
}

export default function HypnoIncentive({
  schedule,
  onTogglePlan,
  userCredits,
  onAddCredits,
  onSetGeminiAdvice
}: HypnoIncentiveProps) {
  // Audio state
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [binauralMode, setBinauralMode] = useState<'alpha' | 'theta' | 'solfeggio'>('alpha');
  const [audioVolume, setAudioVolume] = useState<number>(0.3);

  // Audio Context refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const leftOscRef = useRef<OscillatorNode | null>(null);
  const rightOscRef = useRef<OscillatorNode | null>(null);
  const lfoRef = useRef<OscillatorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  // Breathing state (Hypnotic breathwork)
  const [breathPhase, setBreathPhase] = useState<'Inhale' | 'Hold' | 'Exhale' | 'Empty'>('Inhale');
  const [breathSeconds, setBreathSeconds] = useState(4);
  const [breathCycleCount, setBreathCycleCount] = useState(0);

  // Mentalism/Suggestion state
  const [suggestionIdx, setSuggestionIdx] = useState(0);
  const [unlockedDeepIntuition, setUnlockedDeepIntuition] = useState(false);
  const [sparkMessage, setSparkMessage] = useState<string | null>(null);
  const [showPatternInterrupt, setShowPatternInterrupt] = useState(false);

  // Mentalism reframing scripts
  const hypnoticScripts = [
    {
      title: "The Infinite Now Anchor",
      patter: "As your eyes follow the expanding center, release the weight of past tasks. The timer on your screen is not a constraint—it is a secure boundary where your focus becomes absolute. You are exactly where you are meant to be.",
      tip: "Close your left eye, inhale for 4 seconds, then open it. Feel the brain hemisphere balance."
    },
    {
      title: "Confusion Pattern Procrastination Breaker",
      patter: "If you think you are about to start work, instead think about the second letter of your task. As your brain coordinates this meaningless puzzle, the desire to check notifications dissolves. Focus is simply a natural sequence.",
      tip: "Click on 'Friction Interrupt' immediately to clear visual browser noise."
    },
    {
      title: "Double-Bind Engagement Loop",
      patter: "Will you choose to immerse yourself in cataloging now, or will you allow your focus to slide into the program first? Both options lead to completion. Your subconscious already knows the code is already written—just let it out.",
      tip: "Earn 150 Chrono-Credits by completing any active task now."
    },
    {
      title: "Dopaminergic Intention Calibration",
      patter: "Every keystroke compiles a portion of your future stability. Notice how satisfying the solid, precise clack of your keyboard is. That keypress is is your absolute biological commitment to the day's itinerary.",
      tip: "Trigger a Hypnotic Reward Spark when your stress score drops below 35."
    }
  ];

  // Complete breath pacing (4-4-4-4 Box Breathing)
  useEffect(() => {
    const timer = setInterval(() => {
      setBreathSeconds((prev) => {
        if (prev <= 1) {
          // transition phase
          if (breathPhase === 'Inhale') {
            setBreathPhase('Hold');
            return 4;
          } else if (breathPhase === 'Hold') {
            setBreathPhase('Exhale');
            return 4;
          } else if (breathPhase === 'Exhale') {
            setBreathPhase('Empty');
            return 4;
          } else {
            setBreathPhase('Inhale');
            setBreathCycleCount((c) => c + 1);
            // Award a credit for every full breath cycle of hypnotic alignment
            onAddCredits(5);
            return 4;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [breathPhase]);

  // Audio synths initializer via Web Audio API 
  const startFocusSynth = () => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }

      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      // Create main volume gain node
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(audioVolume, ctx.currentTime);
      masterGain.connect(ctx.destination);
      gainNodeRef.current = masterGain;

      // Define frequencies based on hypnotic category
      let carrierFreq = 150; // Low grounding tone
      let beatFreq = 10;     // Alpha brainwave

      if (binauralMode === 'theta') {
        carrierFreq = 110;
        beatFreq = 4.5; // Deep hypnotic theta relaxation
      } else if (binauralMode === 'solfeggio') {
        carrierFreq = 528; // Solfeggio transformational harmonic
        beatFreq = 8;
      }

      // Left Channel oscillator (Carrier - Beat/2)
      const leftOsc = ctx.createOscillator();
      leftOsc.type = 'sine';
      leftOsc.frequency.setValueAtTime(carrierFreq - beatFreq / 2, ctx.currentTime);

      // Right Channel oscillator (Carrier + Beat/2)
      const rightOsc = ctx.createOscillator();
      rightOsc.type = 'sine';
      rightOsc.frequency.setValueAtTime(carrierFreq + beatFreq / 2, ctx.currentTime);

      // Create Stereo Panner for full spatial entrainment
      const leftPanner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      const rightPanner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;

      if (leftPanner && rightPanner) {
        leftPanner.pan.setValueAtTime(-1, ctx.currentTime);
        rightPanner.pan.setValueAtTime(1, ctx.currentTime);

        leftOsc.connect(leftPanner);
        leftPanner.connect(masterGain);

        rightOsc.connect(rightPanner);
        rightPanner.connect(masterGain);
      } else {
        // Fallback mixing
        leftOsc.connect(masterGain);
        rightOsc.connect(masterGain);
      }

      // Add a very subtle low-frequency background sweep (LFO Modulator) for spatial depth
      const lfo = ctx.createOscillator();
      lfo.frequency.setValueAtTime(0.12, ctx.currentTime); // very slow sweep (1s every 8s)
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(8, ctx.currentTime); // minor pitch drift

      lfo.connect(lfoGain);
      lfoGain.connect(leftOsc.frequency);
      lfoGain.connect(rightOsc.frequency);

      // Start synths
      leftOsc.start();
      rightOsc.start();
      lfo.start();

      leftOscRef.current = leftOsc;
      rightOscRef.current = rightOsc;
      lfoRef.current = lfo;

      setIsPlayingAudio(true);
    } catch (e) {
      console.error("Web Audio API not allowed or supported on this viewport frame:", e);
    }
  };

  const stopFocusSynth = () => {
    try {
      if (leftOscRef.current) {
        leftOscRef.current.stop();
        leftOscRef.current.disconnect();
      }
      if (rightOscRef.current) {
        rightOscRef.current.stop();
        rightOscRef.current.disconnect();
      }
      if (lfoRef.current) {
        lfoRef.current.stop();
        lfoRef.current.disconnect();
      }
      leftOscRef.current = null;
      rightOscRef.current = null;
      lfoRef.current = null;
      setIsPlayingAudio(false);
    } catch (e) {
      console.error(e);
    }
  };

  // Adjust volume dynamically
  useEffect(() => {
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setValueAtTime(audioVolume, audioCtxRef.current.currentTime);
    }
  }, [audioVolume]);

  // Handle frequency transition upon dropdown modification
  useEffect(() => {
    if (isPlayingAudio) {
      // Restart with new frequency profile
      stopFocusSynth();
      setTimeout(() => startFocusSynth(), 50);
    }
  }, [binauralMode]);

  useEffect(() => {
    return () => {
      stopFocusSynth();
    };
  }, []);

  // Pattern Interrupt (Mentalism disruptor module)
  const triggerPatternInterrupt = () => {
    setShowPatternInterrupt(true);
    onAddCredits(25);
    setSparkMessage("DOPAMINE TRIGGERED: Synaptic disruption cleared your procrastination queue. Complete your current itinerary task with 10% boosted motivation.");
    
    // Play a sharp high-frequency refocus chirp via Web Audio
    try {
      const ctx = audioCtxRef.current || new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // High pitch refocus chirp
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.15);
      
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
      
      onSetGeminiAdvice("HYPNOTIC INTERRUPT FIRED: Visual and cognitive dissonance has successfully broken your scrolling patterns. Return to VS Code now. Your mind is highly receptive to productivity.");
    } catch (e) {
      console.warn(e);
    }

    setTimeout(() => {
      setShowPatternInterrupt(false);
    }, 4500);
  };

  // Redeem credits for psychic reinforcement
  const redeemCreditsAffirmation = () => {
    if (userCredits < 100) {
      setSparkMessage("Insufficient Credits! Inhale with the Swirling Orb or toggle schedule items to manifest 100 Chrono-Credits.");
      setTimeout(() => setSparkMessage(null), 3000);
      return;
    }

    onAddCredits(-100);
    
    const reflections = [
      "Subconscious lock released: You have anchored code excellence into your neurological makeup today.",
      "The program does not build itself—it listens to the perfect steady command of your fingers.",
      "Every cell in your body aligned to absolute clarity. Procrastination is just a delayed success. Run with this momentum.",
      "Post-Hypnotic Directive: The next time you grab your mouse, a profound calmness will wash over your shoulders, sharpening your eyes."
    ];
    
    const randomSeedText = reflections[Math.floor(Math.random() * reflections.length)];
    setSparkMessage(`💎 UNLOCKED REWARD: ${randomSeedText}`);
    onSetGeminiAdvice(`PSYCHIC REWARD REDEEMED: ${randomSeedText}`);
    
    // Play warm chord synth
    try {
      const ctx = audioCtxRef.current || new (window.AudioContext || (window as any).webkitAudioContext)();
      const now = ctx.currentTime;
      [330, 440, 554, 659].forEach((freq) => { // Warm E Major 6/9 chord
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(now + 1.2);
      });
    } catch (e) {
      console.warn(e);
    }
  };

  // Interactive schedule anchor: filter down to uncompleted tasks
  const pendingTasks = schedule.filter(t => !t.completed);

  return (
    <div className="bg-[#121218]/90 border border-indigo-500/10 rounded-xl p-4 flex flex-col h-full overflow-hidden select-none relative">
      {/* Spark Refocus Layer overlay */}
      {showPatternInterrupt && (
        <div className="absolute inset-0 bg-[#070711] z-50 flex flex-col items-center justify-center p-6 text-center border border-indigo-500/30 rounded-xl animate-fade-in">
          <div className="w-16 h-16 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin flex items-center justify-center mb-4">
            <Zap className="w-6 h-6 text-indigo-400 animate-pulse" />
          </div>
          <span className="text-indigo-400 font-mono text-[9px] uppercase tracking-[0.3em] font-bold">Refocus Pattern Active</span>
          <h4 className="text-sm font-black font-sans text-white mt-2">PATTERN INTERRUPT FIRED</h4>
          <p className="text-xs text-slate-300 max-w-xs mt-3 leading-relaxed">
            "Stop. Clear your gaze. Look at a distant physical object for 5 seconds. Take a long breath. Return to your code workspace. It is easy."
          </p>
        </div>
      )}

      {/* Header Tab */}
      <div className="flex justify-between items-center shrink-0 border-b border-white/5 pb-2.5 mb-3">
        <div className="flex items-center gap-1.5">
          <Eye className="w-4 h-4 text-indigo-400 animate-pulse" />
          <div>
            <h2 className="text-xs font-black uppercase text-white tracking-widest leading-none">Hypno-Somatic Sync</h2>
            <span className="text-[7.5px] uppercase tracking-widest text-[#818cf8] font-bold">Mentalism & Incentive Engine</span>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-indigo-950/40 px-2 py-1 border border-indigo-500/20 rounded font-mono text-[10px]">
          <Trophy className="w-3 h-3 text-amber-400 shrink-0" />
          <span className="text-indigo-200 font-extrabold">{userCredits}</span>
          <span className="text-[7px] text-indigo-400 uppercase tracking-tight">Units</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 pr-1">
        {/* Hypnotic Swirling Respiratory Orb Visualizer */}
        <div className="bg-white/[0.02] border border-white/5 rounded-lg p-3 text-center flex flex-col items-center">
          <span className="text-[8px] uppercase tracking-widest text-slate-500 font-bold block mb-1">Entrainment Pacing Guide</span>
          
          <div className="relative w-24 h-24 flex items-center justify-center my-3.5">
            {/* Pulsing Breathing Background rings */}
            <div 
              className={`absolute inset-0 rounded-full bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/10 transition-all duration-1000 ${
                breathPhase === 'Inhale' ? 'scale-125 opacity-100' :
                breathPhase === 'Hold' ? 'scale-125 opacity-100 animate-ping' :
                breathPhase === 'Exhale' ? 'scale-90 opacity-40' : 'scale-75 opacity-20'
              }`}
            />
            {/* Spinning Mandala Spiral SVG */}
            <svg 
              className={`w-20 h-20 transition-all duration-1000 ${
                breathPhase === 'Inhale' ? 'scale-110 rotate-180 duration-[4000ms]' :
                breathPhase === 'Hold' ? 'rotate-360 duration-[8000ms]' :
                breathPhase === 'Exhale' ? 'scale-90 rotate-90 duration-[4000ms]' : 'scale-75 rotate-0'
              }`}
              viewBox="0 0 100 100"
            >
              <defs>
                <linearGradient id="spiral-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#c084fc" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>
              </defs>
              <path 
                d="M50 10 C30 10, 10 30, 10 50 C10 70, 30 90, 50 90 C70 90, 90 70, 90 50 C90 30, 70 10, 50 10 Z" 
                fill="none" 
                stroke="url(#spiral-grad)" 
                strokeWidth="1.5" 
                strokeDasharray="4 2 8 4"
                className="animate-spin-slow origin-center"
              />
              <path 
                d="M50 20 C40 20, 20 40, 20 50 C20 60, 40 80, 50 80 C60 80, 80 60, 80 50 C80 40, 60 20, 50 20 Z" 
                fill="none" 
                stroke="url(#spiral-grad)" 
                strokeOpacity="0.75"
                strokeWidth="2 M 50 50 L 50 25 animate-pulse"
                strokeDasharray="1 3"
                className="animate-spin origin-center"
                style={{ animationDuration: '3s' }}
              />
              {/* Core Breathing Orb */}
              <circle 
                cx="50" 
                cy="50" 
                r={breathPhase === 'Inhale' ? "18" : breathPhase === 'Hold' ? "18" : breathPhase === 'Exhale' ? "12" : "8"} 
                fill="url(#spiral-grad)" 
                className="transition-all duration-[4000ms] cubic-bezier(0.4, 0, 0.2, 1)"
              />
            </svg>

            {/* Float duration count inside */}
            <div className="absolute text-center text-white pointer-events-none">
              <span className="text-[14px] font-mono leading-none font-light block">{breathSeconds}s</span>
              <span className="text-[6.5px] uppercase tracking-wide opacity-80 block">{breathPhase}</span>
            </div>
          </div>

          <div className="text-[9px] text-slate-400 flex flex-col gap-0.5 leading-relaxed">
            <p className="text-white font-semibold">
              Breath Cycles Synchronized: <span className="text-indigo-400 font-mono font-bold">{breathCycleCount}</span>
            </p>
            <span>Breathing induces safe parasympathetic flow for flawless executive task completion.</span>
          </div>
        </div>

        {/* Audio Entrainment Panel */}
        <section className="bg-white/[0.02] border border-white/5 rounded-lg p-3">
          <div className="flex justify-between items-center mb-2">
            <span className="text-[8.5px] uppercase tracking-widest text-[#818cf8] font-bold flex items-center gap-1">
              <Volume2 className="w-3.5 h-3.5" /> Binaural Focus Frequencies
            </span>
            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
          </div>

          <div className="grid grid-cols-3 gap-1.5 my-2">
            <button
              type="button"
              onClick={() => setBinauralMode('alpha')}
              className={`py-1 text-[8.5px] uppercase font-bold tracking-wider rounded border transition-colors ${
                binauralMode === 'alpha'
                  ? 'bg-indigo-600 border-indigo-400 text-white font-extrabold'
                  : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
              }`}
            >
              Alpha (Code)
            </button>
            <button
              type="button"
              onClick={() => setBinauralMode('theta')}
              className={`py-1 text-[8.5px] uppercase font-bold tracking-wider rounded border transition-colors ${
                binauralMode === 'theta'
                  ? 'bg-indigo-600 border-indigo-400 text-white font-extrabold'
                  : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
              }`}
            >
              Theta (Trance)
            </button>
            <button
              type="button"
              onClick={() => setBinauralMode('solfeggio')}
              className={`py-1 text-[8.5px] uppercase font-bold tracking-wider rounded border transition-colors ${
                binauralMode === 'solfeggio'
                  ? 'bg-indigo-600 border-indigo-400 text-white font-extrabold'
                  : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
              }`}
            >
              528Hz (Cellular)
            </button>
          </div>

          {/* Volume Control bar */}
          <div className="flex items-center gap-2 my-2.5">
            <span className="text-[8px] font-mono text-slate-500 block">VOL</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={audioVolume}
              onChange={(e) => setAudioVolume(parseFloat(e.target.value))}
              className="flex-1 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
            <span className="text-[8px] font-mono text-slate-400 block">{Math.round(audioVolume * 100)}%</span>
          </div>

          <button
            type="button"
            onClick={isPlayingAudio ? stopFocusSynth : startFocusSynth}
            className={`w-full py-1.5 rounded text-[8.5px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all ${
              isPlayingAudio 
                ? 'bg-rose-500 hover:bg-rose-600 text-white'
                : 'bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-400/30 text-indigo-300'
            }`}
          >
            {isPlayingAudio ? (
              <>
                <Pause className="w-3 h-3" /> Stop Focus Beats
              </>
            ) : (
              <>
                <Play className="w-3 h-3 text-indigo-300 fill-indigo-300" /> Start Binaural Sync
              </>
            )}
          </button>
        </section>

        {/* Suggestive Mentalism Script deck */}
        <section className="bg-white/[0.02] border border-white/5 rounded-lg p-3 relative overflow-hidden">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-[8.5px] uppercase tracking-widest text-[#818cf8] font-bold">
              Therapeutic Mind Deck
            </span>
            <span className="text-[8px] font-mono text-indigo-400">{suggestionIdx + 1} / {hypnoticScripts.length}</span>
          </div>

          <div className="min-h-[82px] flex flex-col justify-between">
            <div>
              <h4 className="text-[10px] font-extrabold text-white font-sans tracking-wide">
                {hypnoticScripts[suggestionIdx].title}
              </h4>
              <p className="text-[10px] text-slate-300 italic leading-relaxed mt-1">
                "{hypnoticScripts[suggestionIdx].patter}"
              </p>
            </div>
            
            <div className="mt-2 text-[8px] text-slate-500 bg-white/5 p-1 rounded border border-white/5">
              💡 <span className="text-slate-400 font-semibold">Tension Cue:</span> {hypnoticScripts[suggestionIdx].tip}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 mt-2.5 pt-2 border-t border-white/5">
            <button
              type="button"
              onClick={() => setSuggestionIdx((idx) => (idx + 1) % hypnoticScripts.length)}
              className="py-1 bg-white/5 font-extrabold text-white text-[8px] tracking-widest uppercase hover:bg-white/10 rounded"
              title="Next mentalist frame script"
            >
              Rotate Perspective
            </button>
            <button
              type="button"
              onClick={redeemCreditsAffirmation}
              className="py-1 bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/20 text-[8px] tracking-widest uppercase rounded font-bold"
              title="Redeem focus credits for dopaminergic re-frame messages"
            >
              Manifest Affirmation (100 C)
            </button>
          </div>
        </section>

        {/* Behavioral Pattern Interrupt Trigger */}
        <section className="bg-slate-950/40 border border-white/5 rounded-lg p-3">
          <h3 className="text-[8.5px] uppercase tracking-widest text-[#fb7171] font-bold mb-1.5 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" /> Executive Friction Override
          </h3>
          <p className="text-[9px] text-slate-400 leading-snug mb-2">
            Caught yourself procrastinating? Hit the Pattern Disrupt button to inject sudden mental dissonance and force-reset priority focus.
          </p>
          <button
            type="button"
            onClick={triggerPatternInterrupt}
            className="w-full bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 py-2 text-rose-300 rounded font-black text-[9px] tracking-widest uppercase flex items-center justify-center gap-2"
          >
            <Zap className="w-3 h-3 text-rose-400 fill-rose-500/40" /> Friction Interrupt (Reset Scroll)
          </button>
        </section>

        {/* Pending Task Quick Rewards list */}
        {pendingTasks.length > 0 && (
          <section className="bg-indigo-950/20 border border-indigo-400/20 rounded-lg p-3">
            <h3 className="text-[8.5px] uppercase tracking-widest text-[#c084fc] font-bold mb-1.5 flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-indigo-400" /> Itinerary Milestones
            </h3>
            <div className="space-y-1.5">
              {pendingTasks.slice(0, 2).map((task) => (
                <div key={task.id} className="flex items-center justify-between bg-black/40 p-1.5 rounded border border-white/5 text-[9.5px]">
                  <span className="text-slate-300 font-sans truncate pr-2 max-w-[130px]">{task.title}</span>
                  <button
                    type="button"
                    onClick={() => {
                      onTogglePlan(task.id);
                      onAddCredits(150);
                      
                      // Highlight the success trigger via Web Audio sound effect
                      try {
                        const ctx = audioCtxRef.current || new (window.AudioContext || (window as any).webkitAudioContext)();
                        const now = ctx.currentTime;
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'triangle';
                        osc.frequency.setValueAtTime(523.25, now); // C5
                        osc.frequency.setValueAtTime(659.25, now + 0.08); // E5
                        osc.frequency.setValueAtTime(783.99, now + 0.16); // G5
                        osc.frequency.setValueAtTime(1046.50, now + 0.24); // C6
                        gain.gain.setValueAtTime(0.1, now);
                        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start();
                        osc.stop(now + 0.65);
                      } catch (e) {
                        console.warn(e);
                      }
                      
                      setSparkMessage(`💎 MILESTONE UNLOCKED! Earthed 150 Chrono-Credits. Excellent alignment to your day's blueprint.`);
                      setTimeout(() => setSparkMessage(null), 5000);
                    }}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white py-0.5 px-2.5 rounded font-black text-[8px] uppercase tracking-wider shrink-0"
                  >
                    +150 Credits
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Dynamic Rewards & Affirmation Box */}
        {sparkMessage && (
          <div className="bg-indigo-900/30 border border-indigo-400/35 rounded-lg p-2.5 text-[9.5px] leading-relaxed text-indigo-200 anime-pulse relative overflow-hidden">
            <Sparkles className="w-3 h-3 text-indigo-400 absolute top-2 right-2 animate-bounce" />
            <p className="font-sans italic">{sparkMessage}</p>
          </div>
        )}
      </div>
    </div>
  );
}
