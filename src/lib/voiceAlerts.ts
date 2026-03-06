type LangCode = "en-IN" | "hi-IN" | "te-IN";

const messages = {
  fraud_detected: {
    "en-IN": "Warning. High fraud risk detected. Please review carefully.",
    "hi-IN": "चेतावनी। उच्च धोखाधड़ी जोखिम पाया गया है। कृपया ध्यान से जांचें।",
    "te-IN": "హెచ్చరిక. అధిక మోసం ప్రమాదం గుర్తించబడింది. దయచేసి జాగ్రత్తగా పరిశీలించండి.",
  },
  device_risk: {
    "en-IN": "Security alert. Device risk indicators are active.",
    "hi-IN": "सुरक्षा चेतावनी। डिवाइस जोखिम संकेत सक्रिय हैं।",
    "te-IN": "భద్రత హెచ్చరిక. పరికరం ప్రమాద సూచనలు సక్రియంగా ఉన్నాయి.",
  },
  high_amount: {
    "en-IN": "Large payment detected. Verify receiver before proceeding.",
    "hi-IN": "बड़ी राशि का भुगतान पहचाना गया। आगे बढ़ने से पहले रिसीवर सत्यापित करें।",
    "te-IN": "పెద్ద మొత్తంలో చెల్లింపు గుర్తించబడింది. కొనసాగించే ముందు స్వీకర్తను ధృవీకరించండి.",
  },
  mandatory_safety_measures: {
    "en-IN": "Mandatory safety rules. One: never share UPI PIN or OTP. Two: verify receiver identity before paying. Three: if screen recording or sharing is active, transaction will be blocked.",
    "hi-IN": "अनिवार्य सुरक्षा नियम। एक: कभी भी UPI पिन या OTP साझा न करें। दो: भुगतान से पहले रिसीवर की पहचान सत्यापित करें। तीन: अगर स्क्रीन रिकॉर्डिंग या शेयरिंग सक्रिय है, लेन-देन ब्लॉक होगा।",
    "te-IN": "తప్పనిసరి భద్రత నియమాలు. ఒకటి: UPI పిన్ లేదా OTP ఎవరితోనూ పంచుకోకండి. రెండు: చెల్లింపు ముందు స్వీకర్త గుర్తింపును ధృవీకరించండి. మూడు: స్క్రీన్ రికార్డింగ్ లేదా షేరింగ్ సక్రియంగా ఉంటే లావాదేవీ నిలిపివేయబడుతుంది.",
  },
  review_reward_credited: {
    "en-IN": "Review submitted. A reward scratch card has been credited.",
    "hi-IN": "रिव्यू जमा हो गया है। एक रिवॉर्ड स्क्रैच कार्ड क्रेडिट किया गया है।",
    "te-IN": "రివ్యూ సమర్పించబడింది. ఒక రివార్డ్ స్క్రాచ్ కార్డ్ జమ చేయబడింది.",
  },
} as const;

export type VoiceMessageKey = keyof typeof messages;

const pickBestVoice = (language: LangCode): SpeechSynthesisVoice | null => {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const allVoices = window.speechSynthesis.getVoices();
  if (!allVoices.length) return null;

  const exact = allVoices.find((v) => v.lang.toLowerCase() === language.toLowerCase());
  if (exact) return exact;

  const prefix = language.split("-")[0].toLowerCase();
  const byPrefix = allVoices.find((v) => v.lang.toLowerCase().startsWith(prefix));
  if (byPrefix) return byPrefix;

  const indianEnglish = allVoices.find((v) => v.lang.toLowerCase() === "en-in");
  if (indianEnglish) return indianEnglish;
  return allVoices[0] ?? null;
};

export function speakText(text: string, language: LangCode) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language;
  const voice = pickBestVoice(language);
  if (voice) utterance.voice = voice;
  utterance.rate = 1;
  utterance.pitch = 1;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

export function speakAlert(key: VoiceMessageKey, language: LangCode) {
  const text = messages[key][language];
  speakText(text, language);
}

const safetyMeasuresByLanguage: Record<LangCode, string[]> = {
  "en-IN": [
    "Never share UPI PIN or OTP with anyone.",
    "Confirm receiver identity from a trusted source before paying.",
    "Never proceed while screen recording or screen sharing is active.",
  ],
  "hi-IN": [
    "कभी भी UPI पिन या OTP किसी के साथ साझा न करें।",
    "भुगतान से पहले विश्वसनीय स्रोत से रिसीवर की पहचान सत्यापित करें।",
    "स्क्रीन रिकॉर्डिंग या स्क्रीन शेयरिंग सक्रिय होने पर भुगतान न करें।",
  ],
  "te-IN": [
    "UPI పిన్ లేదా OTP ఎవరితోనూ పంచుకోకండి.",
    "చెల్లింపుకు ముందు విశ్వసనీయ వనరుతో స్వీకర్త గుర్తింపును ధృవీకరించండి.",
    "స్క్రీన్ రికార్డింగ్ లేదా షేరింగ్ సక్రియంగా ఉన్నప్పుడు చెల్లింపు చేయవద్దు.",
  ],
};

export const getSafetyMeasures = (language: LangCode): string[] => safetyMeasuresByLanguage[language];

export const readSafetyMeasures = (language: LangCode) => {
  const measures = getSafetyMeasures(language);
  const introByLanguage: Record<LangCode, string> = {
    "en-IN": "Must obey safety measures.",
    "hi-IN": "अनिवार्य सुरक्षा उपाय।",
    "te-IN": "తప్పనిసరి భద్రత చర్యలు.",
  };
  const narration = `${introByLanguage[language]} ${measures.join(" ")}`;
  speakText(narration, language);
};
