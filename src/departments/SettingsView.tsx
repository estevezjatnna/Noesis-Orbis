import React, { useState } from 'react';
import { Download, Upload, ShieldAlert, Database } from 'lucide-react';
import { deleteProfileCascade, exportProfileBackup, importProfileBackup } from '../db/database';
import { Language, UserProfile, UserSettings } from '../types/models';
import { translations } from '../i18n/translations';

interface SettingsViewProps {
  profile: UserProfile;
  settings: UserSettings;
  onUpdateSettings: (s: UserSettings) => void;
  onSignOut: () => void;
  lang: Language;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  settings,
  onUpdateSettings,
  onSignOut,
  lang
}) => {
  const t = translations[lang];
  const [statusMsg, setStatusMsg] = useState('');

  const handleExport = async () => {
    const json = await exportProfileBackup(profile.id);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `noesis-orbis-backup-${profile.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('✓ Backup JSON exportado correctamente.');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importProfileBackup(text, profile.id);
      setStatusMsg('✓ Copia de seguridad importada en el perfil activo.');
    } catch {
      setStatusMsg('✕ Error al validar el archivo JSON.');
    }
  };

  const handleDeleteProfile = async () => {
    if (confirm(t.confirm_delete)) {
      await deleteProfileCascade(profile.id);
      onSignOut();
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="border-b border-[#C5A46D]/20 pb-4">
        <h1 className="text-3xl font-bold text-[#C5A46D]">{t.nav_settings}</h1>
      </div>

      <div className="p-6 rounded-xl bg-[#171717]/85 border border-[#C5A46D]/25 space-y-4">
        <div className="flex items-center gap-3">
          <Database className="w-5 h-5 text-[#C5A46D]" />
          <h2 className="text-xl font-semibold">{t.settings_storage_info}</h2>
        </div>
        <p className="text-xs text-[#687080]">
          Todos tus datos residen exclusivamente en IndexedDB bajo el identificador aislado{' '}
          <code className="text-[#C5A46D]">{profile.id}</code>. Realiza copias periódicas en JSON.
        </p>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            onClick={handleExport}
            className="px-4 py-2.5 rounded-lg bg-[#C5A46D] text-[#101827] font-semibold text-xs flex items-center gap-2"
          >
            <Download className="w-4 h-4" /> {t.settings_backup_export}
          </button>
          <label className="px-4 py-2.5 rounded-lg border border-[#C5A46D]/40 text-[#C5A46D] text-xs font-medium flex items-center gap-2 cursor-pointer hover:bg-[#C5A46D]/10">
            <Upload className="w-4 h-4" /> {t.settings_backup_import}
            <input type="file" accept=".json" onChange={handleImport} className="hidden" />
          </label>
        </div>

        {statusMsg && <p className="text-xs text-[#C5A46D] pt-1">{statusMsg}</p>}
      </div>

      <div className="p-6 rounded-xl bg-[#171717]/85 border border-[#C5A46D]/25 space-y-4">
        <h2 className="text-xl font-semibold">Preferencias / Preferences</h2>
        <div className="flex flex-wrap gap-4 text-sm">
          <div>
            <label className="block text-xs text-[#687080] mb-1">Idioma / Language</label>
            <select
              value={settings.language}
              onChange={(e) =>
                onUpdateSettings({ ...settings, language: e.target.value as Language })
              }
              className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-xs"
            >
              <option value="es">Español</option>
              <option value="en">English</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#687080] mb-1">Tema / Theme</label>
            <select
              value={settings.theme}
              onChange={(e) =>
                onUpdateSettings({ ...settings, theme: e.target.value as 'dark' | 'light' })
              }
              className="px-3 py-2 rounded-lg bg-[#101827] border border-[#C5A46D]/30 text-xs"
            >
              <option value="dark">Dark Academia (#101827)</option>
              <option value="light">Ivory Parchment (#F2EBDD)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="p-6 rounded-xl bg-red-950/20 border border-red-500/30 space-y-3">
        <div className="flex items-center gap-2 text-red-400 font-semibold text-sm">
          <ShieldAlert className="w-5 h-5" /> Zona Crítica / Danger Zone
        </div>
        <button
          onClick={handleDeleteProfile}
          className="px-4 py-2 rounded-lg bg-red-600/80 hover:bg-red-600 text-white text-xs font-semibold"
        >
          {t.settings_delete_profile}
        </button>
      </div>
    </div>
  );
};
