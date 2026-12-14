import React, { useEffect, useState } from 'react';
import { Shield, UserPlus, Lock, Sparkles, ArrowRight } from 'lucide-react';
import { db, createId } from '../db/database';
import { hashPasscode, verifyPasscode } from '../crypto/security';
import { Language, UserProfile } from '../types/models';
import { translations } from '../i18n/translations';

interface ProfileGateProps {
  onSelectProfile: (profile: UserProfile) => void;
  lang: Language;
  setLang: (l: Language) => void;
}

const AVATAR_COLORS = ['#C5A46D', '#3B82F6', '#10B981', '#8B5CF6', '#EC4899', '#F59E0B'];

export const ProfileGate: React.FC<ProfileGateProps> = ({ onSelectProfile, lang, setLang }) => {
  const t = translations[lang];
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [passcode, setPasscode] = useState('');
  const [selectedLocked, setSelectedLocked] = useState<UserProfile | null>(null);
  const [unlockInput, setUnlockInput] = useState('');
  const [error, setError] = useState('');

  const loadProfiles = async () => {
    const all = await db.profiles.toArray();
    setProfiles(all);
    if (all.length === 0) setShowCreate(true);
  };

  useEffect(() => {
    loadProfiles();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    let passwordHash: string | undefined;
    let passwordSalt: string | undefined;
    if (passcode.trim()) {
      const hashed = await hashPasscode(passcode.trim());
      passwordHash = hashed.hash;
      passwordSalt = hashed.salt;
    }
    const newProfile: UserProfile = {
      id: createId('prof'),
      name: name.trim(),
      title: title.trim() || (lang === 'es' ? 'Investigador Independiente' : 'Independent Scholar'),
      avatarColor: AVATAR_COLORS[profiles.length % AVATAR_COLORS.length],
      passwordHash,
      passwordSalt,
      createdAt: new Date().toISOString()
    };
    await db.profiles.add(newProfile);
    await db.settings.put({
      profileId: newProfile.id,
      language: lang,
      theme: 'dark',
      dashboardWidgets: {
        showStats: true,
        showUpcomingTasks: true,
        showActiveCourses: true,
        showRecentProjects: true,
        showCalendar: true,
        showQuickAccess: true
      }
    });
    onSelectProfile(newProfile);
  };

  const handleProfileClick = (p: UserProfile) => {
    setError('');
    if (p.passwordHash && p.passwordSalt) {
      setSelectedLocked(p);
      setUnlockInput('');
    } else {
      onSelectProfile(p);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLocked || !selectedLocked.passwordHash || !selectedLocked.passwordSalt) return;
    const ok = await verifyPasscode(unlockInput, selectedLocked.passwordHash, selectedLocked.passwordSalt);
    if (ok) {
      onSelectProfile(selectedLocked);
    } else {
      setError(t.invalid_passcode);
    }
  };

  return (
    <div className="min-h-screen bg-[#101827] text-[#F2EBDD] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full border border-[#C5A46D] flex items-center justify-center text-[#C5A46D]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-wider text-[#C5A46D]">{t.app_title}</h1>
              <p className="text-xs uppercase tracking-widest text-[#687080]">{t.app_slogan}</p>
            </div>
          </div>
          <div className="flex gap-1 bg-[#171717] p-1 rounded-lg border border-[#C5A46D]/20">
            <button
              onClick={() => setLang('es')}
              className={`px-2.5 py-1 text-xs rounded ${lang === 'es' ? 'bg-[#C5A46D] text-[#101827] font-semibold' : 'text-[#F2EBDD]/70'}`}
            >
              ES
            </button>
            <button
              onClick={() => setLang('en')}
              className={`px-2.5 py-1 text-xs rounded ${lang === 'en' ? 'bg-[#C5A46D] text-[#101827] font-semibold' : 'text-[#F2EBDD]/70'}`}
            >
              EN
            </button>
          </div>
        </div>

        <div className="bg-[#171717] border border-[#C5A46D]/30 rounded-2xl p-8 shadow-2xl">
          <h2 className="text-3xl font-semibold text-[#F2EBDD] mb-2">{t.profile_gate_title}</h2>
          <p className="text-sm text-[#687080] mb-6">{t.profile_gate_subtitle}</p>

          {selectedLocked ? (
            <form onSubmit={handleUnlock} className="space-y-4">
              <div className="p-4 rounded-xl bg-[#101827] border border-[#C5A46D]/30 flex items-center gap-3">
                <Lock className="w-5 h-5 text-[#C5A46D]" />
                <div>
                  <div className="font-medium">{selectedLocked.name}</div>
                  <div className="text-xs text-[#687080]">{selectedLocked.title}</div>
                </div>
              </div>
              <input
                type="password"
                required
                value={unlockInput}
                onChange={(e) => setUnlockInput(e.target.value)}
                placeholder={t.enter_passcode}
                className="w-full px-4 py-3 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-[#F2EBDD] focus:outline-none focus:border-[#C5A46D]"
              />
              {error && <p className="text-xs text-red-400">{error}</p>}
              <div className="flex gap-3">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-sm flex items-center gap-2"
                >
                  {t.unlock} <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedLocked(null)}
                  className="px-4 py-2.5 rounded-lg border border-[#687080]/40 text-sm"
                >
                  {t.cancel}
                </button>
              </div>
            </form>
          ) : (
            <>
              {profiles.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                  {profiles.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => handleProfileClick(p)}
                      className="flex items-center justify-between p-4 rounded-xl bg-[#101827] border border-[#C5A46D]/25 hover:border-[#C5A46D] transition text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-[#101827]"
                          style={{ backgroundColor: p.avatarColor }}
                        >
                          {p.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium text-[#F2EBDD]">{p.name}</div>
                          <div className="text-xs text-[#687080]">{p.title}</div>
                        </div>
                      </div>
                      {p.passwordHash ? (
                        <Lock className="w-4 h-4 text-[#C5A46D]" />
                      ) : (
                        <ArrowRight className="w-4 h-4 text-[#687080]" />
                      )}
                    </button>
                  ))}
                </div>
              )}

              {!showCreate ? (
                <button
                  onClick={() => setShowCreate(true)}
                  className="w-full py-3 rounded-xl border border-dashed border-[#C5A46D]/50 text-[#C5A46D] hover:bg-[#C5A46D]/10 transition flex items-center justify-center gap-2 text-sm font-medium"
                >
                  <UserPlus className="w-4 h-4" /> {t.create_profile}
                </button>
              ) : (
                <form onSubmit={handleCreate} className="space-y-4 border-t border-[#C5A46D]/20 pt-5">
                  <h3 className="text-lg font-semibold text-[#C5A46D]">{t.create_profile}</h3>
                  <div>
                    <label className="block text-xs text-[#687080] mb-1">{t.profile_name} *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm focus:outline-none focus:border-[#C5A46D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#687080] mb-1">{t.profile_role}</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm focus:outline-none focus:border-[#C5A46D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#687080] mb-1 flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-[#C5A46D]" /> {t.profile_passcode}
                    </label>
                    <input
                      type="password"
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-sm focus:outline-none focus:border-[#C5A46D]"
                    />
                    <p className="text-[11px] text-[#687080] mt-1">{t.profile_passcode_hint}</p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-sm"
                    >
                      {t.create_profile}
                    </button>
                    {profiles.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowCreate(false)}
                        className="px-4 py-2.5 rounded-lg border border-[#687080]/40 text-sm"
                      >
                        {t.cancel}
                      </button>
                    )}
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
