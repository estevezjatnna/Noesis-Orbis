import React, { useEffect, useState } from 'react';
import { Sparkles, Send, Info, Plus } from 'lucide-react';
import { db, createId } from '../db/database';
import { ChatMessage, ChatSession, Language } from '../types/models';
import { translations } from '../i18n/translations';

interface SapientiaViewProps {
  profileId: string;
  lang: Language;
}

export const SapientiaView: React.FC<SapientiaViewProps> = ({ profileId, lang }) => {
  const t = translations[lang];
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [active, setActive] = useState<ChatSession | null>(null);
  const [mode, setMode] = useState<ChatSession['mode']>('explain');
  const [input, setInput] = useState('');

  const load = async () => {
    const all = await db.chatSessions.where('profileId').equals(profileId).reverse().toArray();
    setSessions(all);
    if (!active && all.length > 0) setActive(all[0]);
  };

  useEffect(() => {
    load();
  }, [profileId]);

  const startSession = async () => {
    const s: ChatSession = {
      id: createId('chat'),
      profileId,
      title: `Sesión ${new Date().toLocaleTimeString()}`,
      mode,
      messages: [],
      updatedAt: new Date().toISOString()
    };
    await db.chatSessions.add(s);
    setActive(s);
    load();
  };

  const generateLocalResponse = async (prompt: string, currentMode: ChatSession['mode']): Promise<string> => {
    const [tasks, resources, researches, topics] = await Promise.all([
      db.tasks.where('profileId').equals(profileId).toArray(),
      db.resources.where('profileId').equals(profileId).toArray(),
      db.researches.where('profileId').equals(profileId).toArray(),
      db.topics.where('profileId').equals(profileId).toArray()
    ]);

    if (currentMode === 'summarize') {
      const sentences = prompt
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 15);
      const top = sentences.slice(0, 3).join('. ');
      return lang === 'es'
        ? `Resumen extractivo local:
• ${top || prompt.slice(0, 180)}...`
        : `Local extractive summary:
• ${top || prompt.slice(0, 180)}...`;
    }

    if (currentMode === 'study_plan') {
      const pending = tasks.filter((tk) => tk.status !== 'completed');
      return lang === 'es'
        ? `Plan de estudio sugerido según tu base local:
• Tareas pendientes en ATRIUM: ${pending.length}
• Recursos en ARCHIVUM: ${resources.length}
• Recomendación: Dedica bloques de 45 min a tus tareas prioritarias y repasa tus mazos en MNEMOS.`
        : `Suggested study plan from your local database:
• Pending ATRIUM tasks: ${pending.length}
• ARCHIVUM resources: ${resources.length}
• Recommendation: Use 45-min deep work blocks followed by SM-2 review in MNEMOS.`;
    }

    if (currentMode === 'questions') {
      return lang === 'es'
        ? `Preguntas de autoevaluación generadas sobre "${prompt}":
1. ¿Cuáles son los principios fundamentales de ${prompt}?
2. ¿Cómo se relaciona ${prompt} con tus registros en ORBIS (${topics.length} temas)?
3. ¿Qué evidencia respalda las hipótesis principales en torno a ${prompt}?`
        : `Self-assessment questions generated for "${prompt}":
1. What are the core principles of ${prompt}?
2. How does ${prompt} connect with your ORBIS entries (${topics.length} topics)?
3. What evidence supports the main hypotheses surrounding ${prompt}?`;
    }

    if (currentMode === 'research') {
      return lang === 'es'
        ? `Análisis de apoyo en NOESIS (${researches.length} expedientes activos, ${resources.length} fuentes en ARCHIVUM):
Para "${prompt}", te sugiero estructurar una pregunta principal verificable, vincular tus fuentes en ARCHIVUM y registrar hallazgos parciales en tu expediente.`
        : `NOESIS research support (${researches.length} active dossiers, ${resources.length} ARCHIVUM sources):
For "${prompt}", structure a falsifiable primary research question, link your ARCHIVUM references, and log incremental findings.`;
    }

    const matchedTopic = topics.find((tp) =>
      tp.title.toLowerCase().includes(prompt.toLowerCase())
    );
    if (matchedTopic) {
      return `[ORBIS] ${matchedTopic.title}: ${matchedTopic.verifiedSummary || matchedTopic.personalNotes}`;
    }

    return lang === 'es'
      ? `[Modo Básico Local] Consulta registrada sobre "${prompt}". Actualmente cuentas con ${resources.length} recursos en ARCHIVUM y ${topics.length} fichas en ORBIS. Puedes configurar un proveedor externo en Perfil y Seguridad cuando lo desees.`
      : `[Local Basic Mode] Query logged for "${prompt}". You currently hold ${resources.length} ARCHIVUM resources and ${topics.length} ORBIS entries. You may configure an external AI endpoint in Profile & Security.`;
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    let session = active;
    if (!session) {
      session = {
        id: createId('chat'),
        profileId,
        title: input.slice(0, 28),
        mode,
        messages: [],
        updatedAt: new Date().toISOString()
      };
      await db.chatSessions.add(session);
    }
    const userMsg: ChatMessage = {
      id: createId('msg'),
      role: 'user',
      content: input.trim(),
      timestamp: new Date().toISOString()
    };
    const replyText = await generateLocalResponse(input.trim(), mode);
    const botMsg: ChatMessage = {
      id: createId('msg'),
      role: 'assistant',
      content: replyText,
      timestamp: new Date().toISOString()
    };
    const updated: ChatSession = {
      ...session,
      mode,
      messages: [...session.messages, userMsg, botMsg],
      updatedAt: new Date().toISOString()
    };
    await db.chatSessions.put(updated);
    setActive(updated);
    setInput('');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#C5A46D]/20 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-[#C5A46D] flex items-center gap-2">
            <Sparkles className="w-7 h-7" /> {t.nav_sapientia}
          </h1>
          <p className="text-xs text-[#687080] flex items-center gap-1.5 mt-1">
            <Info className="w-3.5 h-3.5 text-[#C5A46D]" /> {t.sapientia_notice}
          </p>
        </div>
        <button
          onClick={startSession}
          className="px-3.5 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-xs flex items-center gap-1.5 self-start"
        >
          <Plus className="w-4 h-4" /> {t.sapientia_new_chat}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="space-y-2">
          {sessions.map((s) => (
            <button
              key={s.id}
              onClick={() => setActive(s)}
              className={`w-full p-3 rounded-xl border text-left text-xs ${
                active?.id === s.id
                  ? 'bg-[#C5A46D]/15 border-[#C5A46D]'
                  : 'bg-[#171717]/80 border-[#C5A46D]/20'
              }`}
            >
              <div className="font-semibold truncate">{s.title}</div>
              <div className="text-[10px] text-[#687080] mt-0.5">
                {new Date(s.updatedAt).toLocaleDateString()}
              </div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-3 p-5 rounded-xl bg-[#171717]/90 border border-[#C5A46D]/30 flex flex-col justify-between min-h-[420px]">
          <div className="flex flex-wrap gap-2 pb-3 border-b border-[#C5A46D]/15">
            {(
              [
                ['explain', 'Explicar Concepto'],
                ['research', 'Apoyo Investigación'],
                ['questions', 'Generar Preguntas'],
                ['study_plan', 'Plan de Estudio'],
                ['summarize', 'Resumir Texto']
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-3 py-1 rounded-full text-xs ${
                  mode === m
                    ? 'bg-[#C5A46D] text-[#101827] font-semibold'
                    : 'bg-[#101827] text-[#F2EBDD]/75'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto py-4 space-y-3 max-h-[320px]">
            {active?.messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-3.5 rounded-xl text-sm whitespace-pre-line ${
                  msg.role === 'user'
                    ? 'bg-[#C5A46D]/20 border border-[#C5A46D]/30 ml-10'
                    : 'bg-[#101827] border border-[#C5A46D]/15 mr-10'
                }`}
              >
                {msg.content}
              </div>
            ))}
          </div>

          <form onSubmit={handleSend} className="flex gap-2 pt-3 border-t border-[#C5A46D]/20">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.sapientia_placeholder}
              className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-xs flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" /> {t.sapientia_send}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
