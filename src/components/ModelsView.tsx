import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Download,
  FolderOpen,
  HardDrive,
  Loader2,
  Play,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { MODEL_CATALOG, formatBytes } from '../engine/modelCatalog';
import type { CachedModelRecord, LoadedModelInfo, StorageDiagnostics } from '../engine/types';
import type { DownloadProgress } from '../engine/wllamaEngine';

interface ModelsViewProps {
  loadedModel: LoadedModelInfo | null;
  cachedModels: CachedModelRecord[];
  diagnostics: StorageDiagnostics | null;
  isLoadingModel: boolean;
  loadingModelUrl: string | null;
  downloadingUrl: string | null;
  downloadProgress: DownloadProgress | null;
  importProgress: number | null;
  engineError: { code?: string; message: string; hint?: string } | null;
  onDownloadModel: (url: string) => Promise<void>;
  onCancelDownload: () => void;
  onImportGgufFile: (file: File) => Promise<void>;
  onLoadModel: (url: string, name: string) => Promise<void>;
  onUnloadModel: () => Promise<void>;
  onDeleteModel: (url: string) => Promise<void>;
}

export const ModelsView: React.FC<ModelsViewProps> = ({
  loadedModel,
  cachedModels,
  diagnostics,
  isLoadingModel,
  loadingModelUrl,
  downloadingUrl,
  downloadProgress,
  importProgress,
  engineError,
  onDownloadModel,
  onCancelDownload,
  onImportGgufFile,
  onLoadModel,
  onUnloadModel,
  onDeleteModel,
}) => {
  const [customUrl, setCustomUrl] = useState('');
  const [confirmDeleteUrl, setConfirmDeleteUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    await onImportGgufFile(file);
  };

  const handleCustomUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim()) return;
    await onDownloadModel(customUrl.trim());
    setCustomUrl('');
  };

  const cachedByUrl = new Map(cachedModels.map((m) => [m.url, m]));

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          AI Models (Local GGUF Engine)
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Download open-weight GGUF models once or import a <span className="font-mono">.gguf</span> file from
          device storage. Models execute directly on-device via <span className="font-mono">llama.cpp</span>{' '}
          WebAssembly with no API key required.
        </p>
      </div>

      {/* Explicit Error Handling Banner */}
      {engineError && (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-5 text-red-900 dark:border-red-500/30 dark:bg-red-950/40 dark:text-red-200">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
            <div className="space-y-1">
              <p className="font-display text-sm font-semibold">
                {engineError.code ? `${engineError.code}: ` : ''}
                {engineError.message}
              </p>
              {engineError.hint && <p className="text-xs leading-relaxed opacity-90">{engineError.hint}</p>}
            </div>
          </div>
        </div>
      )}

      {/* Diagnostics & Active Model Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0F1C33]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Model in RAM</span>
            <Cpu className="h-4 w-4 text-[#D4AF37]" />
          </div>
          <p className="mt-2 truncate font-display text-lg font-semibold text-slate-900 dark:text-white">
            {loadedModel ? loadedModel.name : 'None Loaded'}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {loadedModel
              ? `${loadedModel.architecture} · ${loadedModel.contextSize} ctx · ${loadedModel.threads} thread(s)`
              : 'Load a saved model below'}
          </p>
          {loadedModel && (
            <button
              type="button"
              onClick={onUnloadModel}
              className="mt-3 flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:border-red-400 hover:text-red-600 dark:border-white/15 dark:text-slate-300 dark:hover:text-red-400"
            >
              <Square className="h-3.5 w-3.5" />
              <span>Unload from RAM</span>
            </button>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0F1C33]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Offline Model Storage</span>
            <HardDrive className="h-4 w-4 text-[#D4AF37]" />
          </div>
          <p className="mt-2 font-display text-lg font-semibold text-slate-900 tabular-nums dark:text-white">
            {diagnostics ? formatBytes(diagnostics.usedBytes) : 'Calculating...'}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {diagnostics && diagnostics.quotaBytes > 0
              ? `of ${formatBytes(diagnostics.quotaBytes)} browser quota (${
                  diagnostics.opfsSupported ? 'OPFS' : 'Cache'
                })`
              : 'Local persistent storage'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0F1C33]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Device Memory Profile</span>
            <CheckCircle2 className="h-4 w-4 text-[#D4AF37]" />
          </div>
          <p className="mt-2 font-display text-lg font-semibold text-slate-900 tabular-nums dark:text-white">
            {diagnostics?.deviceMemoryGb ? `~${diagnostics.deviceMemoryGb} GB RAM` : 'Standard WASM Heap'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Recommended models: 360M–1.5B GGUF (under 1.8 GB)
          </p>
        </div>
      </section>

      {/* Import Local File + Custom URL */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0F1C33]">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Import Local GGUF File
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Select a <span className="font-mono">.gguf</span> file already stored on your Android phone or computer.
            Validated and cached locally for offline chats.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".gguf"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={importProgress !== null}
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#081120] transition-colors hover:bg-[#E5C158] disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              <span>{importProgress !== null ? `Importing ${importProgress}%` : 'Choose .gguf File'}</span>
            </button>
          </div>

          {importProgress !== null && (
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-[#D4AF37] transition-all"
                style={{ width: `${importProgress}%` }}
              />
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#0F1C33]">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Download Custom GGUF URL
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Paste a direct HTTPS link to any single-file Hugging Face or self-hosted <span className="font-mono">.gguf</span>{' '}
            model under 1.8 GB.
          </p>

          <form onSubmit={handleCustomUrlSubmit} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <input
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://huggingface.co/.../model-q4_k_m.gguf"
              className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#D4AF37] focus:outline-none dark:border-white/15 dark:bg-[#081120] dark:text-white"
            />
            <button
              type="submit"
              disabled={!customUrl.trim() || downloadingUrl !== null}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-40 dark:border-white/15 dark:bg-white/10 dark:hover:bg-white/15 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>Download</span>
            </button>
          </form>
        </div>
      </section>

      {/* Saved Offline Models */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Saved Offline Models ({cachedModels.length})
        </h2>

        {cachedModels.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-white/10 dark:bg-[#0F1C33] dark:text-slate-400">
            No GGUF models are cached on this device yet. Download a model from the catalog below or import a{' '}
            <span className="font-mono">.gguf</span> file from storage.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-[#0F1C33]">
            {cachedModels.map((model) => {
              const isLoaded = loadedModel?.url === model.url;
              const isThisLoading = isLoadingModel && loadingModelUrl === model.url;
              const isConfirmDelete = confirmDeleteUrl === model.url;

              return (
                <div
                  key={model.key}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <FolderOpen className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                      <p className="truncate font-display text-sm font-semibold text-slate-900 dark:text-white">
                        {model.name}
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {formatBytes(model.sizeBytes)} · {model.isLocalImport ? 'Imported Local File' : 'Downloaded Cache'} ·{' '}
                      {isLoaded ? 'Active in RAM' : model.isValid ? 'Ready Offline' : 'Incomplete Download'}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {isLoaded ? (
                      <button
                        type="button"
                        onClick={onUnloadModel}
                        className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 hover:border-red-400 dark:border-white/15 dark:text-slate-200"
                      >
                        <Square className="h-3.5 w-3.5" />
                        <span>Unload</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!model.isValid || isLoadingModel}
                        onClick={() => onLoadModel(model.url, model.name)}
                        className="flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#D4AF37] px-4 text-xs font-semibold text-[#081120] transition-colors hover:bg-[#E5C158] disabled:opacity-45"
                      >
                        {isThisLoading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Play className="h-3.5 w-3.5" />
                        )}
                        <span>{isThisLoading ? 'Loading RAM...' : 'Load Model'}</span>
                      </button>
                    )}

                    {isConfirmDelete ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteModel(model.url);
                            setConfirmDeleteUrl(null);
                          }}
                          className="min-h-[40px] rounded-xl bg-red-600 px-3 text-xs font-semibold text-white"
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteUrl(null)}
                          className="min-h-[40px] rounded-xl border border-slate-200 px-2.5 text-xs text-slate-600 dark:border-white/15 dark:text-slate-300"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteUrl(model.url)}
                        aria-label={`Delete ${model.name}`}
                        className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Curated Open-Weight Catalog */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Recommended Open-Weight GGUF Catalog
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Curated quantized Qwen, Llama, and SmolLM2 models verified for offline Android and WebAssembly inference.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {MODEL_CATALOG.map((preset) => {
            const cached = cachedByUrl.get(preset.url);
            const isDownloaded = Boolean(cached?.isValid);
            const isLoaded = loadedModel?.url === preset.url;
            const isDownloading = downloadingUrl === preset.url;
            const isThisLoading = isLoadingModel && loadingModelUrl === preset.url;

            return (
              <div
                key={preset.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0F1C33]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                        {preset.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {preset.family} · {preset.quantization} · {formatBytes(preset.sizeBytes)} · {preset.minRamGb} GB+ RAM
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {preset.summary}
                  </p>

                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                    {preset.strengths.join(' · ')}
                  </p>
                </div>

                <div className="mt-5 space-y-3">
                  {isDownloading && downloadProgress && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums dark:text-slate-300">
                        <span>
                          Downloading: {formatBytes(downloadProgress.loaded)} /{' '}
                          {formatBytes(downloadProgress.total || preset.sizeBytes)}
                        </span>
                        <span>{downloadProgress.percent}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                        <div
                          className="h-full rounded-full bg-[#D4AF37] transition-all"
                          style={{ width: `${downloadProgress.percent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    {isDownloading ? (
                      <button
                        type="button"
                        onClick={onCancelDownload}
                        className="flex min-h-[44px] items-center gap-2 rounded-xl border border-red-300 px-4 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-500/40 dark:text-red-400 dark:hover:bg-red-500/10"
                      >
                        <X className="h-4 w-4" />
                        <span>Cancel Download</span>
                      </button>
                    ) : isLoaded ? (
                      <button
                        type="button"
                        onClick={onUnloadModel}
                        className="flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:border-red-400 dark:border-white/15 dark:text-slate-200"
                      >
                        <Square className="h-4 w-4" />
                        <span>Loaded in Memory (Unload)</span>
                      </button>
                    ) : isDownloaded ? (
                      <button
                        type="button"
                        disabled={isLoadingModel}
                        onClick={() => onLoadModel(preset.url, preset.name)}
                        className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D4AF37] px-4 text-xs font-semibold text-[#081120] transition-colors hover:bg-[#E5C158] disabled:opacity-45"
                      >
                        {isThisLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Play className="h-4 w-4" />
                        )}
                        <span>{isThisLoading ? 'Loading into RAM...' : 'Load Offline Model'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={downloadingUrl !== null}
                        onClick={() => onDownloadModel(preset.url)}
                        className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0A1628] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162847] disabled:opacity-45 dark:bg-[#D4AF37] dark:text-[#081120] dark:hover:bg-[#E5C158]"
                      >
                        <Download className="h-4 w-4" />
                        <span>Download for Offline Use</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
