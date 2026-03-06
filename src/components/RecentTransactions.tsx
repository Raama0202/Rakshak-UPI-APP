import { useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, ArrowUpRight, Ban, CheckCircle2, MessageSquareWarning, Star } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useWallet } from "@/context/WalletContext";
import { speakAlert } from "@/lib/voiceAlerts";

const RecentTransactions = () => {
  const navigate = useNavigate();
  const { transactions, addReview, getReceiverReputation, fileComplaint, language, voiceEnabled } = useWallet();
  const [activeTx, setActiveTx] = useState<string>("");
  const [reportTx, setReportTx] = useState<string>("");
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(3);
  const [flagScam, setFlagScam] = useState(false);
  const [reportComment, setReportComment] = useState("");
  const [unknownContact, setUnknownContact] = useState(true);
  const [urgencyPressure, setUrgencyPressure] = useState(true);
  const [credentialRequested, setCredentialRequested] = useState(false);
  const [reportReason, setReportReason] = useState("Suspicious UPI transaction");
  const [reporting, setReporting] = useState(false);
  const [reportedComplaints, setReportedComplaints] = useState<Record<string, string>>({});
  const [showScratchDialog, setShowScratchDialog] = useState(false);
  const reviewRewardText = {
    "en-IN": {
      title: "Reward Scratch Card Credited",
      body: "Thanks for your review. A scratch card has been credited to your rewards.",
      close: "Close",
      open: "Open Rewards",
    },
    "hi-IN": {
      title: "रिवॉर्ड स्क्रैच कार्ड क्रेडिट हुआ",
      body: "आपके रिव्यू के लिए धन्यवाद। आपके रिवॉर्ड में एक स्क्रैच कार्ड क्रेडिट हुआ है।",
      close: "बंद करें",
      open: "रिवॉर्ड खोलें",
    },
    "te-IN": {
      title: "రివార్డ్ స్క్రాచ్ కార్డ్ జమ అయింది",
      body: "మీ సమీక్షకు ధన్యవాదాలు. మీ రివార్డ్స్‌కు ఒక స్క్రాచ్ కార్డ్ జమ చేయబడింది.",
      close: "మూసివేయి",
      open: "రివార్డ్స్ తెరవండి",
    },
  }[language];

  const submitReview = (transactionId: string, upiId: string) => {
    addReview({
      transactionId,
      upiId,
      rating,
      comment,
      scamReported: flagScam,
    });
    if (voiceEnabled) {
      speakAlert("review_reward_credited", language);
    }
    setShowScratchDialog(true);
    setActiveTx("");
    setComment("");
    setRating(3);
    setFlagScam(false);
  };

  const reportNow = async (transactionId: string) => {
    if (reportComment.trim().length < 12) return;
    setReporting(true);
    const complaint = await fileComplaint(transactionId, reportReason, {
      comment: reportComment,
      answers: {
        unknownContact,
        urgencyPressure,
        credentialRequested,
      },
    });
    setReporting(false);
    setReportedComplaints((prev) => ({ ...prev, [transactionId]: complaint.complaintId }));
    setReportTx("");
    setReportComment("");
    setUnknownContact(true);
    setUrgencyPressure(true);
    setCredentialRequested(false);
    setReportReason("Suspicious UPI transaction");
  };

  return (
    <div className="px-5 mt-6 pb-24">
      <h3 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase mb-4">Recent Activity</h3>
      <div className="space-y-2.5">
        {transactions.map((tx, i) => {
          const rep = getReceiverReputation(tx.upiId);
          return (
            <motion.div
              key={tx.id}
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.2 + i * 0.04 }}
              className="glass-card p-3.5"
            >
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center font-display font-semibold text-sm text-secondary-foreground">
                    {tx.name.charAt(0)}
                  </div>
                  {tx.status === "success" ? (
                    <CheckCircle2 size={14} className="absolute -bottom-0.5 -right-0.5 text-success fill-background" />
                  ) : (
                    <Ban size={14} className="absolute -bottom-0.5 -right-0.5 text-destructive fill-background" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-foreground text-sm font-medium truncate">{tx.name}</p>
                  <p className="text-muted-foreground text-xs">{tx.upiId}</p>
                  {rep.scamReports > 0 && (
                    <p className="text-[10px] text-warning mt-1 inline-flex items-center gap-1">
                      <MessageSquareWarning size={10} /> {rep.scamReports} scam reports
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <ArrowUpRight size={14} className={tx.status === "success" ? "text-destructive" : "text-warning"} />
                    <span className={`text-sm font-semibold font-display ${tx.status === "success" ? "text-destructive" : "text-warning"}`}>
                      -₹{Math.abs(tx.amount).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <span className="text-[10px] text-muted-foreground">Risk {tx.riskScore}/100</span>
                  {tx.risk !== "low" && (
                    <span className="block text-[10px] text-warning inline-flex items-center gap-1 justify-end">
                      <AlertTriangle size={10} /> {tx.risk}
                    </span>
                  )}
                </div>
              </div>

              <button
                onClick={() => setActiveTx(activeTx === tx.id ? "" : tx.id)}
                className="mt-3 text-xs underline text-muted-foreground"
              >
                {activeTx === tx.id ? "Close Review" : "Review / Report"}
              </button>
              <button onClick={() => setReportTx(reportTx === tx.id ? "" : tx.id)} className="mt-3 ml-3 text-xs underline text-warning">
                {reportTx === tx.id ? "Close Cybercrime Form" : "Report Cybercrime"}
              </button>
              {reportedComplaints[tx.id] && <p className="text-[11px] text-success mt-2">Complaint ID: {reportedComplaints[tx.id]}</p>}

              {activeTx === tx.id && (
                <div className="mt-2 rounded-lg bg-secondary p-3">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((v) => (
                      <button key={v} onClick={() => setRating(v)} className={v <= rating ? "text-warning" : "text-muted-foreground/50"}>
                        <Star size={14} fill="currentColor" />
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Add comment for other payers..."
                    className="w-full mt-2 h-16 rounded-md bg-background p-2 text-xs outline-none"
                  />
                  <label className="flex items-center gap-2 mt-2 text-xs text-warning">
                    <input type="checkbox" checked={flagScam} onChange={(e) => setFlagScam(e.target.checked)} />
                    Mark as suspicious/scam
                  </label>
                  <button onClick={() => submitReview(tx.id, tx.upiId)} className="mt-2 px-3 py-1.5 rounded-md gradient-primary text-primary-foreground text-xs">
                    Submit Review
                  </button>
                </div>
              )}

              {reportTx === tx.id && (
                <div className="mt-2 rounded-lg bg-secondary p-3">
                  <p className="text-xs font-medium text-foreground">Cybercrime Report</p>
                  <label className="block mt-2 text-[11px] text-muted-foreground">Issue type</label>
                  <select value={reportReason} onChange={(e) => setReportReason(e.target.value)} className="w-full mt-1 rounded-md bg-background p-2 text-xs outline-none">
                    <option>Suspicious UPI transaction</option>
                    <option>Impersonation / fake identity</option>
                    <option>OTP / PIN social engineering</option>
                    <option>Refund / reward scam</option>
                  </select>

                  <p className="text-[11px] text-muted-foreground mt-3">Related questions</p>
                  <label className="flex items-center justify-between mt-2 text-xs text-foreground">
                    Unknown person contacted me
                    <input type="checkbox" checked={unknownContact} onChange={(e) => setUnknownContact(e.target.checked)} />
                  </label>
                  <label className="flex items-center justify-between mt-2 text-xs text-foreground">
                    Urgency/threat pressure was used
                    <input type="checkbox" checked={urgencyPressure} onChange={(e) => setUrgencyPressure(e.target.checked)} />
                  </label>
                  <label className="flex items-center justify-between mt-2 text-xs text-foreground">
                    OTP/PIN or credentials were asked
                    <input type="checkbox" checked={credentialRequested} onChange={(e) => setCredentialRequested(e.target.checked)} />
                  </label>

                  <textarea
                    value={reportComment}
                    onChange={(e) => setReportComment(e.target.value)}
                    placeholder="Describe what happened (minimum 12 characters)..."
                    className="w-full mt-3 h-20 rounded-md bg-background p-2 text-xs outline-none"
                  />
                  {reportComment.trim().length > 0 && reportComment.trim().length < 12 && (
                    <p className="text-[11px] text-warning mt-1">Please add more detail before submitting.</p>
                  )}
                  <button
                    onClick={() => void reportNow(tx.id)}
                    disabled={reporting || reportComment.trim().length < 12}
                    className="mt-2 px-3 py-1.5 rounded-md gradient-primary text-primary-foreground text-xs disabled:opacity-40"
                  >
                    {reporting ? "Submitting..." : "Submit Complaint"}
                  </button>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {showScratchDialog && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-5">
          <div className="glass-card p-4 w-full max-w-sm">
            <h4 className="text-base font-semibold text-foreground">{reviewRewardText.title}</h4>
            <p className="text-xs text-muted-foreground mt-2">
              {reviewRewardText.body}
            </p>
            <div className="grid grid-cols-2 gap-2 mt-4">
              <button
                onClick={() => setShowScratchDialog(false)}
                className="py-2 rounded-lg bg-secondary text-xs"
              >
                {reviewRewardText.close}
              </button>
              <button
                onClick={() => {
                  setShowScratchDialog(false);
                  navigate("/rewards");
                }}
                className="py-2 rounded-lg gradient-primary text-primary-foreground text-xs"
              >
                {reviewRewardText.open}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecentTransactions;
