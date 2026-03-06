import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, ArrowLeft, CheckCircle2, ShieldAlert, Volume2 } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import BottomNav from "@/components/BottomNav";
import { useWallet } from "@/context/WalletContext";
import type { ReceiverProfile, RiskAssessment } from "@/lib/mockBankApi";
import { getSafetyMeasures, readSafetyMeasures, speakAlert } from "@/lib/voiceAlerts";
import { getVerificationPhrase, hasUnsafeVerificationIntent, isVerificationPhraseMatch, verifyVoicePhrase } from "@/lib/speechVerify";

type Step = "recipient" | "amount" | "voice" | "shield" | "processing" | "result";
const HIGH_PAYMENT_THRESHOLD = 7000;
type LangCode = "en-IN" | "hi-IN" | "te-IN";

const i18n: Record<LangCode, Record<string, string>> = {
  "en-IN": {
    voiceTitle: "Voice Verification Required",
    voiceInstruction: "For high-value payments, confirm by voice before proceeding.",
    voiceListening: "Listening...",
    voiceStart: "Start Voice Verify",
    voiceBack: "Back",
    voiceFallback: "Fallback typed verification",
    typedSuccess: "Typed verification successful.",
    unsafeIntent: "Unsafe statement detected. Payment not allowed.",
    mismatch: "Phrase mismatch.",
    continueCheck: "Continue to Fraud Check",
    safetyMustObey: "Must obey all safety measures before proceeding.",
    readSafety: "Read must-obey safety measures",
  },
  "hi-IN": {
    voiceTitle: "वॉइस सत्यापन आवश्यक",
    voiceInstruction: "उच्च राशि के भुगतान के लिए आगे बढ़ने से पहले वॉइस से पुष्टि करें।",
    voiceListening: "सुन रहा है...",
    voiceStart: "वॉइस सत्यापन शुरू करें",
    voiceBack: "वापस",
    voiceFallback: "टाइप करके वैकल्पिक सत्यापन",
    typedSuccess: "टाइप सत्यापन सफल।",
    unsafeIntent: "असुरक्षित कथन मिला। भुगतान अनुमति नहीं है।",
    mismatch: "वाक्यांश मेल नहीं खाया।",
    continueCheck: "फ्रॉड जांच पर आगे बढ़ें",
    safetyMustObey: "आगे बढ़ने से पहले सभी सुरक्षा नियमों का पालन अनिवार्य है।",
    readSafety: "अनिवार्य सुरक्षा नियम सुनें",
  },
  "te-IN": {
    voiceTitle: "వాయిస్ ధృవీకరణ అవసరం",
    voiceInstruction: "అధిక మొత్తపు చెల్లింపులకు ముందుకు వెళ్లే ముందు వాయిస్‌తో నిర్ధారించండి.",
    voiceListening: "వింటోంది...",
    voiceStart: "వాయిస్ ధృవీకరణ ప్రారంభించండి",
    voiceBack: "వెనుకకు",
    voiceFallback: "టైప్ ద్వారా ప్రత్యామ్నాయ ధృవీకరణ",
    typedSuccess: "టైప్ ధృవీకరణ విజయవంతమైంది.",
    unsafeIntent: "అసురక్షిత వ్యాఖ్య గుర్తించబడింది. చెల్లింపు అనుమతించబడదు.",
    mismatch: "వాక్యం సరిపోలలేదు.",
    continueCheck: "మోసం తనిఖీకి కొనసాగండి",
    safetyMustObey: "ముందుకు వెళ్లే ముందు భద్రతా నియమాలు తప్పనిసరిగా పాటించాలి.",
    readSafety: "తప్పనిసరి భద్రత చర్యలను వినండి",
  },
};

const riskColor = (score: number) => {
  if (score >= 70) return "text-destructive";
  if (score >= 40) return "text-warning";
  return "text-success";
};

