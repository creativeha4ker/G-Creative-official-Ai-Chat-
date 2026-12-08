import {
  Wllama,
  WllamaAbortError,
  WllamaError,
  WllamaRuntimeError,
  type ChatCompletionMessage,
} from '@wllama/wllama';
import { MODEL_CATALOG, formatBytes } from './modelCatalog';
import {
  EngineError,
  type CachedModelRecord,
  type ChatMessage,
  type GenerationSettings,
  type LoadedModelInfo,
  type LocalMemoryItem,
  type StorageDiagnostics,
} from './types';

const WASM_PATHS = {
  default: '/wasm/wllama.wasm',
};

const GGUF_MAGIC_LE = 0x46554747; // "GGUF"
const LOCAL_IMPORT_ORIGIN = 'https://local.gcreative.offline/';

export interface DownloadProgress {
  loaded: number;
  total: number;
  percent: number;
}

function buildSystemPrompt(
  settings: GenerationSettings,
  memories: LocalMemoryItem[],
  attachedDocsContext: string
): string {
  const activeMemories = memories.filter((m) => m.enabled && m.content.trim().length > 0);
  const languageDirective =
    settings.languagePreference === 'ha'
      ? 'Respond primarily in natural, clear Hausa (with English technical terms explained clearly when helpful).'
      : settings.languagePreference === 'en'
        ? 'Respond primarily in clear, articulate English.'
        : 'Fluently understand and respond in both Hausa and English. Match the language of the user naturally, or translate seamlessly between Hausa and English when requested.';

  const parts: string[] = [
    'You are G-Creative Official AI, an offline-first personal assistant created by G-Creative ("Your Intelligence. Your Creativity. Your AI.").',
    'Capabilities: intelligent Q&A, Hausa and English bilingual communication, gospel songwriting, lyrics, poetry and storytelling, music production prompts, music theory and chord progressions, programming and software engineering, and formal business/academic document drafting.',
    languageDirective,
    'Be accurate, creative, practical, and well-structured. Never claim to connect to the internet or external servers.',
  ];

  if (activeMemories.length > 0) {
    parts.push(
      'Local Personal Memory (stored strictly on this device):\n' +
        activeMemories.map((m) => `- ${m.label}: ${m.content}`).join('\n')
    );
  }

  if (attachedDocsContext.trim().length > 0) {
    parts.push(
      'Reference Document Context provided by the user (use this to answer accurately):\n' +
        attachedDocsContext.slice(0, 12000)
    );
  }

  return parts.join('\n\n');
}

export async function validateGgufBlob(file: Blob, fileName?: string): Promise<void> {
  if (fileName && !fileName.toLowerCase().endsWith('.gguf')) {
    throw new EngineError(
      'UNSUPPORTED_FORMAT',
      `Unsupported model format "${fileName}". Only .gguf quantized models are supported.`,
      'Select a valid GGUF model file (for example Qwen2.5-0.5B-Instruct-Q4_K_M.gguf).'
    );
  }

  if (file.size < 64) {
    throw new EngineError(
      'UNSUPPORTED_FORMAT',
      'The selected file is too small or empty to be a valid GGUF model.',
      'Re-download or select the complete .gguf model file.'
    );
  }

  const headerBuf = await file.slice(0, 8).arrayBuffer();
  const view = new DataView(headerBuf);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);

  if (magic !== GGUF_MAGIC_LE) {
    throw new EngineError(
      'UNSUPPORTED_FORMAT',
      'Invalid file header: missing GGUF magic signature.',
      'Only GGUF v2/v3 models built for llama.cpp can run on-device. PyTorch .bin or .safetensors files must be converted to .gguf first.'
    );
  }

  if (version < 2 || version > 10) {
    throw new EngineError(
      'UNSUPPORTED_FORMAT',
      `Unsupported GGUF format version (${version}).`,
      'Use a standard GGUF v2 or v3 model file.'
    );
  }
}

class OfflineWllamaEngine {
  private wllama: Wllama | null = null;
  private loadedModel: LoadedModelInfo | null = null;
  private activeAbortController: AbortController | null = null;

  private ensureInstance(): Wllama {
    if (!this.wllama) {
      this.wllama = new Wllama(WASM_PATHS, {
        allowOffline: true,
        parallelDownloads: 3,
        suppressNativeLog: true,
        skipVersionCheck: false,
      });
    }
    return this.wllama;
  }

  getLoadedModel(): LoadedModelInfo | null {
    return this.loadedModel;
  }

  isLoaded(): boolean {
    return Boolean(this.wllama?.isModelLoaded() && this.loadedModel);
  }

