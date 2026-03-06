import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  assessFraud,
  createComplaint,
  processPayment,
  verifyUpi,
  type DeviceSecurityState,
  type ReceiverProfile,
  type RiskLevel,
  type RiskAssessment,
} from "@/lib/mockBankApi";
import { hasCriticalDeviceRisk, scanDeviceSecurity } from "@/lib/deviceSecurity";
import { getReceiverByQr, getReceiverByUpi, updateReceiverImage, upsertReceiver } from "@/lib/localReceiverDb";

type TxStatus = "success" | "blocked" | "failed";
type AppLanguage = "en-IN" | "hi-IN" | "te-IN";

export interface Contact {
  id: string;
  name: string;
  upiId: string;
  verified: boolean;
  photoUrl: string;
}

export interface Transaction {
  id: string;
  name: string;
  upiId: string;
  amount: number;
  direction: "sent" | "received";
  risk: RiskLevel;
  riskScore: number;
  riskReasons: string[];
  status: TxStatus;
  note?: string;
  createdAt: number;
  utr?: string;
  failureReason?: string;
  receiverPhoto?: string;
}

export interface Review {
  id: string;
  transactionId: string;
  upiId: string;
  rating: number;
  comment: string;
  scamReported: boolean;
  createdAt: number;
}

export interface Complaint {
  complaintId: string;
  transactionId: string;
  reason: string;
  comment?: string;
  answers?: {
    unknownContact: boolean;
    urgencyPressure: boolean;
    credentialRequested: boolean;
  };
  createdAt: number;
}

interface SendInput {
  name: string;
  upiId: string;
  amount: number;
  note?: string;
  force?: boolean;
}

interface SendResult {
  transaction: Transaction;
  requiresOverride: boolean;
  message: string;
}

interface Reputation {
  totalReviews: number;
  avgRating: number;
  scamReports: number;
}

interface WalletContextValue {
  balance: number;
  contacts: Contact[];
  transactions: Transaction[];
  complaints: Complaint[];
  reviews: Review[];
  selfKycUpiId: string;
  language: AppLanguage;
  voiceEnabled: boolean;
  largeFontMode: boolean;
  deviceSecurity: DeviceSecurityState;
  topUp: (amount: number) => void;
  setLanguage: (lang: AppLanguage) => void;
  setVoiceEnabled: (enabled: boolean) => void;
  setLargeFontMode: (enabled: boolean) => void;
  refreshDeviceSecurity: () => DeviceSecurityState;
  assessTransactionRisk: (input: { upiId: string; amount: number }) => Promise<RiskAssessment>;
  lookupReceiver: (upiId: string, qrPayload?: string) => Promise<ReceiverProfile | null>;
  saveReceiverImage: (upiId: string, imageDataUrl: string) => Promise<ReceiverProfile | null>;
  registerSelfKyc: (input: { upiId: string; qrPayload: string; selfieDataUrl: string; name?: string }) => Promise<ReceiverProfile>;
  sendMoney: (input: SendInput) => Promise<SendResult>;
  fileComplaint: (
    transactionId: string,
    reason: string,
    details?: {
      comment?: string;
      answers?: {
        unknownContact: boolean;
        urgencyPressure: boolean;
        credentialRequested: boolean;
      };
    },
  ) => Promise<Complaint>;
  addReview: (input: { transactionId: string; upiId: string; rating: number; comment: string; scamReported: boolean }) => void;
  getReceiverReputation: (upiId: string) => Reputation;
}

const STORAGE_KEY = "rakshak_wallet_v4";
const SELF_KYC_KEY = "rakshak_self_kyc_upi";

const seedContacts: Contact[] = [
  { id: "c1", name: "Ananya Rao", upiId: "ananya@okaxis", verified: true, photoUrl: "https://api.dicebear.com/7.x/adventurer/svg?seed=Ananya" },
  { id: "c2", name: "Vikram Nair", upiId: "vikram@ibl", verified: true, photoUrl: "https://api.dicebear.com/7.x/adventurer/svg?seed=Vikram" },
  { id: "c3", name: "Fresh Mart Pvt Ltd", upiId: "freshmart@ybl", verified: true, photoUrl: "https://api.dicebear.com/7.x/shapes/svg?seed=FreshMart" },
  { id: "c4", name: "Unknown Receiver", upiId: "offer123@upi", verified: false, photoUrl: "https://api.dicebear.com/7.x/adventurer/svg?seed=Unknown" },
];

const seedTransactions: Transaction[] = [
  {
    id: "t1",
    name: "Fresh Mart Pvt Ltd",
    upiId: "freshmart@ybl",
    amount: 899,
    direction: "sent",
    risk: "low",
    riskScore: 18,
    riskReasons: ["Trusted receiver", "Low amount"],
    status: "success",
    note: "Groceries",
    createdAt: Date.now() - 1000 * 60 * 35,
    utr: "UTR17394323029",
    receiverPhoto: "https://api.dicebear.com/7.x/shapes/svg?seed=FreshMart",
  },
];

