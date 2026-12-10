
export function analyzeIndianFraudPatterns(message) {
  const text = message.toLowerCase();

  const indicators = [];

  const rules = [
    {
      category: "UPI PIN Fraud",
      severity: "HIGH",
      patterns: [
        /\bshare\b.{0,30}\bupi\s*pin\b/i,
        /\benter\b.{0,30}\bupi\s*pin\b/i,
        /\bprovide\b.{0,30}\bupi\s*pin\b/i,
        /\bupi\s*pin\b.{0,30}\b(receive|claim|get)\b.{0,20}\b(money|payment|refund)\b/i,
      ],
      message: "The message may be asking for a UPI PIN. Never share your UPI PIN."
    },
    {
      category: "OTP Fraud",
      severity: "HIGH",
      patterns: [
        /\bshare\b.{0,30}\botp\b/i,
        /\bsend\b.{0,30}\botp\b/i,
        /\bprovide\b.{0,30}\botp\b/i,
        /\bverify\b.{0,30}\botp\b.{0,20}\bwith us\b/i,
      ],
      message: "The message requests an OTP. Never share an OTP with another person."
    },
    {
      category: "Fake KYC / Account Blocking",
      severity: "HIGH",
      patterns: [
        /\bkyc\b.{0,40}\b(expir|suspend|block|update|verif)\w*/i,
        /\baccount\b.{0,30}\b(will be blocked|blocked|suspended)\b/i,
        /\b(update|complete|verify)\b.{0,30}\bkyc\b/i,
        /\bpan\b.{0,30}\b(update|verify|link)\b/i,
      ],
      message: "Possible KYC or account-blocking pressure tactic. Verify directly through your bank's official channels."
    },
    {
      category: "QR Code Payment Scam",
      severity: "HIGH",
      patterns: [
        /\bscan\b.{0,40}\bqr\b.{0,40}\b(receive|get|claim)\b.{0,20}\b(money|payment|refund|reward)\b/i,
        /\bqr\b.{0,30}\b(receive|get|claim)\b.{0,20}\b(money|refund|reward)\b/i,
        /\bscan this qr\b.{0,40}\b(refund|prize|receive money)\b/i,
      ],
      message: "Be cautious: scanning a QR code and approving a payment may send money instead of receiving it."
    },
    {
      category: "UPI Collect Request",
      severity: "HIGH",
      patterns: [
        /\bapprove\b.{0,30}\b(upi|payment)\b.{0,20}\brequest\b/i,
        /\bcollect request\b/i,
        /\bpay\b.{0,30}\bto receive\b.{0,30}\b(money|refund|reward)\b/i,
        /\baccept\b.{0,30}\bpayment request\b/i,
      ],
      message: "A payment approval or collect request may debit your account. Approve only requests you understand and expect."
    },
    {
      category: "Remote Access Fraud",
      severity: "HIGH",
      patterns: [
        /\binstall\b.{0,40}\b(anydesk|teamviewer|quick support|remote access)\b/i,
        /\b(anydesk|teamviewer|quick support)\b.{0,40}\b(bank|account|kyc|refund)\b/i,
        /\bshare\b.{0,30}\bscreen\b/i,
        /\bscreen sharing\b/i,
        /\bremote control\b/i,
      ],
      message: "The message may be encouraging remote access or screen sharing. Do not give strangers control of your device."
    },
    {
      category: "Banking Credential Fraud",
      severity: "HIGH",
      patterns: [
        /\bshare\b.{0,30}\b(password|cvv|card details)\b/i,
        /\b(send|provide|enter)\b.{0,30}\b(debit card|credit card)\b.{0,20}\b(details|number|cvv)\b/i,
        /\bnet banking password\b/i,
        /\batm pin\b/i,
      ],
      message: "The message may request confidential banking information. Never disclose passwords, PINs, or CVV."
    },
    {
      category: "Suspicious Shortened Link",
      severity: "MEDIUM",
      patterns: [
        /\bhttps?:\/\/(bit\.ly|tinyurl\.com|t\.co|cutt\.ly|rb\.gy|is\.gd)\b/i,
        /\bwww\.(bit\.ly|tinyurl\.com|t\.co|cutt\.ly|rb\.gy|is\.gd)\b/i,
      ],
      message: "A shortened link hides its destination. Check the destination independently before opening it."
    },
    {
      category: "Advance Fee Fraud",
      severity: "HIGH",
      patterns: [
        /\bpay\b.{0,30}\b(processing|registration|release|security)\s+fee\b/i,
        /\b(send|transfer)\b.{0,30}\bmoney\b.{0,30}\b(first|before)\b/i,
        /\bfee\b.{0,30}\bto receive\b.{0,20}\b(prize|loan|reward|refund)\b/i,
      ],
      message: "The message may demand advance payment to release money, a loan, or a reward."
    },
    {
  category: "Fake Loan Fraud",
  severity: "HIGH",
  patterns: [
    /\b(instant|guaranteed|pre-approved)\b.{0,30}\bloan\b/i,
    /\bloan\b.{0,30}\b(processing fee|upfront fee|advance fee)\b/i,
    /\bpay\b.{0,30}\bfee\b.{0,30}\bloan\b/i,
    /\bloan approved\b.{0,30}\b(pay|transfer)\b/i,
  ],
  message: "Possible fake loan offer. Verify the lender and never pay suspicious upfront fees."
},
{
  category: "Electricity Disconnection Scam",
  severity: "HIGH",
  patterns: [
    /\b(electricity|power)\b.{0,40}\b(disconnect|cut off|suspend)\b/i,
    /\b(disconnect|cut off)\b.{0,40}\b(electricity|power)\b/i,
    /\bpay\b.{0,30}\b(electricity|power)\b.{0,30}\b(immediately|today)\b/i,
  ],
  message: "Possible fake electricity disconnection threat. Verify outstanding bills through your official electricity provider."
},
{
  category: "Fake Parcel Delivery Scam",
  severity: "HIGH",
  patterns: [
    /\b(parcel|package|courier)\b.{0,40}\b(held|blocked|undelivered|pending)\b/i,
    /\b(delivery|parcel)\b.{0,40}\b(customs|address|fee|payment)\b/i,
    /\b(update|confirm)\b.{0,30}\b(delivery address|shipping address)\b/i,
  ],
  message: "Possible fake delivery message. Check tracking details directly with the official courier."
},
{
  category: "Digital Arrest Threat",
  severity: "HIGH",
  patterns: [
    /\b(digital arrest|online arrest)\b/i,
    /\b(police|cbi|customs|court)\b.{0,40}\b(video call|arrest|case|investigation)\b/i,
    /\b(keep|stay)\b.{0,20}\b(video call)\b.{0,30}\b(police|investigation)\b/i,
  ],
  message: "Possible impersonation or digital arrest scam. Real law enforcement does not conduct arrests through video calls or demand money to avoid arrest."
},
{
  category: "Lottery and Reward Fraud",
  severity: "HIGH",
  patterns: [
    /\b(you have won|you won|winner|lucky winner)\b.{0,50}\b(prize|lottery|reward|cash)\b/i,
    /\b(claim|collect)\b.{0,30}\b(your prize|your reward|lottery|winnings)\b/i,
    /\b(lottery|prize money)\b.{0,30}\b(processing fee|registration fee|tax)\b/i,
  ],
  message: "Possible fake lottery or reward offer. Do not pay fees to claim unexpected prizes."
},
{
  category: "Fake Job and Task Fraud",
  severity: "HIGH",
  patterns: [
    /\b(part[- ]time|work[- ]from[- ]home)\b.{0,40}\b(job|work|income|earning)\b/i,
    /\b(telegram|whatsapp)\b.{0,40}\b(task|job|earning)\b/i,
    /\b(complete|finish)\b.{0,30}\b(tasks|reviews|ratings)\b.{0,30}\b(earn|money|payment)\b/i,
    /\b(pay|deposit|recharge)\b.{0,30}\b(to unlock|to withdraw|for tasks)\b/i,
  ],
  message: "Possible fake job or task scam. Be cautious of jobs requiring deposits or payments to unlock earnings."
}
  ];

  for (const rule of rules) {
    if (rule.patterns.some(pattern => pattern.test(text))) {
      indicators.push({
        category: rule.category,
        severity: rule.severity,
        message: rule.message
      });
    }
  }

  return {
    detected: indicators.length > 0,
    count: indicators.length,
    indicators
  };
}
