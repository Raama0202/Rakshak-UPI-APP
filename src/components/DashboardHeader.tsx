import { motion } from "framer-motion";
import { Bell, ShieldCheck, ShieldAlert } from "lucide-react";
import { useWallet } from "@/context/WalletContext";
import { useNavigate } from "react-router-dom";

interface HeaderProps {
  isSecure?: boolean;
}

const DashboardHeader = ({ isSecure = true }: HeaderProps) => {
  const navigate = useNavigate();
  const { transactions, deviceSecurity } = useWallet();
  const highRiskCount = transactions.filter((t) => t.risk === "high").length;
  const deviceRisk =
    deviceSecurity.developerModeLikely ||
    deviceSecurity.usbDebuggingLikely ||
    deviceSecurity.emulatorLikely ||
    deviceSecurity.screenRecordingLikely;

  return (
    <div className="relative overflow-hidden px-5 pt-12 pb-6 gradient-hero">
      {/* Background glow */}
      <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-primary/10 blur-[100px]" />
      <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full bg-accent/5 blur-[80px]" />

      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-11 h-11 rounded-full gradient-primary flex items-center justify-center glow-primary"
          >
            <span className="text-primary-foreground font-display font-bold text-lg">R</span>
          </motion.div>
          <div>
            <p className="text-muted-foreground text-xs">Rakshak Secure UPI</p>
            <h2 className="text-foreground font-display font-semibold text-base">Fast + Fraud Protected</h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2 }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${
              isSecure && !deviceRisk
                ? "bg-success/15 text-success"
                : "bg-destructive/15 text-destructive"
            }`}
          >
            {isSecure && !deviceRisk ? <ShieldCheck size={14} /> : <ShieldAlert size={14} />}
            {isSecure && !deviceRisk ? "Secure" : "Device Risk"}
          </motion.div>

          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate("/alerts")}
            className="relative w-10 h-10 rounded-full bg-secondary flex items-center justify-center"
          >
            <Bell size={18} className="text-muted-foreground" />
            {highRiskCount > 0 && <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-destructive" />}
          </motion.button>
        </div>
      </div>
    </div>
  );
};

export default DashboardHeader;
