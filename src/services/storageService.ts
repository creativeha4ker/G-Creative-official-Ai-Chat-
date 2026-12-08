import type { AppSettings, ChatSession, LocalMemoryItem } from '../engine/types';

const CHATS_KEY = 'gcreative_chats_v1';
const SETTINGS_KEY = 'gcreative_settings_v1';
const MEMORY_KEY = 'gcreative_memory_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  activeModelUrl: null,
  temperature: 0.7,
  topP: 0.9,
  maxTokens: 768,
  contextLength: 2048,
  repeatPenalty: 1.1,
  responseSpeed: 'balanced',
  languagePreference: 'auto',
  voiceInputLang: 'en-US',
  ttsVoiceName: '',
  ttsRate: 1.0,
  autoSpeakResponses: false,
};

export const DEFAULT_MEMORIES: LocalMemoryItem[] = [
  {
    id: 'mem-brand-default',
    label: 'Creative Focus',
    content: 'User works with bilingual English and Hausa communication, music production, gospel songwriting, and software engineering.',
    enabled: true,
    createdAt: Date.now(),
  },
];

export function loadChats(): ChatSession[] {
  try {
    const raw = localStorage.getItem(CHATS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveChats(chats: ChatSession[]): void {
  try {
    localStorage.setItem(CHATS_KEY, JSON.stringify(chats));
  } catch {
    // Handle localStorage quota gracefully
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage error
  }
}

export function loadMemories(): LocalMemoryItem[] {
  try {
    const raw = localStorage.getItem(MEMORY_KEY);
    if (!raw) return DEFAULT_MEMORIES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_MEMORIES;
  } catch {
    return DEFAULT_MEMORIES;
  }
}

export function saveMemories(memories: LocalMemoryItem[]): void {
  try {
    localStorage.setItem(MEMORY_KEY, JSON.stringify(memories));
  } catch {
    // Ignore storage error
  }
}

export function exportChatAsMarkdown(chat: ChatSession): string {
  const header = [
    `# ${chat.title}`,
    `Exported from G-Creative Official AI (Offline Local Session)`,
    `Created: ${new Date(chat.createdAt).toLocaleString()}`,
    chat.modelName ? `Local Model: ${chat.modelName}` : '',
    '',
    '---',
    '',
  ]
    .filter(Boolean)
    .join('\n');

  const body = chat.messages
    .map((m) => {
      const speaker = m.role === 'user' ? 'User' : 'G-Creative AI';
      const time = new Date(m.timestamp).toLocaleTimeString();
      return `### ${speaker} (${time})\n\n${m.content}\n`;
    })
    .join('\n');

  return `${header}${body}`;
}

export function triggerFileDownload(filename: string, content: string, mimeType = 'text/markdown'): void {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
