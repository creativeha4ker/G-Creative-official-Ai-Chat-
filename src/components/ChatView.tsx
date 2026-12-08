import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Cpu,
  Download,
  FileText,
  Mic,
  MicOff,
  Paperclip,
  Pencil,
  RefreshCw,
  Send,
  Share2,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  CachedModelRecord,
  ChatMessage,
  ChatSession,
  DocumentAttachment,
  LoadedModelInfo,
} from '../engine/types';
import { formatBytes } from '../engine/modelCatalog';
import { parseLocalDocument } from '../services/documentParser';
import {
  isTtsSupported,
  isVoiceInputSupported,
  speakText,
  startVoiceRecognition,
  stopSpeaking,
} from '../services/speechService';
import { exportChatAsMarkdown, triggerFileDownload } from '../services/storageService';
import { MarkdownContent } from './MarkdownContent';

interface ChatViewProps {
  chat: ChatSession;
  loadedModel: LoadedModelInfo | null;
  cachedModels: CachedModelRecord[];
  isGenerating: boolean;
  isLoadingModel: boolean;
  engineError: { message: string; hint?: string } | null;
  settings: AppSettings;
  prefillPrompt?: string;
  onConsumePrefill: () => void;
  onSendMessage: (text: string, attachments: DocumentAttachment[]) => Promise<void>;
  onStopGeneration: () => void;
  onRegenerateLast: () => Promise<void>;
  onRenameChat: (chatId: string, newTitle: string) => void;
  onLoadCachedModel: (url: string, name: string) => Promise<void>;
  onOpenModels: () => void;
}

const QUICK_STARTERS = [
  {
    label: 'Hausa & English Chat',
    prompt: 'Ina kwana! Please teach me 5 everyday Hausa business greetings with English translations and pronunciation.',
  },
  {
    label: 'Gospel Songwriting',
    prompt: 'Write a heartfelt contemporary gospel song (Verse 1, Chorus, Verse 2, Bridge) about strength through faith.',
  },
  {
    label: 'Chord Progression',
    prompt: 'Break down a 2-5-1-6 gospel piano chord progression in F Major and give an inspiring production prompt.',
  },
  {
    label: 'TypeScript Helper',
    prompt: 'Write a clean, well-typed React hook for debouncing search input without external dependencies.',
  },
];

