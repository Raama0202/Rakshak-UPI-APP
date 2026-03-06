import { motion } from "framer-motion";
import { Send, QrCode, Users, Building2, Gift, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";

const actions = [
  { icon: Send, label: "Send", color: "from-primary to-primary/70", route: "/send" },
  { icon: QrCode, label: "Scan", color: "from-accent to-accent/70", route: "/scan" },
  { icon: Users, label: "Contacts", color: "from-[hsl(188,75%,50%)] to-[hsl(170,72%,45%)]", route: "/contacts" },
  { icon: Building2, label: "Bank", color: "from-[hsl(210,80%,55%)] to-[hsl(196,89%,52%)]", route: "/bank" },
  { icon: Gift, label: "Rewards", color: "from-warning to-warning/70", route: "/rewards" },
  { icon: ShieldCheck, label: "Safety", color: "from-success to-success/70", route: "/safety" },
];

const QuickActions = () => {
  const navigate = useNavigate();

  return (
    <div className="px-5 mt-6">
      <h3 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase mb-4">
        Quick Actions
      </h3>
      <div className="grid grid-cols-3 gap-3">
        {actions.map((action, i) => (
          <motion.button
            key={action.label}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 + i * 0.05 }}
            whileTap={{ scale: 0.92, rotateX: 5 }}
            whileHover={{ y: -2 }}
            onClick={() => navigate(action.route)}
            className="glass-card p-4 flex flex-col items-center gap-2.5 group"
          >
            <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${action.color} flex items-center justify-center shadow-lg`}>
              <action.icon size={20} className="text-primary-foreground" />
            </div>
            <span className="text-secondary-foreground text-xs font-medium">
              {action.label}
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
};

export default QuickActions;
