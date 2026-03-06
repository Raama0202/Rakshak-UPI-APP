import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import BottomNav from "@/components/BottomNav";
import { useWallet } from "@/context/WalletContext";

const Contacts = () => {
  const navigate = useNavigate();
  const { contacts, getReceiverReputation } = useWallet();

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto relative pb-24">
      <div className="px-5 pt-12 pb-4 flex items-center gap-3">
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate("/")} className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
          <ArrowLeft size={18} className="text-foreground" />
        </motion.button>
        <h1 className="text-foreground font-display font-semibold text-lg">Contacts</h1>
      </div>

      <div className="px-5 space-y-3">
        {contacts.map((c) => {
          const rep = getReceiverReputation(c.upiId);
          return (
            <div key={c.id} className="glass-card p-3">
              <div className="flex items-center gap-3">
                <img src={c.photoUrl} alt={c.name} className="w-11 h-11 rounded-full bg-secondary object-cover" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.upiId}</p>
                  <p className="text-[11px] text-muted-foreground">Reviews: {rep.totalReviews} | Scam flags: {rep.scamReports}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-3">
                <button onClick={() => navigate(`/send?upi=${encodeURIComponent(c.upiId)}&name=${encodeURIComponent(c.name)}`)} className="py-2 rounded-lg gradient-primary text-primary-foreground text-xs font-medium">
                  Pay Now
                </button>
                <button onClick={() => navigate("/safety")} className="py-2 rounded-lg bg-secondary text-xs font-medium">
                  Safety Check
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <BottomNav />
    </div>
  );
};

export default Contacts;
