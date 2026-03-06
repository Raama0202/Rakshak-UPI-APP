import { motion } from "framer-motion";
import { ArrowLeft, ShieldCheck, TriangleAlert, Volume2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import BottomNav from "@/components/BottomNav";
import { useWallet } from "@/context/WalletContext";
import { getSafetyMeasures, readSafetyMeasures, speakAlert } from "@/lib/voiceAlerts";

const SafetyHub = () => {
  const navigate = useNavigate();
  const {
    transactions,
    complaints,
    language,
    setLanguage,
    voiceEnabled,
    setVoiceEnabled,
    largeFontMode,
    setLargeFontMode,
    deviceSecurity,
  } = useWallet();

  const total = transactions.length;
  const blocked = transactions.filter((t) => t.status === "blocked").length;
  const highRisk = transactions.filter((t) => t.risk === "high").length;
  const safeRatio = total === 0 ? 100 : Math.round(((total - highRisk) / total) * 100);
  const hasDeviceRisk =
    deviceSecurity.developerModeLikely ||
    deviceSecurity.usbDebuggingLikely ||
    deviceSecurity.emulatorLikely ||
    deviceSecurity.screenRecordingLikely;

  const txt = largeFontMode ? "text-sm" : "text-xs";
  const safetyMeasures = getSafetyMeasures(language);

  return (
    <div className={`min-h-screen bg-background max-w-md mx-auto relative pb-24 ${largeFontMode ? "text-[17px]" : ""}`}>
      <div className="px-5 pt-12 pb-4 flex items-center gap-3">
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate("/")} className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
          <ArrowLeft size={18} className="text-foreground" />
        </motion.button>
        <h1 className="text-foreground font-display font-semibold text-lg">Safety Hub</h1>
      </div>

      <div className="px-5">
        <div className="glass-card p-5 border border-success/30">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full gradient-success flex items-center justify-center">
              <ShieldCheck size={24} className="text-success-foreground" />
            </div>
            <div>
              <p className="text-foreground text-sm font-semibold">Protection Score</p>
              <p className="text-2xl font-display font-bold text-success">{safeRatio}%</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 mt-4">
          <div className="glass-card p-3 text-center">
            <p className={`${txt} text-muted-foreground`}>Transactions</p>
            <p className="text-lg font-display font-bold">{total}</p>
          </div>
          <div className="glass-card p-3 text-center">
            <p className={`${txt} text-muted-foreground`}>Blocked</p>
            <p className="text-lg font-display font-bold text-warning">{blocked}</p>
          </div>
          <div className="glass-card p-3 text-center">
            <p className={`${txt} text-muted-foreground`}>High Risk</p>
            <p className="text-lg font-display font-bold text-destructive">{highRisk}</p>
          </div>
        </div>

        <div className="glass-card p-4 mt-4">
          <p className="text-sm text-foreground font-semibold">Accessibility + Alerts</p>
          <div className="flex gap-2 mt-3">
            <select value={language} onChange={(e) => setLanguage(e.target.value as "en-IN" | "hi-IN" | "te-IN")} className="bg-secondary rounded-md px-2 py-1 text-xs">
              <option value="en-IN">English</option>
              <option value="hi-IN">Hindi</option>
              <option value="te-IN">Telugu</option>
            </select>
            <button onClick={() => setVoiceEnabled(!voiceEnabled)} className="bg-secondary rounded-md px-2 py-1 text-xs">
              Voice: {voiceEnabled ? "On" : "Off"}
            </button>
            <button onClick={() => setLargeFontMode(!largeFontMode)} className="bg-secondary rounded-md px-2 py-1 text-xs">
              Large Font: {largeFontMode ? "On" : "Off"}
            </button>
          </div>
          <button
            onClick={() => speakAlert("fraud_detected", language)}
            className="mt-3 inline-flex items-center gap-2 text-xs underline text-primary"
          >
            <Volume2 size={12} /> Test voice fraud alert
          </button>
          <button
            onClick={() => readSafetyMeasures(language)}
            className="mt-2 inline-flex items-center gap-2 text-xs underline text-primary"
          >
            <Volume2 size={12} /> Read safety measures
          </button>
        </div>

        {hasDeviceRisk && (
          <div className="glass-card p-4 mt-4 border border-destructive/40">
            <p className="text-sm text-destructive font-semibold">Device Security Warning</p>
            <ul className={`${txt} text-muted-foreground mt-2 space-y-1`}>
              {deviceSecurity.developerModeLikely && <li>- Developer mode likely enabled</li>}
              {deviceSecurity.usbDebuggingLikely && <li>- USB debugging likely active</li>}
              {deviceSecurity.emulatorLikely && <li>- Emulator/virtual environment detected</li>}
              {deviceSecurity.screenRecordingLikely && <li>- Screen recording likely active</li>}
            </ul>
          </div>
        )}

        <div className="glass-card p-4 mt-4">
          <p className="text-sm text-foreground font-semibold">Scam Types & FAQ</p>
          <ul className={`${txt} text-muted-foreground mt-2 space-y-2`}>
            <li>- Fake collect request scam: asks you to approve to receive money.</li>
            <li>- OTP/PIN theft scam: caller asks security info urgently.</li>
            <li>- Remote access app scam: asks to install support app.</li>
            <li>- QR code bait scam: malicious QR drains wallet instead of crediting.</li>
          </ul>
        </div>

        <div className="glass-card p-4 mt-4">
          <p className="text-sm text-foreground font-semibold">Dispute Desk</p>
          <p className={`${txt} text-muted-foreground mt-1`}>Complaints filed against suspicious transactions</p>
          {complaints.length === 0 ? (
            <p className={`${txt} text-muted-foreground mt-3`}>No disputes filed yet.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {complaints.slice(0, 5).map((item) => (
                <div key={item.complaintId} className="rounded-lg bg-secondary p-2.5">
                  <p className={`${txt} text-foreground`}>Complaint ID: {item.complaintId}</p>
                  <p className={`${txt} text-muted-foreground`}>{item.reason}</p>
                  {item.comment && <p className={`${txt} text-muted-foreground mt-1`}>Note: {item.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card p-4 mt-4">
          <p className="text-sm text-foreground font-semibold flex items-center gap-2">
            <TriangleAlert size={16} className="text-warning" />
            Smart Checklist
          </p>
          <ul className={`${txt} text-muted-foreground mt-3 space-y-2`}>
            {safetyMeasures.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

export default SafetyHub;
