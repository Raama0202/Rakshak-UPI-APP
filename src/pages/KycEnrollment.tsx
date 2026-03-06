import { useState, type ChangeEvent } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Camera, CheckCircle2, ImageUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import BottomNav from "@/components/BottomNav";
import { useWallet } from "@/context/WalletContext";
import { decodeQrPayloadFromImage } from "@/lib/qrDecode";

const KycEnrollment = () => {
  const navigate = useNavigate();
  const { registerSelfKyc, selfKycUpiId } = useWallet();

  const [name, setName] = useState("");
  const [upiId, setUpiId] = useState("");
  const [qrPayload, setQrPayload] = useState("");
  const [selfieDataUrl, setSelfieDataUrl] = useState("");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState(false);
  const [decodeMsg, setDecodeMsg] = useState("");

  const toDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });

  const onSelfieSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await toDataUrl(file);
    setSelfieDataUrl(dataUrl);
  };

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
      setQrPayload(decoded);
      setDecodeMsg("QR payload extracted successfully.");
    } catch {
      setDecodeMsg("Failed to decode this QR image.");
    }
  };

  const onSubmit = async () => {
    setTouched(true);
    if (!upiId.includes("@") || !qrPayload.trim() || !selfieDataUrl) {
      setStatus("Enter UPI ID, QR payload, and selfie.");
      return;
    }
    setSaving(true);
    setStatus("");
    await registerSelfKyc({
      name,
      upiId,
      qrPayload,
      selfieDataUrl,
    });
    setSaving(false);
    setStatus("KYC profile saved locally. Others can verify using your UPI/QR.");
  };

  return (
    <div className="min-h-screen bg-background max-w-md mx-auto relative pb-24">
      <div className="px-5 pt-12 pb-4 flex items-center gap-3">
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate("/")} className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
          <ArrowLeft size={18} className="text-foreground" />
        </motion.button>
        <h1 className="text-foreground font-display font-semibold text-lg">KYC Enrollment</h1>
      </div>

      <div className="px-5">
        <div className="glass-card p-4">
          <p className="text-sm font-semibold text-foreground">Register your payment identity</p>
          <p className="text-xs text-muted-foreground mt-1">
            Save UPI ID + QR payload + selfie in local DB for receiver confirmation.
          </p>
          {selfKycUpiId && (
            <p className="text-xs text-success mt-2">Current registered UPI: {selfKycUpiId}</p>
          )}

          <div className="mt-4 space-y-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name (optional)"
              className="w-full bg-secondary rounded-lg px-3 py-2 text-sm outline-none"
            />
            <input
              value={upiId}
              onChange={(e) => setUpiId(e.target.value.trim().toLowerCase())}
              placeholder="yourname@bank"
              className="w-full bg-secondary rounded-lg px-3 py-2 text-sm outline-none"
            />
            {touched && !upiId.includes("@") && <p className="text-[11px] text-warning">UPI format should be name@bank</p>}
            <textarea
              value={qrPayload}
              onChange={(e) => setQrPayload(e.target.value)}
              placeholder="Paste your UPI QR payload (upi://pay?pa=...)"
              className="w-full h-24 bg-secondary rounded-lg px-3 py-2 text-sm outline-none"
            />
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary text-xs cursor-pointer">
              <ImageUp size={14} /> Upload QR image
              <input type="file" accept="image/*" className="hidden" onChange={onQrImageSelected} />
            </label>
            {decodeMsg && <p className="text-[11px] text-muted-foreground">{decodeMsg}</p>}
            {touched && !qrPayload.trim() && <p className="text-[11px] text-warning">QR payload is required</p>}
          </div>
        </div>

        <div className="glass-card p-4 mt-4">
          <p className="text-sm font-semibold text-foreground">Selfie Capture</p>
          <label className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary text-sm cursor-pointer">
            <Camera size={16} /> Capture / Upload Selfie
            <input type="file" accept="image/*" capture="user" className="hidden" onChange={onSelfieSelected} />
          </label>
          {selfieDataUrl && (
            <div className="mt-3 flex items-center gap-3">
              <img src={selfieDataUrl} alt="Selfie preview" className="w-16 h-16 rounded-full object-cover bg-secondary" />
              <span className="text-xs text-success inline-flex items-center gap-1">
                <CheckCircle2 size={12} /> Selfie ready
              </span>
            </div>
          )}
          {touched && !selfieDataUrl && <p className="text-[11px] text-warning mt-2">Selfie is required for KYC</p>}
        </div>

        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={onSubmit}
          disabled={saving}
          className="w-full mt-5 py-3.5 rounded-xl gradient-primary text-primary-foreground font-semibold disabled:opacity-40"
        >
          {saving ? "Saving KYC..." : "Save KYC Profile"}
        </motion.button>
        {status && <p className="text-xs mt-3 text-muted-foreground">{status}</p>}
      </div>

      <BottomNav />
    </div>
  );
};

export default KycEnrollment;
