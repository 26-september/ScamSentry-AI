
const suspiciousKeywordGroups = {
  promotional: [
    "cashback",
    "winner",
    "reward",
    "prize",
    "lottery",
    "bonus",
    "gift",
    "offer",
  ],

  actionBased: [
    "refund",
    "claim",
    "verify",
    "kyc",
  ],

  impersonation: [
    "support",
    "helpdesk",
    "customer",
    "official",
  ],
};

export function analyzeUpiRisk(upiId) {
  const normalizedId = upiId.trim().toLowerCase();
  const [username] = normalizedId.split("@");

  const matchedKeywords = Object.values(suspiciousKeywordGroups)
    .flat()
    .filter((keyword) => username.includes(keyword));

  const matchedGroups = Object.entries(suspiciousKeywordGroups)
    .filter(([, keywords]) =>
      keywords.some((keyword) => username.includes(keyword))
    )
    .map(([group]) => group);

  let indicatorScore = matchedGroups.length * 25;

  // Additional points when multiple suspicious keywords are found.
  if (matchedKeywords.length >= 2) {
    indicatorScore += 10;
  }

  indicatorScore = Math.min(indicatorScore, 100);

  let riskLevel = "NO INDICATOR DETECTED";

  if (indicatorScore >= 60) {
    riskLevel = "HIGH INDICATORS";
  } else if (indicatorScore >= 25) {
    riskLevel = "REVIEW";
  }

  return {
    status:
      indicatorScore > 0
        ? "KEYWORD_MATCH"
        : "NO_KEYWORD_MATCH",

    matchedKeywords,
    matchedGroups,
    indicatorScore,
    riskLevel,

    message:
      matchedKeywords.length > 0
        ? "Suspicious-themed keywords were detected. This score is a heuristic warning, not proof of fraud."
        : "No suspicious keywords were detected. This does not establish that the UPI ID or account is safe.",
  };
}