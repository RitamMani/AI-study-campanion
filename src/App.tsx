import React, { useState, useEffect } from 'react';
import { Task, FlashcardDeck, Note, PomodoroHistory, Flashcard } from './types';
import Dashboard from './components/Dashboard';
import TaskManager from './components/TaskManager';
import PomodoroTimer from './components/PomodoroTimer';
import FlashcardDeckView from './components/FlashcardDeckView';
import NotepadView from './components/NotepadView';
import { LayoutDashboard, CheckSquare, Clock, BookOpen, FileText, Sparkles, Heart, Bell, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Pre-populate high-quality initial study mock data for pristine initial load
const INITIAL_TASKS: Task[] = [
  {
    id: 'task-1',
    title: 'Revise JS Closures and Event Loops',
    description: 'Prepare active recall notes on closure scopes, microtask queues, and callback processing for the upcoming frontend engineering quiz.',
    deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Tomorrow
    priority: 'high',
    status: 'todo',
    tags: ['javascript', 'interview-prep'],
    estimatedMinutes: 45
  },
  {
    id: 'task-2',
    title: 'Draft Cellular Osmosis Laboratory Outline',
    description: 'Document laboratory hypotheses, apparatus constraints, and expected diffusion gradients across semi-permeable cell membranes.',
    deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 3 days
    priority: 'medium',
    status: 'in_progress',
    tags: ['biology', 'lab-report'],
    estimatedMinutes: 90
  },
  {
    id: 'task-3',
    title: 'Review Organic Chemistry Nomenclature',
    description: 'Practice drawing functional chains, alkane rules, and ester naming conversions.',
    deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 5 days
    priority: 'low',
    status: 'todo',
    tags: ['chemistry', 'exam-prep'],
    estimatedMinutes: 60
  }
];

const INITIAL_DECKS: FlashcardDeck[] = [
  {
    id: 'deck-1',
    title: 'JavaScript Promises 101',
    description: 'Master core asynchronous concepts, microtasks, and error bubbling chains.',
    cards: [
      {
        id: 'card-1-1',
        front: 'What is a Promise in JavaScript?',
        back: 'An object representing the eventual completion (or failure) of an asynchronous operation and its resulting value.',
        reviewedCount: 3,
        correctCount: 2,
        status: 'learning'
      },
      {
        id: 'card-1-2',
        front: 'What is the key difference between Microtasks and Macrotasks?',
        back: 'Microtasks (Promises, MutationObservers) run immediately at the end of the current task. Macrotasks (setTimeout, setInterval, I/O) run on subsequent event loop ticks.',
        reviewedCount: 4,
        correctCount: 4,
        status: 'mastered'
      },
      {
        id: 'card-1-3',
        front: 'What does Promise.all() do?',
        back: 'Fulfills when all of the input promises fulfill, or rejects immediately if any input promise rejects.',
        reviewedCount: 0,
        correctCount: 0,
        status: 'new'
      }
    ]
  }
];

const INITIAL_NOTES: Note[] = [
  {
    id: 'note-1',
    title: 'Biology Exam Cram: Osmosis Guide',
    content: `Osmosis is the net movement of water molecules across a partially permeable membrane from a region of higher water potential to a region of lower water potential.\n\nKey Concepts:\n- Hypertonic Solution: Higher solute concentration outside the cell. Water exits, causing crenation or plasmolysis.\n- Hypotonic Solution: Lower solute concentration outside. Water enters, leading to lysis or turgidity.\n- Isotonic Solution: Solute balances are equal. Dynamic equilibrium exists.\n\nActive Recall Goals:\n1. Draw diffusion pathways.\n2. Summarize turgor pressure mechanics.`,
    summary: 'Osmosis is the movement of water across a semi-permeable membrane. Solutions can be hypertonic (causing shrinkage), hypotonic (causing swelling), or isotonic (balanced).',
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString()
  }
];

export default function App() {
  // Sync state loaded directly from Local Storage
  const [tasks, setTasks] = useState<Task[]>(() => {
    const stored = localStorage.getItem('ai_productivity_tasks');
    return stored ? JSON.parse(stored) : INITIAL_TASKS;
  });

  const [decks, setDecks] = useState<FlashcardDeck[]>(() => {
    const stored = localStorage.getItem('ai_productivity_decks');
    return stored ? JSON.parse(stored) : INITIAL_DECKS;
  });

  const [notes, setNotes] = useState<Note[]>(() => {
    const stored = localStorage.getItem('ai_productivity_notes');
    return stored ? JSON.parse(stored) : INITIAL_NOTES;
  });

  const [pomodoroHistory, setPomodoroHistory] = useState<PomodoroHistory[]>(() => {
    const stored = localStorage.getItem('ai_productivity_pomodoro_history');
    return stored ? JSON.parse(stored) : [];
  });

  // UI state
  const [activeTab, setActiveTab] = useState<'dashboard' | 'tasks' | 'pomodoro' | 'flashcards' | 'notes'>('dashboard');
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // AI state
  const [aiInsights, setAiInsights] = useState<any>(null);
  const [loadingAI, setLoadingAI] = useState(false);

  // Local storage auto-sync
  useEffect(() => {
    localStorage.setItem('ai_productivity_tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('ai_productivity_decks', JSON.stringify(decks));
  }, [decks]);

  useEffect(() => {
    localStorage.setItem('ai_productivity_notes', JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    localStorage.setItem('ai_productivity_pomodoro_history', JSON.stringify(pomodoroHistory));
  }, [pomodoroHistory]);

  // Trigger toast helper
  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // AI Priorities and Deadlines audit trigger
  const handleTriggerAIAnalysis = async (customQuery?: string) => {
    setLoadingAI(true);
    try {
      const response = await fetch('/api/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasks,
          query: customQuery,
          timeInfo: new Date().toISOString()
        }),
      });

      const data = await response.json();
      if (data.success) {
        setAiInsights(data);
        if (customQuery) {
          showToast('Proactive Coach tips updated!', 'success');
        } else {
          showToast('Deadlines and priorities audited by AI!', 'success');
        }
      } else {
        showToast(data.error || 'Failed to connect to AI Coach.', 'error');
      }
    } catch (err: any) {
      console.error(err);
      showToast('Connection failed. Please check Gemini API configuration.', 'error');
    } finally {
      setLoadingAI(false);
    }
  };

  // Apply suggested priorities directly into task list state
  const handleApplyAIPriorities = (suggestions: { taskId: string; suggestedPriority: 'low' | 'medium' | 'high'; reason: string }[]) => {
    let appliedCount = 0;
    const updatedTasks = tasks.map((t) => {
      const suggestion = suggestions.find((s) => s.taskId === t.id);
      if (suggestion && t.priority !== suggestion.suggestedPriority) {
        appliedCount++;
        return { ...t, priority: suggestion.suggestedPriority };
      }
      return t;
    });

    setTasks(updatedTasks);
    if (appliedCount > 0) {
      showToast(`Successfully applied AI priority adjustments to ${appliedCount} tasks!`, 'success');
    } else {
      showToast('All tasks already optimized to AI priority guidelines.', 'info');
    }
  };

  // Task handlers
  const handleAddTask = (taskData: Omit<Task, 'id'>) => {
    const newTask: Task = {
      ...taskData,
      id: `task-${Date.now()}`
    };
    setTasks((prev) => [newTask, ...prev]);
    showToast('Task added successfully!');
  };

  const handleUpdateTask = (id: string, updates: Partial<Task>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
    if (updates.status === 'completed') {
      showToast('Great job completing that task!', 'success');
    }
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    showToast('Task deleted.');
  };

  // Flashcards handlers
  const handleAddDeck = (deckData: Omit<FlashcardDeck, 'id'>) => {
    const newDeck: FlashcardDeck = {
      ...deckData,
      id: `deck-${Date.now()}`
    };
    setDecks((prev) => [newDeck, ...prev]);
    showToast('New study deck loaded!');
  };

  const handleDeleteDeck = (id: string) => {
    setDecks((prev) => prev.filter((d) => d.id !== id));
    showToast('Flashcard deck deleted.');
  };

  const handleUpdateDeckCards = (deckId: string, cards: Flashcard[]) => {
    setDecks((prev) => prev.map((d) => (d.id === deckId ? { ...d, cards } : d)));
  };

  // Note handlers
  const handleAddNote = (noteData: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newNote: Note = {
      ...noteData,
      id: `note-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setNotes((prev) => [newNote, ...prev]);
    showToast('Study note created successfully!');
  };

  const handleUpdateNote = (id: string, updates: Partial<Note>) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, ...updates, updatedAt: new Date().toISOString() } : n))
    );
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    showToast('Study note deleted.');
  };

  // Pomodoro timer session completion logger
  const handlePomodoroSessionComplete = (type: 'work' | 'short_break' | 'long_break', duration: number) => {
    const newHistory: PomodoroHistory = {
      id: `history-${Date.now()}`,
      type,
      duration,
      timestamp: new Date().toISOString()
    };
    setPomodoroHistory((prev) => [newHistory, ...prev]);
    
    if (type === 'work') {
      showToast('Focus session completed! Logged in history.', 'success');
    } else {
      showToast('Break complete! Let\'s lock back into learning.', 'info');
    }
  };

  // Tab navigation handler
  const handleNavigateToTab = (tab: 'dashboard' | 'tasks' | 'pomodoro' | 'flashcards' | 'notes') => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const sidebarTabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tasks', label: 'Task Planner', icon: CheckSquare },
    { id: 'pomodoro', label: 'Pomodoro Studio', icon: Clock },
    { id: 'flashcards', label: 'Study Deck', icon: BookOpen },
    { id: 'notes', label: 'Productivity Notes', icon: FileText },
  ] as const;

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-700 antialiased overflow-hidden" id="app-root-container">
      
      {/* Toast Notification */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -20, x: '-50%' }}
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl shadow-lg border text-xs font-semibold flex items-center gap-2 ${
              notification.type === 'success'
                ? 'bg-emerald-600 border-emerald-500 text-white'
                : notification.type === 'info'
                ? 'bg-slate-900 border-slate-800 text-slate-100'
                : 'bg-rose-600 border-rose-500 text-white'
            }`}
            id="toast-notification"
          >
            <Bell size={14} className="animate-bounce" />
            <span>{notification.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DESKTOP SIDEBAR RAIL */}
      <aside className="hidden lg:flex flex-col w-64 bg-slate-900 border-r border-slate-850 h-full justify-between p-6 shrink-0 text-white select-none" id="sidebar-navigation">
        <div className="space-y-8">
          {/* Logo Brand Title */}
          <div className="flex items-center gap-2 px-2">
            <span className="p-2 bg-indigo-600 rounded-xl flex items-center justify-center">
              <Sparkles size={18} className="text-white animate-pulse" />
            </span>
            <div>
              <h2 className="font-bold tracking-tight text-slate-100 leading-none text-sm">Productivity</h2>
              <span className="text-[10px] text-indigo-400 font-mono tracking-wider">AI STUDY COMPANION</span>
            </div>
          </div>

          {/* Navigation Links list */}
          <nav className="space-y-1.5">
            {sidebarTabs.map((tab) => {
              const TabIcon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-semibold tracking-wide transition-all ${
                    activeTab === tab.id
                      ? 'bg-indigo-600 text-white shadow-xs font-bold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                  id={`sidebar-tab-${tab.id}`}
                >
                  <TabIcon size={16} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Support Tag */}
        <div className="pt-4 border-t border-slate-800/60 flex items-center gap-2 px-2">
          <Heart size={12} className="text-rose-500 animate-pulse" />
          <span className="text-[9px] font-mono text-slate-500">Designed with Gemini AI</span>
        </div>
      </aside>

      {/* MOBILE HEADER BAR */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-slate-900 text-white border-b border-slate-800 flex items-center justify-between px-5 z-40" id="mobile-header">
        <div className="flex items-center gap-2">
          <span className="p-1.5 bg-indigo-600 rounded-lg">
            <Sparkles size={14} />
          </span>
          <span className="text-xs font-bold tracking-tight">AI Productivity</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* MOBILE NAVIGATION DRAWER */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="lg:hidden fixed inset-x-0 top-16 bg-slate-900 text-white border-b border-slate-800 p-5 z-30 flex flex-col gap-2 shadow-xl"
            id="mobile-navigation-menu"
          >
            {sidebarTabs.map((tab) => {
              const TabIcon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleNavigateToTab(tab.id)}
                  className={`flex items-center gap-3 p-3 rounded-xl text-xs font-semibold ${
                    activeTab === tab.id ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                  }`}
                >
                  <TabIcon size={15} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* MAIN VIEW CONTROLLER */}
      <main className="flex-1 flex flex-col h-full overflow-hidden pt-16 lg:pt-0" id="main-content-window">
        <div className="flex-1 overflow-y-auto p-6 md:p-8 max-w-7xl w-full mx-auto" id="scrollable-content-area">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.18 }}
              className="h-full"
            >
              {activeTab === 'dashboard' && (
                <Dashboard
                  tasks={tasks}
                  decks={decks}
                  pomodoroHistory={pomodoroHistory}
                  notes={notes}
                  onNavigateToTab={handleNavigateToTab}
                  onUpdateTask={handleUpdateTask}
                  loadingAI={loadingAI}
                  aiInsights={aiInsights}
                  onTriggerAIAnalysis={handleTriggerAIAnalysis}
                />
              )}

              {activeTab === 'tasks' && (
                <TaskManager
                  tasks={tasks}
                  onAddTask={handleAddTask}
                  onUpdateTask={handleUpdateTask}
                  onDeleteTask={handleDeleteTask}
                  onApplyAIPriorities={handleApplyAIPriorities}
                  aiInsights={aiInsights}
                  loadingAI={loadingAI}
                  onTriggerAIAnalysis={handleTriggerAIAnalysis}
                />
              )}

              {activeTab === 'pomodoro' && (
                <div className="max-w-xl mx-auto h-full" id="pomodoro-timer-centered-container">
                  <PomodoroTimer
                    onSessionComplete={handlePomodoroSessionComplete}
                    history={pomodoroHistory}
                  />
                </div>
              )}

              {activeTab === 'flashcards' && (
                <FlashcardDeckView
                  decks={decks}
                  onAddDeck={handleAddDeck}
                  onDeleteDeck={handleDeleteDeck}
                  onUpdateDeckCards={handleUpdateDeckCards}
                />
              )}

              {activeTab === 'notes' && (
                <NotepadView
                  notes={notes}
                  onAddNote={handleAddNote}
                  onUpdateNote={handleUpdateNote}
                  onDeleteNote={handleDeleteNote}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
