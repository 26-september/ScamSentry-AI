
const suspiciousKeywords = [
  "cashback",
  "winner",
  "reward",
  "refund",
  "prize",
  "lottery",
  "bonus",
  "claim",
  "verify",
  "support",
  "kyc",
  "gift",
  "offer",
];

export function analyzeUpiRisk(upiId) {
  const normalizedId = upiId.trim().toLowerCase();
  const [username] = normalizedId.split("@");

  const matchedKeywords = suspiciousKeywords.filter((keyword) =>
    username.includes(keyword)
  );

  if (matchedKeywords.length > 0) {
    return {
      status: "KEYWORD_MATCH",
      matchedKeywords,
      riskLevel: "REVIEW",
      message:
        "Suspicious-themed keywords were detected in the username. This is only a warning signal, not proof of fraud. Verify the recipient independently.",
    };
  }

  return {
    status: "NO_KEYWORD_MATCH",
    matchedKeywords: [],
    riskLevel: "NO INDICATOR DETECTED",
    message:
      "No suspicious keywords were detected in the username. This does not establish that the UPI ID or account is safe.",
  };
}