export const ChatView: React.FC<ChatViewProps> = ({
  chat,
  loadedModel,
  cachedModels,
  isGenerating,
  isLoadingModel,
  engineError,
  settings,
  prefillPrompt,
  onConsumePrefill,
  onSendMessage,
  onStopGeneration,
  onRegenerateLast,
  onRenameChat,
  onLoadCachedModel,
  onOpenModels,
}) => {
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<DocumentAttachment[]>([]);
  const [docError, setDocError] = useState<string | null>(null);
  const [isParsingDoc, setIsParsingDoc] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharedId, setSharedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [isRenamingTitle, setIsRenamingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(chat.title);

  const stopRecognitionRef = useRef<(() => void) | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setTitleDraft(chat.title);
    setIsRenamingTitle(false);
  }, [chat.id, chat.title]);

  useEffect(() => {
    if (prefillPrompt) {
      setInput(prefillPrompt);
      onConsumePrefill();
    }
  }, [prefillPrompt, onConsumePrefill]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat.messages.length, isGenerating]);

  useEffect(() => {
    return () => {
      stopRecognitionRef.current?.();
      stopSpeaking();
    };
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setDocError(null);
    setIsParsingDoc(true);
    try {
      const parsed = await parseLocalDocument(file);
      setAttachments((prev) => [...prev, parsed]);
    } catch (err) {
      setDocError(err instanceof Error ? err.message : 'Unable to read the selected document.');
    } finally {
      setIsParsingDoc(false);
    }
  };

  const handleToggleVoice = () => {
    setVoiceError(null);
    if (isListening) {
      stopRecognitionRef.current?.();
      setIsListening(false);
      return;
    }

    const baseText = input.trim();
    setIsListening(true);
    stopRecognitionRef.current = startVoiceRecognition({
      lang: settings.voiceInputLang,
      onTranscript: (transcript) => {
        setInput(baseText ? `${baseText} ${transcript}` : transcript);
      },
      onError: (msg) => {
        setVoiceError(msg);
      },
      onEnd: () => {
        setIsListening(false);
      },
    });
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isGenerating) return;
    const trimmed = input.trim();
    if (!trimmed && attachments.length === 0) return;
    const promptText =
      trimmed ||
      `Analyze and summarize the attached document${attachments.length > 1 ? 's' : ''}: ${attachments
        .map((a) => a.name)
        .join(', ')}.`;

    const currentAttachments = [...attachments];
    setInput('');
    setAttachments([]);
    setDocError(null);
    await onSendMessage(promptText, currentAttachments);
  };

  const handleCopyMessage = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleShareMessage = async (msg: ChatMessage) => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'G-Creative Official AI Response',
          text: msg.content,
        });
        setSharedId(msg.id);
        setTimeout(() => setSharedId(null), 1600);
        return;
      } catch {
        // User cancelled share or unsupported
      }
    }
    await handleCopyMessage(msg);
    setSharedId(msg.id);
    setTimeout(() => setSharedId(null), 1600);
  };

  const handleSpeakMessage = (msg: ChatMessage) => {
    if (speakingId === msg.id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(msg.id);
    speakText(msg.content, {
      voiceName: settings.ttsVoiceName,
      rate: settings.ttsRate,
      lang: settings.languagePreference === 'ha' ? 'ha-NG' : 'en-US',
      onEnd: () => setSpeakingId(null),
    });
  };

  const commitTitleRename = () => {
    const trimmed = titleDraft.trim();
    if (trimmed) {
      onRenameChat(chat.id, trimmed);
    }
    setIsRenamingTitle(false);
  };

  const validCachedModels = cachedModels.filter((m) => m.isValid);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Workspace Toolbar */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white/80 px-4 py-2.5 backdrop-blur-md sm:px-6 dark:border-white/10 dark:bg-[#0A1628]/85">
        <div className="flex min-w-0 items-center gap-2">
          {isRenamingTitle ? (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitTitleRename();
                  if (e.key === 'Escape') setIsRenamingTitle(false);
                }}
                autoFocus
                className="min-h-[36px] rounded-lg border border-[#D4AF37] bg-white px-2.5 text-sm text-slate-900 focus:outline-none dark:bg-[#0F1C33] dark:text-white"
              />
              <button
                type="button"
                onClick={commitTitleRename}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#D4AF37] text-[#081120]"
                aria-label="Confirm chat title"
              >
                <Check className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsRenamingTitle(true)}
              className="group flex min-h-[40px] min-w-0 items-center gap-2 text-left"
              title="Rename conversation"
            >
              <h2 className="truncate font-display text-sm font-semibold text-slate-900 sm:text-base dark:text-white">
                {chat.title}
              </h2>
              <Pencil className="h-3.5 w-3.5 shrink-0 text-slate-400 opacity-70 transition-opacity group-hover:opacity-100" />
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenModels}
            className="flex min-h-[40px] max-w-[190px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 transition-colors hover:border-[#D4AF37] dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
          >
            <Cpu className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
            <span className="truncate">{loadedModel ? loadedModel.name : 'Select GGUF Model'}</span>
          </button>

          {chat.messages.length > 0 && (
            <button
              type="button"
              onClick={() =>
                triggerFileDownload(
                  `${chat.title.replace(/[^a-z0-9-_]+/gi, '_').toLowerCase() || 'chat'}.md`,
                  exportChatAsMarkdown(chat)
                )
              }
              title="Export conversation"
              aria-label="Export conversation"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:border-[#D4AF37] hover:text-slate-900 dark:border-white/15 dark:text-slate-300 dark:hover:text-white"
            >
              <Download className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Conversation Area */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
          {/* Missing Model Notice */}
          {!loadedModel && (
            <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Local GGUF Model Required for Offline Inference
                  </p>
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    G-Creative Official AI runs genuine on-device inference with zero internet APIs. Download an
                    open-weight GGUF model or import a local <span className="font-mono">.gguf</span> file to begin.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {validCachedModels.length > 0 && (
                    <button
                      type="button"
                      disabled={isLoadingModel}
                      onClick={() => onLoadCachedModel(validCachedModels[0].url, validCachedModels[0].name)}
                      className="min-h-[42px] rounded-xl bg-[#D4AF37] px-4 text-xs font-semibold text-[#081120] transition-colors hover:bg-[#E5C158] disabled:opacity-50 whitespace-nowrap"
                    >
                      {isLoadingModel ? 'Loading...' : `Load ${validCachedModels[0].name}`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onOpenModels}
                    className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-900 transition-colors hover:border-[#D4AF37] dark:border-white/20 dark:bg-[#0F1C33] dark:text-white whitespace-nowrap"
                  >
                    Open AI Models
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Engine Runtime Error Banner */}
          {engineError && (
            <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-red-900 dark:border-red-500/30 dark:bg-red-950/40 dark:text-red-200">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
                <div className="space-y-1 text-sm">
                  <p className="font-semibold">{engineError.message}</p>
                  {engineError.hint && <p className="text-xs opacity-90">{engineError.hint}</p>}
                </div>
              </div>
            </div>
          )}

          {/* Empty Chat State */}
          {chat.messages.length === 0 ? (
            <div className="my-auto py-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-[#0A1628]">
                <img
                  src="/src/assets/images/g_creative_emblem_1796715030412.jpg"
                  alt="G-Creative Emblem"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                How can G-Creative assist you today?
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
                Ask questions in Hausa or English, write gospel songs and poetry, explore music theory, write
                code, or attach a PDF/TXT document.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-2.5 text-left sm:grid-cols-2">
                {QUICK_STARTERS.map((starter) => (
                  <button
                    key={starter.label}
                    type="button"
                    onClick={() => setInput(starter.prompt)}
                    className="rounded-2xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-[#D4AF37]/60 dark:border-white/10 dark:bg-[#0F1C33] dark:hover:border-[#D4AF37]/60"
                  >
                    <p className="font-display text-xs font-semibold text-[#B8860B] dark:text-[#D4AF37]">
                      {starter.label}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                      {starter.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            chat.messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              const isLastAssistant = !isUser && idx === chat.messages.length - 1;

              return (
                <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[92%] rounded-2xl px-4 py-3.5 sm:max-w-[82%] sm:px-5 ${
                      isUser
                        ? 'bg-[#0A1628] text-white dark:bg-[#1B3158] dark:text-white'
                        : 'border border-slate-200 bg-white text-slate-900 dark:border-white/10 dark:bg-[#0F1C33] dark:text-slate-100'
                    }`}
                  >
                    {!isUser && (
                      <div className="mb-2 flex items-center justify-between gap-4 border-b border-slate-100 pb-2 dark:border-white/10">
                        <span className="font-display text-xs font-semibold tracking-wide text-[#B8860B] dark:text-[#D4AF37]">
                          G-CREATIVE OFFICIAL AI
                        </span>
                        {msg.stats?.modelName && (
                          <span className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                            {msg.stats.modelName}
                            {msg.stats.tokensPerSec ? ` · ${msg.stats.tokensPerSec} tok/s` : ''}
                          </span>
                        )}
                      </div>
                    )}

                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mb-2.5 flex flex-wrap gap-2">
                        {msg.attachments.map((doc) => (
                          <div
                            key={doc.id}
                            className="flex items-center gap-2 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs text-slate-200"
                          >
                            <FileText className="h-3.5 w-3.5 text-[#D4AF37]" />
                            <span className="max-w-[180px] truncate">{doc.name}</span>
                            <span className="opacity-75 tabular-nums">{formatBytes(doc.sizeBytes)}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {msg.content ? (
                      <MarkdownContent content={msg.content} isUser={isUser} />
                    ) : (
                      <div className="flex items-center gap-1.5 py-1.5">
                        <span className="h-2 w-2 animate-bounce rounded-full bg-[#D4AF37] [animation-delay:-0.3s]" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-[#D4AF37] [animation-delay:-0.15s]" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-[#D4AF37]" />
                        <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                          Thinking locally...
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Message Metadata & Actions */}
                  <div className="mt-1.5 flex items-center gap-1 px-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="mr-1 tabular-nums">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>

                    {!isUser && msg.content && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(msg)}
                          className="flex min-h-[36px] items-center gap-1 rounded-lg px-2 hover:bg-slate-200/60 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          {copiedId === msg.id ? (
                            <Check className="h-3.5 w-3.5 text-[#D4AF37]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleShareMessage(msg)}
                          className="flex min-h-[36px] items-center gap-1 rounded-lg px-2 hover:bg-slate-200/60 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                          <span>{sharedId === msg.id ? 'Shared' : 'Share'}</span>
                        </button>

                        {isTtsSupported() && (
                          <button
                            type="button"
                            onClick={() => handleSpeakMessage(msg)}
                            className="flex min-h-[36px] items-center gap-1 rounded-lg px-2 hover:bg-slate-200/60 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white"
                          >
                            {speakingId === msg.id ? (
                              <VolumeX className="h-3.5 w-3.5 text-[#D4AF37]" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                            <span>{speakingId === msg.id ? 'Stop' : 'Speak'}</span>
                          </button>
                        )}

                        {isLastAssistant && !isGenerating && (
                          <button
                            type="button"
                            onClick={onRegenerateLast}
                            className="flex min-h-[36px] items-center gap-1 rounded-lg px-2 hover:bg-slate-200/60 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span>Regenerate</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Bottom Composer */}
      <div className="shrink-0 border-t border-slate-200 bg-white px-3 py-3 sm:px-6 dark:border-white/10 dark:bg-[#0A1628]">
        <form onSubmit={handleSubmit} className="mx-auto w-full max-w-3xl space-y-2">
          {(docError || voiceError) && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300">
              {docError || voiceError}
            </p>
          )}

          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {attachments.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 dark:border-white/15 dark:bg-[#0F1C33] dark:text-slate-200"
                >
                  <FileText className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span className="max-w-[180px] truncate font-medium">{doc.name}</span>
                  {doc.pageCount && <span className="text-slate-500">{doc.pageCount}p</span>}
                  <button
                    type="button"
                    onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== doc.id))}
                    aria-label={`Remove ${doc.name}`}
                    className="rounded p-0.5 text-slate-400 hover:text-red-500"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 focus-within:border-[#D4AF37] dark:border-white/15 dark:bg-[#0F1C33]">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md,.csv,.json,.ts,.tsx,.js,.jsx,.py,.java,.kt,.html,.css,.sql,.log"
              onChange={handleFileUpload}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isParsingDoc || isGenerating}
              title="Attach TXT, PDF, or Code file"
              aria-label="Attach document"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <Paperclip className="h-5 w-5" />
            </button>

            {isVoiceInputSupported() && (
              <button
                type="button"
                onClick={handleToggleVoice}
                disabled={isGenerating}
                title={isListening ? 'Stop voice input' : 'Voice input'}
                aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
                  isListening
                    ? 'bg-red-600 text-white'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
                }`}
              >
                {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>
            )}

            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder={
                isParsingDoc
                  ? 'Reading local document...'
                  : loadedModel
                    ? 'Message G-Creative Official AI (English or Hausa)...'
                    : 'Load a GGUF model in AI Models to chat offline...'
              }
              className="max-h-36 min-h-[44px] flex-1 resize-none bg-transparent py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
            />

            {isGenerating ? (
              <button
                type="button"
                onClick={onStopGeneration}
                aria-label="Stop generating"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white transition-colors hover:bg-red-700"
              >
                <Square className="h-4 w-4 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim() && attachments.length === 0}
                aria-label="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37] text-[#081120] transition-colors hover:bg-[#E5C158] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