type StoreData = {
  balance: number;
  contacts: Contact[];
  transactions: Transaction[];
  complaints: Complaint[];
  reviews: Review[];
  language: AppLanguage;
  voiceEnabled: boolean;
  largeFontMode: boolean;
};

const WalletContext = createContext<WalletContextValue | null>(null);

const readStore = (): StoreData | null => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const WalletProvider = ({ children }: { children: ReactNode }) => {
  const store = readStore();

  const [balance, setBalance] = useState<number>(store?.balance ?? 52480.2);
  const [contacts, setContacts] = useState<Contact[]>(store?.contacts ?? seedContacts);
  const [transactions, setTransactions] = useState<Transaction[]>(store?.transactions ?? seedTransactions);
  const [complaints, setComplaints] = useState<Complaint[]>(store?.complaints ?? []);
  const [reviews, setReviews] = useState<Review[]>(store?.reviews ?? []);
  const [language, setLanguageState] = useState<AppLanguage>(store?.language ?? "en-IN");
  const [voiceEnabled, setVoiceEnabledState] = useState<boolean>(store?.voiceEnabled ?? true);
  const [largeFontMode, setLargeFontModeState] = useState<boolean>(store?.largeFontMode ?? false);
  const [deviceSecurity, setDeviceSecurity] = useState<DeviceSecurityState>(scanDeviceSecurity());
  const [selfKycUpiId, setSelfKycUpiId] = useState<string>(localStorage.getItem(SELF_KYC_KEY) ?? "");

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.setAttribute("lang", language);
    document.documentElement.setAttribute("data-lang", language);
  }, [language]);

  const persist = (
    nextBalance: number,
    nextContacts: Contact[] = contacts,
    nextTransactions: Transaction[] = transactions,
    nextComplaints: Complaint[] = complaints,
    nextReviews: Review[] = reviews,
    nextLanguage: AppLanguage = language,
    nextVoiceEnabled: boolean = voiceEnabled,
    nextLargeFontMode: boolean = largeFontMode,
  ) => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        balance: nextBalance,
        contacts: nextContacts,
        transactions: nextTransactions,
        complaints: nextComplaints,
        reviews: nextReviews,
        language: nextLanguage,
        voiceEnabled: nextVoiceEnabled,
        largeFontMode: nextLargeFontMode,
      }),
    );
  };

  const topUp = (amount: number) => {
    const nextBalance = balance + amount;
    setBalance(nextBalance);
    persist(nextBalance);
  };

  const setLanguage = (lang: AppLanguage) => {
    setLanguageState(lang);
    persist(balance, contacts, transactions, complaints, reviews, lang, voiceEnabled, largeFontMode);
  };

  const setVoiceEnabled = (enabled: boolean) => {
    setVoiceEnabledState(enabled);
    persist(balance, contacts, transactions, complaints, reviews, language, enabled, largeFontMode);
  };

  const setLargeFontMode = (enabled: boolean) => {
    setLargeFontModeState(enabled);
    persist(balance, contacts, transactions, complaints, reviews, language, voiceEnabled, enabled);
  };

  const refreshDeviceSecurity = () => {
    const scanned = scanDeviceSecurity();
    setDeviceSecurity(scanned);
    return scanned;
  };

  const getPatternFlags = (amount: number) => {
    const sent = transactions.filter((t) => t.direction === "sent" && t.status === "success");
    const maxPrev = sent.reduce((acc, tx) => Math.max(acc, tx.amount), 0);
    const avgPrev = sent.length ? sent.reduce((sum, tx) => sum + tx.amount, 0) / sent.length : 0;
    const recentTenMin = sent.filter((tx) => Date.now() - tx.createdAt < 10 * 60 * 1000);

    return {
      isFirstLargePayment: amount >= 5000 && maxPrev < 5000,
      rapidSpike: avgPrev > 0 && amount > avgPrev * 2.5,
      abnormalPattern: recentTenMin.length >= 3,
    };
  };

  const assessTransactionRisk = async (input: { upiId: string; amount: number }) => {
    const flags = getPatternFlags(input.amount);
    const security = refreshDeviceSecurity();
    return assessFraud({
      upiId: input.upiId,
      amount: input.amount,
      ...flags,
      deviceSecurity: security,
    });
  };

  const lookupReceiver = async (upiId: string, qrPayload?: string): Promise<ReceiverProfile | null> => {
    if (qrPayload) {
      const byQr = await getReceiverByQr(qrPayload);
      if (byQr) return byQr;
    }
    const localByUpi = await getReceiverByUpi(upiId);
    if (localByUpi) return localByUpi;
    const response = await verifyUpi(upiId);
    if (response.profile) return upsertReceiver(response.profile, qrPayload);
    return null;
  };

  const saveReceiverImage = async (upiId: string, imageDataUrl: string) => {
    return updateReceiverImage(upiId, imageDataUrl);
  };

  const registerSelfKyc = async (input: { upiId: string; qrPayload: string; selfieDataUrl: string; name?: string }) => {
    const normalizedUpi = input.upiId.trim().toLowerCase();
    const profile: ReceiverProfile = {
      upiId: normalizedUpi,
      name: input.name?.trim() || normalizedUpi.split("@")[0] || "Verified User",
      bankName: "Local KYC",
      photoUrl: input.selfieDataUrl,
      kycVerifiedAt: new Date().toISOString().slice(0, 10),
      trustScore: 98,
      isVerified: true,
    };
    const saved = await upsertReceiver(profile, input.qrPayload);
    setSelfKycUpiId(saved.upiId);
    localStorage.setItem(SELF_KYC_KEY, saved.upiId);

    const nextContacts = (() => {
      const exists = contacts.find((c) => c.upiId.toLowerCase() === saved.upiId);
      if (exists) {
        return contacts.map((c) => (c.upiId.toLowerCase() === saved.upiId ? { ...c, name: saved.name, verified: true, photoUrl: saved.photoUrl } : c));
      }
      return [{ id: `local_${Date.now()}`, name: saved.name, upiId: saved.upiId, verified: true, photoUrl: saved.photoUrl }, ...contacts];
    })();

    setContacts(nextContacts);
    persist(balance, nextContacts);
    return saved;
  };

  const sendMoney = async (input: SendInput): Promise<SendResult> => {
    const flags = getPatternFlags(input.amount);
    const security = refreshDeviceSecurity();
    const payment = await processPayment({
      upiId: input.upiId,
      amount: input.amount,
      note: input.note,
      force: input.force,
      balance,
      ...flags,
      deviceSecurity: security,
    });

    if (security.screenRecordingLikely && !input.force) {
      payment.status = "blocked";
      payment.message = "Transaction blocked because screen capture/sharing risk is active";
    } else if (input.amount >= 7000 && hasCriticalDeviceRisk(security) && !input.force) {
      payment.status = "blocked";
      payment.message = "High-value payment blocked due to unsafe device environment";
    }

    const transaction: Transaction = {
      id: `tx_${Date.now()}`,
      name: input.name,
      upiId: input.upiId,
      amount: input.amount,
      direction: "sent",
      risk: payment.riskLevel,
      riskScore: payment.riskScore,
      riskReasons: payment.riskReasons,
      status: payment.status,
      note: input.note,
      createdAt: Date.now(),
      utr: payment.utr,
      failureReason: payment.status === "success" ? undefined : payment.message,
      receiverPhoto: payment.receiver?.photoUrl,
    };

    const nextTransactions = [transaction, ...transactions].slice(0, 60);
    setTransactions(nextTransactions);

    const nextBalance = payment.status === "success" ? Math.max(0, balance - input.amount) : balance;
    setBalance(nextBalance);
    persist(nextBalance, contacts, nextTransactions);

    return {
      transaction,
      requiresOverride: payment.status === "blocked",
      message: payment.message,
    };
  };

  const fileComplaint = async (
    transactionId: string,
    reason: string,
    details?: {
      comment?: string;
      answers?: {
        unknownContact: boolean;
        urgencyPressure: boolean;
        credentialRequested: boolean;
      };
    },
  ) => {
    const complaint = await createComplaint(transactionId, reason, details);
    const nextComplaints = [complaint, ...complaints].slice(0, 30);
    setComplaints(nextComplaints);
    persist(balance, contacts, transactions, nextComplaints);
    return complaint;
  };

  const addReview = (input: { transactionId: string; upiId: string; rating: number; comment: string; scamReported: boolean }) => {
    const review: Review = {
      id: `rv_${Date.now()}`,
      transactionId: input.transactionId,
      upiId: input.upiId.toLowerCase(),
      rating: input.rating,
      comment: input.comment.trim(),
      scamReported: input.scamReported,
      createdAt: Date.now(),
    };
    const nextReviews = [review, ...reviews].slice(0, 200);
    setReviews(nextReviews);
    persist(balance, contacts, transactions, complaints, nextReviews);
  };

  const getReceiverReputation = (upiId: string): Reputation => {
    const matched = reviews.filter((r) => r.upiId.toLowerCase() === upiId.toLowerCase());
    if (!matched.length) return { totalReviews: 0, avgRating: 0, scamReports: 0 };
    const avg = matched.reduce((sum, r) => sum + r.rating, 0) / matched.length;
    const scamReports = matched.filter((r) => r.scamReported).length;
    return { totalReviews: matched.length, avgRating: Number(avg.toFixed(1)), scamReports };
  };

  const value: WalletContextValue = {
    balance,
    contacts,
    transactions,
    complaints,
    reviews,
    selfKycUpiId,
    language,
    voiceEnabled,
    largeFontMode,
    deviceSecurity,
    topUp,
    setLanguage,
    setVoiceEnabled,
    setLargeFontMode,
    refreshDeviceSecurity,
    assessTransactionRisk,
    lookupReceiver,
    saveReceiverImage,
    registerSelfKyc,
    sendMoney,
    fileComplaint,
    addReview,
    getReceiverReputation,
  };

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
};

export const useWallet = () => {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside WalletProvider");
  return ctx;
};
