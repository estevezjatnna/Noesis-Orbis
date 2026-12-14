import React, { useEffect, useState } from 'react';
import { Star, Trash2, Quote, Plus, Search } from 'lucide-react';
import { db, createId, logActivity } from '../db/database';
import { Language, Resource } from '../types/models';
import { translations } from '../i18n/translations';
import { EmptyState } from '../components/EmptyState';

interface ArchivumViewProps {
  profileId: string;
  lang: Language;
}

export const ArchivumView: React.FC<ArchivumViewProps> = ({ profileId, lang }) => {
  const t = translations[lang];
  const [resources, setResources] = useState<Resource[]>([]);
  const [query, setQuery] = useState('');
  const [onlyFav, setOnlyFav] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [year, setYear] = useState('');
  const [type, setType] = useState<Resource['type']>('article');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState('');
  const [personalNotes, setPersonalNotes] = useState('');
  const [activeCitation, setActiveCitation] = useState<Resource | null>(null);

  const load = async () => {
    setResources(await db.resources.where('profileId').equals(profileId).toArray());
  };

  useEffect(() => {
    load();
  }, [profileId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await db.resources.add({
      id: createId('res'),
      profileId,
      title: title.trim(),
      author: author.trim() || 'Anon.',
      year: year.trim() || 's.f.',
      type,
      category: category.trim() || 'General',
      tags: tags
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      content: '',
      personalNotes: personalNotes.trim(),
      favorite: false,
      createdAt: new Date().toISOString()
    });
    await logActivity(profileId, 'archivum', `Resource: ${title}`);
    setTitle('');
    setAuthor('');
    setYear('');
    setCategory('');
    setTags('');
    setPersonalNotes('');
    setShowForm(false);
    load();
  };

  const filtered = resources.filter((r) => {
    if (onlyFav && !r.favorite) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      r.title.toLowerCase().includes(q) ||
      r.author.toLowerCase().includes(q) ||
      r.category.toLowerCase().includes(q) ||
      r.tags.some((tg) => tg.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#C5A46D]/20 pb-4">
        <h1 className="text-3xl font-bold text-[#C5A46D]">{t.nav_archivum}</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-xs flex items-center gap-2 self-start"
        >
          <Plus className="w-4 h-4" /> {t.archivum_new_resource}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="p-5 rounded-xl bg-[#171717] border border-[#C5A46D]/30 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              placeholder={`${t.title} *`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            />
            <input
              placeholder="Autor / Author"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            />
            <input
              placeholder="Año / Year"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as Resource['type'])}
              className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            >
              <option value="book">Book / Libro</option>
              <option value="article">Article / Artículo</option>
              <option value="paper">Paper / Tesis</option>
              <option value="note">Note / Apunte</option>
              <option value="video">Video / Multimedia</option>
            </select>
            <input
              placeholder="Categoría / Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            />
            <input
              placeholder={t.archivum_tags}
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
            />
          </div>
          <textarea
            rows={2}
            placeholder={t.archivum_personal_notes}
            value={personalNotes}
            onChange={(e) => setPersonalNotes(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-xs"
            >
              {t.save}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-lg border border-[#687080]/40 text-xs"
            >
              {t.cancel}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#687080] absolute left-3 top-3" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search}
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#171717] border border-[#C5A46D]/25 text-sm"
          />
        </div>
        <button
          onClick={() => setOnlyFav(!onlyFav)}
          className={`px-4 py-2 rounded-lg border text-xs flex items-center gap-1.5 ${
            onlyFav
              ? 'bg-[#C5A46D] text-[#101827] border-[#C5A46D]'
              : 'border-[#C5A46D]/30 text-[#C5A46D]'
          }`}
        >
          <Star className="w-4 h-4" /> {t.favorites}
        </button>
      </div>

      {activeCitation && (
        <div className="p-4 rounded-xl bg-[#171717] border border-[#C5A46D] text-xs space-y-2">
          <div className="flex justify-between items-center">
            <strong className="text-[#C5A46D]">{t.archivum_citation}</strong>
            <button onClick={() => setActiveCitation(null)} className="text-[#687080]">
              ✕
            </button>
          </div>
          <p>
            <strong>APA 7:</strong> {activeCitation.author} ({activeCitation.year}).{' '}
            <em>{activeCitation.title}</em>. [{activeCitation.type.toUpperCase()}].
          </p>
          <p>
            <strong>MLA 9:</strong> {activeCitation.author}. <em>{activeCitation.title}</em>,{' '}
            {activeCitation.year}.
          </p>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          title={t.empty_state_title}
          description={t.empty_state_desc}
          actionLabel={t.archivum_new_resource}
          onAction={() => setShowForm(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((r) => (
            <div
              key={r.id}
              className="p-5 rounded-xl bg-[#171717]/80 border border-[#C5A46D]/25 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex justify-between items-start">
                  <span className="text-[11px] uppercase tracking-wider text-[#C5A46D]">
                    {r.type} · {r.category}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setActiveCitation(r)}
                      title={t.archivum_citation}
                      className="text-[#687080] hover:text-[#C5A46D]"
                    >
                      <Quote className="w-4 h-4" />
                    </button>
                    <button
                      onClick={async () => {
                        await db.resources.update(r.id, { favorite: !r.favorite });
                        load();
                      }}
                      className={r.favorite ? 'text-[#C5A46D]' : 'text-[#687080]'}
                    >
                      <Star className="w-4 h-4" />
                    </button>
                    <button
                      onClick={async () => {
                        if (confirm(t.confirm_delete)) {
                          await db.resources.delete(r.id);
                          load();
                        }
                      }}
                      className="text-[#687080] hover:text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <h3 className="text-xl font-semibold mt-1">{r.title}</h3>
                <p className="text-xs text-[#687080]">
                  {r.author} ({r.year})
                </p>
                {r.personalNotes && (
                  <p className="text-xs mt-2 p-2.5 rounded bg-[#101827]/70 text-[#F2EBDD]/85">
                    {r.personalNotes}
                  </p>
                )}
              </div>
              {r.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {r.tags.map((tg) => (
                    <span
                      key={tg}
                      className="text-[11px] px-2 py-0.5 rounded-full bg-[#C5A46D]/15 text-[#C5A46D]"
                    >
                      #{tg}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
