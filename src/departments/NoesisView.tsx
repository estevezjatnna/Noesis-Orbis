import React, { useEffect, useState } from 'react';
import { Plus, Trash2, FileText, History } from 'lucide-react';
import { db, createId, logActivity } from '../db/database';
import { Language, ResearchProject, Resource } from '../types/models';
import { translations } from '../i18n/translations';
import { EmptyState } from '../components/EmptyState';

interface NoesisViewProps {
  profileId: string;
  lang: Language;
}

export const NoesisView: React.FC<NoesisViewProps> = ({ profileId, lang }) => {
  const t = translations[lang];
  const [items, setItems] = useState<ResearchProject[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [selected, setSelected] = useState<ResearchProject | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [linkResId, setLinkResId] = useState('');

  const load = async () => {
    const all = await db.researches.where('profileId').equals(profileId).toArray();
    setItems(all);
    setResources(await db.resources.where('profileId').equals(profileId).toArray());
    if (selected) {
      setSelected(all.find((i) => i.id === selected.id) || null);
    }
  };

  useEffect(() => {
    load();
  }, [profileId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: ResearchProject = {
      id: createId('resch'),
      profileId,
      title: newTitle.trim(),
      description: newDesc.trim(),
      researchQuestions: [],
      objectives: [],
      sources: [],
      notes: '',
      findings: '',
      conclusions: '',
      status: 'active',
      history: [
        { id: createId('h'), timestamp: new Date().toISOString(), action: 'Dossier created' }
      ],
      updatedAt: new Date().toISOString()
    };
    await db.researches.add(item);
    await logActivity(profileId, 'noesis', `Research: ${newTitle}`);
    setNewTitle('');
    setNewDesc('');
    setSelected(item);
    load();
  };

  const saveDossier = async (updated: ResearchProject, logAction: string) => {
    const next: ResearchProject = {
      ...updated,
      updatedAt: new Date().toISOString(),
      history: [
        { id: createId('h'), timestamp: new Date().toISOString(), action: logAction },
        ...updated.history
      ]
    };
    await db.researches.put(next);
    setSelected(next);
    load();
  };

  const attachArchivumSource = () => {
    if (!selected || !linkResId) return;
    const res = resources.find((r) => r.id === linkResId);
    if (!res) return;
    const updated: ResearchProject = {
      ...selected,
      sources: [
        ...selected.sources,
        {
          id: createId('src'),
          title: res.title,
          citation: `${res.author} (${res.year})`,
          resourceId: res.id
        }
      ]
    };
    setLinkResId('');
    saveDossier(updated, `Linked ARCHIVUM source: ${res.title}`);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#C5A46D]/20 pb-4">
        <h1 className="text-3xl font-bold text-[#C5A46D]">{t.nav_noesis}</h1>
      </div>

      <form
        onSubmit={handleCreate}
        className="p-4 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25 flex flex-col sm:flex-row gap-3"
      >
        <input
          required
          placeholder={t.noesis_new_research}
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          className="flex-1 px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
        />
        <input
          placeholder={t.description}
          value={newDesc}
          onChange={(e) => setNewDesc(e.target.value)}
          className="flex-1 px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-sm flex items-center gap-1"
        >
          <Plus className="w-4 h-4" /> {t.add}
        </button>
      </form>

      {items.length === 0 ? (
        <EmptyState title={t.empty_state_title} description={t.empty_state_desc} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-2.5">
            {items.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelected(item)}
                className={`p-4 rounded-xl border cursor-pointer transition flex justify-between items-start ${
                  selected?.id === item.id
                    ? 'bg-[#C5A46D]/15 border-[#C5A46D]'
                    : 'bg-[#171717]/80 border-[#C5A46D]/20'
                }`}
              >
                <div>
                  <span className="text-[11px] uppercase text-[#C5A46D]">{item.status}</span>
                  <h3 className="font-semibold text-lg">{item.title}</h3>
                  <p className="text-xs text-[#687080] line-clamp-2">{item.description}</p>
                </div>
                <button
                  onClick={async (e) => {
                    e.stopPropagation();
                    if (confirm(t.confirm_delete)) {
                      await db.researches.delete(item.id);
                      if (selected?.id === item.id) setSelected(null);
                      load();
                    }
                  }}
                  className="text-[#687080] hover:text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {selected && (
            <div className="lg:col-span-2 p-6 rounded-xl bg-[#171717]/90 border border-[#C5A46D]/30 space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-2 border-b border-[#C5A46D]/20 pb-3">
                <h2 className="text-2xl font-bold text-[#C5A46D] flex items-center gap-2">
                  <FileText className="w-5 h-5" /> {selected.title}
                </h2>
                <select
                  value={selected.status}
                  onChange={(e) =>
                    saveDossier(
                      { ...selected, status: e.target.value as ResearchProject['status'] },
                      `Status -> ${e.target.value}`
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-xs"
                >
                  <option value="planning">Planning</option>
                  <option value="active">Active</option>
                  <option value="review">Review</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-[#C5A46D] block mb-1">{t.noesis_questions}</label>
                <textarea
                  rows={2}
                  value={selected.researchQuestions.join('
')}
                  onChange={(e) =>
                    setSelected({ ...selected, researchQuestions: e.target.value.split('
') })
                  }
                  className="w-full p-2.5 rounded-lg bg-[#101827] border border-[#C5A46D]/25 text-sm"
                />
              </div>

              <div>
                <label className="text-xs text-[#C5A46D] block mb-1">{t.noesis_findings}</label>
                <textarea
                  rows={3}
                  value={selected.findings}
                  onChange={(e) => setSelected({ ...selected, findings: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-[#101827] border border-[#C5A46D]/25 text-sm"
                />
              </div>

              <div>
                <label className="text-xs text-[#C5A46D] block mb-1">{t.noesis_conclusions}</label>
                <textarea
                  rows={2}
                  value={selected.conclusions}
                  onChange={(e) => setSelected({ ...selected, conclusions: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-[#101827] border border-[#C5A46D]/25 text-sm"
                />
              </div>

              <button
                onClick={() => saveDossier(selected, 'Dossier content updated')}
                className="px-4 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-xs"
              >
                {t.save}
              </button>

              <div className="border-t border-[#C5A46D]/20 pt-4">
                <h4 className="text-xs font-semibold text-[#C5A46D] mb-2">{t.noesis_sources}</h4>
                <div className="flex gap-2 mb-3">
                  <select
                    value={linkResId}
                    onChange={(e) => setLinkResId(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-xs"
                  >
                    <option value="">{t.noesis_link_resource}</option>
                    {resources.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title} ({r.author})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={attachArchivumSource}
                    className="px-3 py-1.5 rounded-lg bg-[#C5A46D]/20 text-[#C5A46D] text-xs"
                  >
                    + {t.add}
                  </button>
                </div>
                <ul className="space-y-1 text-xs">
                  {selected.sources.map((s) => (
                    <li key={s.id} className="text-[#F2EBDD]/85">
                      • {s.title} — <span className="text-[#687080]">{s.citation}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-[#C5A46D]/20 pt-3">
                <h4 className="text-xs text-[#687080] flex items-center gap-1.5 mb-2">
                  <History className="w-3.5 h-3.5" /> {t.noesis_history}
                </h4>
                <ul className="space-y-1 text-[11px] text-[#687080]">
                  {selected.history.slice(0, 5).map((h) => (
                    <li key={h.id}>
                      {new Date(h.timestamp).toLocaleString()} — {h.action}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
