import Dexie, { Table } from 'dexie';
import {
  UserProfile,
  UserSettings,
  Subject,
  Task,
  Grade,
  Goal,
  Resource,
  Collection,
  ResearchProject,
  Course,
  Deck,
  Flashcard,
  Quiz,
  QuizAttempt,
  KnowledgeTopic,
  Project,
  ProjectTask,
  ChatSession,
  NotificationItem,
  ActivityLog
} from '../types/models';

export class NoesisOrbisDB extends Dexie {
  profiles!: Table<UserProfile, string>;
  settings!: Table<UserSettings, string>;
  subjects!: Table<Subject, string>;
  tasks!: Table<Task, string>;
  grades!: Table<Grade, string>;
  goals!: Table<Goal, string>;
  resources!: Table<Resource, string>;
  collections!: Table<Collection, string>;
  researches!: Table<ResearchProject, string>;
  courses!: Table<Course, string>;
  decks!: Table<Deck, string>;
  flashcards!: Table<Flashcard, string>;
  quizzes!: Table<Quiz, string>;
  quizAttempts!: Table<QuizAttempt, string>;
  topics!: Table<KnowledgeTopic, string>;
  projects!: Table<Project, string>;
  projectTasks!: Table<ProjectTask, string>;
  chatSessions!: Table<ChatSession, string>;
  notifications!: Table<NotificationItem, string>;
  activityLogs!: Table<ActivityLog, string>;

  constructor() {
    super('NoesisOrbisDB');
    this.version(1).stores({
      profiles: 'id, name',
      settings: 'profileId',
      subjects: 'id, profileId, linkedCourseId',
      tasks: 'id, profileId, subjectId, status, dueDate',
      grades: 'id, profileId, subjectId',
      goals: 'id, profileId, department',
      resources: 'id, profileId, collectionId, category, favorite',
      collections: 'id, profileId',
      researches: 'id, profileId, status',
      courses: 'id, profileId, difficulty, favorite',
      decks: 'id, profileId, linkedCourseId',
      flashcards: 'id, profileId, deckId, nextReviewDate',
      quizzes: 'id, profileId, linkedCourseId',
      quizAttempts: 'id, profileId, quizId, date',
      topics: 'id, profileId, discipline, favorite',
      projects: 'id, profileId, status, linkedResearchId',
      projectTasks: 'id, profileId, projectId, status',
      chatSessions: 'id, profileId, updatedAt',
      notifications: 'id, profileId, read',
      activityLogs: 'id, profileId, department, timestamp'
    });
  }
}

export const db = new NoesisOrbisDB();

export function createId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function logActivity(profileId: string, department: ActivityLog['department'], action: string) {
  await db.activityLogs.add({
    id: createId('log'),
    profileId,
    department,
    action,
    timestamp: new Date().toISOString()
  });
}

export async function deleteProfileCascade(profileId: string) {
  await db.transaction(
    'rw',
    [
      db.profiles,
      db.settings,
      db.subjects,
      db.tasks,
      db.grades,
      db.goals,
      db.resources,
      db.collections,
      db.researches,
      db.courses,
      db.decks,
      db.flashcards,
      db.quizzes,
      db.quizAttempts,
      db.topics,
      db.projects,
      db.projectTasks,
      db.chatSessions,
      db.notifications,
      db.activityLogs
    ],
    async () => {
      await db.profiles.delete(profileId);
      await db.settings.delete(profileId);
      await db.subjects.where('profileId').equals(profileId).delete();
      await db.tasks.where('profileId').equals(profileId).delete();
      await db.grades.where('profileId').equals(profileId).delete();
      await db.goals.where('profileId').equals(profileId).delete();
      await db.resources.where('profileId').equals(profileId).delete();
      await db.collections.where('profileId').equals(profileId).delete();
      await db.researches.where('profileId').equals(profileId).delete();
      await db.courses.where('profileId').equals(profileId).delete();
      await db.decks.where('profileId').equals(profileId).delete();
      await db.flashcards.where('profileId').equals(profileId).delete();
      await db.quizzes.where('profileId').equals(profileId).delete();
      await db.quizAttempts.where('profileId').equals(profileId).delete();
      await db.topics.where('profileId').equals(profileId).delete();
      await db.projects.where('profileId').equals(profileId).delete();
      await db.projectTasks.where('profileId').equals(profileId).delete();
      await db.chatSessions.where('profileId').equals(profileId).delete();
      await db.notifications.where('profileId').equals(profileId).delete();
      await db.activityLogs.where('profileId').equals(profileId).delete();
    }
  );
}

