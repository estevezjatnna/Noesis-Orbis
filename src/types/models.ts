export type DepartmentId =
  | 'dashboard'
  | 'atrium'
  | 'archivum'
  | 'noesis'
  | 'academia'
  | 'mnemos'
  | 'orbis'
  | 'nexus'
  | 'sapientia'
  | 'settings';

export type Language = 'es' | 'en';
export type ThemeMode = 'dark' | 'light';

export interface UserProfile {
  id: string;
  name: string;
  title: string;
  avatarColor: string;
  passwordHash?: string;
  passwordSalt?: string;
  createdAt: string;
}

export interface UserSettings {
  profileId: string;
  language: Language;
  theme: ThemeMode;
  dashboardWidgets: {
    showStats: boolean;
    showUpcomingTasks: boolean;
    showActiveCourses: boolean;
    showRecentProjects: boolean;
    showCalendar: boolean;
    showQuickAccess: boolean;
  };
  externalAiProvider?: string;
  externalAiEndpoint?: string;
}

export interface Subject {
  id: string;
  profileId: string;
  name: string;
  code: string;
  professor: string;
  schedule: string;
  color: string;
  linkedCourseId?: string;
}

export interface Task {
  id: string;
  profileId: string;
  subjectId?: string;
  title: string;
  description: string;
  dueDate: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'in_progress' | 'completed';
}

export interface Grade {
  id: string;
  profileId: string;
  subjectId: string;
  title: string;
  score: number;
  maxScore: number;
  weight: number;
  date: string;
}

export interface Goal {
  id: string;
  profileId: string;
  title: string;
  department: 'atrium' | 'academia' | 'noesis' | 'nexus';
  progress: number;
  deadline: string;
  completed: boolean;
}

export interface Resource {
  id: string;
  profileId: string;
  title: string;
  author: string;
  year: string;
  type: 'book' | 'article' | 'paper' | 'video' | 'note' | 'dataset';
  category: string;
  collectionId?: string;
  tags: string[];
  url?: string;
  content: string;
  personalNotes: string;
  favorite: boolean;
  createdAt: string;
}

export interface Collection {
  id: string;
  profileId: string;
  name: string;
  description: string;
}

export interface ResearchSource {
  id: string;
  title: string;
  citation: string;
  resourceId?: string;
}

export interface ResearchLog {
  id: string;
  timestamp: string;
  action: string;
}

export interface ResearchProject {
  id: string;
  profileId: string;
  title: string;
  description: string;
  researchQuestions: string[];
  objectives: string[];
  sources: ResearchSource[];
  notes: string;
  findings: string;
  conclusions: string;
  status: 'planning' | 'active' | 'review' | 'completed';
  history: ResearchLog[];
  updatedAt: string;
}

export interface Lesson {
  id: string;
  moduleTitle: string;
  title: string;
  content: string;
  exercisePrompt: string;
  exerciseAnswer: string;
  completed: boolean;
}

export interface Course {
  id: string;
  profileId: string;
  title: string;
  category: string;
  learningPath: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  description: string;
  lessons: Lesson[];
  lastLessonId?: string;
  favorite: boolean;
}

export interface Deck {
  id: string;
  profileId: string;
  title: string;
  category: string;
  linkedCourseId?: string;
}

export interface Flashcard {
  id: string;
  profileId: string;
  deckId: string;
  front: string;
  back: string;
  interval: number;
  repetition: number;
  easeFactor: number;
  nextReviewDate: string;
}

export interface Question {
  id: string;
  type: 'multiple_choice' | 'true_false' | 'open';
  prompt: string;
  options?: string[];
  correctAnswer: string;
}

export interface Quiz {
  id: string;
  profileId: string;
  title: string;
  difficulty: 'easy' | 'medium' | 'hard';
  linkedCourseId?: string;
  questions: Question[];
}

export interface QuizAttempt {
  id: string;
  profileId: string;
  quizId: string;
  quizTitle: string;
  score: number;
  total: number;
  answers: Record<string, string>;
  date: string;
}

export interface KnowledgeTopic {
  id: string;
  profileId: string;
  discipline: 'sciences' | 'humanities' | 'arts' | 'technology';
  subcategory: string;
  title: string;
  verifiedSummary: string;
  personalNotes: string;
  collectionName: string;
  favorite: boolean;
  relatedTopicIds: string[];
}

export interface ProjectSubtask {
  id: string;
  title: string;
  done: boolean;
}

export interface ProjectTask {
  id: string;
  profileId: string;
  projectId: string;
  title: string;
  status: 'backlog' | 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  subtasks: ProjectSubtask[];
}

export interface Project {
  id: string;
  profileId: string;
  title: string;
  description: string;
  objectives: string;
  dueDate: string;
  priority: 'low' | 'medium' | 'high';
  status: 'active' | 'paused' | 'completed';
  linkedResearchId?: string;
  linkedResourceIds: string[];
  history: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ChatSession {
  id: string;
  profileId: string;
  title: string;
  mode: 'explain' | 'research' | 'questions' | 'study_plan' | 'summarize';
  messages: ChatMessage[];
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  profileId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  profileId: string;
  department: DepartmentId;
  action: string;
  timestamp: string;
}
