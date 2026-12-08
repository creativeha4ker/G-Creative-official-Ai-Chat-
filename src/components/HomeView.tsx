import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Code2,
  Cpu,
  FileText,
  Languages,
  MessageSquarePlus,
  Music,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { LoadedModelInfo } from '../engine/types';
import { formatBytes } from '../engine/modelCatalog';
import { PWAInstallButton } from './PWAInstallButton';

export type NavTab = 'home' | 'chat' | 'history' | 'models' | 'settings' | 'about';

interface HomeViewProps {
  loadedModel: LoadedModelInfo | null;
  cachedModelCount: number;
  chatCount: number;
  isOnline: boolean;
  onStartChatWithPrompt: (prompt: string) => void;
  onNavigate: (tab: NavTab) => void;
}

const STUDIO_CAPABILITIES = [
  {
    title: 'Hausa & English Bilingual',
    description: 'Natural conversations, cultural nuance, and seamless English-to-Hausa translation.',
    prompt: 'Translate the following greeting into natural, respectful Hausa and explain the cultural context: "Welcome to G-Creative Studio, let us create something extraordinary together."',
    icon: Languages,
  },
  {
    title: 'Gospel Songs & Lyrics',
    description: 'Compose worship verses, uplifting choruses, soulful hooks, and original poetry.',
    prompt: 'Write an uplifting contemporary gospel song in English with a Hausa chorus refrain about gratitude, grace, and new beginnings.',
    icon: Sparkles,
  },
  {
    title: 'Music Theory & Production',
    description: 'Explore chord progressions, Afrobeats/Gospel voicings, scales, and DAW prompts.',
    prompt: 'Explain a rich gospel Neo-Soul chord progression in the key of Eb Major with passing diminished chords, plus a matching music production prompt.',
    icon: Music,
  },
  {
    title: 'Programming & Tech',
    description: 'Write TypeScript, Python, Kotlin, and debug architectures completely offline.',
    prompt: 'Write a clean TypeScript utility for chunking text documents into overlapping token windows for local search, with brief usage notes.',
    icon: Code2,
  },
  {
    title: 'Professional Documents',
    description: 'Draft executive proposals, business letters, project briefs, and resumes.',
    prompt: 'Draft a concise, formal creative studio proposal letter introducing an original music and software production partnership.',
    icon: FileText,
  },
  {
    title: 'Stories & Creative Writing',
    description: 'Craft vivid short fiction, spoken word, stage scripts, and narrative outlines.',
    prompt: 'Write a short, inspiring story set in Kano about a young sound engineer discovering the power of offline creative tools.',
    icon: BookOpen,
  },
];

export const HomeView: React.FC<HomeViewProps> = ({
  loadedModel,
  cachedModelCount,
  chatCount,
  isOnline,
  onStartChatWithPrompt,
  onNavigate,
}) => {
  const [heroImgError, setHeroImgError] = useState(false);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Primary Hero Split */}
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#0F1C33]">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7 lg:p-10">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#B8860B] dark:text-[#D4AF37]">
                G-CREATIVE OFFICIAL AI · {isOnline ? 'READY FOR MODEL SETUP' : 'OFFLINE MODE ACTIVE'}
              </p>
              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 text-balance sm:text-4xl dark:text-white">
                Your Intelligence. Your Creativity. Your AI.
              </h1>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                A private, on-device AI assistant built for Android and desktop. Run open-weight GGUF language
                models directly on your device with zero API keys, zero cloud tracking, and full offline capability.
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('chat')}
                className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#081120] transition-colors hover:bg-[#E5C158] whitespace-nowrap shrink-0"
              >
                <MessageSquarePlus className="h-4 w-4" />
                <span>Start Offline Chat</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('models')}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:border-[#D4AF37]/60 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:border-[#D4AF37]/60 whitespace-nowrap shrink-0"
              >
                <Cpu className="h-4 w-4 text-[#D4AF37]" />
                <span>{loadedModel ? 'Manage AI Models' : 'Load or Import GGUF'}</span>
              </button>

              <PWAInstallButton />
            </div>
          </div>

          <div className="relative min-h-[220px] bg-[#081120] lg:col-span-5 lg:min-h-full">
            {!heroImgError ? (
              <img
                src="/src/assets/images/g_creative_backdrop_1796715030732.jpg"
                alt="G-Creative Studio Architecture"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0A1628] via-[#13294B] to-[#081120] p-8">
                <span className="font-display text-2xl font-bold text-[#D4AF37]">G-CREATIVE</span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#081120]/90 via-[#081120]/35 to-transparent" />
            <div className="absolute right-5 bottom-5 left-5 flex items-center justify-between gap-4 text-white">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#D4AF37]">On-Device Runtime</p>
                <p className="truncate font-display text-base font-semibold">
                  {loadedModel ? loadedModel.name : 'No Model Loaded in Memory'}
                </p>
                <p className="mt-0.5 text-xs text-slate-300 tabular-nums">
                  {loadedModel
                    ? `${formatBytes(loadedModel.sizeBytes)} · ${loadedModel.contextSize} ctx`
                    : `${cachedModelCount} saved locally · ${chatCount} chats`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Operational Status Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0F1C33]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active GGUF Engine</p>
          <p className="mt-1.5 truncate font-display text-lg font-semibold text-slate-900 dark:text-white">
            {loadedModel ? loadedModel.name : 'Standby'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {loadedModel ? `${loadedModel.layers} layers · ${loadedModel.threads} thread(s)` : 'Select a model in AI Models'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0F1C33]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Local Model Vault</p>
          <p className="mt-1.5 font-display text-lg font-semibold text-slate-900 tabular-nums dark:text-white">
            {cachedModelCount} Saved {cachedModelCount === 1 ? 'Model' : 'Models'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Stored on device in OPFS · No API keys
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0F1C33]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Privacy & Sync</p>
          <div className="mt-1.5 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 shrink-0 text-[#D4AF37]" />
            <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">100% Local Data</p>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {chatCount} conversations saved locally
          </p>
        </div>
      </section>

      {/* Studio Prompt Launchers */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              Creative & Technical Studio
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Choose a starting workflow to launch directly into an offline conversation.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="min-h-[40px] text-xs font-semibold text-[#B8860B] transition-colors hover:underline dark:text-[#D4AF37]"
          >
            View Chat History
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STUDIO_CAPABILITIES.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                onClick={() => onStartChatWithPrompt(item.prompt)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#D4AF37]/60 dark:border-white/10 dark:bg-[#0F1C33] dark:hover:border-[#D4AF37]/60"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-[#B8860B] dark:bg-white/5 dark:text-[#D4AF37]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#D4AF37]" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