export async function exportProfileBackup(profileId: string) {
  const profile = await db.profiles.get(profileId);
  if (!profile) throw new Error('Profile not found');
  const settings = await db.settings.get(profileId);
  const data = {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    profile,
    settings,
    subjects: await db.subjects.where('profileId').equals(profileId).toArray(),
    tasks: await db.tasks.where('profileId').equals(profileId).toArray(),
    grades: await db.grades.where('profileId').equals(profileId).toArray(),
    goals: await db.goals.where('profileId').equals(profileId).toArray(),
    resources: await db.resources.where('profileId').equals(profileId).toArray(),
    collections: await db.collections.where('profileId').equals(profileId).toArray(),
    researches: await db.researches.where('profileId').equals(profileId).toArray(),
    courses: await db.courses.where('profileId').equals(profileId).toArray(),
    decks: await db.decks.where('profileId').equals(profileId).toArray(),
    flashcards: await db.flashcards.where('profileId').equals(profileId).toArray(),
    quizzes: await db.quizzes.where('profileId').equals(profileId).toArray(),
    quizAttempts: await db.quizAttempts.where('profileId').equals(profileId).toArray(),
    topics: await db.topics.where('profileId').equals(profileId).toArray(),
    projects: await db.projects.where('profileId').equals(profileId).toArray(),
    projectTasks: await db.projectTasks.where('profileId').equals(profileId).toArray(),
    chatSessions: await db.chatSessions.where('profileId').equals(profileId).toArray()
  };
  return JSON.stringify(data, null, 2);
}

export async function importProfileBackup(jsonString: string, targetProfileId: string) {
  const parsed = JSON.parse(jsonString);
  if (!parsed || typeof parsed !== 'object' || !parsed.version) {
    throw new Error('Invalid backup format');
  }
  const remap = <T extends { profileId?: string }>(arr: unknown): T[] => {
    if (!Array.isArray(arr)) return [];
    return arr.map((item) => ({ ...item, profileId: targetProfileId }));
  };

  await db.transaction(
    'rw',
    [
      db.subjects,
      db.tasks,
      db.grades,
      db.goals,
      db.resources,
      db.collections,
      db.researches,
      db.courses,
      db.decks,
      db.flashcards,
      db.quizzes,
      db.quizAttempts,
      db.topics,
      db.projects,
      db.projectTasks,
      db.chatSessions
    ],
    async () => {
      if (parsed.subjects) await db.subjects.bulkPut(remap(parsed.subjects));
      if (parsed.tasks) await db.tasks.bulkPut(remap(parsed.tasks));
      if (parsed.grades) await db.grades.bulkPut(remap(parsed.grades));
      if (parsed.goals) await db.goals.bulkPut(remap(parsed.goals));
      if (parsed.resources) await db.resources.bulkPut(remap(parsed.resources));
      if (parsed.collections) await db.collections.bulkPut(remap(parsed.collections));
      if (parsed.researches) await db.researches.bulkPut(remap(parsed.researches));
      if (parsed.courses) await db.courses.bulkPut(remap(parsed.courses));
      if (parsed.decks) await db.decks.bulkPut(remap(parsed.decks));
      if (parsed.flashcards) await db.flashcards.bulkPut(remap(parsed.flashcards));
      if (parsed.quizzes) await db.quizzes.bulkPut(remap(parsed.quizzes));
      if (parsed.quizAttempts) await db.quizAttempts.bulkPut(remap(parsed.quizAttempts));
      if (parsed.topics) await db.topics.bulkPut(remap(parsed.topics));
      if (parsed.projects) await db.projects.bulkPut(remap(parsed.projects));
      if (parsed.projectTasks) await db.projectTasks.bulkPut(remap(parsed.projectTasks));
      if (parsed.chatSessions) await db.chatSessions.bulkPut(remap(parsed.chatSessions));
    }
  );
}
