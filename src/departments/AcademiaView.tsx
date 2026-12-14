import React, { useEffect, useState } from 'react';
import { Plus, Star, CheckCircle2, PlayCircle, Trash2 } from 'lucide-react';
import { db, createId, logActivity } from '../db/database';
import { Course, Language, Lesson } from '../types/models';
import { translations } from '../i18n/translations';
import { EmptyState } from '../components/EmptyState';

interface AcademiaViewProps {
  profileId: string;
  lang: Language;
}

export const AcademiaView: React.FC<AcademiaViewProps> = ({ profileId, lang }) => {
  const t = translations[lang];
  const [courses, setCourses] = useState<Course[]>([]);
  const [selected, setSelected] = useState<Course | null>(null);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [userAns, setUserAns] = useState('');
  const [feedback, setFeedback] = useState('');

  // Course creation
  const [cTitle, setCTitle] = useState('');
  const [cPath, setCPath] = useState('');
  const [cDiff, setCDiff] = useState<Course['difficulty']>('beginner');

  // Lesson creation
  const [lMod, setLMod] = useState('');
  const [lTitle, setLTitle] = useState('');
  const [lContent, setLContent] = useState('');
  const [lPrompt, setLPrompt] = useState('');
  const [lAnswer, setLAnswer] = useState('');

  const load = async () => {
    const all = await db.courses.where('profileId').equals(profileId).toArray();
    setCourses(all);
    if (selected) {
      const fresh = all.find((c) => c.id === selected.id) || null;
      setSelected(fresh);
    }
  };

  useEffect(() => {
    load();
  }, [profileId]);

  const addCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cTitle.trim()) return;
    const course: Course = {
      id: createId('crs'),
      profileId,
      title: cTitle.trim(),
      category: 'General',
      learningPath: cPath.trim() || 'Core Track',
      difficulty: cDiff,
      description: '',
      lessons: [],
      favorite: false
    };
    await db.courses.add(course);
    await logActivity(profileId, 'academia', `Course: ${cTitle}`);
    setCTitle('');
    setCPath('');
    setSelected(course);
    load();
  };

  const addLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !lTitle.trim()) return;
    const lesson: Lesson = {
      id: createId('les'),
      moduleTitle: lMod.trim() || 'Módulo 1',
      title: lTitle.trim(),
      content: lContent.trim(),
      exercisePrompt: lPrompt.trim(),
      exerciseAnswer: lAnswer.trim(),
      completed: false
    };
    const updated: Course = {
      ...selected,
      lessons: [...selected.lessons, lesson],
      lastLessonId: selected.lastLessonId || lesson.id
    };
    await db.courses.put(updated);
    setLTitle('');
    setLContent('');
    setLPrompt('');
    setLAnswer('');
    setSelected(updated);
    load();
  };

  const openLesson = async (course: Course, lesson: Lesson) => {
    setActiveLesson(lesson);
    setUserAns('');
    setFeedback('');
    await db.courses.update(course.id, { lastLessonId: lesson.id });
    load();
  };

  const completeLesson = async () => {
    if (!selected || !activeLesson) return;
    const updatedLessons = selected.lessons.map((l) =>
      l.id === activeLesson.id ? { ...l, completed: true } : l
    );
    const updated = { ...selected, lessons: updatedLessons, lastLessonId: activeLesson.id };
    await db.courses.put(updated);
    setActiveLesson({ ...activeLesson, completed: true });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#C5A46D]/20 pb-4">
        <h1 className="text-3xl font-bold text-[#C5A46D]">{t.nav_academia}</h1>
      </div>

      <form
        onSubmit={addCourse}
        className="p-4 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25 grid grid-cols-1 sm:grid-cols-4 gap-3"
      >
        <input
          required
          placeholder={t.academia_new_course}
          value={cTitle}
          onChange={(e) => setCTitle(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
        />
        <input
          placeholder={t.academia_path}
          value={cPath}
          onChange={(e) => setCPath(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
        />
        <select
          value={cDiff}
          onChange={(e) => setCDiff(e.target.value as Course['difficulty'])}
          className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
        >
          <option value="beginner">Beginner / Inicial</option>
          <option value="intermediate">Intermediate / Intermedio</option>
          <option value="advanced">Advanced / Avanzado</option>
        </select>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-sm flex items-center justify-center gap-1"
        >
          <Plus className="w-4 h-4" /> {t.add}
        </button>
      </form>

      {courses.length === 0 ? (
        <EmptyState title={t.empty_state_title} description={t.empty_state_desc} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-3">
            {courses.map((c) => {
              const done = c.lessons.filter((l) => l.completed).length;
              const pct = c.lessons.length ? Math.round((done / c.lessons.length) * 100) : 0;
              return (
                <div
                  key={c.id}
                  onClick={() => {
                    setSelected(c);
                    setActiveLesson(null);
                  }}
                  className={`p-4 rounded-xl border cursor-pointer ${
                    selected?.id === c.id
                      ? 'bg-[#C5A46D]/15 border-[#C5A46D]'
                      : 'bg-[#171717]/80 border-[#C5A46D]/20'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="text-[11px] uppercase text-[#C5A46D]">
                      {c.difficulty} · {c.learningPath}
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          await db.courses.update(c.id, { favorite: !c.favorite });
                          load();
                        }}
                        className={c.favorite ? 'text-[#C5A46D]' : 'text-[#687080]'}
                      >
                        <Star className="w-4 h-4" />
                      </button>
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          if (confirm(t.confirm_delete)) {
                            await db.courses.delete(c.id);
                            if (selected?.id === c.id) setSelected(null);
                            load();
                          }
                        }}
                        className="text-[#687080] hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <h3 className="text-lg font-semibold mt-1">{c.title}</h3>
                  <div className="mt-2 flex items-center gap-2 text-xs text-[#687080]">
                    <div className="flex-1 h-1.5 bg-[#101827] rounded-full overflow-hidden">
                      <div className="h-full bg-[#C5A46D]" style={{ width: `${pct}%` }} />
                    </div>
                    <span>{pct}%</span>
                  </div>
                  {c.lessons.length > 0 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelected(c);
                        const target =
                          c.lessons.find((l) => l.id === c.lastLessonId) || c.lessons[0];
                        openLesson(c, target);
                      }}
                      className="mt-3 text-xs text-[#C5A46D] flex items-center gap-1 font-medium"
                    >
                      <PlayCircle className="w-3.5 h-3.5" /> {t.academia_resume}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {selected && (
            <div className="lg:col-span-2 p-6 rounded-xl bg-[#171717]/90 border border-[#C5A46D]/30 space-y-5">
              <h2 className="text-2xl font-bold text-[#C5A46D]">{selected.title}</h2>

              {activeLesson ? (
                <div className="space-y-4 p-4 rounded-xl bg-[#101827] border border-[#C5A46D]/25">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs text-[#C5A46D]">{activeLesson.moduleTitle}</span>
                      <h3 className="text-xl font-semibold">{activeLesson.title}</h3>
                    </div>
                    <button
                      onClick={() => setActiveLesson(null)}
                      className="text-xs text-[#687080] underline"
                    >
                      ← Index
                    </button>
                  </div>
                  <p className="text-sm whitespace-pre-line leading-relaxed">{activeLesson.content}</p>
                  {activeLesson.exercisePrompt && (
                    <div className="p-4 rounded-lg bg-[#171717] border border-[#C5A46D]/25 space-y-2">
                      <div className="text-xs font-semibold text-[#C5A46D]">{t.academia_exercise}</div>
                      <p className="text-sm">{activeLesson.exercisePrompt}</p>
                      <div className="flex gap-2">
                        <input
                          value={userAns}
                          onChange={(e) => setUserAns(e.target.value)}
                          className="flex-1 px-3 py-1.5 rounded bg-[#101827] border border-[#C5A46D]/30 text-sm"
                        />
                        <button
                          onClick={() => {
                            const ok =
                              userAns.trim().toLowerCase() ===
                              activeLesson.exerciseAnswer.trim().toLowerCase();
                            setFeedback(
                              ok
                                ? '✓ Correcto / Correct'
                                : `→ ${activeLesson.exerciseAnswer}`
                            );
                          }}
                          className="px-3 py-1.5 rounded bg-[#C5A46D] text-[#101827] text-xs font-semibold"
                        >
                          {t.academia_verify}
                        </button>
                      </div>
                      {feedback && <p className="text-xs text-[#C5A46D]">{feedback}</p>}
                    </div>
                  )}
                  <button
                    onClick={completeLesson}
                    className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {activeLesson.completed ? 'Completada' : 'Marcar como completada'}
                  </button>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    {selected.lessons.map((l) => (
                      <button
                        key={l.id}
                        onClick={() => openLesson(selected, l)}
                        className="w-full p-3 rounded-lg bg-[#101827] border border-[#C5A46D]/20 hover:border-[#C5A46D] flex justify-between items-center text-left text-sm"
                      >
                        <span>
                          <span className="text-xs text-[#687080] mr-2">[{l.moduleTitle}]</span>
                          {l.title}
                        </span>
                        {l.completed && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                      </button>
                    ))}
                  </div>

                  <form
                    onSubmit={addLesson}
                    className="border-t border-[#C5A46D]/20 pt-4 space-y-3"
                  >
                    <h4 className="text-sm font-semibold text-[#C5A46D]">{t.academia_add_lesson}</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        placeholder="Módulo / Module"
                        value={lMod}
                        onChange={(e) => setLMod(e.target.value)}
                        className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
                      />
                      <input
                        required
                        placeholder={`${t.title} *`}
                        value={lTitle}
                        onChange={(e) => setLTitle(e.target.value)}
                        className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
                      />
                    </div>
                    <textarea
                      required
                      rows={3}
                      placeholder="Contenido educativo / Educational content"
                      value={lContent}
                      onChange={(e) => setLContent(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        placeholder="Pregunta ejercicio (opcional)"
                        value={lPrompt}
                        onChange={(e) => setLPrompt(e.target.value)}
                        className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
                      />
                      <input
                        placeholder="Respuesta esperada"
                        value={lAnswer}
                        onChange={(e) => setLAnswer(e.target.value)}
                        className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-xs"
                    >
                      {t.academia_add_lesson}
                    </button>
                  </form>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
