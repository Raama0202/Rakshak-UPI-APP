import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { useWallet } from "@/context/WalletContext";

const BalanceCard = () => {
  const { balance, topUp } = useWallet();
  const [displayBalance, setDisplayBalance] = useState(0);
  const targetBalance = balance;

  useEffect(() => {
    const duration = 1500;
    const startTime = Date.now();

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayBalance(eased * targetBalance);
      if (progress < 1) requestAnimationFrame(animate);
    };
    const timer = setTimeout(animate, 400);
    return () => clearTimeout(timer);
  }, [targetBalance]);

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.2, duration: 0.5 }}
      className="mx-5 -mt-2 relative"
    >
      <div className="glass-card neon-border p-6 relative overflow-hidden">
        {/* Shimmer overlay */}
        <div className="absolute inset-0 shimmer pointer-events-none" />

        <div className="relative z-10">
          <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase mb-1">
            Available Balance
          </p>
          <div className="flex items-baseline gap-1 mb-4">
            <span className="text-muted-foreground text-2xl font-display">₹</span>
            <span className="text-foreground text-4xl font-display font-bold tracking-tight">
              {displayBalance.toLocaleString("en-IN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>

          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => topUp(500)}
            className="flex items-center gap-2 px-4 py-2 rounded-full gradient-primary text-primary-foreground text-sm font-medium glow-primary"
          >
            <Plus size={16} />
            Add ₹500
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
};

export default BalanceCard;
