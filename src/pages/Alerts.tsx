import { motion } from "framer-motion";
import { ArrowLeft, Bell, ShieldAlert } from "lucide-react";
import { useNavigate } from "react-router-dom";
import BottomNav from "@/components/BottomNav";
import { useWallet } from "@/context/WalletContext";

const Alerts = () => {
  const navigate = useNavigate();
  const { transactions, deviceSecurity, refreshDeviceSecurity } = useWallet();
  const highRisk = transactions.filter((t) => t.risk === "high").length;

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto relative pb-24">
      <div className="px-5 pt-12 pb-4 flex items-center gap-3">
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate("/")} className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
          <ArrowLeft size={18} className="text-foreground" />
        </motion.button>
        <h1 className="text-foreground font-display font-semibold text-lg">Alerts</h1>
      </div>

      <div className="px-5 space-y-3">
        <div className="glass-card p-4">
          <p className="text-sm font-medium inline-flex items-center gap-2">
            <Bell size={14} /> Fraud Alerts
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            High-risk transactions detected: {highRisk}
          </p>
          <button onClick={() => navigate("/safety")} className="mt-3 px-3 py-2 rounded-lg bg-secondary text-xs">
            Open Safety Hub
          </button>
        </div>

        <div className="glass-card p-4">
          <p className="text-sm font-medium inline-flex items-center gap-2">
            <ShieldAlert size={14} /> Device Security
          </p>
          <ul className="text-xs text-muted-foreground mt-2 space-y-1">
            <li>Developer mode: {deviceSecurity.developerModeLikely ? "Likely On" : "Not detected"}</li>
            <li>USB debugging: {deviceSecurity.usbDebuggingLikely ? "Likely On" : "Not detected"}</li>
            <li>Emulator: {deviceSecurity.emulatorLikely ? "Likely" : "Not detected"}</li>
          </ul>
          <button onClick={() => refreshDeviceSecurity()} className="mt-3 px-3 py-2 rounded-lg bg-secondary text-xs">
            Refresh Scan
          </button>
        </div>
      </div>
      <BottomNav />
    </div>
  );
};

export default Alerts;
