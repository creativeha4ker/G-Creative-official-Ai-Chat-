import type { ModelPreset } from './types';

export const MODEL_CATALOG: ModelPreset[] = [
  {
    id: 'smollm2-360m-q8',
    name: 'SmolLM2 360M Instruct',
    family: 'SmolLM2',
    quantization: 'Q8_0',
    sizeBytes: 386_404_992,
    minRamGb: 2,
    url: 'https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct-GGUF/resolve/main/smollm2-360m-instruct-q8_0.gguf',
    filename: 'smollm2-360m-instruct-q8_0.gguf',
    summary:
      'Ultra-compact on-device model built for fast Android & mobile inference with minimal RAM overhead.',
    strengths: ['Fastest Mobile Speed', '2 GB+ RAM Devices', 'Quick Drafting & Q&A'],
    recommendedForMobile: true,
  },
  {
    id: 'qwen25-05b-q4km',
    name: 'Qwen 2.5 0.5B Instruct',
    family: 'Qwen 2.5',
    quantization: 'Q4_K_M',
    sizeBytes: 491_400_032,
    minRamGb: 2,
    url: 'https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf',
    filename: 'qwen2.5-0.5b-instruct-q4_k_m.gguf',
    summary:
      'Balanced multilingual assistant with strong instruction following, coding basics, and structured writing.',
    strengths: ['English & Multilingual', 'Songwriting & Poetry', 'Mobile Balanced'],
    recommendedForMobile: true,
  },
  {
    id: 'llama32-1b-q4km',
    name: 'Llama 3.2 1B Instruct',
    family: 'Llama 3.2',
    quantization: 'Q4_K_M',
    sizeBytes: 807_694_464,
    minRamGb: 4,
    url: 'https://huggingface.co/bartowski/Llama-3.2-1B-Instruct-GGUF/resolve/main/Llama-3.2-1B-Instruct-Q4_K_M.gguf',
    filename: 'Llama-3.2-1B-Instruct-Q4_K_M.gguf',
    summary:
      'Meta open-weight 1B mobile model tuned for natural dialogue, storytelling, and clear technical explanations.',
    strengths: ['Natural Conversation', 'Stories & Gospel Lyrics', 'Music Theory'],
  },
  {
    id: 'qwen25-15b-q4km',
    name: 'Qwen 2.5 1.5B Instruct',
    family: 'Qwen 2.5',
    quantization: 'Q4_K_M',
    sizeBytes: 1_117_320_736,
    minRamGb: 4,
    url: 'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf',
    filename: 'qwen2.5-1.5b-instruct-q4_k_m.gguf',
    summary:
      'Higher-capacity local model for coding, formal documents, complex chord progressions, and multilingual fluency.',
    strengths: ['Programming & Code', 'Professional Docs', 'Deep Reasoning'],
  },
];

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exponent);
  return `${value.toFixed(exponent >= 2 ? 1 : 0)} ${units[exponent]}`;
}
