export interface Task {
  id: string;
  title: string;
  description: string;
  deadline: string; // ISO date string
  priority: 'low' | 'medium' | 'high';
  status: 'todo' | 'in_progress' | 'completed';
  tags: string[];
  estimatedMinutes?: number;
  actualMinutes?: number;
  completedAt?: string;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  reviewedCount: number;
  correctCount: number;
  status: 'new' | 'learning' | 'mastered';
}

export interface FlashcardDeck {
  id: string;
  title: string;
  description: string;
  cards: Flashcard[];
}

export interface Note {
  id: string;
  title: string;
  content: string;
  summary?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PomodoroSettings {
  workDuration: number; // in minutes
  shortBreakDuration: number;
  longBreakDuration: number;
  longBreakInterval: number;
}

export interface PomodoroHistory {
  id: string;
  type: 'work' | 'short_break' | 'long_break';
  duration: number; // in minutes
  timestamp: string;
}
