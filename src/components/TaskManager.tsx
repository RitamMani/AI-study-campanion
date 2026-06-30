import React, { useState } from 'react';
import { Task } from '../types';
import { Plus, Calendar, AlertCircle, Trash2, CheckCircle, Tag, Clock, ArrowUpCircle, Sparkles, Filter, Check, Edit2, Play, Circle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface TaskManagerProps {
  tasks: Task[];
  onAddTask: (task: Omit<Task, 'id'>) => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onDeleteTask: (id: string) => void;
  onApplyAIPriorities: (suggestions: { taskId: string; suggestedPriority: 'low' | 'medium' | 'high'; reason: string }[]) => void;
  aiInsights: any;
  loadingAI: boolean;
  onTriggerAIAnalysis: (query?: string) => void;
}

export default function TaskManager({
  tasks,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onApplyAIPriorities,
  aiInsights,
  loadingAI,
  onTriggerAIAnalysis
}: TaskManagerProps) {
  // Task form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [deadline, setDeadline] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(30);

  // Filter/Sort state
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'in_progress' | 'completed'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');

  // Interactive advice modal/drawer
  const [showAiAnalysis, setShowAiAnalysis] = useState(false);

  // Form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !deadline) return;

    const tags = tagInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    onAddTask({
      title: title.trim(),
      description: description.trim(),
      priority,
      deadline,
      status: 'todo',
      tags,
      estimatedMinutes,
    });

    // Reset form
    setTitle('');
    setDescription('');
    setDeadline('');
    setTagInput('');
    setPriority('medium');
    setEstimatedMinutes(30);
  };

  // Extract unique tags from all tasks
  const allTags = Array.from(new Set(tasks.flatMap((t) => t.tags || [])));

  // Filter and sort tasks
  const filteredTasks = tasks
    .filter((t) => {
      const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase()) || 
                            t.description.toLowerCase().includes(search.toLowerCase());
      const matchesTag = !selectedTag || t.tags.includes(selectedTag);
      const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
      const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter;
      return matchesSearch && matchesTag && matchesStatus && matchesPriority;
    })
    .sort((a, b) => {
      // Sort: incomplete tasks first, then by deadline closest, then by priority ('high' > 'medium' > 'low')
      if (a.status === 'completed' && b.status !== 'completed') return 1;
      if (a.status !== 'completed' && b.status === 'completed') return -1;

      const timeA = new Date(a.deadline).getTime();
      const timeB = new Date(b.deadline).getTime();
      if (timeA !== timeB) return timeA - timeB;

      const priorityWeight = { high: 3, medium: 2, low: 1 };
      return priorityWeight[b.priority] - priorityWeight[a.priority];
    });

  const getPriorityBadgeColor = (p: 'low' | 'medium' | 'high') => {
    switch (p) {
      case 'high': return 'bg-rose-50 text-rose-700 border-rose-100';
      case 'medium': return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'low': return 'bg-sky-50 text-sky-700 border-sky-100';
    }
  };

  const getDeadlineStatus = (deadlineStr: string, status: string) => {
    if (status === 'completed') return { text: 'Done', color: 'text-emerald-600', icon: CheckCircle };
    const now = new Date();
    const deadlineDate = new Date(deadlineStr);
    const diffTime = deadlineDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return { text: `Overdue by ${Math.abs(diffDays)}d`, color: 'text-rose-600 font-semibold', icon: AlertCircle };
    } else if (diffDays === 0) {
      return { text: 'Due Today', color: 'text-orange-600 font-semibold animate-pulse', icon: AlertCircle };
    } else if (diffDays === 1) {
      return { text: 'Due Tomorrow', color: 'text-amber-600 font-medium', icon: Calendar };
    } else if (diffDays <= 3) {
      return { text: `Due in ${diffDays} days`, color: 'text-slate-600 font-medium', icon: Calendar };
    } else {
      return { text: `Due ${deadlineDate.toLocaleDateString()}`, color: 'text-slate-500', icon: Calendar };
    }
  };

  const triggerAI = () => {
    onTriggerAIAnalysis();
    setShowAiAnalysis(true);
  };

  const handleApplySuggestions = () => {
    if (aiInsights && aiInsights.priorityAdvice) {
      onApplyAIPriorities(aiInsights.priorityAdvice);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8" id="task-manager-container">
      {/* Task Creation & Controls */}
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-xs" id="task-creator-card">
          <div className="flex items-center gap-2 mb-4">
            <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Plus size={18} />
            </span>
            <h3 className="font-bold text-slate-800 text-lg">Add New Study Task</h3>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Task Title *</label>
              <input
                type="text"
                placeholder="e.g. Revise Organic Chemistry Chapter 3"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-100 hover:border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl text-sm transition-all focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Description</label>
              <textarea
                placeholder="Include study subtopics, links, or goals..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-100 hover:border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl text-sm transition-all focus:outline-hidden resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Deadline *</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-slate-50/50 border border-slate-100 hover:border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl text-sm font-mono focus:outline-hidden"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Duration (Min)</label>
                <input
                  type="number"
                  min="5"
                  step="5"
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(parseInt(e.target.value) || 30)}
                  className="w-full px-3 py-2 bg-slate-50/50 border border-slate-100 hover:border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl text-sm font-mono focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Tags (Comma separated)</label>
              <input
                type="text"
                placeholder="chemistry, homework, exam"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50/50 border border-slate-100 hover:border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl text-sm transition-all focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-2">Priority Level</label>
              <div className="grid grid-cols-3 gap-2">
                {(['low', 'medium', 'high'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`py-2 text-xs font-semibold rounded-xl border capitalize transition-all ${
                      priority === p
                        ? p === 'high'
                          ? 'bg-rose-500 border-rose-500 text-white shadow-xs'
                          : p === 'medium'
                          ? 'bg-amber-500 border-amber-500 text-white shadow-xs'
                          : 'bg-sky-500 border-sky-500 text-white shadow-xs'
                        : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full mt-4 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              <Plus size={16} />
              Add Task
            </button>
          </form>
        </div>

        {/* AI Action Panel */}
        <div className="bg-slate-900 text-white p-6 rounded-3xl border border-slate-850 shadow-md relative overflow-hidden" id="task-ai-analysis-trigger-panel">
          {/* Gradient background circles */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500 rounded-full blur-3xl opacity-20 -mr-6 -mt-6"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-teal-500 rounded-full blur-2xl opacity-15 -ml-6 -mb-6"></div>

          <div className="relative z-10">
            <div className="flex items-center gap-1.5 text-indigo-400 font-mono text-xs uppercase tracking-wider mb-2">
              <Sparkles size={14} />
              <span>AI-Powered Companion</span>
            </div>
            <h4 className="font-bold text-lg mb-2 text-slate-100 leading-tight">Proactive Prioritization & Study Advice</h4>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Let Gemini audit your deadlines and update task priorities to avoid cramming before exams.
            </p>
            <button
              onClick={triggerAI}
              disabled={loadingAI || tasks.length === 0}
              className="w-full bg-linear-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              id="ai-prioritize-trigger-btn"
            >
              {loadingAI ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Auditing Workload...
                </>
              ) : (
                <>
                  <Sparkles size={14} />
                  AI Prioritize & Plan
                </>
              )}
            </button>
            {tasks.length === 0 && (
              <p className="text-[10px] text-center text-slate-500 mt-2">Add at least one study task to start the audit.</p>
            )}
          </div>
        </div>
      </div>

      {/* Task List Grid */}
      <div className="lg:col-span-2 space-y-4 flex flex-col">
        {/* Search & Filters bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between" id="task-filter-bar">
          <div className="w-full md:w-auto flex-1 max-w-md relative">
            <input
              type="text"
              placeholder="Search study tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-100 hover:border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl text-xs transition-all focus:outline-hidden"
            />
            <Filter size={14} className="absolute left-3 top-2.5 text-slate-400" />
          </div>

          <div className="w-full md:w-auto flex flex-wrap gap-2 justify-end">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e: any) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-600 focus:outline-hidden hover:bg-slate-100/50"
            >
              <option value="all">All Statuses</option>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>

            {/* Priority Filter */}
            <select
              value={priorityFilter}
              onChange={(e: any) => setPriorityFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-600 focus:outline-hidden hover:bg-slate-100/50"
            >
              <option value="all">All Priorities</option>
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>

            {/* Tag Reset */}
            {selectedTag && (
              <button
                onClick={() => setSelectedTag(null)}
                className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-xl text-xs font-semibold flex items-center gap-1 hover:bg-indigo-100 transition-colors"
              >
                Tag: {selectedTag} <span className="text-[10px]">✕</span>
              </button>
            )}
          </div>
        </div>

        {/* Tag cloud filter drawer */}
        {allTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 px-1 py-1" id="tag-cloud-filters">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mr-2 flex items-center gap-1">
              <Tag size={10} /> Filter by topic:
            </span>
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                className={`px-2.5 py-1 rounded-lg text-xs transition-colors cursor-pointer ${
                  selectedTag === tag
                    ? 'bg-indigo-600 text-white font-medium'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        {/* Tasks View list */}
        <div className="space-y-3 flex-1 overflow-y-auto max-h-[580px] pr-1" id="tasks-list">
          <AnimatePresence initial={false}>
            {filteredTasks.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-slate-50 border border-dashed border-slate-200 rounded-3xl p-12 text-center"
              >
                <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-3">
                  <CheckCircle size={20} />
                </div>
                <h4 className="font-bold text-slate-700 text-sm mb-1">No study tasks found</h4>
                <p className="text-xs text-slate-400 max-w-xs mx-auto">
                  Try adding a study task or expanding your filters to plan out your revision schedule.
                </p>
              </motion.div>
            ) : (
              filteredTasks.map((task) => {
                const dState = getDeadlineStatus(task.deadline, task.status);
                const DLIcon = dState.icon;

                return (
                  <motion.div
                    layoutId={`task-card-${task.id}`}
                    key={task.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -50 }}
                    transition={{ duration: 0.2 }}
                    className={`bg-white border rounded-2xl p-4 md:p-5 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center shadow-xs transition-all ${
                      task.status === 'completed' ? 'border-slate-100 opacity-65 bg-slate-50/50' : 'border-slate-100 hover:border-slate-200'
                    }`}
                    id={`task-item-${task.id}`}
                  >
                    <div className="flex gap-3.5 items-start flex-1 min-w-0">
                      {/* Checkbox button */}
                      <button
                        onClick={() => onUpdateTask(task.id, { 
                          status: task.status === 'completed' ? 'todo' : 'completed',
                          completedAt: task.status === 'completed' ? undefined : new Date().toISOString()
                        })}
                        className={`p-1 mt-1 rounded-full border-2 transition-colors duration-200 hover:bg-slate-50 cursor-pointer ${
                          task.status === 'completed' 
                            ? 'bg-emerald-100 border-emerald-500 text-emerald-600' 
                            : 'border-slate-300 text-transparent'
                        }`}
                        title={task.status === 'completed' ? 'Mark incomplete' : 'Mark completed'}
                      >
                        <Check size={14} className={task.status === 'completed' ? 'opacity-100' : 'opacity-0'} />
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h4 className={`font-bold text-slate-800 text-sm leading-snug truncate ${task.status === 'completed' ? 'line-through text-slate-400' : ''}`}>
                            {task.title}
                          </h4>
                          <span className={`px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-md border ${getPriorityBadgeColor(task.priority)}`}>
                            {task.priority}
                          </span>
                        </div>

                        {task.description && (
                          <p className={`text-xs mb-2 leading-relaxed ${task.status === 'completed' ? 'text-slate-400' : 'text-slate-500 line-clamp-2'}`}>
                            {task.description}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                          {/* Deadline */}
                          <span className={`text-[11px] flex items-center gap-1 ${dState.color}`}>
                            <DLIcon size={12} />
                            {dState.text}
                          </span>

                          {/* Est Duration */}
                          {task.estimatedMinutes && (
                            <span className="text-[11px] text-slate-400 flex items-center gap-1 font-mono">
                              <Clock size={12} />
                              {task.estimatedMinutes}m est.
                            </span>
                          )}

                          {/* Action Toggle (e.g. In Progress / Todo) */}
                          {task.status !== 'completed' && (
                            <button
                              onClick={() => onUpdateTask(task.id, { 
                                status: task.status === 'in_progress' ? 'todo' : 'in_progress' 
                              })}
                              className={`text-[10px] px-2 py-0.5 rounded-md font-semibold transition-colors ${
                                task.status === 'in_progress' 
                                  ? 'bg-indigo-500 text-white' 
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                              }`}
                            >
                              {task.status === 'in_progress' ? '● In Progress' : 'Start Task'}
                            </button>
                          )}
                        </div>

                        {/* Tag list */}
                        {task.tags && task.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {task.tags.map((tag) => (
                              <span key={tag} className="bg-slate-100 text-slate-600 text-[9px] font-mono px-1.5 py-0.5 rounded-md">
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 ml-auto pl-8">
                      <button
                        onClick={() => onDeleteTask(task.id)}
                        className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete task"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* AI PRIORITIZATION RESULTS DRAWER/MODAL */}
      <AnimatePresence>
        {showAiAnalysis && (
          <div className="fixed inset-0 z-50 overflow-hidden flex justify-end" id="ai-prioritization-modal-container">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAiAnalysis(false)}
              className="absolute inset-0 bg-slate-900"
            />

            {/* Panel */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-full max-w-lg bg-slate-900 text-white h-full flex flex-col shadow-2xl border-l border-slate-800"
            >
              {/* Header */}
              <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-950">
                <div className="flex items-center gap-2">
                  <Sparkles size={18} className="text-indigo-400" />
                  <h3 className="font-bold text-slate-100 text-base">Gemini Proactive Workload Audit</h3>
                </div>
                <button
                  onClick={() => setShowAiAnalysis(false)}
                  className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
                >
                  ✕
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {loadingAI ? (
                  <div className="h-full flex flex-col justify-center items-center py-20 text-center">
                    <div className="w-10 h-10 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-4"></div>
                    <p className="text-sm font-semibold text-slate-200">Gemini is analyzing deadlines...</p>
                    <p className="text-xs text-slate-500 max-w-xs mt-1">
                      Evaluating study tasks, estimated hours, and deadline risks to formulate your optimal schedule plan.
                    </p>
                  </div>
                ) : aiInsights ? (
                  <div className="space-y-6">
                    {/* Deadline Alerts */}
                    {aiInsights.deadlineAlerts && aiInsights.deadlineAlerts.length > 0 && (
                      <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl">
                        <h4 className="text-rose-400 font-bold text-xs uppercase tracking-wider mb-2 flex items-center gap-1">
                          <AlertCircle size={14} /> Deadline Warnings
                        </h4>
                        <ul className="space-y-2 text-xs text-rose-200">
                          {aiInsights.deadlineAlerts.map((alert: string, idx: number) => (
                            <li key={idx} className="flex items-start gap-1.5 leading-relaxed">
                              <span className="text-rose-500 mt-0.5">•</span>
                              <span>{alert}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Chronological Action Plan */}
                    {aiInsights.actionPlan && aiInsights.actionPlan.length > 0 && (
                      <div>
                        <h4 className="text-slate-300 font-bold text-xs uppercase tracking-wider mb-2">Recommended Study Order</h4>
                        <div className="space-y-2">
                          {aiInsights.actionPlan.map((step: string, idx: number) => (
                            <div key={idx} className="flex gap-3 bg-slate-800/40 p-3 rounded-xl border border-slate-800">
                              <span className="font-mono text-xs font-bold text-indigo-400 bg-indigo-500/10 h-5 w-5 rounded-full flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <p className="text-xs text-slate-200 leading-relaxed">{step}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Priority Recommendations (Click to Apply) */}
                    {aiInsights.priorityAdvice && aiInsights.priorityAdvice.length > 0 && (
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <h4 className="text-slate-300 font-bold text-xs uppercase tracking-wider">Suggested Priority Adjustments</h4>
                          <button
                            onClick={handleApplySuggestions}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                          >
                            <Check size={10} /> Apply Suggested Priorities
                          </button>
                        </div>
                        <div className="space-y-2">
                          {aiInsights.priorityAdvice.map((advice: any, idx: number) => {
                            const matchingTask = tasks.find((t) => t.id === advice.taskId);
                            if (!matchingTask) return null;

                            return (
                              <div key={idx} className="bg-slate-800/20 p-3.5 rounded-xl border border-slate-800 flex items-start justify-between gap-3">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-xs font-bold text-slate-200">{matchingTask.title}</span>
                                    <span className="text-[9px] px-1.5 py-0.5 rounded-sm bg-slate-700 text-slate-400 uppercase">Current: {matchingTask.priority}</span>
                                  </div>
                                  <p className="text-[11px] text-slate-400 leading-relaxed italic">"{advice.reason}"</p>
                                </div>
                                <div className="text-right shrink-0">
                                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                                    advice.suggestedPriority === 'high'
                                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                                      : advice.suggestedPriority === 'medium'
                                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                                      : 'bg-sky-500/10 border-sky-500/30 text-sky-400'
                                  }`}>
                                    → {advice.suggestedPriority}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* General Study Tips */}
                    {aiInsights.studyTips && aiInsights.studyTips.length > 0 && (
                      <div className="p-4 bg-indigo-500/5 border border-indigo-500/10 rounded-2xl">
                        <h4 className="text-indigo-400 font-bold text-xs uppercase tracking-wider mb-2 flex items-center gap-1">
                          <Sparkles size={14} className="text-indigo-400" /> Study Tips & Focus Strategies
                        </h4>
                        <ul className="space-y-2 text-xs text-slate-300">
                          {aiInsights.studyTips.map((tip: string, idx: number) => (
                            <li key={idx} className="flex items-start gap-1.5 leading-relaxed">
                              <span className="text-indigo-400 mt-0.5">•</span>
                              <span>{tip}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-full flex flex-col justify-center items-center py-20 text-slate-500">
                    <Sparkles size={24} className="mb-2 text-slate-600" />
                    <p className="text-xs">No analysis available.</p>
                  </div>
                )}
              </div>

              {/* Close / Action bar */}
              <div className="p-4 border-t border-slate-800 flex justify-end bg-slate-950">
                <button
                  onClick={() => setShowAiAnalysis(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold"
                >
                  Close Audit
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
