import React, { useEffect, useState } from 'react';
import { Download, Moon, Plus, Sun, Trash2, Volume2 } from 'lucide-react';
import type {
  AppSettings,
  ChatSession,
  LanguagePreference,
  LoadedModelInfo,
  LocalMemoryItem,
  ResponseSpeedMode,
} from '../engine/types';
import { getAvailableVoices, isTtsSupported, type SpeechVoiceOption } from '../services/speechService';
import { triggerFileDownload } from '../services/storageService';

interface SettingsViewProps {
  settings: AppSettings;
  memories: LocalMemoryItem[];
  chats: ChatSession[];
  loadedModel: LoadedModelInfo | null;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onAddMemory: (label: string, content: string) => void;
  onToggleMemory: (id: string) => void;
  onDeleteMemory: (id: string) => void;
  onClearAllChats: () => void;
  onReloadActiveModel: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  memories,
  chats,
  loadedModel,
  onUpdateSettings,
  onAddMemory,
  onToggleMemory,
  onDeleteMemory,
  onClearAllChats,
  onReloadActiveModel,
}) => {
  const [memLabel, setMemLabel] = useState('');
  const [memContent, setMemContent] = useState('');
  const [voices, setVoices] = useState<SpeechVoiceOption[]>([]);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!isTtsSupported()) return;
    const loadVoices = () => setVoices(getAvailableVoices());
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const handleAddMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memLabel.trim() || !memContent.trim()) return;
    onAddMemory(memLabel.trim(), memContent.trim());
    setMemLabel('');
    setMemContent('');
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Settings</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Customize theme, local inference parameters, memory context, voice preferences, and offline privacy.
        </p>
      </div>

      {/* Appearance */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0F1C33]">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">Appearance</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Switch between Deep Navy Dark Mode and Crisp White Light Mode.
        </p>

        <div className="mt-4 inline-flex rounded-xl bg-slate-100 p-1 dark:bg-[#081120]">
          <button
            type="button"
            onClick={() => onUpdateSettings({ theme: 'dark' })}
            className={`flex min-h-[42px] items-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors ${
              settings.theme === 'dark'
                ? 'bg-[#D4AF37] text-[#081120]'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Moon className="h-4 w-4" />
            <span>Navy Dark Mode</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ theme: 'light' })}
            className={`flex min-h-[42px] items-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors ${
              settings.theme === 'light'
                ? 'bg-[#0A1628] text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Sun className="h-4 w-4" />
            <span>Crisp Light Mode</span>
          </button>
        </div>
      </section>

      {/* AI Inference Controls */}
      <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0F1C33]">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Offline AI Engine Controls
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tune response speed, creativity, context window, and bilingual focus.
          </p>
        </div>

        {/* Language Focus */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
            Language Focus
          </label>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'auto', label: 'Bilingual (Hausa & English)' },
                { id: 'en', label: 'English Priority' },
                { id: 'ha', label: 'Hausa Priority' },
              ] as { id: LanguagePreference; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ languagePreference: opt.id })}
                className={`min-h-[42px] rounded-xl px-4 text-xs font-medium transition-colors ${
                  settings.languagePreference === opt.id
                    ? 'bg-[#D4AF37] font-semibold text-[#081120]'
                    : 'border border-slate-200 text-slate-700 hover:border-[#D4AF37]/60 dark:border-white/15 dark:text-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Response Speed */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
            Response Speed Mode
          </label>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'fast', label: 'Fast (Concise Replies)' },
                { id: 'balanced', label: 'Balanced' },
                { id: 'thorough', label: 'Thorough (Long Form)' },
              ] as { id: ResponseSpeedMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ responseSpeed: opt.id })}
                className={`min-h-[42px] rounded-xl px-4 text-xs font-medium transition-colors ${
                  settings.responseSpeed === opt.id
                    ? 'bg-[#D4AF37] font-semibold text-[#081120]'
                    : 'border border-slate-200 text-slate-700 hover:border-[#D4AF37]/60 dark:border-white/15 dark:text-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Creativity (Temperature) & Max Tokens */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
              <label htmlFor="temp-slider">Creativity (Temperature)</label>
              <span className="font-mono text-[#B8860B] tabular-nums dark:text-[#D4AF37]">
                {settings.temperature.toFixed(2)}
              </span>
            </div>
            <input
              id="temp-slider"
              type="range"
              min={0}
              max={1.4}
              step={0.05}
              value={settings.temperature}
              onChange={(e) => onUpdateSettings({ temperature: parseFloat(e.target.value) })}
              className="mt-2.5 w-full accent-[#D4AF37]"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-500">
              <span>Precise / Code (0.2)</span>
              <span>Creative / Lyrics (0.9+)</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
              <label htmlFor="tokens-slider">Max Response Tokens</label>
              <span className="font-mono text-[#B8860B] tabular-nums dark:text-[#D4AF37]">
                {settings.maxTokens}
              </span>
            </div>
            <input
              id="tokens-slider"
              type="range"
              min={256}
              max={2048}
              step={128}
              value={settings.maxTokens}
              onChange={(e) => onUpdateSettings({ maxTokens: parseInt(e.target.value, 10) })}
              className="mt-2.5 w-full accent-[#D4AF37]"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-500">
              <span>256</span>
              <span>2048</span>
            </div>
          </div>
        </div>

        {/* Context Length */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Context Length (KV Memory Window)
            </label>
            {loadedModel && loadedModel.contextSize !== settings.contextLength && (
              <button
                type="button"
                onClick={onReloadActiveModel}
                className="min-h-[36px] rounded-lg bg-[#D4AF37] px-3 text-xs font-semibold text-[#081120]"
              >
                Apply & Reload Active Model
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {[512, 1024, 2048, 4096].map((ctx) => (
              <button
                key={ctx}
                type="button"
                onClick={() => onUpdateSettings({ contextLength: ctx })}
                className={`min-h-[42px] rounded-xl px-4 font-mono text-xs font-medium tabular-nums transition-colors ${
                  settings.contextLength === ctx
                    ? 'bg-[#D4AF37] font-semibold text-[#081120]'
                    : 'border border-slate-200 text-slate-700 hover:border-[#D4AF37]/60 dark:border-white/15 dark:text-slate-300'
                }`}
              >
                {ctx} tokens
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Lower context lengths (1024–2048) reduce RAM consumption on Android devices with 2–4 GB RAM.
          </p>
        </div>
      </section>

      {/* Local Memory */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0F1C33]">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Local Personal Memory
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Notes stored strictly on your device that help G-Creative personalize every conversation offline.
          </p>
        </div>

        <form onSubmit={handleAddMemory} className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <input
            type="text"
            value={memLabel}
            onChange={(e) => setMemLabel(e.target.value)}
            placeholder="Label (e.g. Vocal Style)"
            className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#D4AF37] focus:outline-none sm:col-span-4 dark:border-white/15 dark:bg-[#081120] dark:text-white"
          />
          <input
            type="text"
            value={memContent}
            onChange={(e) => setMemContent(e.target.value)}
            placeholder="Detail to remember locally..."
            className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#D4AF37] focus:outline-none sm:col-span-6 dark:border-white/15 dark:bg-[#081120] dark:text-white"
          />
          <button
            type="submit"
            disabled={!memLabel.trim() || !memContent.trim()}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#D4AF37] px-4 text-xs font-semibold text-[#081120] transition-colors hover:bg-[#E5C158] disabled:opacity-45 sm:col-span-2"
          >
            <Plus className="h-4 w-4" />
            <span>Add</span>
          </button>
        </form>

        <div className="divide-y divide-slate-100 dark:divide-white/10">
          {memories.map((mem) => (
            <div key={mem.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 dark:text-white">{mem.label}</p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{mem.content}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleMemory(mem.id)}
                  className={`min-h-[36px] rounded-lg px-3 text-xs font-medium ${
                    mem.enabled
                      ? 'bg-[#D4AF37]/20 text-[#9A7008] dark:text-[#D4AF37]'
                      : 'bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400'
                  }`}
                >
                  {mem.enabled ? 'Active' : 'Paused'}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteMemory(mem.id)}
                  aria-label="Delete memory"
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Voice & Offline Speech */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0F1C33]">
        <div className="flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-[#D4AF37]" />
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Voice Input & Offline Text-to-Speech
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Voice Input Language
            </label>
            <select
              value={settings.voiceInputLang}
              onChange={(e) =>
                onUpdateSettings({ voiceInputLang: e.target.value as AppSettings['voiceInputLang'] })
              }
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-[#D4AF37] focus:outline-none dark:border-white/15 dark:bg-[#081120] dark:text-white"
            >
              <option value="en-US">English (US / Global)</option>
              <option value="en-NG">English (Nigeria)</option>
              <option value="ha-NG">Hausa (Nigeria)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              System TTS Voice
            </label>
            <select
              value={settings.ttsVoiceName}
              onChange={(e) => onUpdateSettings({ ttsVoiceName: e.target.value })}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-[#D4AF37] focus:outline-none dark:border-white/15 dark:bg-[#081120] dark:text-white"
            >
              <option value="">Default Device Voice</option>
              {voices.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name} ({v.lang}){v.localService ? ' · Offline' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex-1 min-w-[200px]">
            <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
              <span>Speech Rate</span>
              <span className="font-mono text-[#B8860B] tabular-nums dark:text-[#D4AF37]">
                {settings.ttsRate.toFixed(1)}x
              </span>
            </div>
            <input
              type="range"
              min={0.7}
              max={1.5}
              step={0.1}
              value={settings.ttsRate}
              onChange={(e) => onUpdateSettings({ ttsRate: parseFloat(e.target.value) })}
              className="mt-2 w-full accent-[#D4AF37]"
            />
          </div>

          <button
            type="button"
            onClick={() => onUpdateSettings({ autoSpeakResponses: !settings.autoSpeakResponses })}
            className={`min-h-[44px] rounded-xl px-4 text-xs font-semibold transition-colors ${
              settings.autoSpeakResponses
                ? 'bg-[#D4AF37] text-[#081120]'
                : 'border border-slate-200 text-slate-700 dark:border-white/15 dark:text-slate-300'
            }`}
          >
            Auto-Speak AI Replies: {settings.autoSpeakResponses ? 'On' : 'Off'}
          </button>
        </div>
      </section>

      {/* Export & Privacy Controls */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0F1C33]">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Local Data Backup & Reset
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Your chats never leave this device. Export a JSON backup anytime or clear local conversation history.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={chats.length === 0}
            onClick={() =>
              triggerFileDownload(
                `g-creative-backup-${new Date().toISOString().slice(0, 10)}.json`,
                JSON.stringify(chats, null, 2),
                'application/json'
              )
            }
            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-800 hover:border-[#D4AF37] disabled:opacity-45 dark:border-white/15 dark:text-white"
          >
            <Download className="h-4 w-4 text-[#D4AF37]" />
            <span>Export All Chats (JSON)</span>
          </button>

          {confirmClear ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAllChats();
                  setConfirmClear(false);
                }}
                className="min-h-[44px] rounded-xl bg-red-600 px-4 text-xs font-semibold text-white"
              >
                Confirm Clear All Chats
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-xs text-slate-600 dark:border-white/15 dark:text-slate-300"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={chats.length === 0}
              onClick={() => setConfirmClear(true)}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 px-4 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-45 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10"
            >
              <Trash2 className="h-4 w-4" />
              <span>Clear Local Chat History</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
