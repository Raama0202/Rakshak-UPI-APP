import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Landmark } from "lucide-react";
import { useNavigate } from "react-router-dom";
import BottomNav from "@/components/BottomNav";
import { useWallet } from "@/context/WalletContext";

const quickTopups = [500, 1000, 2000, 5000];

const Bank = () => {
  const navigate = useNavigate();
  const { balance, topUp } = useWallet();
  const [msg, setMsg] = useState("");

  const handleTopup = (amt: number) => {
    topUp(amt);
    setMsg(`₹${amt.toLocaleString("en-IN")} added successfully.`);
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto relative pb-24">
      <div className="px-5 pt-12 pb-4 flex items-center gap-3">
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate("/")} className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
          <ArrowLeft size={18} className="text-foreground" />
        </motion.button>
        <h1 className="text-foreground font-display font-semibold text-lg">Banking</h1>
      </div>

      <div className="px-5">
        <div className="glass-card p-4">
          <p className="text-xs text-muted-foreground">Linked Account Balance</p>
          <p className="text-3xl font-display font-bold mt-1">₹{balance.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</p>
          <p className="text-xs text-muted-foreground mt-2 inline-flex items-center gap-1">
            <Landmark size={12} /> ICICI •••• 2891
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 mt-4">
          {quickTopups.map((amt) => (
            <button key={amt} onClick={() => handleTopup(amt)} className="py-3 rounded-xl bg-secondary text-sm font-medium">
              Add ₹{amt}
            </button>
          ))}
        </div>
        {msg && <p className="text-xs text-success mt-3">{msg}</p>}
      </div>
      <BottomNav />
    </div>
  );
};

export default Bank;
