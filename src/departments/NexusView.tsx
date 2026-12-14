import React, { useEffect, useState } from 'react';
import { Plus, Trash2, ArrowRight } from 'lucide-react';
import { db, createId, logActivity } from '../db/database';
import { Language, Project, ProjectTask, ResearchProject } from '../types/models';
import { translations } from '../i18n/translations';
import { EmptyState } from '../components/EmptyState';

interface NexusViewProps {
  profileId: string;
  lang: Language;
}

const COLUMNS: ProjectTask['status'][] = ['backlog', 'todo', 'in_progress', 'done'];

export const NexusView: React.FC<NexusViewProps> = ({ profileId, lang }) => {
  const t = translations[lang];
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [researches, setResearches] = useState<ResearchProject[]>([]);
  const [selected, setSelected] = useState<Project | null>(null);

  const [pTitle, setPTitle] = useState('');
  const [pDate, setPDate] = useState('');
  const [pResearch, setPResearch] = useState('');
  const [cardTitle, setCardTitle] = useState('');

  const load = async () => {
    const allP = await db.projects.where('profileId').equals(profileId).toArray();
    setProjects(allP);
    setTasks(await db.projectTasks.where('profileId').equals(profileId).toArray());
    setResearches(await db.researches.where('profileId').equals(profileId).toArray());
    if (selected) {
      setSelected(allP.find((p) => p.id === selected.id) || null);
    }
  };

  useEffect(() => {
    load();
  }, [profileId]);

  const addProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pTitle.trim()) return;
    const proj: Project = {
      id: createId('proj'),
      profileId,
      title: pTitle.trim(),
      description: '',
      objectives: '',
      dueDate: pDate,
      priority: 'medium',
      status: 'active',
      linkedResearchId: pResearch || undefined,
      linkedResourceIds: [],
      history: []
    };
    await db.projects.add(proj);
    await logActivity(profileId, 'nexus', `Project: ${pTitle}`);
    setPTitle('');
    setPDate('');
    setPResearch('');
    setSelected(proj);
    load();
  };

  const addKanbanCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !cardTitle.trim()) return;
    await db.projectTasks.add({
      id: createId('ptk'),
      profileId,
      projectId: selected.id,
      title: cardTitle.trim(),
      status: 'todo',
      priority: 'medium',
      subtasks: []
    });
    setCardTitle('');
    load();
  };

  const advanceStatus = async (pt: ProjectTask) => {
    const idx = COLUMNS.indexOf(pt.status);
    const next = COLUMNS[(idx + 1) % COLUMNS.length];
    await db.projectTasks.update(pt.id, { status: next });
    load();
  };

  const projectCards = tasks.filter((tk) => tk.projectId === selected?.id);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#C5A46D]/20 pb-4">
        <h1 className="text-3xl font-bold text-[#C5A46D]">{t.nav_nexus}</h1>
      </div>

      <form
        onSubmit={addProject}
        className="p-4 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25 grid grid-cols-1 sm:grid-cols-4 gap-3"
      >
        <input
          required
          placeholder={t.nexus_new_project}
          value={pTitle}
          onChange={(e) => setPTitle(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
        />
        <input
          type="date"
          value={pDate}
          onChange={(e) => setPDate(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
        />
        <select
          value={pResearch}
          onChange={(e) => setPResearch(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
        >
          <option value="">{t.nexus_link_research}</option>
          {researches.map((r) => (
            <option key={r.id} value={r.id}>
              {r.title}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-sm flex items-center justify-center gap-1"
        >
          <Plus className="w-4 h-4" /> {t.add}
        </button>
      </form>

      {projects.length === 0 ? (
        <EmptyState title={t.empty_state_title} description={t.empty_state_desc} />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-3">
            {projects.map((p) => {
              const linked = researches.find((r) => r.id === p.linkedResearchId);
              return (
                <div
                  key={p.id}
                  onClick={() => setSelected(p)}
                  className={`p-4 rounded-xl border cursor-pointer flex items-center gap-4 ${
                    selected?.id === p.id
                      ? 'bg-[#C5A46D]/15 border-[#C5A46D]'
                      : 'bg-[#171717]/80 border-[#C5A46D]/20'
                  }`}
                >
                  <div>
                    <div className="font-semibold">{p.title}</div>
                    {linked && (
                      <div className="text-[11px] text-[#C5A46D]">NOESIS: {linked.title}</div>
                    )}
                  </div>
                  <button
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (confirm(t.confirm_delete)) {
                        await db.projects.delete(p.id);
                        await db.projectTasks.where('projectId').equals(p.id).delete();
                        if (selected?.id === p.id) setSelected(null);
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

          {selected && (
            <div className="space-y-4">
              <form onSubmit={addKanbanCard} className="flex gap-2 max-w-md">
                <input
                  required
                  placeholder="Nueva tarjeta Kanban..."
                  value={cardTitle}
                  onChange={(e) => setCardTitle(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg bg-[#171717] border border-[#C5A46D]/30 text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-xs"
                >
                  + Card
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {COLUMNS.map((col) => (
                  <div
                    key={col}
                    className="p-4 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/20 min-h-[220px]"
                  >
                    <h4 className="text-xs uppercase tracking-widest text-[#C5A46D] font-bold mb-3">
                      {col.replace('_', ' ')}
                    </h4>
                    <div className="space-y-2">
                      {projectCards
                        .filter((c) => c.status === col)
                        .map((c) => (
                          <div
                            key={c.id}
                            className="p-3 rounded-lg bg-[#101827] border border-[#C5A46D]/20 flex justify-between items-center text-xs"
                          >
                            <span>{c.title}</span>
                            <button
                              onClick={() => advanceStatus(c)}
                              title="Mover estado"
                              className="text-[#C5A46D] hover:scale-110 transition"
                            >
                              <ArrowRight className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
