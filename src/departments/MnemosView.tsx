import React, { useEffect, useState } from 'react';
import { Plus, Brain, CheckSquare, RotateCcw, Trash2 } from 'lucide-react';
import { db, createId, logActivity } from '../db/database';
import { Course, Deck, Flashcard, Language, Question, Quiz, QuizAttempt } from '../types/models';
import { translations } from '../i18n/translations';
import { EmptyState } from '../components/EmptyState';

interface MnemosViewProps {
  profileId: string;
  lang: Language;
}

export const MnemosView: React.FC<MnemosViewProps> = ({ profileId, lang }) => {
  const t = translations[lang];
  const [subTab, setSubTab] = useState<'decks' | 'quizzes'>('decks');
  const [decks, setDecks] = useState<Deck[]>([]);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedDeck, setSelectedDeck] = useState<Deck | null>(null);
  const [deckTitle, setDeckTitle] = useState('');
  const [deckCourse, setDeckCourse] = useState('');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');

  // Study SM-2
  const [studying, setStudying] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Quizzes
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [quizTitle, setQuizTitle] = useState('');
  const [quizDiff, setQuizDiff] = useState<Quiz['difficulty']>('medium');
  const [qPrompt, setQPrompt] = useState('');
  const [qType, setQType] = useState<Question['type']>('multiple_choice');
  const [qOptions, setQOptions] = useState('');
  const [qCorrect, setQCorrect] = useState('');
  const [draftQuestions, setDraftQuestions] = useState<Question[]>([]);
  const [takingQuiz, setTakingQuiz] = useState<Quiz | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});

  const load = async () => {
    setDecks(await db.decks.where('profileId').equals(profileId).toArray());
    setCards(await db.flashcards.where('profileId').equals(profileId).toArray());
    setCourses(await db.courses.where('profileId').equals(profileId).toArray());
    setQuizzes(await db.quizzes.where('profileId').equals(profileId).toArray());
    setAttempts(await db.quizAttempts.where('profileId').equals(profileId).reverse().toArray());
  };

  useEffect(() => {
    load();
  }, [profileId]);

  const addDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deckTitle.trim()) return;
    const d: Deck = {
      id: createId('deck'),
      profileId,
      title: deckTitle.trim(),
      category: 'General',
      linkedCourseId: deckCourse || undefined
    };
    await db.decks.add(d);
    await logActivity(profileId, 'mnemos', `Deck: ${deckTitle}`);
    setDeckTitle('');
    setSelectedDeck(d);
    load();
  };

  const addCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeck || !front.trim() || !back.trim()) return;
    await db.flashcards.add({
      id: createId('card'),
      profileId,
      deckId: selectedDeck.id,
      front: front.trim(),
      back: back.trim(),
      interval: 0,
      repetition: 0,
      easeFactor: 2.5,
      nextReviewDate: new Date().toISOString().slice(0, 10)
    });
    setFront('');
    setBack('');
    load();
  };

  // SM-2 Algorithm
  const rateCard = async (card: Flashcard, quality: number) => {
    let { repetition, interval, easeFactor } = card;
    if (quality < 3) {
      repetition = 0;
      interval = 1;
    } else {
      if (repetition === 0) interval = 1;
      else if (repetition === 1) interval = 6;
      else interval = Math.round(interval * easeFactor);
      repetition += 1;
    }
    easeFactor = Math.max(1.3, easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + interval);
    await db.flashcards.update(card.id, {
      repetition,
      interval,
      easeFactor,
      nextReviewDate: nextDate.toISOString().slice(0, 10)
    });
    setFlipped(false);
    const deckCards = cards.filter((c) => c.deckId === selectedDeck?.id);
    if (cardIdx + 1 < deckCards.length) {
      setCardIdx(cardIdx + 1);
    } else {
      setStudying(false);
      setCardIdx(0);
    }
    load();
  };

  const addDraftQuestion = () => {
    if (!qPrompt.trim() || !qCorrect.trim()) return;
    setDraftQuestions([
      ...draftQuestions,
      {
        id: createId('q'),
        type: qType,
        prompt: qPrompt.trim(),
        options:
          qType === 'multiple_choice'
            ? qOptions.split(',').map((o) => o.trim()).filter(Boolean)
            : qType === 'true_false'
            ? ['Verdadero / True', 'Falso / False']
            : undefined,
        correctAnswer: qCorrect.trim()
      }
    ]);
    setQPrompt('');
    setQOptions('');
    setQCorrect('');
  };

  const saveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizTitle.trim() || draftQuestions.length === 0) return;
    await db.quizzes.add({
      id: createId('quiz'),
      profileId,
      title: quizTitle.trim(),
      difficulty: quizDiff,
      questions: draftQuestions
    });
    await logActivity(profileId, 'mnemos', `Quiz: ${quizTitle}`);
    setQuizTitle('');
    setDraftQuestions([]);
    load();
  };

  const submitQuiz = async () => {
    if (!takingQuiz) return;
    let score = 0;
    takingQuiz.questions.forEach((q) => {
      const ans = (quizAnswers[q.id] || '').trim().toLowerCase();
      if (ans === q.correctAnswer.trim().toLowerCase()) score += 1;
    });
    await db.quizAttempts.add({
      id: createId('att'),
      profileId,
      quizId: takingQuiz.id,
      quizTitle: takingQuiz.title,
      score,
      total: takingQuiz.questions.length,
      answers: quizAnswers,
      date: new Date().toISOString()
    });
    setTakingQuiz(null);
    setQuizAnswers({});
    load();
  };

  const currentDeckCards = cards.filter((c) => c.deckId === selectedDeck?.id);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#C5A46D]/20 pb-4">
        <h1 className="text-3xl font-bold text-[#C5A46D]">{t.nav_mnemos}</h1>
        <div className="flex gap-2 mt-4">
          <button
            onClick={() => setSubTab('decks')}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium ${
              subTab === 'decks'
                ? 'bg-[#C5A46D] text-[#101827]'
                : 'bg-[#171717] border border-[#C5A46D]/20'
            }`}
          >
            {t.mnemos_decks}
          </button>
          <button
            onClick={() => setSubTab('quizzes')}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium ${
              subTab === 'quizzes'
                ? 'bg-[#C5A46D] text-[#101827]'
                : 'bg-[#171717] border border-[#C5A46D]/20'
            }`}
          >
            {t.mnemos_quizzes}
          </button>
        </div>
      </div>

      {subTab === 'decks' && (
        <div className="space-y-6">
          <form
            onSubmit={addDeck}
            className="p-4 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25 flex flex-col sm:flex-row gap-3"
          >
            <input
              required
              placeholder={t.mnemos_new_deck}
              value={deckTitle}
              onChange={(e) => setDeckTitle(e.target.value)}
              className="flex-1 px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            />
            <select
              value={deckCourse}
              onChange={(e) => setDeckCourse(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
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
              className="px-4 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-sm"
            >
              {t.add}
            </button>
          </form>

          {decks.length === 0 ? (
            <EmptyState title={t.empty_state_title} description={t.empty_state_desc} />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="space-y-2.5">
                {decks.map((d) => {
                  const count = cards.filter((c) => c.deckId === d.id).length;
                  return (
                    <div
                      key={d.id}
                      onClick={() => {
                        setSelectedDeck(d);
                        setStudying(false);
                      }}
                      className={`p-4 rounded-xl border cursor-pointer flex justify-between items-center ${
                        selectedDeck?.id === d.id
                          ? 'bg-[#C5A46D]/15 border-[#C5A46D]'
                          : 'bg-[#171717]/80 border-[#C5A46D]/20'
                      }`}
                    >
                      <div>
                        <h3 className="font-semibold">{d.title}</h3>
                        <span className="text-xs text-[#687080]">{count} cards</span>
                      </div>
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          if (confirm(t.confirm_delete)) {
                            await db.decks.delete(d.id);
                            await db.flashcards.where('deckId').equals(d.id).delete();
                            if (selectedDeck?.id === d.id) setSelectedDeck(null);
                            load();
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

              {selectedDeck && (
                <div className="lg:col-span-2 p-6 rounded-xl bg-[#171717]/90 border border-[#C5A46D]/30 space-y-5">
                  <div className="flex justify-between items-center">
                    <h2 className="text-2xl font-bold text-[#C5A46D]">{selectedDeck.title}</h2>
                    {currentDeckCards.length > 0 && !studying && (
                      <button
                        onClick={() => {
                          setStudying(true);
                          setCardIdx(0);
                          setFlipped(false);
                        }}
                        className="px-4 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-xs flex items-center gap-1.5"
                      >
                        <Brain className="w-4 h-4" /> {t.mnemos_study_now}
                      </button>
                    )}
                  </div>

                  {studying && currentDeckCards[cardIdx] ? (
                    <div className="p-8 rounded-2xl bg-[#101827] border border-[#C5A46D] text-center space-y-6">
                      <div className="text-xs text-[#687080]">
                        {cardIdx + 1} / {currentDeckCards.length}
                      </div>
                      <div className="text-2xl font-serif min-h-[90px] flex items-center justify-center">
                        {flipped ? currentDeckCards[cardIdx].back : currentDeckCards[cardIdx].front}
                      </div>
                      {!flipped ? (
                        <button
                          onClick={() => setFlipped(true)}
                          className="px-5 py-2 rounded-lg border border-[#C5A46D] text-[#C5A46D] text-xs flex items-center gap-2 mx-auto"
                        >
                          <RotateCcw className="w-4 h-4" /> Mostrar Respuesta
                        </button>
                      ) : (
                        <div className="flex justify-center gap-2">
                          {[
                            { q: 1, label: 'Difícil (1d)' },
                            { q: 3, label: 'Bien' },
                            { q: 5, label: 'Fácil' }
                          ].map((btn) => (
                            <button
                              key={btn.q}
                              onClick={() => rateCard(currentDeckCards[cardIdx], btn.q)}
                              className="px-4 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-xs"
                            >
                              {btn.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      <form onSubmit={addCard} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          required
                          placeholder="Anverso / Pregunta"
                          value={front}
                          onChange={(e) => setFront(e.target.value)}
                          className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
                        />
                        <input
                          required
                          placeholder="Reverso / Respuesta"
                          value={back}
                          onChange={(e) => setBack(e.target.value)}
                          className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-xs"
                        >
                          {t.mnemos_add_card}
                        </button>
                      </form>
                      <div className="space-y-2">
                        {currentDeckCards.map((c) => (
                          <div
                            key={c.id}
                            className="p-3 rounded-lg bg-[#101827] border border-[#C5A46D]/15 flex justify-between text-xs"
                          >
                            <span>
                              <strong>{c.front}</strong> → {c.back}
                            </span>
                            <span className="text-[#687080]">Next: {c.nextReviewDate}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {subTab === 'quizzes' && (
        <div className="space-y-6">
          {takingQuiz ? (
            <div className="p-6 rounded-xl bg-[#171717] border border-[#C5A46D] space-y-4">
              <h2 className="text-2xl font-bold text-[#C5A46D]">{takingQuiz.title}</h2>
              {takingQuiz.questions.map((q, idx) => (
                <div key={q.id} className="p-4 rounded-lg bg-[#101827] space-y-2">
                  <p className="text-sm font-medium">
                    {idx + 1}. {q.prompt}
                  </p>
                  {q.options ? (
                    <div className="flex flex-wrap gap-2">
                      {q.options.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setQuizAnswers({ ...quizAnswers, [q.id]: opt })}
                          className={`px-3 py-1.5 rounded text-xs border ${
                            quizAnswers[q.id] === opt
                              ? 'bg-[#C5A46D] text-[#101827] border-[#C5A46D]'
                              : 'border-[#C5A46D]/30'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <input
                      value={quizAnswers[q.id] || ''}
                      onChange={(e) => setQuizAnswers({ ...quizAnswers, [q.id]: e.target.value })}
                      className="w-full px-3 py-1.5 rounded bg-[#171717] border border-[#C5A46D]/30 text-sm"
                    />
                  )}
                </div>
              ))}
              <div className="flex gap-3">
                <button
                  onClick={submitQuiz}
                  className="px-5 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-xs"
                >
                  Finalizar y Calificar
                </button>
                <button
                  onClick={() => setTakingQuiz(null)}
                  className="px-4 py-2 rounded-lg border border-[#687080]/40 text-xs"
                >
                  {t.cancel}
                </button>
              </div>
            </div>
          ) : (
            <>
              <form
                onSubmit={saveQuiz}
                className="p-5 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25 space-y-3"
              >
                <h3 className="text-lg font-semibold text-[#C5A46D]">{t.mnemos_new_quiz}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    placeholder={t.title}
                    value={quizTitle}
                    onChange={(e) => setQuizTitle(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
                  />
                  <select
                    value={quizDiff}
                    onChange={(e) => setQuizDiff(e.target.value as Quiz['difficulty'])}
                    className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
                  >
                    <option value="easy">Easy / Fácil</option>
                    <option value="medium">Medium / Media</option>
                    <option value="hard">Hard / Alta</option>
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-[#C5A46D]/15">
                  <select
                    value={qType}
                    onChange={(e) => setQType(e.target.value as Question['type'])}
                    className="px-2 py-2 rounded bg-[#101827] border border-[#C5A46D]/30 text-xs"
                  >
                    <option value="multiple_choice">Selección Múltiple</option>
                    <option value="true_false">Verdadero / Falso</option>
                    <option value="open">Respuesta Abierta</option>
                  </select>
                  <input
                    placeholder="Pregunta"
                    value={qPrompt}
                    onChange={(e) => setQPrompt(e.target.value)}
                    className="px-3 py-2 rounded bg-[#101827] border border-[#C5A46D]/30 text-xs"
                  />
                  {qType === 'multiple_choice' && (
                    <input
                      placeholder="Opciones (coma)"
                      value={qOptions}
                      onChange={(e) => setQOptions(e.target.value)}
                      className="px-3 py-2 rounded bg-[#101827] border border-[#C5A46D]/30 text-xs"
                    />
                  )}
                  <div className="flex gap-2">
                    <input
                      placeholder="Respuesta correcta"
                      value={qCorrect}
                      onChange={(e) => setQCorrect(e.target.value)}
                      className="flex-1 px-3 py-2 rounded bg-[#101827] border border-[#C5A46D]/30 text-xs"
                    />
                    <button
                      type="button"
                      onClick={addDraftQuestion}
                      className="px-3 py-2 rounded bg-[#C5A46D]/25 text-[#C5A46D] text-xs"
                    >
                      + Q
                    </button>
                  </div>
                </div>
                {draftQuestions.length > 0 && (
                  <p className="text-xs text-[#C5A46D]">
                    {draftQuestions.length} preguntas listas para guardar.
                  </p>
                )}
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-xs"
                >
                  {t.save}
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {quizzes.map((qz) => (
                  <div
                    key={qz.id}
                    className="p-4 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25 flex justify-between items-center"
                  >
                    <div>
                      <h4 className="font-semibold">{qz.title}</h4>
                      <span className="text-xs text-[#687080]">
                        {qz.questions.length} Q · {qz.difficulty}
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        setTakingQuiz(qz);
                        setQuizAnswers({});
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#C5A46D] text-[#101827] text-xs font-semibold flex items-center gap-1"
                    >
                      <CheckSquare className="w-3.5 h-3.5" /> {t.mnemos_take_quiz}
                    </button>
                  </div>
                ))}
              </div>

              {attempts.length > 0 && (
                <div className="p-4 rounded-xl bg-[#171717]/60 border border-[#C5A46D]/20">
                  <h4 className="text-sm font-semibold text-[#C5A46D] mb-2">{t.mnemos_attempts}</h4>
                  <ul className="space-y-1 text-xs">
                    {attempts.map((a) => (
                      <li key={a.id} className="flex justify-between">
                        <span>{a.quizTitle}</span>
                        <span className="text-[#C5A46D] font-bold">
                          {a.score} / {a.total} ({new Date(a.date).toLocaleDateString()})
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
