export type RiskLevel = "low" | "medium" | "high";
export type PaymentStatus = "success" | "blocked" | "failed";

export interface ReceiverProfile {
  upiId: string;
  name: string;
  bankName: string;
  photoUrl: string;
  kycVerifiedAt: string;
  trustScore: number;
  isVerified: boolean;
}

export interface DeviceSecurityState {
  developerModeLikely: boolean;
  usbDebuggingLikely: boolean;
  vpnLikely: boolean;
  emulatorLikely: boolean;
  screenRecordingLikely: boolean;
}

export interface RiskAssessment {
  score: number;
  level: RiskLevel;
  reasons: string[];
}

export interface AssessmentRequest {
  upiId: string;
  amount: number;
  isFirstLargePayment: boolean;
  rapidSpike: boolean;
  abnormalPattern: boolean;
  deviceSecurity: DeviceSecurityState;
}

export interface PaymentRequest extends AssessmentRequest {
  note?: string;
  force?: boolean;
  balance: number;
}

export interface PaymentResponse {
  status: PaymentStatus;
  riskLevel: RiskLevel;
  riskScore: number;
  riskReasons: string[];
  utr?: string;
  receiver?: ReceiverProfile;
  message: string;
}

const receivers: ReceiverProfile[] = [
  {
    upiId: "ananya@okaxis",
    name: "Ananya Rao",
    bankName: "Axis Bank",
    photoUrl: "https://api.dicebear.com/7.x/adventurer/svg?seed=Ananya",
    kycVerifiedAt: "2025-02-11",
    trustScore: 92,
    isVerified: true,
  },
  {
    upiId: "vikram@ibl",
    name: "Vikram Nair",
    bankName: "ICICI Bank",
    photoUrl: "https://api.dicebear.com/7.x/adventurer/svg?seed=Vikram",
    kycVerifiedAt: "2024-12-23",
    trustScore: 89,
    isVerified: true,
  },
  {
    upiId: "freshmart@ybl",
    name: "Fresh Mart Pvt Ltd",
    bankName: "Yes Bank",
    photoUrl: "https://api.dicebear.com/7.x/shapes/svg?seed=FreshMart",
    kycVerifiedAt: "2024-08-02",
    trustScore: 96,
    isVerified: true,
  },
  {
    upiId: "offer123@upi",
    name: "Unknown Receiver",
    bankName: "Unknown PSP",
    photoUrl: "https://api.dicebear.com/7.x/adventurer/svg?seed=Unknown",
    kycVerifiedAt: "N/A",
    trustScore: 25,
    isVerified: false,
  },
];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const getUtr = () => `UTR${Date.now()}${Math.floor(Math.random() * 900 + 100)}`;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const getLevel = (score: number): RiskLevel => {
  if (score >= 70) return "high";
  if (score >= 40) return "medium";
  return "low";
};

export async function verifyUpi(upiId: string) {
  await wait(350);
  const profile = receivers.find((r) => r.upiId.toLowerCase() === upiId.toLowerCase()) ?? null;
  return {
    isValid: upiId.includes("@"),
    profile,
  };
}

export async function assessFraud(request: AssessmentRequest): Promise<RiskAssessment> {
  await wait(650);
  const receiver = receivers.find((r) => r.upiId.toLowerCase() === request.upiId.toLowerCase());

  let score = 10;
  const reasons: string[] = [];

  if (!receiver || !receiver.isVerified) {
    score += 35;
    reasons.push("Receiver KYC not verified");
  } else if (receiver.trustScore < 60) {
    score += 22;
    reasons.push("Receiver trust score is below safe threshold");
  } else if (receiver.trustScore < 80) {
    score += 10;
    reasons.push("Receiver trust score is moderate");
  }

  if (request.amount >= 10000) {
    score += 30;
    reasons.push("High-value payment");
  } else if (request.amount >= 5000) {
    score += 15;
    reasons.push("Moderate-high payment amount");
  }

  if (request.isFirstLargePayment) {
    score += 15;
    reasons.push("First-time large transaction pattern");
  }
  if (request.rapidSpike) {
    score += 14;
    reasons.push("Sudden spike versus recent payment behavior");
  }
  if (request.abnormalPattern) {
    score += 12;
    reasons.push("Abnormal transaction cadence detected");
  }

  if (request.deviceSecurity.developerModeLikely) {
    score += 10;
    reasons.push("Developer mode likely active");
  }
  if (request.deviceSecurity.usbDebuggingLikely) {
    score += 10;
    reasons.push("USB debugging likely active");
  }
  if (request.deviceSecurity.vpnLikely) {
    score += 7;
    reasons.push("Network masking via VPN/proxy suspected");
  }
  if (request.deviceSecurity.emulatorLikely) {
    score += 12;
    reasons.push("Virtualized/emulator runtime detected");
  }
  if (request.deviceSecurity.screenRecordingLikely) {
    score += 8;
    reasons.push("Screen recording/capture activity suspected");
  }

  score = clamp(score, 0, 100);
  const level = getLevel(score);
  if (reasons.length === 0) reasons.push("Behavior and receiver profile look normal");

  return { score, level, reasons };
}

export async function processPayment(req: PaymentRequest): Promise<PaymentResponse> {
  const assessment = await assessFraud(req);
  const receiver = receivers.find((r) => r.upiId.toLowerCase() === req.upiId.toLowerCase());

  if (req.amount > req.balance) {
    return {
      status: "failed",
      riskLevel: assessment.level,
      riskScore: assessment.score,
      riskReasons: assessment.reasons,
      receiver,
      message: "Insufficient balance in primary account",
    };
  }

  const insecureForHighValue =
    req.amount >= 7000 &&
    (req.deviceSecurity.developerModeLikely ||
      req.deviceSecurity.usbDebuggingLikely ||
      req.deviceSecurity.screenRecordingLikely ||
      req.deviceSecurity.emulatorLikely);

  const activeScreenCaptureRisk = req.deviceSecurity.screenRecordingLikely;

  if ((assessment.level === "high" || insecureForHighValue || activeScreenCaptureRisk) && !req.force) {
    return {
      status: "blocked",
      riskLevel: assessment.level,
      riskScore: assessment.score,
      riskReasons: assessment.reasons,
      receiver,
      message: activeScreenCaptureRisk
        ? "Transaction blocked because screen recording or sharing risk was detected"
        : insecureForHighValue
          ? "High-value payment blocked on insecure device state"
          : "Payment blocked by AI fraud risk policy",
    };
  }

  const randomFailure = Math.random() < 0.05;
  if (randomFailure) {
    return {
      status: "failed",
      riskLevel: assessment.level,
      riskScore: assessment.score,
      riskReasons: assessment.reasons,
      receiver,
      message: "Bank timeout. Amount not debited.",
    };
  }

  return {
    status: "success",
    riskLevel: assessment.level,
    riskScore: assessment.score,
    riskReasons: assessment.reasons,
    receiver,
    utr: getUtr(),
    message: "Payment completed successfully",
  };
}

export async function createComplaint(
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
) {
  await wait(550);
  const complaintId = `CMP${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 90 + 10)}`;
  return {
    complaintId,
    transactionId,
    reason,
    comment: details?.comment?.trim() || undefined,
    answers: details?.answers,
    createdAt: Date.now(),
  };
}
