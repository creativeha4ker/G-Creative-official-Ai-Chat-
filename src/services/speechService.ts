export interface SpeechVoiceOption {
  name: string;
  lang: string;
  localService: boolean;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isVoiceInputSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function getAvailableVoices(): SpeechVoiceOption[] {
  if (!isTtsSupported()) return [];
  return window.speechSynthesis.getVoices().map((v) => ({
    name: v.name,
    lang: v.lang,
    localService: v.localService,
  }));
}

export function speakText(
  text: string,
  options?: { voiceName?: string; rate?: number; lang?: string; onEnd?: () => void }
): void {
  if (!isTtsSupported()) return;
  window.speechSynthesis.cancel();

  const clean = text.replace(/[#*`>_~]/g, '').trim();
  if (!clean) return;

  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.rate = options?.rate ?? 1.0;
  if (options?.lang) {
    utterance.lang = options.lang;
  }

  if (options?.voiceName) {
    const matched = window.speechSynthesis.getVoices().find((v) => v.name === options.voiceName);
    if (matched) utterance.voice = matched;
  }

  if (options?.onEnd) {
    utterance.onend = options.onEnd;
    utterance.onerror = options.onEnd;
  }

  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (!isTtsSupported()) return;
  window.speechSynthesis.cancel();
}

export function startVoiceRecognition(params: {
  lang: string;
  onTranscript: (text: string, isFinal: boolean) => void;
  onError: (message: string) => void;
  onEnd: () => void;
}): () => void {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    params.onError('On-device speech recognition is not supported by this browser engine.');
    params.onEnd();
    return () => {};
  }

  const recognition = new Ctor();
  recognition.lang = params.lang;
  recognition.interimResults = true;
  recognition.continuous = false;

  recognition.onresult = (event) => {
    let transcript = '';
    let isFinal = false;
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      transcript += event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        isFinal = true;
      }
    }
    params.onTranscript(transcript.trim(), isFinal);
  };

  recognition.onerror = (event) => {
    if (event.error === 'not-allowed') {
      params.onError('Microphone permission denied. Allow microphone access to use voice input.');
    } else if (event.error === 'network') {
      params.onError(
        'Offline speech recognition pack not available in this browser. On Android, install offline speech languages in System Settings.'
      );
    } else if (event.error !== 'aborted') {
      params.onError(`Voice recognition stopped: ${event.error}`);
    }
  };

  recognition.onend = () => {
    params.onEnd();
  };

  recognition.start();

  return () => {
    try {
      recognition.stop();
    } catch {
      // Ignore stop error
    }
  };
}
