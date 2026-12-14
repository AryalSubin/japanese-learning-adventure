/**
 * Japanese pronunciation via the browser's SpeechSynthesis API.
 *
 * Voices come from the browser / operating system, so availability varies:
 * some systems have no Japanese voice at all, and some voices need a network
 * connection. We prefer a local ja-JP voice, fall back to any ja voice, and
 * report clearly when none exists.
 */

export type SpeechStatus = 'ready' | 'no-japanese-voice' | 'unsupported' | 'loading';

export interface VoiceOption {
  uri: string;
  name: string;
  lang: string;
  local: boolean;
}

type Listener = (status: SpeechStatus) => void;

class SpeechService {
  private voices: SpeechSynthesisVoice[] = [];
  private status: SpeechStatus = 'loading';
  private listeners = new Set<Listener>();
  private initialised = false;

  private get synth(): SpeechSynthesis | undefined {
    return typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : undefined;
  }

  init(): void {
    if (this.initialised) return;
    this.initialised = true;
    const synth = this.synth;
    if (!synth) {
      this.setStatus('unsupported');
      return;
    }
    const load = () => {
      this.voices = synth.getVoices();
      if (this.voices.length === 0) return; // still loading; wait for voiceschanged
      this.setStatus(this.japaneseVoices().length > 0 ? 'ready' : 'no-japanese-voice');
    };
    load();
    synth.addEventListener?.('voiceschanged', load);
    // Some browsers never fire voiceschanged when there are no voices.
    setTimeout(() => {
      if (this.status === 'loading') {
        this.voices = synth.getVoices();
        this.setStatus(this.japaneseVoices().length > 0 ? 'ready' : 'no-japanese-voice');
      }
    }, 2500);
  }

  private setStatus(status: SpeechStatus) {
    this.status = status;
    for (const l of this.listeners) l(status);
  }

  getStatus(): SpeechStatus {
    return this.status;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  japaneseVoices(): SpeechSynthesisVoice[] {
    return this.voices.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('ja'));
  }

  voiceOptions(): VoiceOption[] {
    return this.japaneseVoices().map((v) => ({ uri: v.voiceURI, name: v.name, lang: v.lang, local: v.localService }));
  }

  private pickVoice(preferredUri: string | null): SpeechSynthesisVoice | undefined {
    const ja = this.japaneseVoices();
    if (preferredUri) {
      const chosen = ja.find((v) => v.voiceURI === preferredUri);
      if (chosen) return chosen;
    }
    return (
      ja.find((v) => v.lang === 'ja-JP' && v.localService) ??
      ja.find((v) => v.lang === 'ja-JP') ??
      ja[0]
    );
  }

  /** Speaks Japanese text. Resolves when finished (or immediately if unsupported). */
  speak(text: string, opts: { rate?: number; voiceURI?: string | null; volume?: number } = {}): Promise<void> {
    const synth = this.synth;
    if (!synth || !text.trim()) return Promise.resolve();
    this.init();
    synth.cancel();
    return new Promise((resolve) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ja-JP';
      const voice = this.pickVoice(opts.voiceURI ?? null);
      if (voice) u.voice = voice;
      u.rate = opts.rate ?? 0.85;
      u.volume = opts.volume ?? 1;
      u.onend = () => resolve();
      u.onerror = () => resolve();
      synth.speak(u);
      // Safety net: some engines never fire onend.
      setTimeout(resolve, 6000);
    });
  }

  cancel(): void {
    this.synth?.cancel();
  }
}

export const speechService = new SpeechService();
