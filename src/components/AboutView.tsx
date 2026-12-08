import React from 'react';
import { Cpu, Lock, Smartphone, Sparkles } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

export const AboutView: React.FC = () => {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-[#0A1628] p-6 text-white sm:p-10 dark:border-white/10">
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-[#D4AF37]/50 bg-[#0F1C33]">
            <img
              src="/src/assets/images/g_creative_emblem_1796715030412.jpg"
              alt="G-Creative Official AI Logo"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#D4AF37]">G-CREATIVE</p>
            <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">G-CREATIVE OFFICIAL AI</h1>
            <p className="mt-1.5 text-sm font-medium text-[#E5C158]">
              Your Intelligence. Your Creativity. Your AI.
            </p>
          </div>
        </div>

        <p className="mt-6 max-w-2xl text-sm leading-relaxed text-slate-300">
          Built by G-Creative as a sovereign, offline-first personal assistant for writers, gospel songwriters,
          music producers, developers, and bilingual Hausa & English thinkers. Every conversation, document,
          and model file stays privately on your device.
        </p>

        <div className="mt-6">
          <PWAInstallButton />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0F1C33]">
          <Cpu className="h-5 w-5 text-[#D4AF37]" />
          <h2 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-white">
            On-Device GGUF Inference
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Powered by <span className="font-mono">llama.cpp</span> compiled to WebAssembly via Wllama. Load
            open-weight Qwen, Llama, and SmolLM2 GGUF models directly into device memory with zero API keys or
            cloud inference servers.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0F1C33]">
          <Lock className="h-5 w-5 text-[#D4AF37]" />
          <h2 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-white">
            Zero-Cloud Privacy Architecture
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Conversations, personal memory notes, and parsed TXT/PDF documents remain strictly in local browser
            storage and OPFS. No automatic cloud synchronization or external tracking exists.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0F1C33]">
          <Sparkles className="h-5 w-5 text-[#D4AF37]" />
          <h2 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-white">
            Creative & Technical Studio
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Engineered for Hausa & English communication, gospel songwriting, chord progressions and DAW
            prompts, software development, and formal document drafting.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0F1C33]">
          <Smartphone className="h-5 w-5 text-[#D4AF37]" />
          <h2 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-white">
            Android & Offline PWA Deployment
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Install directly onto Android from Chrome as a standalone offline PWA. Because this workspace runs as
            a web runtime rather than an Android Studio/Gradle SDK, standalone <span className="font-mono">.apk</span>{' '}
            compilation is performed externally using Capacitor with native <span className="font-mono">llama.cpp</span>{' '}
            JNI bindings.
          </p>
        </div>
      </section>
    </div>
  );
};
