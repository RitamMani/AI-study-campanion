import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Flame, Zap, Award, BookOpen, Clock, Settings } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PomodoroSettings, PomodoroHistory } from '../types';

interface PomodoroTimerProps {
  onSessionComplete: (type: 'work' | 'short_break' | 'long_break', duration: number) => void;
  history: PomodoroHistory[];
}

export default function PomodoroTimer({ onSessionComplete, history }: PomodoroTimerProps) {
  const [settings, setSettings] = useState<PomodoroSettings>({
    workDuration: 25,
    shortBreakDuration: 5,
    longBreakDuration: 15,
    longBreakInterval: 4,
  });

  const [mode, setMode] = useState<'work' | 'short_break' | 'long_break'>('work');
  const [timeLeft, setTimeLeft] = useState(settings.workDuration * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [totalWorkDone, setTotalWorkDone] = useState(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize total work done
  useEffect(() => {
    const workSessions = history.filter(h => h.type === 'work');
    setTotalWorkDone(workSessions.length);
  }, [history]);

  // Adjust time left when settings or modes change
  useEffect(() => {
    if (!isRunning) {
      if (mode === 'work') {
        setTimeLeft(settings.workDuration * 60);
      } else if (mode === 'short_break') {
        setTimeLeft(settings.shortBreakDuration * 60);
      } else {
        setTimeLeft(settings.longBreakDuration * 60);
      }
    }
  }, [settings, mode, isRunning]);

  // Sound generator using Web Audio API
  const triggerBeep = (freq = 880, duration = 0.15, type: OscillatorType = 'sine') => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = type;
      osc.frequency.value = freq;
      
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.4, ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + duration + 0.05);
    } catch (e) {
      console.warn('Audio feedback failed to play', e);
    }
  };

  const playSuccessSound = () => {
    triggerBeep(523.25, 0.1, 'triangle'); // C5
    setTimeout(() => triggerBeep(659.25, 0.1, 'triangle'), 120); // E5
    setTimeout(() => triggerBeep(783.99, 0.25, 'triangle'), 240); // G5
  };

  // Timer loop
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            setIsRunning(false);
            handleCycleCompletion();
            return 0;
          }
          // Tick sound slightly every second or just let it count down
          if (prev % 60 === 0) {
            // subtle audio indicator for minutes passing
            triggerBeep(440, 0.05);
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, mode, timeLeft]);

  const handleCycleCompletion = () => {
    playSuccessSound();
    
    let duration = 0;
    if (mode === 'work') {
      duration = settings.workDuration;
      onSessionComplete('work', duration);
      
      // Determine next mode
      const workHistory = history.filter(h => h.type === 'work').length + 1;
      if (workHistory % settings.longBreakInterval === 0) {
        setMode('long_break');
      } else {
        setMode('short_break');
      }
    } else if (mode === 'short_break') {
      duration = settings.shortBreakDuration;
      onSessionComplete('short_break', duration);
      setMode('work');
    } else {
      duration = settings.longBreakDuration;
      onSessionComplete('long_break', duration);
      setMode('work');
    }
  };

  const toggleTimer = () => {
    triggerBeep(isRunning ? 600 : 800, 0.08);
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    triggerBeep(350, 0.12);
    setIsRunning(false);
    if (mode === 'work') {
      setTimeLeft(settings.workDuration * 60);
    } else if (mode === 'short_break') {
      setTimeLeft(settings.shortBreakDuration * 60);
    } else {
      setTimeLeft(settings.longBreakDuration * 60);
    }
  };

  // Helper formats
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getModeColor = () => {
    switch (mode) {
      case 'work': return 'from-emerald-500 to-teal-600';
      case 'short_break': return 'from-amber-500 to-orange-500';
      case 'long_break': return 'from-indigo-500 to-sky-600';
    }
  };

  const getModeLabel = () => {
    switch (mode) {
      case 'work': return 'Focus Session';
      case 'short_break': return 'Short Break';
      case 'long_break': return 'Long Break';
    }
  };

  const maxSeconds = (mode === 'work' ? settings.workDuration : mode === 'short_break' ? settings.shortBreakDuration : settings.longBreakDuration) * 60;
  const progressPercent = ((maxSeconds - timeLeft) / maxSeconds) * 100;

  // Streak counter based on work done today
  const dailyWorkTarget = 4;
  const targetPercent = Math.min((totalWorkDone / dailyWorkTarget) * 100, 100);

  return (
    <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xs border border-slate-100 flex flex-col items-center justify-between h-full min-h-[500px]" id="pomodoro-timer-card">
      <div className="w-full flex justify-between items-center mb-6">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-slate-400">Time Management</span>
          <h2 className="text-xl font-bold tracking-tight text-slate-800">Pomodoro Studio</h2>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2 rounded-xl border border-slate-100 text-slate-500 hover:bg-slate-50 transition-colors"
            title={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            id="pomodoro-sound-toggle"
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`p-2 rounded-xl border transition-all ${showSettings ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'border-slate-100 text-slate-500 hover:bg-slate-50'}`}
            title="Pomodoro settings"
            id="pomodoro-settings-toggle"
          >
            <Settings size={18} />
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {showSettings ? (
          <motion.div
            key="settings"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="w-full space-y-4 py-4"
          >
            <h3 className="font-semibold text-sm text-slate-700">Custom Intervals (Minutes)</h3>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Focus</label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={settings.workDuration}
                  onChange={(e) => setSettings({ ...settings, workDuration: Math.max(1, parseInt(e.target.value) || 1) })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-center font-mono text-sm focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Short Break</label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={settings.shortBreakDuration}
                  onChange={(e) => setSettings({ ...settings, shortBreakDuration: Math.max(1, parseInt(e.target.value) || 1) })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-center font-mono text-sm focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Long Break</label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={settings.longBreakDuration}
                  onChange={(e) => setSettings({ ...settings, longBreakDuration: Math.max(1, parseInt(e.target.value) || 1) })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-center font-mono text-sm focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="pt-2">
              <label className="block text-xs text-slate-500 mb-1">Long Break Frequency (Work Sessions)</label>
              <select
                value={settings.longBreakInterval}
                onChange={(e) => setSettings({ ...settings, longBreakInterval: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
              >
                <option value={2}>Every 2 work sessions</option>
                <option value={3}>Every 3 work sessions</option>
                <option value={4}>Every 4 work sessions</option>
                <option value={5}>Every 5 work sessions</option>
              </select>
            </div>

            <div className="pt-4 flex justify-end">
              <button
                onClick={() => setShowSettings(false)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs"
              >
                Save Settings
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="timer"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex flex-col items-center py-4 w-full"
          >
            {/* Circular Progress Countdown */}
            <div className="relative w-64 h-64 flex items-center justify-center">
              {/* SVG Background Track */}
              <svg className="absolute w-full h-full transform -rotate-90">
                <circle
                  cx="128"
                  cy="128"
                  r="112"
                  className="stroke-slate-100"
                  strokeWidth="8"
                  fill="transparent"
                />
                <circle
                  cx="128"
                  cy="128"
                  r="112"
                  className="transition-all duration-300 stroke-indigo-600"
                  strokeDasharray={`${2 * Math.PI * 112}`}
                  strokeDashoffset={`${2 * Math.PI * 112 * (1 - progressPercent / 100)}`}
                  strokeWidth="8"
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>

              {/* Inner Countdown Information */}
              <div className="text-center z-10">
                <div className={`text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full text-white bg-linear-to-r ${getModeColor()} inline-block mb-2 shadow-xs transition-colors`}>
                  {getModeLabel()}
                </div>
                <div className="text-5xl font-mono font-bold text-slate-800 tracking-tight" id="pomodoro-time-display">
                  {formatTime(timeLeft)}
                </div>
                <div className="text-xs text-slate-400 mt-1 font-medium">
                  {isRunning ? 'Flowing...' : 'Paused'}
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-4 mt-8">
              <button
                onClick={resetTimer}
                className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full transition-colors"
                title="Reset session"
                id="pomodoro-reset-btn"
              >
                <RotateCcw size={18} />
              </button>

              <button
                onClick={toggleTimer}
                className={`p-5 text-white rounded-full transition-all duration-300 transform hover:scale-105 shadow-md ${
                  isRunning 
                    ? 'bg-slate-800 hover:bg-slate-900 shadow-slate-200' 
                    : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
                }`}
                id="pomodoro-toggle-btn"
              >
                {isRunning ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="translate-x-0.5" />}
              </button>

              <div className="w-11"></div> {/* Spacer for symmetry */}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Daily Progress Target tracker */}
      <div className="w-full mt-6 pt-4 border-t border-slate-100">
        <div className="flex justify-between items-center text-xs text-slate-500 mb-2">
          <div className="flex items-center gap-1.5 font-medium text-slate-700">
            <Flame size={14} className="text-orange-500" />
            <span>Daily target progress</span>
          </div>
          <span className="font-mono">{totalWorkDone}/{dailyWorkTarget} sessions</span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
          <div
            className="bg-linear-to-r from-orange-500 to-amber-400 h-full transition-all duration-500 rounded-full"
            style={{ width: `${targetPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
