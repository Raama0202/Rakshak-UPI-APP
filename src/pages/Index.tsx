import DashboardHeader from "@/components/DashboardHeader";
import BalanceCard from "@/components/BalanceCard";
import QuickActions from "@/components/QuickActions";
import RecentTransactions from "@/components/RecentTransactions";
import BottomNav from "@/components/BottomNav";
import { useWallet } from "@/context/WalletContext";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const { selfKycUpiId } = useWallet();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto relative overflow-hidden">
      <div className="absolute -top-24 -right-10 w-64 h-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
      <div className="absolute top-56 -left-16 w-52 h-52 rounded-full bg-accent/10 blur-3xl pointer-events-none" />
      <DashboardHeader />
      {!selfKycUpiId && (
        <div className="mx-5 mt-3 glass-card p-3 border border-warning/30">
          <p className="text-xs text-foreground">Complete KYC to enable receiver face confirmation.</p>
          <button onClick={() => navigate("/kyc")} className="text-xs text-primary underline mt-1">
            Setup KYC now
          </button>
        </div>
      )}
      <BalanceCard />
      <QuickActions />
      <RecentTransactions />
      <BottomNav />
    </div>
  );
};

export default Index;
