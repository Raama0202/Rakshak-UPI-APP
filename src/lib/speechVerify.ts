import { Capacitor } from "@capacitor/core";
import { SpeechRecognition } from "@capacitor-community/speech-recognition";

type VerifyResult = {
  ok: boolean;
  transcript: string;
  message: string;
};

const normalize = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ");

const VOICE_PHRASE_BY_LANGUAGE: Record<string, string> = {
  "en-IN": "This is a safe transaction, I know the person",
  "hi-IN": "यह सुरक्षित लेन-देन है, मैं इस व्यक्ति को जानता हूँ",
  "te-IN": "ఇది సురక్షిత లావాదేవీ, ఈ వ్యక్తిని నేను తెలుసు",
};

export const getVerificationPhrase = (language: string) => VOICE_PHRASE_BY_LANGUAGE[language] ?? VOICE_PHRASE_BY_LANGUAGE["en-IN"];

const stopWords = new Set(["i", "this", "is", "the", "a", "an", "कि", "यह", "है", "అని", "నేను"]);
const NEGATIVE_INTENT_CUES: Record<string, string[]> = {
  "en-IN": [
    "i dont know",
    "i do not know",
    "dont know the person",
    "do not know the person",
    "unknown person",
    "not safe",
    "unsafe transaction",
    "suspicious person",
  ],
  "hi-IN": [
    "मैं नहीं जानता",
    "मैं इस व्यक्ति को नहीं जानता",
    "यह सुरक्षित नहीं है",
    "असुरक्षित लेनदेन",
    "संदिग्ध व्यक्ति",
  ],
  "te-IN": [
    "నాకు తెలియదు",
    "ఈ వ్యక్తి నాకు తెలియదు",
    "ఇది సురక్షితం కాదు",
    "అసురక్షిత లావాదేవీ",
    "సందేహాస్పద వ్యక్తి",
  ],
};

const levenshteinDistance = (a: string, b: string): number => {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const matrix: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));

  for (let i = 0; i < rows; i += 1) matrix[i][0] = i;
  for (let j = 0; j < cols; j += 1) matrix[0][j] = j;

  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost,
      );
    }
  }

  return matrix[a.length][b.length];
};

const normalizedSimilarity = (a: string, b: string) => {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  const distance = levenshteinDistance(a, b);
  return 1 - distance / maxLen;
};

const wordCoverage = (spoken: string, phrase: string) => {
  const phraseWords = phrase
    .split(" ")
    .map((w) => w.trim())
    .filter((w) => w.length > 1 && !stopWords.has(w));
  if (!phraseWords.length) return 1;
  const spokenWords = new Set(spoken.split(" ").map((w) => w.trim()).filter(Boolean));
  const matched = phraseWords.filter((w) => spokenWords.has(w)).length;
  return matched / phraseWords.length;
};

const phraseMatches = (spoken: string, phrase: string) => {
  const s = normalize(spoken);
  const p = normalize(phrase);
  if (!s || !p) return false;
  if (s.includes(p)) return true;

  // Strict match: allow minor ASR noise, but require high phrase similarity and coverage.
  const similarity = normalizedSimilarity(s, p);
  const coverage = wordCoverage(s, p);
  return similarity >= 0.84 && coverage >= 0.8;
};

export const isVerificationPhraseMatch = (spokenOrTyped: string, phrase: string) => phraseMatches(spokenOrTyped, phrase);

const hasUnsafeIntent = (spoken: string, language: string) => {
  const normalized = normalize(spoken);
  const cues = NEGATIVE_INTENT_CUES[language] ?? NEGATIVE_INTENT_CUES["en-IN"];
  return cues.some((cue) => normalized.includes(normalize(cue)));
};

async function verifyNative(language: string, phrase: string): Promise<VerifyResult> {
  const available = await SpeechRecognition.available();
  if (!available.available) {
    return { ok: false, transcript: "", message: "Native speech recognition not available." };
  }

  const permission = await SpeechRecognition.checkPermissions();
  if (permission.speechRecognition !== "granted") {
    const requested = await SpeechRecognition.requestPermissions();
    if (requested.speechRecognition !== "granted") {
      return { ok: false, transcript: "", message: "Microphone permission denied." };
    }
  }

  try {
    const result = await SpeechRecognition.start({
      language,
      maxResults: 1,
      partialResults: false,
      popup: true,
      prompt: "Speak confirmation phrase",
    });
    const transcript = result.matches?.[0] ?? "";
    if (hasUnsafeIntent(transcript, language)) {
      return {
        ok: false,
        transcript,
        message: "Unsafe statement detected. Payment not allowed.",
      };
    }
    const ok = phraseMatches(transcript, phrase);
    return {
      ok,
      transcript,
      message: ok ? "Voice verification successful." : "Voice phrase mismatch.",
    };
  } catch {
    return { ok: false, transcript: "", message: "Voice recognition failed." };
  }
}

function verifyWeb(language: string, phrase: string): Promise<VerifyResult> {
  return new Promise((resolve) => {
    const SR = (window as Window & { SpeechRecognition?: new () => SpeechRecognition; webkitSpeechRecognition?: new () => SpeechRecognition }).SpeechRecognition
      || (window as Window & { webkitSpeechRecognition?: new () => SpeechRecognition }).webkitSpeechRecognition;

    if (!SR) {
      resolve({ ok: false, transcript: "", message: "Voice recognition unavailable. Use typed phrase." });
      return;
    }

    const recognition = new SR();
    recognition.lang = language;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? "";
      if (hasUnsafeIntent(transcript, language)) {
        resolve({
          ok: false,
          transcript,
          message: "Unsafe statement detected. Payment not allowed.",
        });
        return;
      }
      const ok = phraseMatches(transcript, phrase);
      resolve({
        ok,
        transcript,
        message: ok ? "Voice verification successful." : "Voice phrase mismatch.",
      });
    };

    recognition.onerror = () => resolve({ ok: false, transcript: "", message: "Voice recognition failed." });
    recognition.onnomatch = () => resolve({ ok: false, transcript: "", message: "No voice match found." });
    recognition.start();
  });
}

export async function verifyVoicePhrase(language: string, phrase: string): Promise<VerifyResult> {
  if (Capacitor.isNativePlatform()) {
    return verifyNative(language, phrase);
  }
  return verifyWeb(language, phrase);
}

export const hasUnsafeVerificationIntent = (spokenOrTyped: string, language: string) =>
  hasUnsafeIntent(spokenOrTyped, language);
