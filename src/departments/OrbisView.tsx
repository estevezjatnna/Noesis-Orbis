import React, { useEffect, useState } from 'react';
import { Globe, ShieldCheck, PenTool, Star, Trash2, Link2 } from 'lucide-react';
import { db, createId, logActivity } from '../db/database';
import { KnowledgeTopic, Language } from '../types/models';
import { translations } from '../i18n/translations';
import { EmptyState } from '../components/EmptyState';

interface OrbisViewProps {
  profileId: string;
  lang: Language;
}

export const OrbisView: React.FC<OrbisViewProps> = ({ profileId, lang }) => {
  const t = translations[lang];
  const [topics, setTopics] = useState<KnowledgeTopic[]>([]);
  const [disciplineFilter, setDisciplineFilter] = useState<string>('all');
  const [title, setTitle] = useState('');
  const [discipline, setDiscipline] = useState<KnowledgeTopic['discipline']>('sciences');
  const [subcat, setSubcat] = useState('');
  const [verified, setVerified] = useState('');
  const [personal, setPersonal] = useState('');

  const load = async () => {
    setTopics(await db.topics.where('profileId').equals(profileId).toArray());
  };

  useEffect(() => {
    load();
  }, [profileId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await db.topics.add({
      id: createId('top'),
      profileId,
      discipline,
      subcategory: subcat.trim() || 'General',
      title: title.trim(),
      verifiedSummary: verified.trim(),
      personalNotes: personal.trim(),
      collectionName: 'Atlas General',
      favorite: false,
      relatedTopicIds: []
    });
    await logActivity(profileId, 'orbis', `Topic: ${title}`);
    setTitle('');
    setSubcat('');
    setVerified('');
    setPersonal('');
    load();
  };

  const filtered =
    disciplineFilter === 'all' ? topics : topics.filter((tp) => tp.discipline === disciplineFilter);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#C5A46D]/20 pb-4">
        <h1 className="text-3xl font-bold text-[#C5A46D] flex items-center gap-2">
          <Globe className="w-7 h-7" /> {t.nav_orbis}
        </h1>
        <div className="flex flex-wrap gap-2 mt-4">
          {(['all', 'sciences', 'humanities', 'arts', 'technology'] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDisciplineFilter(d)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium ${
                disciplineFilter === d
                  ? 'bg-[#C5A46D] text-[#101827]'
                  : 'bg-[#171717] border border-[#C5A46D]/20'
              }`}
            >
              {d === 'all' ? t.all : t[`orbis_${d}`]}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="p-5 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25 space-y-3"
      >
        <h3 className="text-lg font-semibold text-[#C5A46D]">{t.orbis_new_topic}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            required
            placeholder={`${t.title} *`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
          />
          <select
            value={discipline}
            onChange={(e) => setDiscipline(e.target.value as KnowledgeTopic['discipline'])}
            className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
          >
            <option value="sciences">{t.orbis_sciences}</option>
            <option value="humanities">{t.orbis_humanities}</option>
            <option value="arts">{t.orbis_arts}</option>
            <option value="technology">{t.orbis_technology}</option>
          </select>
          <input
            placeholder="Subcategoría / Subcategory"
            value={subcat}
            onChange={(e) => setSubcat(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <textarea
            rows={2}
            placeholder={t.orbis_verified}
            value={verified}
            onChange={(e) => setVerified(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#101827] border border-emerald-500/30 text-sm"
          />
          <textarea
            rows={2}
            placeholder={t.orbis_personal}
            value={personal}
            onChange={(e) => setPersonal(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-xs"
        >
          {t.save}
        </button>
      </form>

      {filtered.length === 0 ? (
        <EmptyState title={t.empty_state_title} description={t.empty_state_desc} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((tp) => (
            <div
              key={tp.id}
              className="p-5 rounded-xl bg-[#171717]/85 border border-[#C5A46D]/25 space-y-3"
            >
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[#C5A46D]">
                    {t[`orbis_${tp.discipline}`]} · {tp.subcategory}
                  </span>
                  <h3 className="text-xl font-bold">{tp.title}</h3>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={async () => {
                      await db.topics.update(tp.id, { favorite: !tp.favorite });
                      load();
                    }}
                    className={tp.favorite ? 'text-[#C5A46D]' : 'text-[#687080]'}
                  >
                    <Star className="w-4 h-4" />
                  </button>
                  <button
                    onClick={async () => {
                      if (confirm(t.confirm_delete)) {
                        await db.topics.delete(tp.id);
                        load();
                      }
                    }}
                    className="text-[#687080] hover:text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {tp.verifiedSummary && (
                <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-xs">
                  <div className="text-emerald-400 font-semibold flex items-center gap-1 mb-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> {t.orbis_verified}
                  </div>
                  <p>{tp.verifiedSummary}</p>
                </div>
              )}

              {tp.personalNotes && (
                <div className="p-3 rounded-lg bg-[#101827] border border-[#C5A46D]/25 text-xs">
                  <div className="text-[#C5A46D] font-semibold flex items-center gap-1 mb-1">
                    <PenTool className="w-3.5 h-3.5" /> {t.orbis_personal}
                  </div>
                  <p>{tp.personalNotes}</p>
                </div>
              )}

              {topics.length > 1 && (
                <div className="pt-2 border-t border-[#C5A46D]/15 flex items-center gap-2 text-xs">
                  <Link2 className="w-3.5 h-3.5 text-[#C5A46D]" />
                  <select
                    value=""
                    onChange={async (e) => {
                      const targetId = e.target.value;
                      if (!targetId || tp.relatedTopicIds.includes(targetId)) return;
                      await db.topics.update(tp.id, {
                        relatedTopicIds: [...tp.relatedTopicIds, targetId]
                      });
                      load();
                    }}
                    className="bg-[#101827] border border-[#C5A46D]/25 rounded px-2 py-1 text-xs"
                  >
                    <option value="">+ {t.orbis_relations}</option>
                    {topics
                      .filter((other) => other.id !== tp.id)
                      .map((other) => (
                        <option key={other.id} value={other.id}>
                          {other.title}
                        </option>
                      ))}
                  </select>
                  <div className="flex flex-wrap gap-1">
                    {tp.relatedTopicIds.map((rid) => {
                      const rel = topics.find((x) => x.id === rid);
                      return rel ? (
                        <span
                          key={rid}
                          className="px-2 py-0.5 rounded bg-[#C5A46D]/15 text-[#C5A46D] text-[11px]"
                        >
                          {rel.title}
                        </span>
                      ) : null;
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
