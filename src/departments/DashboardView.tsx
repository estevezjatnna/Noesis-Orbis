import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Library,
  Microscope,
  GraduationCap,
  Brain,
  Globe,
  FolderKanban,
  Sparkles,
  Calendar,
  SlidersHorizontal,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { db } from '../db/database';
import {
  ActivityLog,
  Course,
  DepartmentId,
  Language,
  Project,
  Task,
  UserProfile,
  UserSettings
} from '../types/models';
import { translations } from '../i18n/translations';

interface DashboardViewProps {
  profile: UserProfile;
  settings: UserSettings;
  onUpdateSettings: (s: UserSettings) => void;
  onNavigate: (dept: DepartmentId) => void;
  lang: Language;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  settings,
  onUpdateSettings,
  onNavigate,
  lang
}) => {
  const t = translations[lang];
  const [tasks, setTasks] = useState<Task[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [counts, setCounts] = useState({ resources: 0, researches: 0, cards: 0, topics: 0 });
  const [customizing, setCustomizing] = useState(false);

  useEffect(() => {
    const load = async () => {
      const pid = profile.id;
      const [allTasks, allCourses, allProjects, allLogs, resCount, reschCount, cardCount, topCount] =
        await Promise.all([
          db.tasks.where('profileId').equals(pid).toArray(),
          db.courses.where('profileId').equals(pid).toArray(),
          db.projects.where('profileId').equals(pid).toArray(),
          db.activityLogs.where('profileId').equals(pid).reverse().limit(8).toArray(),
          db.resources.where('profileId').equals(pid).count(),
          db.researches.where('profileId').equals(pid).count(),
          db.flashcards.where('profileId').equals(pid).count(),
          db.topics.where('profileId').equals(pid).count()
        ]);
      setTasks(allTasks.filter((tk) => tk.status !== 'completed').slice(0, 5));
      setCourses(allCourses.slice(0, 4));
      setProjects(allProjects.slice(0, 4));
      setLogs(allLogs);
      setCounts({
        resources: resCount,
        researches: reschCount,
        cards: cardCount,
        topics: topCount
      });
    };
    load();
  }, [profile.id]);

  const toggleWidget = (key: keyof UserSettings['dashboardWidgets']) => {
    const next: UserSettings = {
      ...settings,
      dashboardWidgets: {
        ...settings.dashboardWidgets,
        [key]: !settings.dashboardWidgets[key]
      }
    };
    onUpdateSettings(next);
  };

  const quickDepts: { id: DepartmentId; label: string; icon: React.ReactNode; desc: string }[] = [
    { id: 'atrium', label: 'ATRIUM', icon: <GraduationCap className="w-5 h-5" />, desc: t.atrium_subjects },
    { id: 'archivum', label: 'ARCHIVUM', icon: <Library className="w-5 h-5" />, desc: t.archivum_collections },
    { id: 'noesis', label: 'NOESIS', icon: <Microscope className="w-5 h-5" />, desc: t.noesis_sources },
    { id: 'academia', label: 'ACADEMIA', icon: <BookOpen className="w-5 h-5" />, desc: t.academia_path },
    { id: 'mnemos', label: 'MNEMOS', icon: <Brain className="w-5 h-5" />, desc: 'SM-2 & Quizzes' },
    { id: 'orbis', label: 'ORBIS', icon: <Globe className="w-5 h-5" />, desc: t.orbis_verified },
    { id: 'nexus', label: 'NEXUS', icon: <FolderKanban className="w-5 h-5" />, desc: t.nexus_kanban },
    { id: 'sapientia', label: 'SAPIENTIA', icon: <Sparkles className="w-5 h-5" />, desc: 'Local AI' }
  ];

  const w = settings.dashboardWidgets;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#C5A46D]/20 pb-5">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#C5A46D]">{t.nav_dashboard}</p>
          <h1 className="text-3xl font-bold mt-1">
            {t.welcome_back} <span className="text-[#C5A46D]">{profile.name}</span>
          </h1>
          <p className="text-sm text-[#687080]">{profile.title}</p>
        </div>
        <button
          onClick={() => setCustomizing(!customizing)}
          className="self-start sm:self-auto px-3.5 py-2 rounded-lg border border-[#C5A46D]/40 text-xs font-medium text-[#C5A46D] hover:bg-[#C5A46D]/10 flex items-center gap-2"
        >
          <SlidersHorizontal className="w-4 h-4" /> {t.dash_customize}
        </button>
      </div>

      {customizing && (
        <div className="p-4 rounded-xl bg-[#171717]/90 border border-[#C5A46D]/30 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          {(Object.keys(w) as (keyof UserSettings['dashboardWidgets'])[]).map((key) => (
            <label key={key} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={w[key]}
                onChange={() => toggleWidget(key)}
                className="accent-[#C5A46D]"
              />
              <span>{key.replace('show', '')}</span>
            </label>
          ))}
        </div>
      )}

      {w.showStats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'ARCHIVUM', val: counts.resources, dept: 'archivum' as DepartmentId },
            { label: 'NOESIS', val: counts.researches, dept: 'noesis' as DepartmentId },
            { label: 'MNEMOS', val: counts.cards, dept: 'mnemos' as DepartmentId },
            { label: 'ORBIS', val: counts.topics, dept: 'orbis' as DepartmentId }
          ].map((stat) => (
            <button
              key={stat.label}
              onClick={() => onNavigate(stat.dept)}
              className="p-5 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25 hover:border-[#C5A46D] text-left transition"
            >
              <div className="text-xs tracking-widest text-[#687080]">{stat.label}</div>
              <div className="text-3xl font-serif font-bold text-[#C5A46D] mt-1">{stat.val}</div>
            </button>
          ))}
        </div>
      )}

      {w.showQuickAccess && (
        <div>
          <h2 className="text-xl font-semibold text-[#C5A46D] mb-3">{t.dash_quick_access}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quickDepts.map((d) => (
              <button
                key={d.id}
                onClick={() => onNavigate(d.id)}
                className="p-4 rounded-xl bg-[#171717]/70 border border-[#C5A46D]/20 hover:border-[#C5A46D] transition flex flex-col gap-2 text-left"
              >
                <div className="text-[#C5A46D]">{d.icon}</div>
                <div className="font-semibold text-sm tracking-wide">{d.label}</div>
                <div className="text-xs text-[#687080]">{d.desc}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {w.showUpcomingTasks && (
          <div className="p-5 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-[#C5A46D]">{t.dash_upcoming_tasks}</h2>
              <button onClick={() => onNavigate('atrium')} className="text-xs text-[#C5A46D] underline">
                ATRIUM
              </button>
            </div>
            {tasks.length === 0 ? (
              <p className="text-xs text-[#687080]">{t.empty_state_desc}</p>
            ) : (
              <ul className="space-y-2.5">
                {tasks.map((tk) => (
                  <li
                    key={tk.id}
                    className="p-3 rounded-lg bg-[#101827]/70 border border-[#C5A46D]/15 flex items-center justify-between text-sm"
                  >
                    <span className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#C5A46D]" />
                      {tk.title}
                    </span>
                    <span className="text-xs text-[#687080]">{tk.dueDate || '—'}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {w.showActiveCourses && (
          <div className="p-5 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-[#C5A46D]">{t.dash_active_courses}</h2>
              <button onClick={() => onNavigate('academia')} className="text-xs text-[#C5A46D] underline">
                ACADEMIA
              </button>
            </div>
            {courses.length === 0 ? (
              <p className="text-xs text-[#687080]">{t.empty_state_desc}</p>
            ) : (
              <ul className="space-y-2.5">
                {courses.map((c) => {
                  const done = c.lessons.filter((l) => l.completed).length;
                  const pct = c.lessons.length ? Math.round((done / c.lessons.length) * 100) : 0;
                  return (
                    <li key={c.id} className="p-3 rounded-lg bg-[#101827]/70 border border-[#C5A46D]/15">
                      <div className="flex justify-between text-sm mb-1.5">
                        <span className="font-medium">{c.title}</span>
                        <span className="text-xs text-[#C5A46D]">{pct}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-[#171717] rounded-full overflow-hidden">
                        <div className="h-full bg-[#C5A46D]" style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {w.showRecentProjects && (
          <div className="p-5 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-[#C5A46D]">{t.dash_recent_projects}</h2>
              <button onClick={() => onNavigate('nexus')} className="text-xs text-[#C5A46D] underline">
                NEXUS
              </button>
            </div>
            {projects.length === 0 ? (
              <p className="text-xs text-[#687080]">{t.empty_state_desc}</p>
            ) : (
              <ul className="space-y-2.5">
                {projects.map((p) => (
                  <li
                    key={p.id}
                    className="p-3 rounded-lg bg-[#101827]/70 border border-[#C5A46D]/15 flex justify-between items-center text-sm"
                  >
                    <span>{p.title}</span>
                    <span className="text-xs px-2 py-0.5 rounded bg-[#C5A46D]/20 text-[#C5A46D]">
                      {p.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {w.showCalendar && (
          <div className="p-5 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="w-5 h-5 text-[#C5A46D]" />
              <h2 className="text-xl font-semibold text-[#C5A46D]">{t.dash_activity}</h2>
            </div>
            {logs.length === 0 ? (
              <p className="text-xs text-[#687080]">{t.empty_state_desc}</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {logs.map((l) => (
                  <li key={l.id} className="flex items-center justify-between text-[#687080]">
                    <span className="flex items-center gap-2 text-[#F2EBDD]/85">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#C5A46D]" />
                      <strong className="uppercase text-[#C5A46D]">[{l.department}]</strong> {l.action}
                    </span>
                    <span>{new Date(l.timestamp).toLocaleDateString()}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
