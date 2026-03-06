import { useEffect, useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import SendMoney from "./pages/SendMoney";
import QRScanner from "./pages/QRScanner";
import SafetyHub from "./pages/SafetyHub";
import KycEnrollment from "./pages/KycEnrollment";
import Contacts from "./pages/Contacts";
import Bank from "./pages/Bank";
import Rewards from "./pages/Rewards";
import Alerts from "./pages/Alerts";
import NotFound from "./pages/NotFound";
import { WalletProvider } from "./context/WalletContext";

const queryClient = new QueryClient();

const AppBootLoader = () => (
  <motion.div
    initial={{ opacity: 1 }}
    exit={{ opacity: 0, transition: { duration: 0.35 } }}
    className="fixed inset-0 z-[100] flex items-center justify-center gradient-hero"
  >
    <div className="text-center">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-16 h-16 mx-auto rounded-2xl gradient-primary flex items-center justify-center glow-primary"
      >
        <span className="text-xl font-display font-bold text-primary-foreground">R</span>
      </motion.div>
      <motion.p
        initial={{ y: 8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="mt-4 text-sm text-foreground font-medium"
      >
        Initializing secure payments
      </motion.p>
      <div className="w-52 h-1.5 rounded-full bg-secondary mt-4 overflow-hidden mx-auto">
        <motion.div
          className="h-full gradient-primary"
          initial={{ width: "0%" }}
          animate={{ width: "100%" }}
          transition={{ duration: 1.1, ease: "easeInOut" }}
        />
      </div>
    </div>
  </motion.div>
);

const App = () => {
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setBooting(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <WalletProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/send" element={<SendMoney />} />
              <Route path="/scan" element={<QRScanner />} />
              <Route path="/safety" element={<SafetyHub />} />
              <Route path="/kyc" element={<KycEnrollment />} />
              <Route path="/contacts" element={<Contacts />} />
              <Route path="/bank" element={<Bank />} />
              <Route path="/rewards" element={<Rewards />} />
              <Route path="/alerts" element={<Alerts />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
          <AnimatePresence>{booting && <AppBootLoader />}</AnimatePresence>
        </TooltipProvider>
      </WalletProvider>
    </QueryClientProvider>
  );
};

export default App;
