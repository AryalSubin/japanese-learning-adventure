import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { speechService, type SpeechStatus } from '../services/speechService';
import { useSettings } from './useLiveData';

export function useSpeechStatus(): SpeechStatus {
  useEffect(() => speechService.init(), []);
  return useSyncExternalStore(
    (cb) => speechService.subscribe(cb),
    () => speechService.getStatus(),
    () => 'loading' as SpeechStatus,
  );
}

/** Returns a `speak(text)` function using the learner's speech settings. */
export function useSpeak(): (text: string) => Promise<void> {
  const settings = useSettings();
  useEffect(() => () => speechService.cancel(), []);
  return useCallback(
    (text: string) =>
      speechService.speak(text, {
        rate: settings.speechRate,
        voiceURI: settings.voiceURI,
        volume: settings.masterMute ? 0 : 1,
      }),
    [settings.speechRate, settings.voiceURI, settings.masterMute],
  );
}