const SendMoney = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    contacts,
    balance,
    language,
    voiceEnabled,
    deviceSecurity,
    assessTransactionRisk,
    sendMoney,
    lookupReceiver,
    saveReceiverImage,
    fileComplaint,
    getReceiverReputation,
  } = useWallet();

  const [step, setStep] = useState<Step>("recipient");
  const [upiId, setUpiId] = useState("");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [profile, setProfile] = useState<ReceiverProfile | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState("");
  const [risk, setRisk] = useState<RiskAssessment | null>(null);
  const [checkingRisk, setCheckingRisk] = useState(false);
  const [voiceVerified, setVoiceVerified] = useState(false);
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceMsg, setVoiceMsg] = useState("");
  const [typedPhrase, setTypedPhrase] = useState("");
  const [countdown, setCountdown] = useState(10);
  const [result, setResult] = useState<Awaited<ReturnType<typeof sendMoney>> | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [complaintId, setComplaintId] = useState("");
  const [submittingComplaint, setSubmittingComplaint] = useState(false);
  const [reportReason, setReportReason] = useState("Suspicious receiver / fraudulent intent");
  const [reportComment, setReportComment] = useState("");
  const [unknownContact, setUnknownContact] = useState(true);
  const [urgencyPressure, setUrgencyPressure] = useState(true);
  const [credentialRequested, setCredentialRequested] = useState(false);
  const [imageMsg, setImageMsg] = useState("");
  const [displaySafetyMsg, setDisplaySafetyMsg] = useState("");

  const toDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });

  useEffect(() => {
    const scannedUpi = searchParams.get("upi");
    const scannedName = searchParams.get("name");
    if (scannedUpi && !upiId) {
      setUpiId(scannedUpi);
      if (scannedName) setName(scannedName);
    }
  }, [searchParams, upiId]);

  useEffect(() => {
    if (step !== "shield" || countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [step, countdown]);

  const selected = useMemo(() => contacts.find((c) => c.upiId.toLowerCase() === upiId.toLowerCase()), [contacts, upiId]);
  const verificationPhrase = useMemo(() => getVerificationPhrase(language), [language]);
  const safetyMeasures = useMemo(() => getSafetyMeasures(language), [language]);
  const t = i18n[language as LangCode] ?? i18n["en-IN"];

  const reputation = useMemo(() => getReceiverReputation(upiId), [upiId, getReceiverReputation]);
  const isValidUpi = upiId.includes("@");
  const numericAmount = Number(amount || "0");
  const canPay = numericAmount > 0 && numericAmount <= balance && !!profile;
  const amountError = numericAmount <= 0 ? "Enter a valid amount" : numericAmount > balance ? "Insufficient balance" : "";
  const isHighPayment = numericAmount >= HIGH_PAYMENT_THRESHOLD;

  const onVerify = async () => {
    if (!isValidUpi) return;
    setVerifying(true);
    setVerifyMsg("");
    setProfile(null);
    const fetched = await lookupReceiver(upiId);
    setProfile(fetched);
    setVerifying(false);
    if (!fetched) {
      setVerifyMsg("UPI not found in bank directory. Treat as high risk.");
      return;
    }
    setName(fetched.name);
    setVerifyMsg(fetched.isVerified ? "KYC verified receiver found." : "Receiver found but KYC not verified.");
  };

  const onImageSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    setImageMsg("Saving image...");
    const dataUrl = await toDataUrl(file);
    const updated = await saveReceiverImage(profile.upiId, dataUrl);
    if (updated) {
      setProfile(updated);
      setImageMsg("Receiver image saved to local database.");
    } else {
      setImageMsg("Could not save image for this UPI ID.");
    }
  };

  const runFraudCheck = async () => {
    if (!canPay) return;
    setCheckingRisk(true);
    const assessment = await assessTransactionRisk({ upiId, amount: numericAmount });
    setRisk(assessment);
    setCheckingRisk(false);

    if (voiceEnabled) {
      if (assessment.score >= 70) speakAlert("fraud_detected", language);
      if (numericAmount >= 7000) speakAlert("high_amount", language);
      if (
        deviceSecurity.developerModeLikely ||
        deviceSecurity.usbDebuggingLikely ||
        deviceSecurity.emulatorLikely ||
        deviceSecurity.screenRecordingLikely
      ) {
        speakAlert("device_risk", language);
      }
    }

    return assessment;
  };

  const runVoiceVerification = () => {
    setVoiceListening(true);
    setVoiceMsg(t.voiceListening);
    verifyVoicePhrase(language, verificationPhrase)
      .then((result) => {
        setVoiceVerified(result.ok);
        setVoiceMsg(result.transcript ? `${result.message} Heard: "${result.transcript}"` : result.message);
      })
      .finally(() => {
        setVoiceListening(false);
      });
  };

  const hasUnsafeDisplayState = () => document.visibilityState !== "visible" || !document.hasFocus();

  const executePayment = async (force = false) => {
    if (hasUnsafeDisplayState()) {
      setResult({
        transaction: {
          id: `tx_${Date.now()}`,
          name: name || selected?.name || upiId.split("@")[0],
          upiId,
          amount: numericAmount,
          direction: "sent",
          risk: "high",
          riskScore: 88,
          riskReasons: ["App lost focus/visibility while confirming payment"],
          status: "blocked",
          note,
          createdAt: Date.now(),
          failureReason: "Transaction blocked because screen sharing/recording risk was detected",
        },
        requiresOverride: false,
        message: "Transaction blocked because screen sharing/recording risk was detected",
      });
      setStep("result");
      return;
    }

    setIsSubmitting(true);
    setStep("processing");
    const txResult = await sendMoney({
      name: name || selected?.name || upiId.split("@")[0],
      upiId,
      amount: numericAmount,
      note,
      force,
    });
    setResult(txResult);
    setIsSubmitting(false);
    setStep("result");
  };

  const onPay = async () => {
    if (deviceSecurity.screenRecordingLikely) {
      setVoiceMsg("Transaction blocked: screen recording/sharing risk detected on this device.");
      setStep("voice");
      return;
    }

    if (hasUnsafeDisplayState()) {
      setVoiceMsg("Transaction blocked: keep this app in foreground with no screen sharing/recording.");
      setStep("voice");
      return;
    }

    if (isHighPayment && !voiceVerified) {
      setStep("voice");
      if (voiceEnabled) speakAlert("high_amount", language);
      return;
    }

    const assessment = risk ?? (await runFraudCheck());
    if (!assessment) return;
    if (assessment.score >= 70) {
      setCountdown(10);
      setStep("shield");
      return;
    }
    await executePayment(false);
  };

  useEffect(() => {
    if (step === "shield") {
      setDisplaySafetyMsg(t.safetyMustObey);
      if (voiceEnabled) {
        readSafetyMeasures(language);
      }
    }
  }, [step, voiceEnabled, language, t.safetyMustObey]);

  const onReport = async () => {
    if (!result || reportComment.trim().length < 12) return;
    setSubmittingComplaint(true);
    const complaint = await fileComplaint(result.transaction.id, reportReason, {
      comment: reportComment,
      answers: {
        unknownContact,
        urgencyPressure,
        credentialRequested,
      },
    });
    setSubmittingComplaint(false);
    setComplaintId(complaint.complaintId);
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto relative">
      <div className="px-5 pt-12 pb-4 flex items-center gap-3">
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => (step === "recipient" ? navigate("/") : setStep(step === "amount" ? "recipient" : "amount"))} className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
          <ArrowLeft size={18} className="text-foreground" />
        </motion.button>
        <h1 className="text-foreground font-display font-semibold text-lg">Send Money</h1>
      </div>

      {step === "recipient" && (
        <div className="px-5 mt-2">
          <p className="text-muted-foreground text-xs mb-3">Quick contacts</p>
          <div className="grid grid-cols-2 gap-2">
            {contacts.map((c) => (
              <button key={c.id} onClick={() => { setUpiId(c.upiId); setName(c.name); setProfile(null); }} className="glass-card text-left p-3">
                <p className="text-sm font-medium text-foreground">{c.name}</p>
                <p className="text-[11px] text-muted-foreground">{c.upiId}</p>
              </button>
            ))}
          </div>

          <div className="glass-card p-4 mt-4">
            <label className="text-muted-foreground text-xs block mb-2">UPI ID</label>
            <input value={upiId} onChange={(e) => { setUpiId(e.target.value.trim()); setProfile(null); setVerifyMsg(""); setRisk(null); }} placeholder="name@bank" className="w-full bg-transparent text-foreground text-base outline-none" />
            {upiId && !isValidUpi && <p className="text-xs mt-2 text-warning">Please enter a valid UPI format (name@bank)</p>}
            <button onClick={onVerify} disabled={!isValidUpi || verifying} className="mt-3 px-4 py-2 rounded-lg bg-secondary text-sm disabled:opacity-40 transition-all active:scale-95">
              {verifying ? "Verifying..." : "Verify UPI"}
            </button>
            {verifyMsg && <p className="text-xs mt-2 text-muted-foreground">{verifyMsg}</p>}
          </div>

          {profile && (
            <div className={`glass-card p-4 mt-4 ${profile.isVerified ? "border border-success/40" : "border border-warning/40"}`}>
              <div className="flex items-center gap-3">
                <img src={profile.photoUrl} alt={profile.name} className="w-12 h-12 rounded-full bg-secondary object-cover" />
                <div>
                  <p className="text-sm font-semibold">{profile.name}</p>
                  <p className="text-xs text-muted-foreground">{profile.bankName}</p>
                </div>
              </div>
              <p className="text-xs mt-3 text-muted-foreground">KYC: {profile.kycVerifiedAt} | Trust Score: {profile.trustScore}/100</p>
              <p className="text-xs mt-1 text-muted-foreground">Community: {reputation.totalReviews} reviews, {reputation.scamReports} scam reports</p>
              <label className="mt-3 inline-block text-xs text-primary underline cursor-pointer">
                Upload/Update Receiver Photo
                <input type="file" accept="image/*" className="hidden" onChange={onImageSelected} />
              </label>
              {imageMsg && <p className="text-xs mt-2 text-muted-foreground">{imageMsg}</p>}
            </div>
          )}

          <motion.button whileTap={{ scale: 0.95 }} disabled={!profile} onClick={() => setStep("amount")} className="w-full mt-5 py-3.5 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40">
            Continue
          </motion.button>
        </div>
      )}

      {step === "amount" && (
        <div className="px-5 mt-4">
          <div className="glass-card p-5">
            <div className="flex items-center gap-3">
              <img src={profile?.photoUrl} alt={profile?.name} className="w-11 h-11 rounded-full bg-secondary object-cover" />
              <div>
                <p className="text-sm text-foreground font-medium">{name || selected?.name || "Receiver"}</p>
                <p className="text-xs text-muted-foreground">{upiId}</p>
              </div>
            </div>
            <div className="mt-4">
              <p className="text-xs text-muted-foreground mb-1">Amount</p>
              <input value={amount} onChange={(e) => { setAmount(e.target.value.replace(/\D/g, "")); setRisk(null); }} placeholder="0" className="w-full bg-transparent text-4xl font-display font-bold outline-none" />
              {amount && amountError && <p className="text-xs mt-2 text-warning">{amountError}</p>}
              {isHighPayment && !voiceVerified && (
                <p className="text-xs mt-2 text-warning">Voice verification required for payments above ₹{HIGH_PAYMENT_THRESHOLD.toLocaleString("en-IN")}.</p>
              )}
              {isHighPayment && voiceVerified && (
                <p className="text-xs mt-2 text-success">Voice verification completed.</p>
              )}
            </div>
            <div className="mt-3">
              <p className="text-xs text-muted-foreground mb-1">Note (optional)</p>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add note" className="w-full bg-secondary rounded-lg px-3 py-2 text-sm outline-none" />
            </div>
            <p className="text-xs text-muted-foreground mt-3">Available: ₹{balance.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</p>

            {risk && (
              <div className="mt-4 rounded-xl bg-secondary p-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">AI Fraud Score</p>
                  <p className={`text-sm font-semibold ${riskColor(risk.score)}`}>{risk.score}/100</p>
                </div>
                <div className="h-2 bg-background rounded-full mt-2 overflow-hidden">
                  <div className={`h-full ${risk.score >= 70 ? "bg-destructive" : risk.score >= 40 ? "bg-warning" : "bg-success"}`} style={{ width: `${risk.score}%` }} />
                </div>
                <ul className="mt-2 space-y-1">
                  {risk.reasons.slice(0, 3).map((r) => (
                    <li key={r} className="text-[11px] text-muted-foreground">- {r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4">
            <button onClick={() => void runFraudCheck()} disabled={!canPay || checkingRisk} className="py-3 rounded-xl bg-secondary text-foreground text-sm font-medium disabled:opacity-40">
              {checkingRisk ? "Checking..." : "Run AI Check"}
            </button>
            <motion.button whileTap={{ scale: 0.95 }} disabled={!canPay || isSubmitting} onClick={() => void onPay()} className="py-3 rounded-xl gradient-primary text-primary-foreground text-sm font-semibold disabled:opacity-40">
              {isSubmitting ? "Processing..." : "Pay Securely"}
            </motion.button>
          </div>
        </div>
      )}

      {step === "voice" && (
        <div className="px-5 mt-8">
          <div className="glass-card p-4">
            <h2 className="text-lg font-display font-semibold">{t.voiceTitle}</h2>
            <p className="text-xs text-muted-foreground mt-2">
              {t.voiceInstruction}
            </p>
            <p className="text-xs mt-3 text-foreground">
              Say: <span className="font-semibold">"{verificationPhrase}"</span>
            </p>

            <div className="grid grid-cols-2 gap-2 mt-4">
              <button onClick={runVoiceVerification} disabled={voiceListening} className="py-2 rounded-lg bg-secondary text-xs disabled:opacity-40">
                {voiceListening ? t.voiceListening : t.voiceStart}
              </button>
              <button onClick={() => setStep("amount")} className="py-2 rounded-lg bg-secondary text-xs">
                {t.voiceBack}
              </button>
            </div>

            <p className="text-xs text-muted-foreground mt-3">{voiceMsg}</p>

            <div className="mt-4">
              <p className="text-xs text-muted-foreground">{t.voiceFallback}</p>
              <input
                value={typedPhrase}
                onChange={(e) => setTypedPhrase(e.target.value)}
                placeholder={verificationPhrase}
                className="w-full mt-2 bg-secondary rounded-lg px-3 py-2 text-xs outline-none"
              />
              <button
                onClick={() => {
                  if (hasUnsafeVerificationIntent(typedPhrase, language)) {
                    setVoiceVerified(false);
                    setVoiceMsg(t.unsafeIntent);
                    return;
                  }
                  if (isVerificationPhraseMatch(typedPhrase, verificationPhrase)) {
                    setVoiceVerified(true);
                    setVoiceMsg(t.typedSuccess);
                  } else {
                    setVoiceVerified(false);
                    setVoiceMsg(t.mismatch);
                  }
                }}
                className="mt-2 px-3 py-2 rounded-lg gradient-primary text-primary-foreground text-xs"
              >
                Verify Phrase
              </button>
            </div>

            <button
              onClick={() => void onPay()}
              disabled={!voiceVerified}
              className="w-full mt-4 py-3 rounded-xl gradient-primary text-primary-foreground text-sm font-semibold disabled:opacity-40"
            >
              {t.continueCheck}
            </button>
          </div>
        </div>
      )}

      {step === "shield" && (
        <div className="px-5 mt-8 text-center">
          <div className="w-20 h-20 mx-auto rounded-full gradient-danger flex items-center justify-center mb-4">
            <ShieldAlert size={42} className="text-destructive-foreground" />
          </div>
          <h2 className="text-destructive text-2xl font-display font-bold">Smart Delay Shield</h2>
          <p className="text-muted-foreground text-sm mt-2">High risk detected. Pause and verify before sending money.</p>
          <p className="text-3xl font-display font-bold mt-3">{countdown}s</p>
          <div className="glass-card p-3 mt-4 text-left">
            <p className="text-xs text-foreground inline-flex items-center gap-1"><Volume2 size={12} /> Fraud awareness prompts</p>
            <ul className="text-xs text-muted-foreground mt-2 space-y-1">
              {safetyMeasures.map((measure) => (
                <li key={measure}>- {measure}</li>
              ))}
            </ul>
            {displaySafetyMsg && <p className="text-[11px] text-warning mt-2">{displaySafetyMsg}</p>}
            <button onClick={() => readSafetyMeasures(language)} className="mt-3 text-xs underline text-primary">
              {t.readSafety}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4">
            <button onClick={() => navigate("/")} className="py-3 rounded-xl bg-secondary font-medium">Cancel</button>
            <button disabled={countdown > 0} onClick={() => void executePayment(true)} className="py-3 rounded-xl gradient-danger text-destructive-foreground font-medium disabled:opacity-40">
              Proceed Anyway
            </button>
          </div>
        </div>
      )}

      {step === "processing" && (
        <div className="px-5 mt-12 text-center">
          <div className="w-20 h-20 mx-auto rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
          <p className="text-foreground mt-5 font-medium">Processing via bank rails...</p>
          <p className="text-xs text-muted-foreground mt-2">Mandatory fraud check + behavioral analysis completed</p>
        </div>
      )}

      {step === "result" && result && (
        <div className="px-5 mt-8 text-center">
          {result.transaction.status === "success" && (
            <>
              <div className="w-20 h-20 mx-auto rounded-full gradient-success flex items-center justify-center mb-4">
                <CheckCircle2 size={42} className="text-success-foreground" />
              </div>
              <h2 className="text-foreground text-2xl font-display font-bold">Payment Successful</h2>
              <p className="text-muted-foreground text-sm mt-2">{result.message}</p>
              {result.transaction.receiverPhoto && <img src={result.transaction.receiverPhoto} alt={result.transaction.name} className="w-16 h-16 rounded-full mx-auto mt-4 bg-secondary object-cover" />}
              <p className="text-xs mt-2">Risk Score: <span className={riskColor(result.transaction.riskScore)}>{result.transaction.riskScore}</span></p>
              <p className="text-xs text-muted-foreground mt-1">UTR: {result.transaction.utr}</p>
              <button onClick={() => navigate("/")} className="w-full mt-6 py-3 rounded-xl gradient-primary text-primary-foreground font-semibold">Back to Home</button>
            </>
          )}

          {result.transaction.status !== "success" && (
            <>
              <div className="w-20 h-20 mx-auto rounded-full gradient-danger flex items-center justify-center mb-4">
                <AlertTriangle size={42} className="text-destructive-foreground" />
              </div>
              <h2 className="text-destructive text-2xl font-display font-bold">{result.transaction.status === "blocked" ? "Transaction Blocked" : "Payment Failed"}</h2>
              <p className="text-muted-foreground text-sm mt-2">{result.transaction.failureReason || result.message}</p>
              <div className="glass-card p-3 mt-4 text-left">
                <p className="text-xs font-medium text-foreground">Cybercrime Report</p>
                <label className="block mt-2 text-[11px] text-muted-foreground">Issue type</label>
                <select value={reportReason} onChange={(e) => setReportReason(e.target.value)} className="w-full mt-1 rounded-md bg-background p-2 text-xs outline-none">
                  <option>Suspicious receiver / fraudulent intent</option>
                  <option>Impersonation / fake identity</option>
                  <option>OTP / PIN social engineering</option>
                  <option>Refund / reward scam</option>
                </select>

                <p className="text-[11px] text-muted-foreground mt-3">Related questions</p>
                <label className="flex items-center justify-between mt-2 text-xs text-foreground">
                  Unknown person contacted me
                  <input type="checkbox" checked={unknownContact} onChange={(e) => setUnknownContact(e.target.checked)} />
                </label>
                <label className="flex items-center justify-between mt-2 text-xs text-foreground">
                  Urgency/threat pressure was used
                  <input type="checkbox" checked={urgencyPressure} onChange={(e) => setUrgencyPressure(e.target.checked)} />
                </label>
                <label className="flex items-center justify-between mt-2 text-xs text-foreground">
                  OTP/PIN or credentials were asked
                  <input type="checkbox" checked={credentialRequested} onChange={(e) => setCredentialRequested(e.target.checked)} />
                </label>

                <textarea
                  value={reportComment}
                  onChange={(e) => setReportComment(e.target.value)}
                  placeholder="Describe what happened (minimum 12 characters)..."
                  className="w-full mt-3 h-20 rounded-md bg-background p-2 text-xs outline-none"
                />
                {reportComment.trim().length > 0 && reportComment.trim().length < 12 && (
                  <p className="text-[11px] text-warning mt-1">Please add more detail before submitting.</p>
                )}
                <button
                  onClick={() => void onReport()}
                  disabled={submittingComplaint || reportComment.trim().length < 12}
                  className="text-xs underline text-muted-foreground mt-3 disabled:opacity-40"
                >
                  {submittingComplaint ? "Submitting complaint..." : "Submit cybercrime complaint"}
                </button>
              </div>
              {complaintId && <p className="text-xs text-success mt-2">Complaint ID: {complaintId}</p>}
            </>
          )}
        </div>
      )}

      <BottomNav />
    </div>
  );
};

export default SendMoney;
