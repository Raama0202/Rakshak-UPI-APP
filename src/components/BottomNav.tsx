import { motion } from "framer-motion";
import { Home, QrCode, Send, Shield, User } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

const tabs = [
  { icon: Home, label: "Home", path: "/" },
  { icon: QrCode, label: "Scan", path: "/scan" },
  { icon: Send, label: "Send", path: "/send" },
  { icon: Shield, label: "Safety", path: "/safety" },
  { icon: User, label: "KYC", path: "/kyc" },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50">
      <div className="max-w-md mx-auto glass-card border-t border-border/50 px-2 py-2 flex items-center justify-around" style={{ backdropFilter: "blur(30px)" }}>
        {tabs.map((tab) => {
          const active = location.pathname === tab.path;
          return (
            <motion.button
              key={tab.label}
              whileTap={{ scale: 0.85 }}
              onClick={() => navigate(tab.path)}
              className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition-colors ${
                active ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <tab.icon size={20} />
              <span className="text-[10px] font-medium">{tab.label}</span>
              {active && (
                <motion.div
                  layoutId="nav-indicator"
                  className="absolute -top-0.5 w-8 h-0.5 rounded-full gradient-primary"
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

export default BottomNav;