  async getStorageDiagnostics(): Promise<StorageDiagnostics> {
    let usedBytes = 0;
    let quotaBytes = 0;
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      try {
        const estimate = await navigator.storage.estimate();
        usedBytes = estimate.usage ?? 0;
        quotaBytes = estimate.quota ?? 0;
      } catch {
        // Ignore storage estimate failure in restricted contexts
      }
    }

    const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }) : null;
    const deviceMemoryGb = nav?.deviceMemory ?? null;
    const crossOriginIsolated = typeof globalThis !== 'undefined' ? Boolean(globalThis.crossOriginIsolated) : false;
    const opfsSupported =
      typeof navigator !== 'undefined' && Boolean(navigator.storage && 'getDirectory' in navigator.storage);

    return {
      usedBytes,
      quotaBytes,
      deviceMemoryGb,
      crossOriginIsolated,
      opfsSupported,
    };
  }

  async listCachedModels(): Promise<CachedModelRecord[]> {
    const instance = this.ensureInstance();
    const models = await instance.modelManager.getModels({ includeInvalid: true });

    return models.map((m) => {
      const preset = MODEL_CATALOG.find((p) => p.url === m.url);
      const isLocalImport = m.url.startsWith(LOCAL_IMPORT_ORIGIN);
      const decodedName = isLocalImport
        ? decodeURIComponent(m.url.slice(LOCAL_IMPORT_ORIGIN.length))
        : preset?.name ?? decodeURIComponent(m.url.split('/').pop()?.split('?')[0] ?? 'Local GGUF Model');

      const validation = m.validate();
      return {
        key: m.url,
        url: m.url,
        name: decodedName,
        sizeBytes: m.size,
        isLocalImport,
        isValid: validation === 'valid',
      };
    });
  }

  private checkDeviceRamSafety(modelSizeBytes: number, contextLength: number): void {
    const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }) : null;
    const deviceRamGb = nav?.deviceMemory;
    // WebAssembly 32-bit linear memory ceiling is typically ~2GB-3.8GB in browser tabs/WebViews
    if (modelSizeBytes > 2_350_000_000) {
      throw new EngineError(
        'INSUFFICIENT_RAM',
        `Model size (${formatBytes(modelSizeBytes)}) exceeds the on-device WebAssembly 32-bit memory limit (~2.2 GB).`,
        'Choose a 0.36B–1.5B Q4_K_M GGUF model (under 1.8 GB) for reliable offline browser and Android WebView execution.'
      );
    }

    if (deviceRamGb && deviceRamGb <= 2 && modelSizeBytes > 950_000_000) {
      throw new EngineError(
        'INSUFFICIENT_RAM',
        `This device reports ~${deviceRamGb} GB RAM, which is insufficient to load a ${formatBytes(modelSizeBytes)} model safely.`,
        'Use SmolLM2 360M Q8_0 or Qwen 2.5 0.5B Q4_K_M, or lower Context Length to 1024.'
      );
    }

    if (deviceRamGb && deviceRamGb <= 4 && contextLength >= 4096 && modelSizeBytes > 950_000_000) {
      throw new EngineError(
        'INSUFFICIENT_RAM',
        'Context length 4096 combined with a 1B+ model may exhaust device RAM.',
        'Reduce Context Length to 2048 or 1024 in Settings before loading.'
      );
    }
  }

  private mapRuntimeError(err: unknown): EngineError {
    if (err instanceof EngineError) return err;
    if (err instanceof WllamaAbortError || (err instanceof DOMException && err.name === 'AbortError')) {
      return new EngineError('ABORTED', 'Operation cancelled by user.');
    }

    const message = err instanceof Error ? err.message : String(err);
    const lower = message.toLowerCase();

    if (
      err instanceof WllamaRuntimeError ||
      lower.includes('out of memory') ||
      lower.includes('oom') ||
      lower.includes('cannot allocate') ||
      lower.includes('memory access out of bounds') ||
      lower.includes('bad_alloc')
    ) {
      return new EngineError(
        'INSUFFICIENT_RAM',
        'Insufficient device RAM / WASM heap while loading or running the model.',
        'Close background tabs/apps, lower Context Length to 1024 in Settings, or switch to SmolLM2 360M / Qwen 2.5 0.5B.'
      );
    }

    if (lower.includes('gguf') || lower.includes('magic') || lower.includes('unsupported') || lower.includes('invalid model')) {
      return new EngineError(
        'UNSUPPORTED_FORMAT',
        `Model format error: ${message}`,
        'Ensure the file is a valid single-file GGUF model quantized for llama.cpp.'
      );
    }

    if (err instanceof WllamaError && err.type === 'download_error') {
      return new EngineError(
        'DOWNLOAD_FAILED',
        `Failed to download GGUF model: ${message}`,
        'Check your internet connection for this one-time model download, or import a .gguf file directly from device storage.'
      );
    }

    return new EngineError('WASM_RUNTIME_ERROR', message || 'Local inference engine encountered an unexpected error.');
  }

  async downloadModelFromUrl(
    url: string,
    onProgress?: (progress: DownloadProgress) => void,
    abortSignal?: AbortSignal
  ): Promise<CachedModelRecord> {
    const cleanUrl = url.trim();
    if (!cleanUrl.toLowerCase().includes('.gguf')) {
      throw new EngineError(
        'UNSUPPORTED_FORMAT',
        'Model URL must point directly to a .gguf file.',
        'Example: https://huggingface.co/.../resolve/main/model-q4_k_m.gguf'
      );
    }

    const instance = this.ensureInstance();
    try {
      const model = await instance.modelManager.downloadModel(cleanUrl, {
        signal: abortSignal,
        progressCallback: ({ loaded, total }) => {
          if (onProgress) {
            const percent = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
            onProgress({ loaded, total, percent });
          }
        },
      });

      const preset = MODEL_CATALOG.find((p) => p.url === cleanUrl);
      return {
        key: model.url,
        url: model.url,
        name: preset?.name ?? decodeURIComponent(cleanUrl.split('/').pop()?.split('?')[0] ?? 'Downloaded GGUF'),
        sizeBytes: model.size,
        isLocalImport: false,
        isValid: true,
      };
    } catch (err) {
      throw this.mapRuntimeError(err);
    }
  }

  async importLocalGgufFile(
    file: File,
    onProgress?: (percent: number) => void
  ): Promise<CachedModelRecord> {
    await validateGgufBlob(file, file.name);
    const instance = this.ensureInstance();
    const syntheticUrl = `${LOCAL_IMPORT_ORIGIN}${encodeURIComponent(file.name)}`;

    try {
      const cacheName = await instance.cacheManager.getNameFromURL(syntheticUrl);
      const totalBytes = file.size;
      let loadedBytes = 0;

      const reader = file.stream().getReader();
      const progressStream = new ReadableStream<Uint8Array>({
        async pull(controller) {
          const { done, value } = await reader.read();
          if (done) {
            controller.close();
            return;
          }
          loadedBytes += value.byteLength;
          if (onProgress && totalBytes > 0) {
            onProgress(Math.min(100, Math.round((loadedBytes / totalBytes) * 100)));
          }
          controller.enqueue(value);
        },
        cancel() {
          reader.cancel();
        },
      });

      await instance.cacheManager.write(cacheName, progressStream, {
        etag: `local-${file.lastModified}-${file.size}`,
        originalSize: file.size,
        originalURL: syntheticUrl,
      });

      return {
        key: syntheticUrl,
        url: syntheticUrl,
        name: file.name,
        sizeBytes: file.size,
        isLocalImport: true,
        isValid: true,
      };
    } catch (err) {
      throw this.mapRuntimeError(err);
    }
  }

  async deleteCachedModel(modelUrl: string): Promise<void> {
    const instance = this.ensureInstance();
    if (this.loadedModel?.url === modelUrl) {
      await this.unloadModel();
    }
    const models = await instance.modelManager.getModels({ includeInvalid: true });
    const target = models.find((m) => m.url === modelUrl);
    if (target) {
      await target.remove();
    } else {
      await instance.cacheManager.delete(modelUrl);
    }
  }

  async loadCachedModel(modelUrl: string, contextLength: number, displayName?: string): Promise<LoadedModelInfo> {
    const instance = this.ensureInstance();
    const models = await instance.modelManager.getModels({ includeInvalid: false });
    const target = models.find((m) => m.url === modelUrl);

    if (!target) {
      throw new EngineError(
        'MODEL_NOT_LOADED',
        'Requested model is not stored locally yet.',
        'Download or import a .gguf model in the AI Models tab first.'
      );
    }

    this.checkDeviceRamSafety(target.size, contextLength);

    if (instance.isModelLoaded()) {
      await this.unloadModel();
    }

    const canMultiThread =
      typeof SharedArrayBuffer !== 'undefined' && typeof globalThis !== 'undefined' && Boolean(globalThis.crossOriginIsolated);
    const hwThreads = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
    const safeThreads = canMultiThread ? Math.min(4, Math.max(1, hwThreads - 1)) : 1;

    try {
      await instance.loadModel(target, {
        n_ctx: contextLength,
        n_threads: safeThreads,
        n_batch: 256,
        ctx_shift: true,
        cache_type_k: 'q8_0',
        cache_type_v: 'q8_0',
      });

      const ctxInfo = instance.getLoadedContextInfo();
      const meta = instance.getModelMetadata();
      const preset = MODEL_CATALOG.find((p) => p.url === modelUrl);
      const fallbackName = modelUrl.startsWith(LOCAL_IMPORT_ORIGIN)
        ? decodeURIComponent(modelUrl.slice(LOCAL_IMPORT_ORIGIN.length))
        : decodeURIComponent(modelUrl.split('/').pop()?.split('?')[0] ?? 'Local Model');

      this.loadedModel = {
        id: modelUrl,
        name: displayName ?? preset?.name ?? meta.meta['general.name'] ?? fallbackName,
        url: modelUrl,
        sizeBytes: target.size,
        architecture: meta.meta['general.architecture'] ?? 'llama',
        contextSize: ctxInfo.n_ctx,
        trainContextSize: ctxInfo.n_ctx_train,
        vocabSize: ctxInfo.n_vocab,
        layers: ctxInfo.n_layer,
        embeddingDim: ctxInfo.n_embd,
        threads: instance.getNumThreads(),
        multithread: instance.isMultithread(),
      };

      return this.loadedModel;
    } catch (err) {
      this.loadedModel = null;
      throw this.mapRuntimeError(err);
    }
  }

  async unloadModel(): Promise<void> {
    this.abortGeneration();
    if (this.wllama) {
      try {
        await this.wllama.exit();
      } catch {
        // Ignore cleanup errors
      }
    }
    this.loadedModel = null;
  }

  abortGeneration(): void {
    if (this.activeAbortController) {
      this.activeAbortController.abort();
      this.activeAbortController = null;
    }
  }

  async generateReplyStream(params: {
    history: ChatMessage[];
    settings: GenerationSettings;
    memories: LocalMemoryItem[];
    attachedDocsContext: string;
    onToken: (partialText: string) => void;
  }): Promise<{
    text: string;
    tokensPerSec: number;
    generatedTokens: number;
    elapsedMs: number;
  }> {
    if (!this.wllama || !this.wllama.isModelLoaded() || !this.loadedModel) {
      throw new EngineError(
        'MODEL_NOT_LOADED',
        'No offline GGUF model is currently loaded into memory.',
        'Open AI Models to download a model or import a local .gguf file before chatting.'
      );
    }

    this.abortGeneration();
    const controller = new AbortController();
    this.activeAbortController = controller;

    const systemMessage: ChatCompletionMessage = {
      role: 'system',
      content: buildSystemPrompt(params.settings, params.memories, params.attachedDocsContext),
    };

    const recentMessages: ChatCompletionMessage[] = params.history
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-14)
      .map((m) => {
        if (m.role === 'user' && m.attachments && m.attachments.length > 0) {
          const docSummary = m.attachments
            .map((a) => `[Attached ${a.type.toUpperCase()}: ${a.name}]\n${a.textContent.slice(0, 4000)}`)
            .join('\n\n');
          return {
            role: 'user',
            content: `${m.content}\n\n${docSummary}`,
          };
        }
        return {
          role: m.role,
          content: m.content,
        } as ChatCompletionMessage;
      });

    const maxTokens =
      params.settings.responseSpeed === 'fast'
        ? Math.min(params.settings.maxTokens, 384)
        : params.settings.responseSpeed === 'thorough'
          ? Math.max(params.settings.maxTokens, 1024)
          : params.settings.maxTokens;

    const startedAt = performance.now();
    let fullText = '';
    let generatedTokens = 0;

    try {
      const stream = await this.wllama.createChatCompletion({
        messages: [systemMessage, ...recentMessages],
        stream: true,
        temperature: params.settings.temperature,
        top_p: params.settings.topP,
        max_tokens: maxTokens,
        penalty_repeat: params.settings.repeatPenalty,
        cache_prompt: true,
        timings_per_token: true,
        abortSignal: controller.signal,
      });

      for await (const chunk of stream) {
        const delta = chunk.choices?.[0]?.delta?.content ?? '';
        if (delta) {
          fullText += delta;
          generatedTokens += 1;
          params.onToken(fullText);
        }
      }

      const elapsedMs = Math.max(1, Math.round(performance.now() - startedAt));
      const tokensPerSec = Number(((generatedTokens / elapsedMs) * 1000).toFixed(1));

      return {
        text: fullText.trim(),
        tokensPerSec,
        generatedTokens,
        elapsedMs,
      };
    } catch (err) {
      const mapped = this.mapRuntimeError(err);
      if (mapped.code === 'ABORTED' && fullText.trim().length > 0) {
        const elapsedMs = Math.max(1, Math.round(performance.now() - startedAt));
        return {
          text: fullText.trim(),
          tokensPerSec: Number(((generatedTokens / elapsedMs) * 1000).toFixed(1)),
          generatedTokens,
          elapsedMs,
        };
      }
      throw mapped;
    } finally {
      if (this.activeAbortController === controller) {
        this.activeAbortController = null;
      }
    }
  }
}

export const offlineEngine = new OfflineWllamaEngine();
