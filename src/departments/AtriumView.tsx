import React, { useEffect, useState } from 'react';
import { Plus, Trash2, CheckCircle, Award, Target } from 'lucide-react';
import { db, createId, logActivity } from '../db/database';
import { Course, Goal, Grade, Language, Subject, Task } from '../types/models';
import { translations } from '../i18n/translations';
import { EmptyState } from '../components/EmptyState';

interface AtriumViewProps {
  profileId: string;
  lang: Language;
}

export const AtriumView: React.FC<AtriumViewProps> = ({ profileId, lang }) => {
  const t = translations[lang];
  const [tab, setTab] = useState<'subjects' | 'tasks' | 'grades' | 'goals'>('subjects');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);

  // Forms
  const [subName, setSubName] = useState('');
  const [subProf, setSubProf] = useState('');
  const [subSched, setSubSched] = useState('');
  const [subCourse, setSubCourse] = useState('');

  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState('');
  const [taskDate, setTaskDate] = useState('');

  const [gradeSubject, setGradeSubject] = useState('');
  const [gradeTitle, setGradeTitle] = useState('');
  const [gradeScore, setGradeScore] = useState('');
  const [gradeMax, setGradeMax] = useState('100');
  const [gradeWeight, setGradeWeight] = useState('1');

  const [goalTitle, setGoalTitle] = useState('');
  const [goalDeadline, setGoalDeadline] = useState('');

  const loadAll = async () => {
    setSubjects(await db.subjects.where('profileId').equals(profileId).toArray());
    setTasks(await db.tasks.where('profileId').equals(profileId).toArray());
    setGrades(await db.grades.where('profileId').equals(profileId).toArray());
    setGoals(await db.goals.where('profileId').equals(profileId).toArray());
    setCourses(await db.courses.where('profileId').equals(profileId).toArray());
  };

  useEffect(() => {
    loadAll();
  }, [profileId]);

  const addSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName.trim()) return;
    await db.subjects.add({
      id: createId('subj'),
      profileId,
      name: subName.trim(),
      code: subName.trim().slice(0, 4).toUpperCase(),
      professor: subProf.trim(),
      schedule: subSched.trim(),
      color: '#C5A46D',
      linkedCourseId: subCourse || undefined
    });
    await logActivity(profileId, 'atrium', `Subject: ${subName}`);
    setSubName('');
    setSubProf('');
    setSubSched('');
    setSubCourse('');
    loadAll();
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await db.tasks.add({
      id: createId('task'),
      profileId,
      subjectId: taskSubject || undefined,
      title: taskTitle.trim(),
      description: '',
      dueDate: taskDate,
      priority: 'medium',
      status: 'pending'
    });
    await logActivity(profileId, 'atrium', `Task: ${taskTitle}`);
    setTaskTitle('');
    setTaskDate('');
    loadAll();
  };

  const toggleTask = async (tk: Task) => {
    const next = tk.status === 'completed' ? 'pending' : 'completed';
    await db.tasks.update(tk.id, { status: next });
    loadAll();
  };

  const addGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradeTitle.trim() || !gradeSubject) return;
    await db.grades.add({
      id: createId('grd'),
      profileId,
      subjectId: gradeSubject,
      title: gradeTitle.trim(),
      score: Number(gradeScore) || 0,
      maxScore: Number(gradeMax) || 100,
      weight: Number(gradeWeight) || 1,
      date: new Date().toISOString().slice(0, 10)
    });
    await logActivity(profileId, 'atrium', `Grade: ${gradeTitle}`);
    setGradeTitle('');
    setGradeScore('');
    loadAll();
  };

  const addGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    await db.goals.add({
      id: createId('goal'),
      profileId,
      title: goalTitle.trim(),
      department: 'atrium',
      progress: 0,
      deadline: goalDeadline,
      completed: false
    });
    setGoalTitle('');
    setGoalDeadline('');
    loadAll();
  };

  const weightedAvg = (() => {
    if (grades.length === 0) return null;
    let totalWeighted = 0;
    let totalWeights = 0;
    grades.forEach((g) => {
      const pct = g.maxScore > 0 ? (g.score / g.maxScore) * 100 : 0;
      totalWeighted += pct * g.weight;
      totalWeights += g.weight;
    });
    return totalWeights > 0 ? (totalWeighted / totalWeights).toFixed(2) : null;
  })();

  return (
    <div className="space-y-6">
      <div className="border-b border-[#C5A46D]/20 pb-4">
        <h1 className="text-3xl font-bold text-[#C5A46D]">{t.nav_atrium}</h1>
        <div className="flex flex-wrap gap-2 mt-4">
          {(['subjects', 'tasks', 'grades', 'goals'] as const).map((k) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium transition ${
                tab === k
                  ? 'bg-[#C5A46D] text-[#101827]'
                  : 'bg-[#171717] text-[#F2EBDD]/80 border border-[#C5A46D]/20'
              }`}
            >
              {t[`atrium_${k}`]}
            </button>
          ))}
        </div>
      </div>

      {tab === 'subjects' && (
        <div className="space-y-6">
          <form
            onSubmit={addSubject}
            className="p-4 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25 grid grid-cols-1 sm:grid-cols-4 gap-3"
          >
            <input
              required
              placeholder={t.atrium_new_subject}
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            />
            <input
              placeholder={t.atrium_professor}
              value={subProf}
              onChange={(e) => setSubProf(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            />
            <input
              placeholder={t.atrium_schedule}
              value={subSched}
              onChange={(e) => setSubSched(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            />
            <div className="flex gap-2">
              <select
                value={subCourse}
                onChange={(e) => setSubCourse(e.target.value)}
                className="flex-1 px-2 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-xs"
              >
                <option value="">{t.atrium_linked_course}</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-sm flex items-center gap-1"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          {subjects.length === 0 ? (
            <EmptyState title={t.empty_state_title} description={t.empty_state_desc} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {subjects.map((s) => {
                const linked = courses.find((c) => c.id === s.linkedCourseId);
                return (
                  <div
                    key={s.id}
                    className="p-5 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25 flex justify-between items-start"
                  >
                    <div>
                      <span className="text-xs text-[#C5A46D] font-mono">{s.code}</span>
                      <h3 className="text-xl font-semibold">{s.name}</h3>
                      <p className="text-xs text-[#687080] mt-1">
                        {s.professor} {s.schedule && `· ${s.schedule}`}
                      </p>
                      {linked && (
                        <span className="inline-block mt-2 text-[11px] px-2 py-0.5 rounded bg-[#C5A46D]/15 text-[#C5A46D]">
                          ACADEMIA: {linked.title}
                        </span>
                      )}
                    </div>
                    <button
                      onClick={async () => {
                        if (confirm(t.confirm_delete)) {
                          await db.subjects.delete(s.id);
                          loadAll();
                        }
                      }}
                      className="text-[#687080] hover:text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'tasks' && (
        <div className="space-y-6">
          <form
            onSubmit={addTask}
            className="p-4 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25 grid grid-cols-1 sm:grid-cols-4 gap-3"
          >
            <input
              required
              placeholder={t.title}
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            />
            <select
              value={taskSubject}
              onChange={(e) => setTaskSubject(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            >
              <option value="">{t.atrium_subjects}</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                type="date"
                value={taskDate}
                onChange={(e) => setTaskDate(e.target.value)}
                className="flex-1 px-2 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-sm"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          {tasks.length === 0 ? (
            <EmptyState title={t.empty_state_title} description={t.empty_state_desc} />
          ) : (
            <div className="space-y-2.5">
              {tasks.map((tk) => {
                const subj = subjects.find((s) => s.id === tk.subjectId);
                return (
                  <div
                    key={tk.id}
                    className="p-4 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/20 flex items-center justify-between"
                  >
                    <button onClick={() => toggleTask(tk)} className="flex items-center gap-3 text-left">
                      <CheckCircle
                        className={`w-5 h-5 ${
                          tk.status === 'completed' ? 'text-emerald-400' : 'text-[#687080]'
                        }`}
                      />
                      <div>
                        <div
                          className={`text-sm font-medium ${
                            tk.status === 'completed' ? 'line-through text-[#687080]' : ''
                          }`}
                        >
                          {tk.title}
                        </div>
                        <div className="text-xs text-[#687080]">
                          {subj ? subj.name : ''} {tk.dueDate && `· ${tk.dueDate}`}
                        </div>
                      </div>
                    </button>
                    <button
                      onClick={async () => {
                        if (confirm(t.confirm_delete)) {
                          await db.tasks.delete(tk.id);
                          loadAll();
                        }
                      }}
                      className="text-[#687080] hover:text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'grades' && (
        <div className="space-y-6">
          {weightedAvg !== null && (
            <div className="p-5 rounded-xl bg-[#171717] border border-[#C5A46D]/40 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Award className="w-6 h-6 text-[#C5A46D]" />
                <span className="font-medium">{t.atrium_gpa}</span>
              </div>
              <span className="text-3xl font-serif font-bold text-[#C5A46D]">{weightedAvg}%</span>
            </div>
          )}
          <form
            onSubmit={addGrade}
            className="p-4 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25 grid grid-cols-1 sm:grid-cols-5 gap-3"
          >
            <select
              required
              value={gradeSubject}
              onChange={(e) => setGradeSubject(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            >
              <option value="">{t.atrium_subjects} *</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder={t.title}
              value={gradeTitle}
              onChange={(e) => setGradeTitle(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            />
            <input
              required
              type="number"
              step="0.01"
              placeholder="Score"
              value={gradeScore}
              onChange={(e) => setGradeScore(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Max (100)"
              value={gradeMax}
              onChange={(e) => setGradeMax(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            />
            <div className="flex gap-2">
              <input
                type="number"
                step="0.1"
                placeholder="Weight"
                value={gradeWeight}
                onChange={(e) => setGradeWeight(e.target.value)}
                className="w-20 px-2 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
              />
              <button
                type="submit"
                className="flex-1 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-sm flex items-center justify-center"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          {grades.length === 0 ? (
            <EmptyState title={t.empty_state_title} description={t.empty_state_desc} />
          ) : (
            <div className="space-y-2">
              {grades.map((g) => {
                const subj = subjects.find((s) => s.id === g.subjectId);
                return (
                  <div
                    key={g.id}
                    className="p-4 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/20 flex justify-between items-center text-sm"
                  >
                    <div>
                      <span className="font-semibold">{g.title}</span>
                      <span className="text-xs text-[#687080] ml-2">({subj?.name})</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-[#C5A46D] font-bold">
                        {g.score} / {g.maxScore}
                      </span>
                      <button
                        onClick={async () => {
                          await db.grades.delete(g.id);
                          loadAll();
                        }}
                        className="text-[#687080] hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'goals' && (
        <div className="space-y-6">
          <form
            onSubmit={addGoal}
            className="p-4 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25 flex flex-col sm:flex-row gap-3"
          >
            <input
              required
              placeholder={t.atrium_goals}
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              className="flex-1 px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            />
            <input
              type="date"
              value={goalDeadline}
              onChange={(e) => setGoalDeadline(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            />
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-sm"
            >
              {t.add}
            </button>
          </form>

          {goals.length === 0 ? (
            <EmptyState title={t.empty_state_title} description={t.empty_state_desc} />
          ) : (
            <div className="space-y-3">
              {goals.map((gl) => (
                <div key={gl.id} className="p-4 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25">
                  <div className="flex justify-between items-center mb-2">
                    <span className="flex items-center gap-2 font-medium text-sm">
                      <Target className="w-4 h-4 text-[#C5A46D]" /> {gl.title}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-[#C5A46D]">{gl.progress}%</span>
                      <button
                        onClick={async () => {
                          await db.goals.delete(gl.id);
                          loadAll();
                        }}
                        className="text-[#687080] hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={gl.progress}
                    onChange={async (e) => {
                      const val = Number(e.target.value);
                      await db.goals.update(gl.id, { progress: val, completed: val === 100 });
                      loadAll();
                    }}
                    className="w-full accent-[#C5A46D]"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
