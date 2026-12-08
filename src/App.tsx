import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  Cpu,
  History,
  Home,
  Info,
  Menu,
  MessageSquare,
  MessageSquarePlus,
  Moon,
  Settings,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import { AboutView } from './components/AboutView';
import { ChatView } from './components/ChatView';
import { HistoryView } from './components/HistoryView';
import { HomeView, type NavTab } from './components/HomeView';
import { ModelsView } from './components/ModelsView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SettingsView } from './components/SettingsView';
import { SplashScreen } from './components/SplashScreen';
import {
  EngineError,
  type AppSettings,
  type CachedModelRecord,
  type ChatMessage,
  type ChatSession,
  type DocumentAttachment,
  type LoadedModelInfo,
  type LocalMemoryItem,
  type StorageDiagnostics,
} from './engine/types';
import { offlineEngine, type DownloadProgress } from './engine/wllamaEngine';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { speakText } from './services/speechService';
import {
  loadChats,
  loadMemories,
  loadSettings,
  saveChats,
  saveMemories,
  saveSettings,
} from './services/storageService';

function createEmptyChat(modelName?: string): ChatSession {
  const now = Date.now();
  return {
    id: `chat-${now}-${Math.random().toString(36).slice(2, 7)}`,
    title: 'New Offline Chat',
    createdAt: now,
    updatedAt: now,
    modelName,
    messages: [],
  };
}

