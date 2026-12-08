export type EngineErrorCode =
  | 'MODEL_NOT_LOADED'
  | 'INSUFFICIENT_RAM'
  | 'UNSUPPORTED_FORMAT'
  | 'DOWNLOAD_FAILED'
  | 'WASM_RUNTIME_ERROR'
  | 'ABORTED'
  | 'UNKNOWN';

export class EngineError extends Error {
  code: EngineErrorCode;
  hint?: string;

  constructor(code: EngineErrorCode, message: string, hint?: string) {
    super(message);
    this.name = 'EngineError';
    this.code = code;
    this.hint = hint;
  }
}

export interface ModelPreset {
  id: string;
  name: string;
  family: string;
  quantization: string;
  sizeBytes: number;
  minRamGb: number;
  url: string;
  filename: string;
  summary: string;
  strengths: string[];
  recommendedForMobile?: boolean;
}

export interface CachedModelRecord {
  key: string; // CacheManager name or URL
  url: string;
  name: string;
  sizeBytes: number;
  isLocalImport: boolean;
  isValid: boolean;
}

export interface LoadedModelInfo {
  id: string;
  name: string;
  url: string;
  sizeBytes: number;
  architecture?: string;
  contextSize: number;
  trainContextSize: number;
  vocabSize: number;
  layers: number;
  embeddingDim: number;
  threads: number;
  multithread: boolean;
}

export type ResponseSpeedMode = 'fast' | 'balanced' | 'thorough';
export type LanguagePreference = 'auto' | 'en' | 'ha';

export interface GenerationSettings {
  temperature: number; // 0.0 to 1.5
  topP: number; // 0.1 to 1.0
  maxTokens: number; // 128 to 4096
  contextLength: number; // 512, 1024, 2048, 4096
  repeatPenalty: number; // 1.0 to 1.3
  responseSpeed: ResponseSpeedMode;
  languagePreference: LanguagePreference;
}

export interface DocumentAttachment {
  id: string;
  name: string;
  type: 'pdf' | 'txt' | 'code';
  sizeBytes: number;
  pageCount?: number;
  textContent: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  attachments?: DocumentAttachment[];
  stats?: {
    tokensPerSec?: number;
    generatedTokens?: number;
    elapsedMs?: number;
    modelName?: string;
  };
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  modelName?: string;
  messages: ChatMessage[];
}

export interface LocalMemoryItem {
  id: string;
  label: string;
  content: string;
  enabled: boolean;
  createdAt: number;
}

export interface AppSettings extends GenerationSettings {
  theme: 'dark' | 'light';
  activeModelUrl: string | null;
  voiceInputLang: 'en-US' | 'en-NG' | 'ha-NG';
  ttsVoiceName: string;
  ttsRate: number;
  autoSpeakResponses: boolean;
}

export interface StorageDiagnostics {
  usedBytes: number;
  quotaBytes: number;
  deviceMemoryGb: number | null;
  crossOriginIsolated: boolean;
  opfsSupported: boolean;
}
