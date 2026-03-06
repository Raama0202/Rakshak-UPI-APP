import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Gift } from "lucide-react";
import { useNavigate } from "react-router-dom";
import BottomNav from "@/components/BottomNav";
import { useWallet } from "@/context/WalletContext";

const rewards = [
  { id: "r1", title: "Safe Payer Bonus" },
  { id: "r2", title: "KYC Shield Reward" },
  { id: "r3", title: "Scam Reporter Reward" },
];

const rewardPool = [20, 30, 50, 75, 100, 150, 200];

type ScratchCardProps = {
  id: string;
  title: string;
  amount: number;
  claimed: boolean;
  onClaim: (id: string, amount: number) => void;
};

const ScratchCard = ({ id, title, amount, claimed, onClaim }: ScratchCardProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [scratching, setScratching] = useState(false);
  const clearedCountRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.globalCompositeOperation = "source-over";
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, "#b0b7c3");
    gradient.addColorStop(1, "#81889a");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "bold 14px Inter";
    ctx.fillText("Scratch to reveal", 50, 48);
  }, []);

  const scratchAt = (clientX: number, clientY: number) => {
    if (revealed || claimed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const x = clientX - rect.left;
    const y = clientY - rect.top;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    clearedCountRef.current += 1;

    if (clearedCountRef.current > 45) {
      setRevealed(true);
    }
  };

  return (
    <div className="glass-card p-4">
      <p className="text-sm font-medium">{title}</p>
      <p className="text-xs text-muted-foreground mt-1 inline-flex items-center gap-1">
        <Gift size={12} /> Mystery reward
      </p>

      <div className="relative mt-3 h-24 rounded-xl overflow-hidden bg-secondary/70 border border-border/50">
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-lg font-display font-bold text-foreground">₹{amount}</p>
        </div>
        {!revealed && !claimed && (
          <canvas
            ref={canvasRef}
            width={280}
            height={96}
            className="absolute inset-0 w-full h-full touch-none cursor-pointer"
            onPointerDown={(e) => {
              setScratching(true);
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (scratching) scratchAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => setScratching(false)}
            onPointerLeave={() => setScratching(false)}
          />
        )}
      </div>

      <button
        onClick={() => onClaim(id, amount)}
        disabled={claimed || !revealed}
        className="mt-3 px-3 py-2 rounded-lg gradient-primary text-primary-foreground text-xs font-medium disabled:opacity-40"
      >
        {claimed ? "Claimed" : revealed ? "Claim Reward" : "Scratch First"}
      </button>
    </div>
  );
};

const Rewards = () => {
  const navigate = useNavigate();
  const { topUp } = useWallet();
  const [claimed, setClaimed] = useState<string[]>([]);
  const randomRewards = useMemo(
    () => rewards.map((r) => ({ ...r, value: rewardPool[Math.floor(Math.random() * rewardPool.length)] })),
    [],
  );

  const claim = (id: string, amount: number) => {
    if (claimed.includes(id)) return;
    topUp(amount);
    setClaimed((prev) => [...prev, id]);
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto relative pb-24">
      <div className="px-5 pt-12 pb-4 flex items-center gap-3">
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate("/")} className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
          <ArrowLeft size={18} className="text-foreground" />
        </motion.button>
        <h1 className="text-foreground font-display font-semibold text-lg">Rewards</h1>
      </div>

      <div className="px-5 space-y-3">
        {randomRewards.map((r) => {
          const done = claimed.includes(r.id);
          return (
            <ScratchCard key={r.id} id={r.id} title={r.title} amount={r.value} claimed={done} onClaim={claim} />
          );
        })}
      </div>
      <BottomNav />
    </div>
  );
};

export default Rewards;
