import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  GraduationCap,
  Library,
  Microscope,
  BookOpen,
  Brain,
  Globe,
  FolderKanban,
  Sparkles,
  Settings,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  Wifi,
  WifiOff
} from 'lucide-react';
import { db } from './db/database';
import { DepartmentId, Language, UserProfile, UserSettings } from './types/models';
import { translations } from './i18n/translations';
import { ProfileGate } from './components/ProfileGate';
import { DashboardView } from './departments/DashboardView';
import { AtriumView } from './departments/AtriumView';
import { ArchivumView } from './departments/ArchivumView';
import { NoesisView } from './departments/NoesisView';
import { AcademiaView } from './departments/AcademiaView';
import { MnemosView } from './departments/MnemosView';
import { OrbisView } from './departments/OrbisView';
import { NexusView } from './departments/NexusView';
import { SapientiaView } from './departments/SapientiaView';
import { SettingsView } from './departments/SettingsView';

export function App() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [lang, setLang] = useState<Language>('es');
  const [dept, setDept] = useState<DepartmentId>('dashboard');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [online, setOnline] = useState<boolean>(navigator.onLine);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  const handleSelectProfile = async (p: UserProfile) => {
    setProfile(p);
    let st = await db.settings.get(p.id);
    if (!st) {
      st = {
        profileId: p.id,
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
      };
      await db.settings.put(st);
    }
    setSettings(st);
    setLang(st.language);
    setDept('dashboard');
  };

  const updateSettings = async (next: UserSettings) => {
    setSettings(next);
    setLang(next.language);
    await db.settings.put(next);
  };

  if (!profile || !settings) {
    return <ProfileGate onSelectProfile={handleSelectProfile} lang={lang} setLang={setLang} />;
  }

  const t = translations[lang];
  const isDark = settings.theme === 'dark';

  const navItems: { id: DepartmentId; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: t.nav_dashboard, icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'atrium', label: t.nav_atrium, icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'archivum', label: t.nav_archivum, icon: <Library className="w-4 h-4" /> },
    { id: 'noesis', label: t.nav_noesis, icon: <Microscope className="w-4 h-4" /> },
    { id: 'academia', label: t.nav_academia, icon: <BookOpen className="w-4 h-4" /> },
    { id: 'mnemos', label: t.nav_mnemos, icon: <Brain className="w-4 h-4" /> },
    { id: 'orbis', label: t.nav_orbis, icon: <Globe className="w-4 h-4" /> },
    { id: 'nexus', label: t.nav_nexus, icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'sapientia', label: t.nav_sapientia, icon: <Sparkles className="w-4 h-4" /> },
    { id: 'settings', label: t.nav_settings, icon: <Settings className="w-4 h-4" /> }
  ];

  return (
    <div
      className={`min-h-screen flex flex-col md:flex-row transition-colors ${
        isDark ? 'dark bg-[#101827] text-[#F2EBDD]' : 'bg-[#F2EBDD] text-[#171717]'
      }`}
    >
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 border-b border-[#C5A46D]/25 bg-[#171717] text-[#F2EBDD]">
        <span className="font-serif font-bold tracking-wider text-[#C5A46D]">{t.app_title}</span>
        <button onClick={() => setMobileMenu(!mobileMenu)}>
          {mobileMenu ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          mobileMenu ? 'block' : 'hidden'
        } md:flex md:w-72 md:flex-col justify-between bg-[#171717] text-[#F2EBDD] border-r border-[#C5A46D]/25 p-5 shrink-0`}
      >
        <div>
          <div className="mb-6 pb-4 border-b border-[#C5A46D]/20">
            <div className="font-serif text-2xl font-bold tracking-wider text-[#C5A46D]">
              {t.app_title}
            </div>
            <div className="text-[10px] uppercase tracking-widest text-[#687080]">{t.app_slogan}</div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setDept(item.id);
                  setMobileMenu(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition text-left ${
                  dept === item.id
                    ? 'bg-[#C5A46D] text-[#101827] font-semibold'
                    : 'text-[#F2EBDD]/80 hover:bg-[#101827]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="pt-5 mt-6 border-t border-[#C5A46D]/20 space-y-3 text-xs">
          <div className="flex items-center justify-between text-[#687080]">
            <span className="flex items-center gap-1.5">
              {online ? (
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-[#C5A46D]" />
              )}
              {online ? t.online_status : t.offline_ready}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() =>
                  updateSettings({ ...settings, language: lang === 'es' ? 'en' : 'es' })
                }
                className="px-2 py-0.5 rounded border border-[#C5A46D]/30 text-[#C5A46D]"
              >
                {lang.toUpperCase()}
              </button>
              <button
                onClick={() =>
                  updateSettings({ ...settings, theme: isDark ? 'light' : 'dark' })
                }
                className="p-1 rounded border border-[#C5A46D]/30 text-[#C5A46D]"
              >
                {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <button
            onClick={() => setProfile(null)}
            className="w-full py-2 px-3 rounded-lg border border-[#C5A46D]/30 text-[#C5A46D] hover:bg-[#C5A46D]/10 flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" /> {t.switch_profile}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10 max-w-6xl w-full mx-auto">
        {dept === 'dashboard' && (
          <DashboardView
            profile={profile}
            settings={settings}
            onUpdateSettings={updateSettings}
            onNavigate={setDept}
            lang={lang}
          />
        )}
        {dept === 'atrium' && <AtriumView profileId={profile.id} lang={lang} />}
        {dept === 'archivum' && <ArchivumView profileId={profile.id} lang={lang} />}
        {dept === 'noesis' && <NoesisView profileId={profile.id} lang={lang} />}
        {dept === 'academia' && <AcademiaView profileId={profile.id} lang={lang} />}
        {dept === 'mnemos' && <MnemosView profileId={profile.id} lang={lang} />}
        {dept === 'orbis' && <OrbisView profileId={profile.id} lang={lang} />}
        {dept === 'nexus' && <NexusView profileId={profile.id} lang={lang} />}
        {dept === 'sapientia' && <SapientiaView profileId={profile.id} lang={lang} />}
        {dept === 'settings' && (
          <SettingsView
            profile={profile}
            settings={settings}
            onUpdateSettings={updateSettings}
            onSignOut={() => setProfile(null)}
            lang={lang}
          />
        )}
      </main>
    </div>
  );
}

export default App;
