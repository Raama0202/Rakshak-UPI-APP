import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ImageUp, ScanLine } from "lucide-react";
import { useNavigate } from "react-router-dom";
import BottomNav from "@/components/BottomNav";
import { useWallet } from "@/context/WalletContext";
import type { ReceiverProfile } from "@/lib/mockBankApi";
import { decodeQrPayloadFromImage } from "@/lib/qrDecode";

const parseUpi = (raw: string) => {
  const text = raw.trim();
  if (!text) return null;

  if (text.startsWith("upi://pay")) {
    const url = new URL(text);
    const upi = url.searchParams.get("pa");
    const name = url.searchParams.get("pn") ?? "";
    if (!upi) return null;
    return { upi, name };
  }

  if (text.includes("@")) return { upi: text, name: "" };
  return null;
};

const QRScanner = () => {
  const navigate = useNavigate();
  const { lookupReceiver } = useWallet();
  const [payload, setPayload] = useState("");
  const [profile, setProfile] = useState<ReceiverProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [decodeMsg, setDecodeMsg] = useState("");

  const parsed = useMemo(() => parseUpi(payload), [payload]);

  useEffect(() => {
    const run = async () => {
      if (!parsed) {
        setProfile(null);
        return;
      }
      setLoading(true);
      const p = await lookupReceiver(parsed.upi, payload);
      setProfile(p);
      setLoading(false);
    };
    void run();
  }, [parsed, payload, lookupReceiver]);

  const onQrImageSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDecodeMsg("Reading QR image...");
    try {
      const decoded = await decodeQrPayloadFromImage(file);
      if (!decoded) {
        setDecodeMsg("No readable QR found in this image.");
        return;
      }
      setPayload(decoded);
      setDecodeMsg("QR payload extracted successfully.");
    } catch {
      setDecodeMsg("Failed to decode this QR image.");
    }
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto relative">
      <div className="px-5 pt-12 pb-4 flex items-center gap-3">
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate("/")} className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
          <ArrowLeft size={18} className="text-foreground" />
        </motion.button>
        <h1 className="text-foreground font-display font-semibold text-lg">Scan & Pay</h1>
      </div>

      <div className="px-5 mt-4">
        <div className="glass-card p-4">
          <p className="text-sm text-foreground font-medium flex items-center gap-2">
            <ScanLine size={16} /> Paste QR payload
          </p>
          <p className="text-xs text-muted-foreground mt-1">Example: `upi://pay?pa=merchant@okaxis&pn=Merchant`</p>
          <label className="mt-3 inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary text-xs cursor-pointer">
            <ImageUp size={14} /> Upload QR image
            <input type="file" accept="image/*" className="hidden" onChange={onQrImageSelected} />
          </label>
          {decodeMsg && <p className="text-xs text-muted-foreground mt-2">{decodeMsg}</p>}
          <textarea
            value={payload}
            onChange={(e) => setPayload(e.target.value)}
            placeholder="Paste UPI QR string or UPI ID"
            className="w-full h-32 mt-3 rounded-lg bg-secondary p-3 text-sm outline-none"
          />
        </div>

        {parsed ? (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-4 mt-4 border border-success/30"
          >
            <p className="text-xs text-muted-foreground">Detected UPI ID</p>
            <p className="text-sm text-foreground font-semibold">{parsed.upi}</p>
            {loading && <p className="text-xs text-muted-foreground mt-2">Fetching KYC profile...</p>}
            {profile && (
              <div className="mt-3 flex items-center gap-3">
                <img src={profile.photoUrl} alt={profile.name} className="w-12 h-12 rounded-full bg-secondary object-cover" />
                <div>
                  <p className="text-sm font-semibold">{profile.name}</p>
                  <p className="text-xs text-muted-foreground">{profile.bankName} | Trust {profile.trustScore}</p>
                </div>
              </div>
            )}
            {!loading && !profile && (
              <p className="text-xs text-warning mt-2">KYC profile not found. Treat this payment as high risk.</p>
            )}
          </motion.div>
        ) : (
          payload && <p className="text-warning text-xs mt-3">Could not parse QR payload. Check format.</p>
        )}

        <button
          disabled={!parsed || loading}
          onClick={() =>
            navigate(
              `/send?upi=${encodeURIComponent(parsed?.upi ?? "")}&name=${encodeURIComponent(
                profile?.name || parsed?.name || "",
              )}`,
            )
          }
          className="w-full mt-5 py-3.5 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40"
        >
          {loading ? "Loading Receiver..." : "Continue to Pay"}
        </button>
      </div>
      <BottomNav />
    </div>
  );
};

export default QRScanner;
