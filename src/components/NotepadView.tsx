import React, { useState, useEffect } from 'react';
import { Note } from '../types';
import { Plus, Trash2, Edit2, Sparkles, AlertCircle, BookOpen, CheckSquare, AlignLeft, Search, Save, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface NotepadViewProps {
  notes: Note[];
  onAddNote: (note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateNote: (id: string, updates: Partial<Note>) => void;
  onDeleteNote: (id: string) => void;
}

export default function NotepadView({
  notes,
  onAddNote,
  onUpdateNote,
  onDeleteNote
}: NotepadViewProps) {
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  
  // Create / Edit note state
  const [searchQuery, setSearchQuery] = useState('');
  const [newTitle, setNewTitle] = useState('');
  
  // AI summarizer state
  const [summarizingNoteId, setSummarizingNoteId] = useState<string | null>(null);
  const [aiGuide, setAiGuide] = useState<{
    summary: string;
    keyTerms: { term: string; definition: string }[];
    actionItems: string[];
  } | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [activeGuideTab, setActiveGuideTab] = useState<'summary' | 'vocab' | 'checklist'>('summary');

  const selectedNote = notes.find((n) => n.id === selectedNoteId);

  // Initialize selected note if none selected and notes exist
  useEffect(() => {
    if (!selectedNoteId && notes.length > 0) {
      setSelectedNoteId(notes[0].id);
    }
  }, [notes, selectedNoteId]);

  // Handle auto-saving on text area modification
  const handleContentChange = (content: string) => {
    if (!selectedNoteId) return;
    onUpdateNote(selectedNoteId, {
      content,
      updatedAt: new Date().toISOString()
    });
  };

  const handleTitleChange = (title: string) => {
    if (!selectedNoteId) return;
    onUpdateNote(selectedNoteId, {
      title,
      updatedAt: new Date().toISOString()
    });
  };

  // Add new blank note
  const handleCreateNote = () => {
    const titleText = newTitle.trim() || `New Note ${notes.length + 1}`;
    
    // Create temporary note id
    const newId = `note-${Date.now()}`;
    onAddNote({
      title: titleText,
      content: '',
    });
    
    // Select the newly added note
    setTimeout(() => {
      // Find the last note which will be our new note
      const sorted = [...notes].sort((a,b) => b.createdAt.localeCompare(a.createdAt));
      if (sorted.length > 0) {
        setSelectedNoteId(sorted[0].id);
      } else {
        setSelectedNoteId(newId);
      }
    }, 50);

    setNewTitle('');
    setAiGuide(null);
  };

  // Trigger Note AI Summarization
  const handleSummarizeNote = async () => {
    if (!selectedNote || !selectedNote.content.trim()) return;

    setSummarizingNoteId(selectedNote.id);
    setAiError(null);
    setAiGuide(null);

    try {
      const response = await fetch('/api/notepad/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: selectedNote.title,
          content: selectedNote.content,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setAiGuide({
          summary: data.summary,
          keyTerms: data.keyTerms || [],
          actionItems: data.actionItems || [],
        });
        
        // Save the summary inside note in localStorage
        onUpdateNote(selectedNote.id, {
          summary: data.summary,
        });
      } else {
        setAiError(data.error || 'Failed to analyze note contents.');
      }
    } catch (err: any) {
      console.error(err);
      setAiError('Connection error. Please check Gemini API key configuration.');
    } finally {
      setSummarizingNoteId(null);
    }
  };

  const filteredNotes = notes.filter(
    (n) =>
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8" id="notepad-main-container">
      {/* Side list of notes */}
      <div className="lg:col-span-1 space-y-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-xs flex flex-col h-[520px]">
          {/* Create section */}
          <div className="mb-4">
            <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider mb-2">Notebooks</h3>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Study guide, topic..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg text-xs focus:outline-hidden focus:border-indigo-500 text-slate-800 font-medium"
              />
              <button
                onClick={handleCreateNote}
                className="p-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-xs cursor-pointer"
                title="Create Note"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          {/* Search bar */}
          <div className="relative mb-4">
            <input
              type="text"
              placeholder="Search notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg text-xs focus:outline-hidden"
            />
            <Search size={12} className="absolute left-2.5 top-2.5 text-slate-400" />
          </div>

          {/* Scroll notes list */}
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1" id="notes-scroll-list">
            {filteredNotes.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No notes found.</p>
            ) : (
              filteredNotes
                .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
                .map((note) => (
                  <div
                    key={note.id}
                    onClick={() => {
                      setSelectedNoteId(note.id);
                      setAiGuide(null);
                      setAiError(null);
                    }}
                    className={`p-3 rounded-xl border cursor-pointer transition-all flex justify-between items-start ${
                      selectedNoteId === note.id
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-950'
                        : 'border-slate-100 bg-slate-50/30 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <div className="min-w-0 pr-2 flex-1">
                      <h4 className="font-bold text-xs truncate leading-snug">{note.title}</h4>
                      <p className="text-[10px] text-slate-400 truncate mt-0.5 font-medium leading-relaxed">
                        {note.content.trim() || 'Empty note...'}
                      </p>
                      <span className="text-[9px] text-slate-400 block mt-1 font-mono">
                        {new Date(note.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (selectedNoteId === note.id) setSelectedNoteId(null);
                        onDeleteNote(note.id);
                      }}
                      className="p-1 text-slate-300 hover:text-rose-500 rounded-md transition-colors"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))
            )}
          </div>
        </div>
      </div>

      {/* Editor & AI Study companion workspace */}
      <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-5 gap-6">
        {/* Editor (3 columns) */}
        <div className="md:col-span-3 bg-white p-6 rounded-3xl border border-slate-100 shadow-xs flex flex-col h-[520px]" id="notepad-editor-workspace">
          {selectedNote ? (
            <div className="flex flex-col h-full space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <input
                  type="text"
                  value={selectedNote.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Note Title"
                  className="font-bold text-lg text-slate-800 bg-transparent border-none focus:outline-hidden w-full max-w-sm"
                />
                <button
                  onClick={handleSummarizeNote}
                  disabled={summarizingNoteId !== null || !selectedNote.content.trim()}
                  className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-sm cursor-pointer"
                  id="notepad-ai-guide-btn"
                >
                  {summarizingNoteId === selectedNote.id ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                      Analyzing Note...
                    </>
                  ) : (
                    <>
                      <Sparkles size={12} />
                      AI Study Guide
                    </>
                  )}
                </button>
              </div>

              {/* Text Area */}
              <div className="flex-1 relative">
                <textarea
                  value={selectedNote.content}
                  onChange={(e) => handleContentChange(e.target.value)}
                  placeholder="Start typing your study notes here. You can paste reference books, summaries, or notes, and use the 'AI Study Guide' button to extract key vocab and review checklists!"
                  className="w-full h-full text-slate-700 text-sm focus:outline-hidden leading-relaxed resize-none bg-transparent"
                />
                <div className="absolute bottom-1 right-1 text-[10px] text-slate-400 flex items-center gap-1">
                  <Save size={10} /> Auto-saved locally
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col justify-center items-center text-slate-400">
              <BookOpen size={32} className="mb-2" />
              <p className="text-xs">Select or create a study note to start writing.</p>
            </div>
          )}
        </div>

        {/* AI STUDY GUIDE RESPONSE COMPANION (2 columns) */}
        <div className="md:col-span-2 bg-slate-900 text-white p-5 rounded-3xl border border-slate-800 shadow-sm flex flex-col h-[520px]" id="notepad-ai-guide-panel">
          <div className="flex items-center gap-1.5 text-indigo-400 font-mono text-[10px] uppercase tracking-wider mb-2">
            <Sparkles size={12} />
            <span>AI Study Companion</span>
          </div>
          
          <h4 className="font-bold text-sm text-slate-100 mb-4 leading-tight">Interactive Study Guide</h4>

          {summarizingNoteId !== null ? (
            <div className="flex-1 flex flex-col justify-center items-center text-center px-4 py-8">
              <div className="w-8 h-8 border-3 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-4"></div>
              <h5 className="font-bold text-xs text-slate-200">Structuring Notes...</h5>
              <p className="text-[10px] text-slate-400 mt-1 max-w-xs leading-relaxed">
                Gemini is extracting high-frequency vocabulary and designing custom action checklists to cement your active recall.
              </p>
            </div>
          ) : aiGuide ? (
            <div className="flex-1 flex flex-col min-h-0">
              {/* Tab Selector */}
              <div className="grid grid-cols-3 gap-1 bg-slate-950/60 p-1 rounded-xl mb-4 text-[10px] font-bold">
                <button
                  onClick={() => setActiveGuideTab('summary')}
                  className={`py-1.5 rounded-lg transition-colors ${
                    activeGuideTab === 'summary' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Summary
                </button>
                <button
                  onClick={() => setActiveGuideTab('vocab')}
                  className={`py-1.5 rounded-lg transition-colors ${
                    activeGuideTab === 'vocab' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Vocabulary
                </button>
                <button
                  onClick={() => setActiveGuideTab('checklist')}
                  className={`py-1.5 rounded-lg transition-colors ${
                    activeGuideTab === 'checklist' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Checklist
                </button>
              </div>

              {/* Tab content area */}
              <div className="flex-1 overflow-y-auto pr-1">
                <AnimatePresence mode="wait">
                  {activeGuideTab === 'summary' && (
                    <motion.div
                      key="summary-tab"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="space-y-4"
                    >
                      <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-800">
                        <h5 className="font-bold text-[10px] uppercase text-indigo-400 mb-1.5 flex items-center gap-1">
                          <AlignLeft size={12} /> Executive Summary
                        </h5>
                        <p className="text-xs text-slate-300 leading-relaxed font-medium">
                          {aiGuide.summary}
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {activeGuideTab === 'vocab' && (
                    <motion.div
                      key="vocab-tab"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="space-y-2.5"
                    >
                      {aiGuide.keyTerms.length === 0 ? (
                        <p className="text-xs text-slate-500 italic py-4">No specific vocabulary terms extracted.</p>
                      ) : (
                        aiGuide.keyTerms.map((v, idx) => (
                          <div key={idx} className="bg-slate-800/20 p-3 rounded-xl border border-slate-800/50 space-y-1">
                            <span className="text-xs font-bold text-slate-100">{v.term}</span>
                            <p className="text-[11px] text-slate-400 leading-relaxed">{v.definition}</p>
                          </div>
                        ))
                      )}
                    </motion.div>
                  )}

                  {activeGuideTab === 'checklist' && (
                    <motion.div
                      key="checklist-tab"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="space-y-2"
                    >
                      {aiGuide.actionItems.length === 0 ? (
                        <p className="text-xs text-slate-500 italic py-4">No exercises recommended yet.</p>
                      ) : (
                        aiGuide.actionItems.map((item, idx) => (
                          <div key={idx} className="flex gap-2.5 items-start bg-slate-800/40 p-3 rounded-xl border border-slate-800">
                            <CheckSquare size={13} className="text-indigo-400 mt-0.5 shrink-0" />
                            <p className="text-xs text-slate-200 leading-relaxed">{item}</p>
                          </div>
                        ))
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-center items-center text-center p-6 text-slate-500">
              <Sparkles size={20} className="mb-2 text-slate-600" />
              <p className="text-xs">No analysis active.</p>
              <p className="text-[10px] text-slate-500 max-w-xs mt-1 leading-relaxed">
                Click the "AI Study Guide" button inside the notepad editor on the left to extract summaries, vocabs, and study checklist.
              </p>
              {aiError && (
                <p className="text-[10px] text-rose-400 bg-rose-500/10 p-2.5 rounded-xl flex items-center gap-1.5 mt-4 text-left">
                  <AlertCircle size={12} className="shrink-0" />
                  {aiError}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