export default function App() {
  const isOnline = useOnlineStatus();
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [memories, setMemories] = useState<LocalMemoryItem[]>(() => loadMemories());
  const [chats, setChats] = useState<ChatSession[]>(() => loadChats());
  const [activeChatId, setActiveChatId] = useState<string | null>(() => {
    const initial = loadChats();
    return initial.length > 0 ? initial[0].id : null;
  });
  const [prefillPrompt, setPrefillPrompt] = useState<string | undefined>(undefined);

  const [loadedModel, setLoadedModel] = useState<LoadedModelInfo | null>(null);
  const [cachedModels, setCachedModels] = useState<CachedModelRecord[]>([]);
  const [diagnostics, setDiagnostics] = useState<StorageDiagnostics | null>(null);

  const [isLoadingModel, setIsLoadingModel] = useState(false);
  const [loadingModelUrl, setLoadingModelUrl] = useState<string | null>(null);
  const [downloadingUrl, setDownloadingUrl] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<DownloadProgress | null>(null);
  const [importProgress, setImportProgress] = useState<number | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [engineError, setEngineError] = useState<{ code?: string; message: string; hint?: string } | null>(
    null
  );

  const downloadAbortRef = useRef<AbortController | null>(null);

  // Sync Tailwind dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveChats(chats);
  }, [chats]);

  useEffect(() => {
    saveMemories(memories);
  }, [memories]);

  const refreshModelsAndDiagnostics = useCallback(async () => {
    try {
      const [models, diag] = await Promise.all([
        offlineEngine.listCachedModels(),
        offlineEngine.getStorageDiagnostics(),
      ]);
      setCachedModels(models);
      setDiagnostics(diag);
    } catch {
      // Ignore initialization errors if OPFS blocked
    }
  }, []);

  useEffect(() => {
    refreshModelsAndDiagnostics();
  }, [refreshModelsAndDiagnostics]);

  const handleUpdateSettings = (partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  };

  const handleCreateNewChat = useCallback(
    (initialPrompt?: string) => {
      const created = createEmptyChat(loadedModel?.name);
      setChats((prev) => [created, ...prev]);
      setActiveChatId(created.id);
      if (initialPrompt) {
        setPrefillPrompt(initialPrompt);
      }
      setActiveTab('chat');
      setMobileMoreOpen(false);
    },
    [loadedModel?.name]
  );

  const ensureActiveChat = (): ChatSession => {
    const existing = chats.find((c) => c.id === activeChatId);
    if (existing) return existing;
    const created = createEmptyChat(loadedModel?.name);
    setChats((prev) => [created, ...prev]);
    setActiveChatId(created.id);
    return created;
  };

  const handleRenameChat = (chatId: string, newTitle: string) => {
    setChats((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, title: newTitle, updatedAt: Date.now() } : c))
    );
  };

  const handleDeleteChat = (chatId: string) => {
    setChats((prev) => {
      const remaining = prev.filter((c) => c.id !== chatId);
      if (activeChatId === chatId) {
        setActiveChatId(remaining[0]?.id ?? null);
      }
      return remaining;
    });
  };

  const handleDownloadModel = async (url: string) => {
    setEngineError(null);
    setDownloadingUrl(url);
    setDownloadProgress({ loaded: 0, total: 0, percent: 0 });
    const controller = new AbortController();
    downloadAbortRef.current = controller;

    try {
      await offlineEngine.downloadModelFromUrl(
        url,
        (prog) => setDownloadProgress(prog),
        controller.signal
      );
      await refreshModelsAndDiagnostics();
    } catch (err) {
      if (err instanceof EngineError) {
        if (err.code !== 'ABORTED') {
          setEngineError({ code: err.code, message: err.message, hint: err.hint });
        }
      } else {
        setEngineError({ message: err instanceof Error ? err.message : 'Model download failed.' });
      }
    } finally {
      setDownloadingUrl(null);
      setDownloadProgress(null);
      downloadAbortRef.current = null;
    }
  };

  const handleCancelDownload = () => {
    downloadAbortRef.current?.abort();
  };

  const handleImportGgufFile = async (file: File) => {
    setEngineError(null);
    setImportProgress(0);
    try {
      const record = await offlineEngine.importLocalGgufFile(file, (pct) => setImportProgress(pct));
      await refreshModelsAndDiagnostics();
      await handleLoadModel(record.url, record.name);
    } catch (err) {
      if (err instanceof EngineError) {
        setEngineError({ code: err.code, message: err.message, hint: err.hint });
      } else {
        setEngineError({ message: err instanceof Error ? err.message : 'Failed to import GGUF file.' });
      }
    } finally {
      setImportProgress(null);
    }
  };

  const handleLoadModel = async (url: string, name: string) => {
    setEngineError(null);
    setIsLoadingModel(true);
    setLoadingModelUrl(url);
    try {
      const info = await offlineEngine.loadCachedModel(url, settings.contextLength, name);
      setLoadedModel(info);
      handleUpdateSettings({ activeModelUrl: url });
      await refreshModelsAndDiagnostics();
    } catch (err) {
      if (err instanceof EngineError) {
        setEngineError({ code: err.code, message: err.message, hint: err.hint });
      } else {
        setEngineError({ message: err instanceof Error ? err.message : 'Failed to load model into RAM.' });
      }
    } finally {
      setIsLoadingModel(false);
      setLoadingModelUrl(null);
    }
  };

  const handleUnloadModel = async () => {
    await offlineEngine.unloadModel();
    setLoadedModel(null);
    handleUpdateSettings({ activeModelUrl: null });
  };

  const handleDeleteModel = async (url: string) => {
    setEngineError(null);
    await offlineEngine.deleteCachedModel(url);
    if (loadedModel?.url === url) {
      setLoadedModel(null);
    }
    await refreshModelsAndDiagnostics();
  };

  const runAssistantTurn = async (targetChatId: string, historyForInference: ChatMessage[]) => {
    setEngineError(null);
    const assistantMsgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const placeholderMsg: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    };

    setChats((prev) =>
      prev.map((c) =>
        c.id === targetChatId
          ? {
              ...c,
              updatedAt: Date.now(),
              modelName: loadedModel?.name ?? c.modelName,
              messages: [...historyForInference, placeholderMsg],
            }
          : c
      )
    );

    setIsGenerating(true);

    const attachedDocsContext = historyForInference
      .flatMap((m) => m.attachments ?? [])
      .map((doc) => `Document "${doc.name}":\n${doc.textContent}`)
      .join('\n\n');

    try {
      const result = await offlineEngine.generateReplyStream({
        history: historyForInference,
        settings,
        memories,
        attachedDocsContext,
        onToken: (partialText) => {
          setChats((prev) =>
            prev.map((c) =>
              c.id === targetChatId
                ? {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantMsgId ? { ...m, content: partialText } : m
                    ),
                  }
                : c
            )
          );
        },
      });

      setChats((prev) =>
        prev.map((c) =>
          c.id === targetChatId
            ? {
                ...c,
                updatedAt: Date.now(),
                messages: c.messages.map((m) =>
                  m.id === assistantMsgId
                    ? {
                        ...m,
                        content: result.text || 'No response generated.',
                        stats: {
                          tokensPerSec: result.tokensPerSec,
                          generatedTokens: result.generatedTokens,
                          elapsedMs: result.elapsedMs,
                          modelName: loadedModel?.name,
                        },
                      }
                    : m
                ),
              }
            : c
        )
      );

      if (settings.autoSpeakResponses && result.text) {
        speakText(result.text, {
          voiceName: settings.ttsVoiceName,
          rate: settings.ttsRate,
          lang: settings.languagePreference === 'ha' ? 'ha-NG' : 'en-US',
        });
      }
    } catch (err) {
      const mapped =
        err instanceof EngineError
          ? err
          : new EngineError('UNKNOWN', err instanceof Error ? err.message : 'Inference failed.');

      setEngineError({ code: mapped.code, message: mapped.message, hint: mapped.hint });
      setChats((prev) =>
        prev.map((c) =>
          c.id === targetChatId
            ? {
                ...c,
                messages: c.messages.filter((m) => m.id !== assistantMsgId || m.content.trim().length > 0),
              }
            : c
        )
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSendMessage = async (text: string, attachments: DocumentAttachment[]) => {
    const targetChat = ensureActiveChat();
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      content: text,
      timestamp: Date.now(),
      attachments: attachments.length > 0 ? attachments : undefined,
    };

    const updatedHistory = [...targetChat.messages, userMsg];
    const autoTitle =
      targetChat.messages.length === 0
        ? text.replace(/\s+/g, ' ').slice(0, 42) + (text.length > 42 ? '…' : '')
        : targetChat.title;

    setChats((prev) =>
      prev.map((c) =>
        c.id === targetChat.id
          ? { ...c, title: autoTitle, updatedAt: Date.now(), messages: updatedHistory }
          : c
      )
    );

    await runAssistantTurn(targetChat.id, updatedHistory);
  };

  const handleRegenerateLast = async () => {
    const targetChat = chats.find((c) => c.id === activeChatId);
    if (!targetChat || targetChat.messages.length === 0 || isGenerating) return;
    const last = targetChat.messages[targetChat.messages.length - 1];
    const trimmedHistory =
      last.role === 'assistant' ? targetChat.messages.slice(0, -1) : targetChat.messages;
    if (trimmedHistory.length === 0) return;
    await runAssistantTurn(targetChat.id, trimmedHistory);
  };

  const currentChat = chats.find((c) => c.id === activeChatId) ?? chats[0] ?? createEmptyChat(loadedModel?.name);

  const navItems: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'chat', label: 'New Chat', icon: MessageSquarePlus },
    { id: 'history', label: 'Chat History', icon: History },
    { id: 'models', label: 'AI Models', icon: Cpu },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'about', label: 'About G-Creative', icon: Info },
  ];

  const handleNavClick = (tab: NavTab) => {
    setMobileMoreOpen(false);
    if (tab === 'chat') {
      if (!activeChatId || currentChat.messages.length > 0) {
        handleCreateNewChat();
      } else {
        setActiveTab('chat');
      }
      return;
    }
    setActiveTab(tab);
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-slate-50 text-slate-900 dark:bg-[#081120] dark:text-slate-100">
      <AnimatePresence>{showSplash && <SplashScreen onComplete={() => setShowSplash(false)} />}</AnimatePresence>

      {/* Desktop Left Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex dark:border-white/10 dark:bg-[#0A1628]">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4 dark:border-white/10">
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-[#D4AF37]/40 bg-[#081120]">
            <img
              src="/src/assets/images/g_creative_emblem_1796715030412.jpg"
              alt="G-Creative Logo"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold tracking-wide text-slate-900 dark:text-white">
              G-CREATIVE AI
            </p>
            <p className="truncate text-[11px] text-[#B8860B] dark:text-[#D4AF37]">Offline Personal AI</p>
          </div>
        </div>

        <nav className="space-y-1 p-3" aria-label="Main Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#D4AF37] font-semibold text-[#081120]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Recent Chats List in Sidebar */}
        <div className="min-h-0 flex-1 overflow-y-auto border-t border-slate-200 px-3 py-3 dark:border-white/10">
          <p className="px-2 pb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            Recent Conversations
          </p>
          {chats.length === 0 ? (
            <p className="px-2 text-xs text-slate-400">No saved chats yet.</p>
          ) : (
            <div className="space-y-1">
              {chats.slice(0, 8).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setActiveChatId(c.id);
                    setActiveTab('chat');
                  }}
                  className={`flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-xs transition-colors ${
                    activeTab === 'chat' && currentChat.id === c.id
                      ? 'bg-slate-100 font-semibold text-slate-900 dark:bg-white/10 dark:text-white'
                      : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-white/5'
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                  <span className="truncate">{c.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar Footer */}
        <div className="space-y-2.5 border-t border-slate-200 p-3 dark:border-white/10">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="truncate text-xs text-slate-500 dark:text-slate-400">
              {loadedModel ? loadedModel.name : 'No model loaded'}
            </span>
            <button
              type="button"
              onClick={() =>
                handleUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
              }
              aria-label="Toggle Light or Dark Mode"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:border-[#D4AF37] dark:border-white/15 dark:text-slate-300"
            >
              {settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
          <PWAInstallButton compact />
        </div>
      </aside>

      {/* Main Viewport Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Compact Top App Bar (52px) */}
        <header className="flex h-[52px] shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md lg:hidden dark:border-white/10 dark:bg-[#0A1628]/90">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <img
              src="/src/assets/images/g_creative_emblem_1796715030412.jpg"
              alt="G-Creative"
              referrerPolicy="no-referrer"
              className="h-7 w-7 rounded-lg object-cover"
            />
            <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
              G-CREATIVE AI
            </span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                handleUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
              }
              aria-label="Toggle theme"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 dark:text-slate-300"
            >
              {settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Active View Content */}
        <main className="min-h-0 flex-1 overflow-y-auto pb-16 lg:pb-0">
          {activeTab === 'home' && (
            <HomeView
              loadedModel={loadedModel}
              cachedModelCount={cachedModels.filter((m) => m.isValid).length}
              chatCount={chats.length}
              isOnline={isOnline}
              onStartChatWithPrompt={(prompt) => handleCreateNewChat(prompt)}
              onNavigate={handleNavClick}
            />
          )}

          {activeTab === 'chat' && (
            <ChatView
              chat={currentChat}
              loadedModel={loadedModel}
              cachedModels={cachedModels}
              isGenerating={isGenerating}
              isLoadingModel={isLoadingModel}
              engineError={engineError}
              settings={settings}
              prefillPrompt={prefillPrompt}
              onConsumePrefill={() => setPrefillPrompt(undefined)}
              onSendMessage={handleSendMessage}
              onStopGeneration={() => offlineEngine.abortGeneration()}
              onRegenerateLast={handleRegenerateLast}
              onRenameChat={handleRenameChat}
              onLoadCachedModel={handleLoadModel}
              onOpenModels={() => setActiveTab('models')}
            />
          )}

          {activeTab === 'history' && (
            <HistoryView
              chats={chats}
              activeChatId={activeChatId}
              onSelectChat={(id) => {
                setActiveChatId(id);
                setActiveTab('chat');
              }}
              onNewChat={() => handleCreateNewChat()}
              onRenameChat={handleRenameChat}
              onDeleteChat={handleDeleteChat}
            />
          )}

          {activeTab === 'models' && (
            <ModelsView
              loadedModel={loadedModel}
              cachedModels={cachedModels}
              diagnostics={diagnostics}
              isLoadingModel={isLoadingModel}
              loadingModelUrl={loadingModelUrl}
              downloadingUrl={downloadingUrl}
              downloadProgress={downloadProgress}
              importProgress={importProgress}
              engineError={engineError}
              onDownloadModel={handleDownloadModel}
              onCancelDownload={handleCancelDownload}
              onImportGgufFile={handleImportGgufFile}
              onLoadModel={handleLoadModel}
              onUnloadModel={handleUnloadModel}
              onDeleteModel={handleDeleteModel}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              memories={memories}
              chats={chats}
              loadedModel={loadedModel}
              onUpdateSettings={handleUpdateSettings}
              onAddMemory={(label, content) =>
                setMemories((prev) => [
                  {
                    id: `mem-${Date.now()}`,
                    label,
                    content,
                    enabled: true,
                    createdAt: Date.now(),
                  },
                  ...prev,
                ])
              }
              onToggleMemory={(id) =>
                setMemories((prev) =>
                  prev.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m))
                )
              }
              onDeleteMemory={(id) => setMemories((prev) => prev.filter((m) => m.id !== id))}
              onClearAllChats={() => {
                setChats([]);
                setActiveChatId(null);
              }}
              onReloadActiveModel={async () => {
                if (loadedModel) {
                  await handleLoadModel(loadedModel.url, loadedModel.name);
                }
              }}
            />
          )}

          {activeTab === 'about' && <AboutView />}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (Thumb-Zone Ergonomics) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed right-0 bottom-0 left-0 z-40 grid h-16 grid-cols-5 items-center border-t border-slate-200 bg-white/95 pb-safe backdrop-blur-md lg:hidden dark:border-white/10 dark:bg-[#0A1628]/95"
      >
        {[
          { id: 'home' as NavTab, label: 'Home', icon: Home },
          { id: 'chat' as NavTab, label: 'Chat', icon: MessageSquarePlus },
          { id: 'history' as NavTab, label: 'History', icon: History },
          { id: 'models' as NavTab, label: 'Models', icon: Cpu },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id && !mobileMoreOpen;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavClick(tab.id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                active ? 'text-[#B8860B] dark:text-[#D4AF37]' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{tab.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileMoreOpen((v) => !v)}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            mobileMoreOpen || activeTab === 'settings' || activeTab === 'about'
              ? 'text-[#B8860B] dark:text-[#D4AF37]'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Menu className="h-5 w-5" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Bottom Sheet (Settings & About & Install) */}
      {mobileMoreOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-sm lg:hidden">
          <div className="w-full rounded-t-3xl border-t border-slate-200 bg-white p-5 pb-8 dark:border-white/10 dark:bg-[#0F1C33]">
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-white/20" />
            <div className="mb-3 flex items-center justify-between">
              <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Workspace Menu
              </p>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                aria-label="Close menu"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleNavClick('settings')}
                className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-4 text-left text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-white dark:hover:bg-white/5"
              >
                <Settings className="h-5 w-5 text-[#D4AF37]" />
                <span>Settings & Local Memory</span>
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('about')}
                className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-4 text-left text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-white dark:hover:bg-white/5"
              >
                <Info className="h-5 w-5 text-[#D4AF37]" />
                <span>About G-Creative Official AI</span>
              </button>
              <div className="pt-2">
                <PWAInstallButton compact />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Offline Connectivity Indicator */}
      {!isOnline && (
        <div className="fixed bottom-20 left-4 z-30 flex items-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#0A1628] px-3 py-1.5 text-xs font-medium text-white shadow-lg lg:bottom-4">
          <WifiOff className="h-3.5 w-3.5 text-[#D4AF37]" />
          <span>Offline Mode — Local GGUF engine ready</span>
        </div>
      )}
    </div>
  );
}
