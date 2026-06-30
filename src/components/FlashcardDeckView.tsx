import React, { useState } from 'react';
import { FlashcardDeck, Flashcard } from '../types';
import { Plus, BookOpen, Trash2, CheckCircle, Sparkles, AlertCircle, ArrowLeft, RotateCw, Check, X, Award, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface FlashcardDeckViewProps {
  decks: FlashcardDeck[];
  onAddDeck: (deck: Omit<FlashcardDeck, 'id'>) => void;
  onDeleteDeck: (id: string) => void;
  onUpdateDeckCards: (deckId: string, cards: Flashcard[]) => void;
}

export default function FlashcardDeckView({
  decks,
  onAddDeck,
  onDeleteDeck,
  onUpdateDeckCards
}: FlashcardDeckViewProps) {
  // Navigation & view states
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [isQuizzing, setIsQuizzing] = useState(false);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Deck creator state
  const [newDeckTitle, setNewDeckTitle] = useState('');
  const [newDeckDesc, setNewDeckDesc] = useState('');
  const [showAddDeck, setShowAddDeck] = useState(false);

  // AI Generator state
  const [aiTopic, setAiTopic] = useState('');
  const [generatingAiDeck, setGeneratingAiDeck] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Manual card addition states
  const [newCardFront, setNewCardFront] = useState('');
  const [newCardBack, setNewCardBack] = useState('');
  const [showAddCardForm, setShowAddCardForm] = useState(false);

  const selectedDeck = decks.find((d) => d.id === selectedDeckId);

  // Trigger manual deck creation
  const handleCreateDeck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeckTitle.trim()) return;

    onAddDeck({
      title: newDeckTitle.trim(),
      description: newDeckDesc.trim(),
      cards: [],
    });

    setNewDeckTitle('');
    setNewDeckDesc('');
    setShowAddDeck(false);
  };

  // Generate Deck via Gemini
  const handleGenerateAiDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopic.trim()) return;

    setGeneratingAiDeck(true);
    setAiError(null);

    try {
      const response = await fetch('/api/flashcards/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: aiTopic.trim() }),
      });

      const data = await response.json();
      if (data.success) {
        const formattedCards: Flashcard[] = data.cards.map((c: any, index: number) => ({
          id: `card-${Date.now()}-${index}`,
          front: c.front,
          back: c.back,
          reviewedCount: 0,
          correctCount: 0,
          status: 'new',
        }));

        onAddDeck({
          title: data.title || aiTopic.trim(),
          description: data.description || `AI-generated flashcards on ${aiTopic.trim()}`,
          cards: formattedCards,
        });

        setAiTopic('');
      } else {
        setAiError(data.error || 'Failed to generate flashcards.');
      }
    } catch (err: any) {
      console.error(err);
      setAiError('Connection error. Please verify the Gemini API key.');
    } finally {
      setGeneratingAiDeck(false);
    }
  };

  // Add individual card manually
  const handleAddManualCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeck || !newCardFront.trim() || !newCardBack.trim()) return;

    const newCard: Flashcard = {
      id: `card-${Date.now()}`,
      front: newCardFront.trim(),
      back: newCardBack.trim(),
      reviewedCount: 0,
      correctCount: 0,
      status: 'new',
    };

    onUpdateDeckCards(selectedDeck.id, [...selectedDeck.cards, newCard]);

    setNewCardFront('');
    setNewCardBack('');
    setShowAddCardForm(false);
  };

  // Delete card from selected deck
  const handleDeleteCard = (cardId: string) => {
    if (!selectedDeck) return;
    const updatedCards = selectedDeck.cards.filter((c) => c.id !== cardId);
    onUpdateDeckCards(selectedDeck.id, updatedCards);
  };

  // Quiz evaluation: user clicks Got It or Review
  const handleEvaluateCard = (isCorrect: boolean) => {
    if (!selectedDeck) return;

    const updatedCards = [...selectedDeck.cards];
    const card = updatedCards[currentCardIndex];

    const newCorrectCount = card.correctCount + (isCorrect ? 1 : 0);
    const newReviewedCount = card.reviewedCount + 1;
    
    // Status rating: if correct rate is high and reviewed at least twice -> mastered
    let newStatus: 'new' | 'learning' | 'mastered' = 'learning';
    if (newReviewedCount >= 2 && newCorrectCount / newReviewedCount >= 0.75) {
      newStatus = 'mastered';
    }

    updatedCards[currentCardIndex] = {
      ...card,
      correctCount: newCorrectCount,
      reviewedCount: newReviewedCount,
      status: newStatus,
    };

    onUpdateDeckCards(selectedDeck.id, updatedCards);

    // Transition to next card or end quiz
    setTimeout(() => {
      setIsFlipped(false);
      if (currentCardIndex + 1 < selectedDeck.cards.length) {
        setCurrentCardIndex(currentCardIndex + 1);
      } else {
        // Completed quiz!
        setIsQuizzing(false);
        setCurrentCardIndex(0);
      }
    }, 150);
  };

  // Quick calculated stats for selected deck
  const masteredCount = selectedDeck?.cards.filter((c) => c.status === 'mastered').length || 0;
  const learningCount = selectedDeck?.cards.filter((c) => c.status === 'learning').length || 0;
  const newCount = selectedDeck?.cards.filter((c) => c.status === 'new').length || 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8" id="flashcards-main-container">
      {/* LEFT PANEL: Decks list and Deck Creator */}
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-xs">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider flex items-center gap-1.5">
              <BookOpen size={16} className="text-indigo-600" />
              Your Decks
            </h3>
            <button
              onClick={() => {
                setShowAddDeck(!showAddDeck);
                setSelectedDeckId(null);
                setIsQuizzing(false);
              }}
              className="p-1.5 bg-slate-50 border border-slate-100 hover:border-slate-200 text-slate-600 rounded-lg transition-all"
              title="Create Custom Deck"
            >
              <Plus size={16} />
            </button>
          </div>

          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {decks.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No decks created yet.</p>
            ) : (
              decks.map((deck) => (
                <div
                  key={deck.id}
                  onClick={() => {
                    setSelectedDeckId(deck.id);
                    setIsQuizzing(false);
                    setCurrentCardIndex(0);
                    setIsFlipped(false);
                    setShowAddDeck(false);
                  }}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex justify-between items-start ${
                    selectedDeckId === deck.id
                      ? 'bg-indigo-50 border-indigo-200 text-indigo-900'
                      : 'border-slate-100 bg-slate-50/50 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <h4 className="font-bold text-xs truncate leading-snug">{deck.title}</h4>
                    <span className="text-[10px] text-slate-400 block mt-0.5 font-mono">
                      {deck.cards.length} cards
                    </span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (selectedDeckId === deck.id) setSelectedDeckId(null);
                      onDeleteDeck(deck.id);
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

        {/* AI Flashcard Deck Generator */}
        <div className="bg-slate-900 text-white p-5 rounded-3xl border border-slate-800 shadow-xs relative overflow-hidden" id="flashcard-ai-deck-generator">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/20 rounded-full blur-2xl"></div>
          
          <div className="relative z-10 space-y-4">
            <div className="flex items-center gap-1.5 text-indigo-400 font-mono text-[10px] uppercase tracking-wider">
              <Sparkles size={12} />
              <span>Study accelerator</span>
            </div>
            
            <div>
              <h4 className="font-bold text-sm text-slate-100">AI Deck Generator</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Enter any textbook topic, subject, or question to instantly generate flashcards.
              </p>
            </div>

            <form onSubmit={handleGenerateAiDeck} className="space-y-2">
              <input
                type="text"
                placeholder="e.g. Mitosis vs Meiosis"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                required
                disabled={generatingAiDeck}
                className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 focus:border-indigo-500 rounded-xl text-xs placeholder:text-slate-500 text-white focus:outline-hidden"
              />
              <button
                type="submit"
                disabled={generatingAiDeck || !aiTopic.trim()}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
              >
                {generatingAiDeck ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles size={12} />
                    Generate Flashcards
                  </>
                )}
              </button>
            </form>

            {aiError && (
              <p className="text-[10px] text-rose-400 bg-rose-500/10 p-2 rounded-lg flex items-center gap-1">
                <AlertCircle size={10} className="shrink-0" />
                {aiError}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: Deck study workspace OR deck selector instruction OR custom deck form */}
      <div className="lg:col-span-3 space-y-6">
        <AnimatePresence mode="wait">
          {showAddDeck ? (
            <motion.div
              key="add-deck-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="bg-white p-6 rounded-3xl border border-slate-100 shadow-xs"
            >
              <h3 className="font-bold text-slate-800 text-lg mb-4">Create Custom Flashcard Deck</h3>
              <form onSubmit={handleCreateDeck} className="space-y-4 max-w-md">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Deck Title *</label>
                  <input
                    type="text"
                    placeholder="e.g. Biology Exam Terms"
                    value={newDeckTitle}
                    onChange={(e) => setNewDeckTitle(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 hover:border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl text-sm transition-all focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Description (Optional)</label>
                  <textarea
                    placeholder="Brief description of terms covered in this deck..."
                    value={newDeckDesc}
                    onChange={(e) => setNewDeckDesc(e.target.value)}
                    rows={3}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 hover:border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl text-sm transition-all focus:outline-hidden resize-none"
                  />
                </div>
                <div className="flex gap-2.5 pt-2">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer"
                  >
                    Create Deck
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddDeck(false)}
                    className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          ) : selectedDeck ? (
            <motion.div
              key="deck-workspace"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              {/* Workspace Header details */}
              <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-xs flex flex-wrap justify-between items-center gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-800 text-xl">{selectedDeck.title}</h3>
                    <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md font-mono">
                      {selectedDeck.cards.length} Cards
                    </span>
                  </div>
                  {selectedDeck.description && (
                    <p className="text-xs text-slate-400 mt-1 max-w-xl">{selectedDeck.description}</p>
                  )}
                </div>

                <div className="flex gap-2">
                  {selectedDeck.cards.length > 0 && !isQuizzing && (
                    <button
                      onClick={() => {
                        setIsQuizzing(true);
                        setCurrentCardIndex(0);
                        setIsFlipped(false);
                      }}
                      className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <RotateCw size={14} /> Start Study Deck
                    </button>
                  )}
                  {!isQuizzing && (
                    <button
                      onClick={() => setShowAddCardForm(!showAddCardForm)}
                      className={`px-4 py-2.5 rounded-xl text-xs font-semibold border ${
                        showAddCardForm 
                          ? 'bg-slate-50 border-slate-200 text-slate-700' 
                          : 'bg-white border-slate-100 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {showAddCardForm ? 'Close Editor' : '+ Add Card'}
                    </button>
                  )}
                </div>
              </div>

              {/* Active Quiz Study Mode */}
              {isQuizzing ? (
                <div className="space-y-6">
                  {/* Progress Tracker */}
                  <div className="flex justify-between items-center text-xs text-slate-500 px-1">
                    <button
                      onClick={() => setIsQuizzing(false)}
                      className="flex items-center gap-1 text-slate-400 hover:text-slate-600 font-semibold"
                    >
                      <ArrowLeft size={14} /> Back to Deck list
                    </button>
                    <span className="font-mono">Card {currentCardIndex + 1} of {selectedDeck.cards.length}</span>
                  </div>

                  {/* Progressive indicator bar */}
                  <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-indigo-600 h-full transition-all duration-300"
                      style={{ width: `${((currentCardIndex + 1) / selectedDeck.cards.length) * 100}%` }}
                    />
                  </div>

                  {/* 3D Interactive Flip Card */}
                  <div className="flex justify-center py-6" id="flashcard-flippable-container">
                    <div
                      onClick={() => setIsFlipped(!isFlipped)}
                      className="relative w-full max-w-md h-72 cursor-pointer [perspective:1000px]"
                    >
                      <div
                        className={`relative w-full h-full transition-all duration-500 [transform-style:preserve-3d] ${
                          isFlipped ? '[transform:rotateY(180deg)]' : ''
                        }`}
                      >
                        {/* Front of Card */}
                        <div className="absolute inset-0 w-full h-full bg-white border border-slate-100 rounded-3xl p-8 flex flex-col justify-between items-center text-center shadow-xs [backface-visibility:hidden]">
                          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest flex items-center gap-1">
                            <HelpCircle size={10} /> Active Recall Question
                          </span>
                          <p className="text-slate-800 text-base font-semibold leading-relaxed px-2">
                            {selectedDeck.cards[currentCardIndex].front}
                          </p>
                          <span className="text-[11px] text-indigo-500 font-semibold flex items-center gap-1 bg-indigo-50/50 px-3 py-1.5 rounded-full hover:bg-indigo-50 transition-colors">
                            <RotateCw size={11} /> Flip to see answer
                          </span>
                        </div>

                        {/* Back of Card */}
                        <div className="absolute inset-0 w-full h-full bg-indigo-950 text-white rounded-3xl p-8 flex flex-col justify-between items-center text-center shadow-xs [backface-visibility:hidden] [transform:rotateY(180deg)]">
                          <span className="text-[10px] font-mono text-indigo-300 uppercase tracking-widest">
                            Answer Explanation
                          </span>
                          <p className="text-indigo-100 text-sm md:text-base leading-relaxed px-2 overflow-y-auto max-h-[140px] pr-1">
                            {selectedDeck.cards[currentCardIndex].back}
                          </p>
                          <div className="text-[10px] text-indigo-400">
                            Click card again to flip back
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Evaluation Buttons (Only visible when flipped or anytime, let's show when flipped to encourage recall attempt) */}
                  <AnimatePresence>
                    {isFlipped && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="flex justify-center gap-4 py-2"
                        id="flashcard-recall-actions"
                      >
                        <button
                          onClick={() => handleEvaluateCard(false)}
                          className="px-6 py-3 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer hover:shadow-xs"
                        >
                          <X size={14} /> Need Review (Forgot)
                        </button>
                        <button
                          onClick={() => handleEvaluateCard(true)}
                          className="px-6 py-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer hover:shadow-xs"
                        >
                          <Check size={14} /> Got It! (Correct)
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Manual Card addition Form drawer */}
                  <AnimatePresence>
                    {showAddCardForm && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs overflow-hidden"
                      >
                        <h4 className="font-bold text-slate-800 text-sm mb-3">Add Custom Flashcard</h4>
                        <form onSubmit={handleAddManualCard} className="space-y-3">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs text-slate-500 mb-1">Front (Question/Concept)</label>
                              <input
                                type="text"
                                placeholder="e.g. What is the power house of the cell?"
                                value={newCardFront}
                                onChange={(e) => setNewCardFront(e.target.value)}
                                required
                                className="w-full px-3.5 py-2 border border-slate-200 focus:border-indigo-500 rounded-xl text-xs focus:outline-hidden"
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-slate-500 mb-1">Back (Answer/Explanation)</label>
                              <input
                                type="text"
                                placeholder="e.g. Mitochondria"
                                value={newCardBack}
                                onChange={(e) => setNewCardBack(e.target.value)}
                                required
                                className="w-full px-3.5 py-2 border border-slate-200 focus:border-indigo-500 rounded-xl text-xs focus:outline-hidden"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 pt-2">
                            <button
                              type="submit"
                              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs"
                            >
                              Add Flashcard
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowAddCardForm(false)}
                              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Cards details list editor/viewer */}
                  <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-xs">
                    <h4 className="font-bold text-slate-800 text-sm mb-4 flex items-center gap-1.5">
                      <Award size={15} className="text-yellow-500 animate-bounce" />
                      Recall Deck Contents
                    </h4>

                    {selectedDeck.cards.length === 0 ? (
                      <div className="text-center py-12 border border-dashed border-slate-200 rounded-2xl">
                        <p className="text-xs text-slate-400">This deck is currently empty.</p>
                        <button
                          onClick={() => setShowAddCardForm(true)}
                          className="mt-2 text-xs text-indigo-600 font-bold hover:underline"
                        >
                          Add cards manually
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                        {selectedDeck.cards.map((card, idx) => (
                          <div
                            key={card.id}
                            className="p-3.5 bg-slate-50/50 border border-slate-100 hover:border-slate-200 rounded-xl flex justify-between items-center gap-4 text-xs"
                          >
                            <div className="min-w-0 flex-1 grid grid-cols-1 md:grid-cols-2 gap-2">
                              <div>
                                <span className="text-[10px] uppercase font-mono text-slate-400 block mb-0.5">Front</span>
                                <p className="font-semibold text-slate-800 truncate">{card.front}</p>
                              </div>
                              <div>
                                <span className="text-[10px] uppercase font-mono text-slate-400 block mb-0.5">Back</span>
                                <p className="text-slate-600 truncate">{card.back}</p>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              {/* Recall Master Status badge */}
                              <span className={`px-2 py-0.5 text-[9px] uppercase font-bold tracking-wider rounded-md border ${
                                card.status === 'mastered'
                                  ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
                                  : card.status === 'learning'
                                  ? 'bg-amber-50 border-amber-100 text-amber-700'
                                  : 'bg-slate-100 border-slate-200 text-slate-500'
                              }`}>
                                {card.status}
                              </span>

                              <button
                                onClick={() => handleDeleteCard(card.id)}
                                className="p-1 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-md transition-colors"
                                title="Delete card"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          ) : (
            <div className="h-96 flex flex-col items-center justify-center bg-white border border-slate-100 rounded-3xl p-8 text-center text-slate-400">
              <BookOpen size={40} className="text-slate-300 mb-3" />
              <h4 className="font-bold text-slate-700 text-sm mb-1">Select a study deck</h4>
              <p className="text-xs max-w-xs leading-relaxed">
                Choose a deck from the list, or enter a prompt on the left to build a brand new collection with AI.
              </p>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
