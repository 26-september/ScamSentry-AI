
const upiDatabase = [
  {
    id: "RBI-KYC-001",
    category: "KYC Update Fraud",
    type: "FRAUD_PATTERN",
    title: "Fake KYC Update Scam",
    riskLevel: "HIGH",
    confidence: "OFFICIAL_SOURCE",
    description:
      "Fraudsters impersonate banks and threaten account blocking or suspension to trick victims into revealing sensitive information or installing unauthorized apps.",
    warningSigns: [
      "Threats to block bank accounts",
      "Urgent KYC update messages",
      "Unknown links for account verification",
      "Requests to install APK files or remote access applications",
    ],
    recommendedAction:
      "Contact your bank through its official website or app. Never share OTP, PIN, password, or banking credentials.",
    source: {
      organization: "Reserve Bank of India",
      title: "RBI cautions against frauds in the name of KYC updation",
      url: "https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=57244",
      publishedDate: "2024-02-02",
    },
  },

  {
    id: "RBI-DIGITAL-002",
    category: "UPI and Digital Payment Fraud",
    type: "FRAUD_PATTERN",
    title: "UPI PIN and Payment Manipulation",
    riskLevel: "HIGH",
    confidence: "OFFICIAL_SOURCE",
    description:
      "Fraudsters manipulate users into revealing confidential payment information or performing actions that authorize unintended transactions.",
    warningSigns: [
      "Someone asks you to reveal your UPI PIN",
      "Requests to enter your PIN to receive money",
      "Unknown payment requests",
      "Pressure to approve a transaction immediately",
    ],
    recommendedAction:
      "Never disclose your UPI PIN. Enter it only inside your trusted UPI application when authorizing a payment you intend to make.",
    source: {
      organization: "Reserve Bank of India",
      title: "Consumer Awareness - Cyber Threats and Frauds",
      url: "https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=53185",
      publishedDate: "2022-01-28",
    },
  },

  {
    id: "RBI-QR-003",
    category: "QR Code Fraud",
    type: "FRAUD_PATTERN",
    title: "QR Code Payment Scam",
    riskLevel: "HIGH",
    confidence: "OFFICIAL_SOURCE",
    description:
      "Scammers misuse QR codes and payment instructions to trick people into authorizing payments under the false pretext of receiving money.",
    warningSigns: [
      "Someone asks you to scan a QR code to receive money",
      "A buyer asks you to pay to unlock a refund",
      "Unknown payment collect requests",
      "Instructions to enter your UPI PIN to receive funds",
    ],
    recommendedAction:
      "Remember that scanning a QR code and entering a UPI PIN generally authorizes sending money, not receiving it. Verify the transaction before approving.",
    source: {
      organization: "Reserve Bank of India",
      title: "Consumer Awareness - Cyber Threats and Frauds",
      url: "https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=53185",
      publishedDate: "2022-01-28",
    },
  },

  {
    id: "RBI-PHISHING-004",
    category: "Phishing and Impersonation",
    type: "FRAUD_PATTERN",
    title: "Fake Bank Support and Phishing",
    riskLevel: "HIGH",
    confidence: "OFFICIAL_SOURCE",
    description:
      "Fraudsters impersonate bank staff or financial service providers using fake calls, emails, websites, and messages to steal confidential financial information.",
    warningSigns: [
      "Fake customer care numbers",
      "Requests for OTP, CVV, PIN, or passwords",
      "Suspicious banking websites",
      "Messages claiming your account has been blocked",
    ],
    recommendedAction:
      "Verify support contacts through your bank's official website. Do not share authentication credentials or click suspicious links.",
    source: {
      organization: "Reserve Bank of India",
      title: "Consumer Awareness - Cyber Threats and Frauds",
      url: "https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=53185",
      publishedDate: "2022-01-28",
    },
  },

  {
    id: "RBI-APP-005",
    category: "Malicious Application Fraud",
    type: "FRAUD_PATTERN",
    title: "Unauthorized App Installation Scam",
    riskLevel: "HIGH",
    confidence: "OFFICIAL_SOURCE",
    description:
      "Fraudsters encourage victims to install unknown applications that may compromise their devices or expose confidential banking information.",
    warningSigns: [
      "APK files sent through WhatsApp",
      "Unknown screen-sharing applications",
      "Apps requesting excessive permissions",
      "Instructions to install apps outside trusted app stores",
    ],
    recommendedAction:
      "Avoid installing applications from unknown sources. Never allow unknown individuals to remotely control your banking device.",
    source: {
      organization: "Reserve Bank of India",
      title: "Consumer Awareness - Cyber Threats and Frauds",
      url: "https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=53185",
      publishedDate: "2022-01-28",
    },
  },
];

export default upiDatabase;
