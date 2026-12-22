import { env } from "../../config/env.js";
import type { Locale } from "../../config/constants.js";

/**
 * Voice for the assistant, behind two interfaces that are separate from the
 * reasoning model: speech in (STT_PROVIDER) and speech out (TTS_PROVIDER).
 * The voice endpoint is written against these, so connecting a speech
 * service is a matter of filling in one adapter and changing .env.
 */
export interface SpeechToText {
  readonly name: string;
  readonly available: boolean;
  /** The words spoken in a short recording. */
  transcribe(input: { audio: Buffer; contentType: string; locale: Locale }): Promise<string>;
}
export interface TextToSpeech {
  readonly name: string;
  readonly available: boolean;
  /** The text as spoken audio. */
  synthesize(input: { text: string; locale: Locale }): Promise<{ audio: Buffer; contentType: string }>;
}

class SpeechUnavailableError extends Error {}
const off = (what: string) => async (): Promise<never> => { throw new SpeechUnavailableError(`${what} is not switched on.`); };

/** No speech service: the app falls back to typing and the keyboard's own dictation. */
const noStt: SpeechToText = { name: "none", available: false, transcribe: off("Speech-to-text") };
const noTts: TextToSpeech = { name: "none", available: false, synthesize: off("Text-to-speech") };

/**
 * PLACEHOLDER: Sarvam (roadmap Phase 6). Needs STT_API_KEY / TTS_API_KEY and
 * verified model names. Implement `transcribe` and `synthesize` with Sarvam's
 * speech API; nothing else changes. Reported as unavailable until then, so
 * the app never offers a voice button that cannot work.
 */
const sarvamStt: SpeechToText = { name: "sarvam", available: false, transcribe: off("Sarvam speech-to-text") };
const sarvamTts: TextToSpeech = { name: "sarvam", available: false, synthesize: off("Sarvam text-to-speech") };

const STT: Record<typeof env.STT_PROVIDER, SpeechToText> = { none: noStt, sarvam: sarvamStt };
const TTS: Record<typeof env.TTS_PROVIDER, TextToSpeech> = { none: noTts, sarvam: sarvamTts };

export const speechToText: SpeechToText = STT[env.STT_PROVIDER];
export const textToSpeech: TextToSpeech = TTS[env.TTS_PROVIDER];
