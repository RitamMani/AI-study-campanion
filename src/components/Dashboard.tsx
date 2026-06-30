import React, { useState } from 'react';
import { Task, FlashcardDeck, PomodoroHistory, Note } from '../types';
import { Sparkles, Calendar, Clock, BookOpen, AlertCircle, Play, ChevronRight, MessageSquare, BookOpenCheck, CheckCircle2, Award, Flame } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface DashboardProps {
  tasks: Task[];
  decks: FlashcardDeck[];
  pomodoroHistory: PomodoroHistory[];
  notes: Note[];
  onNavigateToTab: (tab: 'tasks' | 'pomodoro' | 'flashcards' | 'notes') => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  loadingAI: boolean;
  aiInsights: any;
  onTriggerAIAnalysis: (query?: string) => void;
}

export default function Dashboard({
  tasks,
  decks,
  pomodoroHistory,
  notes,
  onNavigateToTab,
  onUpdateTask,
  loadingAI,
  aiInsights,
  onTriggerAIAnalysis
}: DashboardProps) {
  const [chatInput, setChatInput] = useState('');
  const [conversations, setConversations] = useState<{ role: 'user' | 'coach'; text: string }[]>([
    {
      role: 'coach',
      text: "Hi there! I'm your proactive AI Study Coach. I can analyze your study deadlines, recommend optimal tasks, generate flashcard study decks, or build a personalized study schedule for you. What are you studying today?",
    }
  ]);

  // Handle Coach Conversation Prompt
  const handleAskCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || loadingAI) return;

    const userPrompt = chatInput.trim();
    setConversations((prev) => [...prev, { role: 'user', text: userPrompt }]);
    setChatInput('');

    // Trigger AI recommendations with this prompt
    onTriggerAIAnalysis(userPrompt);
  };

  // Sync AI advice back into conversation when aiInsights changes
  React.useEffect(() => {
    if (aiInsights && aiInsights.actionPlan && aiInsights.actionPlan.length > 0) {
      // Build a friendly text response based on aiInsights
      let coachResponse = "I have audited your deadlines and formulated this custom plan:\n\n";
      
      if (aiInsights.deadlineAlerts && aiInsights.deadlineAlerts.length > 0) {
        coachResponse += "⚠️ **DEADLINE ALERTS:**\n";
        aiInsights.deadlineAlerts.forEach((alert: string) => {
          coachResponse += `• ${alert}\n`;
        });
        coachResponse += "\n";
      }

      coachResponse += "📅 **RECOMMENDED STUDY ORDER:**\n";
      aiInsights.actionPlan.forEach((step: string, idx: number) => {
        coachResponse += `${idx + 1}. ${step}\n`;
      });
      coachResponse += "\n";

      if (aiInsights.studyTips && aiInsights.studyTips.length > 0) {
        coachResponse += "🧠 **STRATEGIC STUDY TIPS:**\n";
        aiInsights.studyTips.slice(0, 2).forEach((tip: string) => {
          coachResponse += `• ${tip}\n`;
        });
      }

      setConversations((prev) => [...prev, { role: 'coach', text: coachResponse }]);
    }
  }, [aiInsights]);

  // Calculations for stats
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const taskProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const totalPomodoroMinutes = pomodoroHistory
    .filter((h) => h.type === 'work')
    .reduce((sum, h) => sum + h.duration, 0);

  const totalCardsReviewed = decks.reduce(
    (sum, d) => sum + d.cards.reduce((cSum, c) => cSum + c.reviewedCount, 0),
    0
  );

  const totalCardsMastered = decks.reduce(
    (sum, d) => sum + d.cards.filter((c) => c.status === 'mastered').length,
    0
  );

  // Filter urgent tasks: incomplete, with deadlines approaching (e.g., sorted closest)
  const urgentTasks = tasks
    .filter((t) => t.status !== 'completed')
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
    .slice(0, 3);

  const getPriorityBorder = (p: 'low' | 'medium' | 'high') => {
    switch (p) {
      case 'high': return 'border-l-4 border-l-rose-500';
      case 'medium': return 'border-l-4 border-l-amber-500';
      case 'low': return 'border-l-4 border-l-sky-500';
    }
  };

  return (
    <div className="space-y-8" id="dashboard-container">
      {/* Welcome Banner */}
      <div className="bg-linear-to-r from-indigo-900 via-indigo-950 to-slate-950 text-white rounded-3xl p-6 md:p-8 relative overflow-hidden shadow-xs border border-slate-800">
        {/* Background blobs */}
        <div className="absolute top-0 right-0 w-44 h-44 bg-indigo-500 rounded-full blur-3xl opacity-20 -mr-6 -mt-6"></div>
        <div className="absolute bottom-0 left-0 w-36 h-36 bg-teal-500 rounded-full blur-2xl opacity-15 -ml-6 -mb-6"></div>

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-1.5 text-indigo-400 font-mono text-xs uppercase tracking-wider">
              <Sparkles size={14} className="animate-spin" style={{ animationDuration: '4s' }} />
              <span>Smart Study Space</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Proactive Productivity Companion</h1>
            <p className="text-slate-300 text-xs md:text-sm max-w-xl leading-relaxed">
              Plan, prioritize, and complete your tasks before deadlines slip. Use our customized Pomodoro tracker, interactive flashcards, auto-summarized study guides, and dynamic AI prioritization feedback.
            </p>
          </div>
          <div className="flex justify-end pr-2 hidden md:flex">
            <div className="bg-slate-800/40 p-4 border border-slate-700/50 rounded-2xl flex items-center gap-3 max-w-xs">
              <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl">
                <Flame size={24} className="animate-pulse" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Focus Streak</span>
                <p className="font-mono text-sm font-extrabold text-indigo-200">
                  {pomodoroHistory.filter(h => h.type === 'work').length} Focus cycles today
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4" id="stats-bento-grid">
        {/* Metric Card 1 */}
        <div
          onClick={() => onNavigateToTab('tasks')}
          className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs cursor-pointer hover:border-slate-200 transition-all space-y-3 flex flex-col justify-between"
        >
          <div className="flex justify-between items-center">
            <span className="text-xs font-mono uppercase text-slate-400 tracking-wider">Task Completion</span>
            <span className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><CheckCircle2 size={16} /></span>
          </div>
          <div>
            <h3 className="font-mono text-2xl font-bold text-slate-800">{completedTasks}/{totalTasks}</h3>
            <p className="text-xs text-slate-400 mt-0.5">Study tasks completed</p>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div className="bg-emerald-500 h-full rounded-full transition-all duration-300" style={{ width: `${taskProgress}%` }} />
          </div>
        </div>

        {/* Metric Card 2 */}
        <div
          onClick={() => onNavigateToTab('pomodoro')}
          className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs cursor-pointer hover:border-slate-200 transition-all space-y-3 flex flex-col justify-between"
        >
          <div className="flex justify-between items-center">
            <span className="text-xs font-mono uppercase text-slate-400 tracking-wider">Focus Duration</span>
            <span className="p-2 bg-rose-50 text-rose-600 rounded-xl"><Clock size={16} /></span>
          </div>
          <div>
            <h3 className="font-mono text-2xl font-bold text-slate-800">{totalPomodoroMinutes}m</h3>
            <p className="text-xs text-slate-400 mt-0.5">Total pomodoro focused</p>
          </div>
          <div className="text-[10px] text-slate-400 font-medium">
            Keep study intervals productive
          </div>
        </div>

        {/* Metric Card 3 */}
        <div
          onClick={() => onNavigateToTab('flashcards')}
          className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs cursor-pointer hover:border-slate-200 transition-all space-y-3 flex flex-col justify-between"
        >
          <div className="flex justify-between items-center">
            <span className="text-xs font-mono uppercase text-slate-400 tracking-wider">Active Recall</span>
            <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl"><BookOpenCheck size={16} /></span>
          </div>
          <div>
            <h3 className="font-mono text-2xl font-bold text-slate-800">{totalCardsMastered}/{totalCardsReviewed}</h3>
            <p className="text-xs text-slate-400 mt-0.5">Cards mastered vs reviewed</p>
          </div>
          <div className="text-[10px] text-indigo-600 font-semibold flex items-center gap-0.5">
            <Award size={10} /> Active recall lock-in
          </div>
        </div>

        {/* Metric Card 4 */}
        <div
          onClick={() => onNavigateToTab('notes')}
          className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs cursor-pointer hover:border-slate-200 transition-all space-y-3 flex flex-col justify-between"
        >
          <div className="flex justify-between items-center">
            <span className="text-xs font-mono uppercase text-slate-400 tracking-wider">Notebooks</span>
            <span className="p-2 bg-amber-50 text-amber-600 rounded-xl"><BookOpen size={16} /></span>
          </div>
          <div>
            <h3 className="font-mono text-2xl font-bold text-slate-800">{notes.length}</h3>
            <p className="text-xs text-slate-400 mt-0.5">Saved study guides & notes</p>
          </div>
          <div className="text-[10px] text-slate-400 font-medium">
            Organized study material
          </div>
        </div>
      </div>

      {/* Main Core Section */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Left: AI Study Coach Advice Box (3 cols) */}
        <div className="lg:col-span-3 bg-slate-900 text-white p-6 rounded-3xl border border-slate-850 shadow-md flex flex-col justify-between h-[450px]" id="dashboard-coach-column">
          <div className="flex-1 flex flex-col min-h-0 space-y-4">
            <div className="flex items-center gap-1.5 text-indigo-400 font-mono text-xs uppercase tracking-wider border-b border-slate-800 pb-3">
              <MessageSquare size={14} />
              <span>AI Study Coach Chat</span>
            </div>

            {/* Conversation log scrollable */}
            <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 font-sans text-xs leading-relaxed" id="coach-chat-scroll">
              <AnimatePresence initial={false}>
                {conversations.map((msg, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`p-3.5 rounded-2xl ${
                      msg.role === 'coach'
                        ? 'bg-slate-800/50 border border-slate-800 text-slate-200'
                        : 'bg-indigo-600 border border-indigo-500 text-white self-end ml-12'
                    }`}
                  >
                    <div className="font-bold text-[10px] uppercase font-mono tracking-widest text-indigo-400 mb-1">
                      {msg.role === 'coach' ? 'AI Coach' : 'You'}
                    </div>
                    {/* Preserve line breaks for formatted recommendations */}
                    <p className="whitespace-pre-line">{msg.text}</p>
                  </motion.div>
                ))}
              </AnimatePresence>

              {loadingAI && (
                <div className="flex items-center gap-2 text-slate-400 italic p-2 bg-slate-800/20 rounded-xl">
                  <div className="w-4 h-4 border-2 border-slate-600 border-t-indigo-400 rounded-full animate-spin"></div>
                  <span>Coach is analyzing workload & planning study sessions...</span>
                </div>
              )}
            </div>
          </div>

          {/* Quick inputs */}
          <form onSubmit={handleAskCoach} className="mt-4 flex gap-2 pt-3 border-t border-slate-800">
            <input
              type="text"
              placeholder="Ask for a schedule planner, deadline review, or exam tips..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              disabled={loadingAI}
              className="flex-1 px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-xs placeholder:text-slate-500 focus:outline-hidden focus:border-indigo-500 text-white"
            />
            <button
              type="submit"
              disabled={loadingAI || !chatInput.trim()}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-1 shrink-0 cursor-pointer shadow-sm disabled:opacity-40"
            >
              Ask Coach
            </button>
          </form>
        </div>

        {/* Right: Urgent Deadline Tasks (2 cols) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-100 shadow-xs flex flex-col justify-between h-[450px]" id="dashboard-deadlines-column">
          <div className="flex-1 flex flex-col min-h-0 space-y-4">
            <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
              <div>
                <span className="text-[10px] font-mono text-rose-500 uppercase font-extrabold tracking-widest flex items-center gap-1">
                  <AlertCircle size={10} className="animate-pulse" /> Urgent Deadline Track
                </span>
                <h3 className="font-bold text-slate-800 text-sm mt-0.5">High-Risk Study Deadlines</h3>
              </div>
              <button
                onClick={() => onNavigateToTab('tasks')}
                className="text-[11px] text-indigo-600 font-bold hover:underline flex items-center"
              >
                Plan <ChevronRight size={12} />
              </button>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
              {urgentTasks.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-12">
                  <CheckCircle2 size={32} className="text-slate-300 mb-2" />
                  <p className="text-xs">No pending deadlines found!</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">All tasks are successfully cleared.</p>
                </div>
              ) : (
                urgentTasks.map((task) => {
                  // calculate days left
                  const now = new Date();
                  const deadlineDate = new Date(task.deadline);
                  const diffTime = deadlineDate.getTime() - now.getTime();
                  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                  
                  let dayText = '';
                  let dayColor = '';
                  if (diffDays < 0) {
                    dayText = `Overdue by ${Math.abs(diffDays)}d`;
                    dayColor = 'text-rose-600 font-bold';
                  } else if (diffDays === 0) {
                    dayText = 'Due Today';
                    dayColor = 'text-orange-500 font-extrabold animate-pulse';
                  } else if (diffDays === 1) {
                    dayText = 'Due Tomorrow';
                    dayColor = 'text-amber-600 font-semibold';
                  } else {
                    dayText = `Due in ${diffDays}d`;
                    dayColor = 'text-slate-500';
                  }

                  return (
                    <div
                      key={task.id}
                      className={`p-3.5 bg-slate-50/50 border border-slate-100 rounded-xl flex items-start gap-3 justify-between ${getPriorityBorder(task.priority)}`}
                    >
                      <div className="min-w-0 pr-2 space-y-1">
                        <h4 className="font-bold text-xs text-slate-800 truncate leading-snug">{task.title}</h4>
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] ${dayColor}`}>{dayText}</span>
                          {task.tags && task.tags.length > 0 && (
                            <span className="bg-slate-100 text-slate-500 text-[9px] font-mono px-1 rounded-sm">
                              #{task.tags[0]}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={() => onUpdateTask(task.id, { status: 'completed', completedAt: new Date().toISOString() })}
                        className="px-2.5 py-1 bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 text-slate-600 hover:text-emerald-700 text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
                        title="Mark Completed"
                      >
                        Complete
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-[10px] text-slate-400 italic text-center font-medium">
            Proactive planning keeps deadlines away.
          </div>
        </div>
      </div>
    </div>
  );
}
