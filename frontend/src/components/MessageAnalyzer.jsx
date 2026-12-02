
import { useState } from "react";
import "./MessageAnalyzer.css";

export default function MessageAnalyzer() {
  const [message, setMessage] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const analyzeMessage = () => {
    if (!message.trim()) return;

    setLoading(true);

    const text = message.toLowerCase();
    let score = 0;
    const warnings = [];

    const addWarning = (points, warning) => {
      score += points;
      warnings.push(warning);
    };

    // 1. Suspicious / shortened links
    const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
    const urls = message.match(urlRegex) || [];

    const shortLinkDomains = [
      "bit.ly",
      "tinyurl.com",
      "t.co",
      "goo.gl",
      "is.gd",
      "cutt.ly",
      "shorturl.at",
      "rb.gy",
      "ow.ly",
      "buff.ly",
      "rebrand.ly",
      "pw7.in",
      "qrco.de",
      "lnkd.in",
    ];

    const hasShortLink = urls.some((url =>
      shortLinkDomains.some(domain =>
        url.toLowerCase().includes(domain)
      )
    ));

    if (hasShortLink) {
      addWarning(30, "Shortened or suspicious URL detected");
    }

    // 2. Loan / money scam indicators
    const loanPatterns = [
      /personal loan/i,
      /instant loan/i,
      /loan approved/i,
      /pre.?approved loan/i,
      /easy loan/i,
      /quick loan/i,
      /cash offer/i,
      /loan offer/i,
      /credit offer/i,
      /no credit check/i,
    ];

    if (loanPatterns.some(pattern => pattern.test(text))) {
      addWarning(25, "Loan or financial offer detected");
    }

    // 3. Instant money / disbursal promises
    const instantMoneyPatterns = [
      /instant disburs/i,
      /instant transfer/i,
      /money instantly/i,
      /cash instantly/i,
      /immediate disburs/i,
      /direct to your account/i,
      /credited instantly/i,
    ];

    if (instantMoneyPatterns.some(pattern => pattern.test(text))) {
      addWarning(15, "Instant money or disbursal promise");
    }

    // 4. Fast approval claims
    const approvalPatterns = [
      /approval within/i,
      /approved in \d+/i,
      /approve within \d+/i,
      /within 24 hours/i,
      /within 48 hours/i,
      /quick approval/i,
      /instant approval/i,
      /guaranteed approval/i,
    ];

    if (approvalPatterns.some(pattern => pattern.test(text))) {
      addWarning(10, "Fast or guaranteed approval claim");
    }

    // 5. Urgency / pressure tactics
    const urgencyPatterns = [
      /urgent/i,
      /immediately/i,
      /limited time/i,
      /act now/i,
      /today only/i,
      /expires today/i,
      /don't delay/i,
      /last chance/i,
      /hurry/i,
    ];

    if (urgencyPatterns.some(pattern => pattern.test(text))) {
      addWarning(15, "Urgency or pressure tactics detected");
    }

    // 6. OTP / credentials / banking information
    const securityPatterns = [
      /otp/i,
      /one.?time password/i,
      /password/i,
      /pin/i,
      /cvv/i,
      /bank details/i,
      /account details/i,
      /card details/i,
      /upi pin/i,
      /share.*otp/i,
    ];

    if (securityPatterns.some(pattern => pattern.test(text))) {
      addWarning(30, "Sensitive banking or authentication information mentioned");
    }

    // 7. KYC / account blocking threats
    const kycPatterns = [
      /kyc update/i,
      /kyc verification/i,
      /account blocked/i,
      /account suspended/i,
      /account will be blocked/i,
      /bank account blocked/i,
      /verify your account/i,
      /update your account/i,
    ];

    if (kycPatterns.some(pattern => pattern.test(text))) {
      addWarning(25, "KYC or account verification warning detected");
    }

    // 8. Prize / lottery / reward scams
    const prizePatterns = [
      /you have won/i,
      /winner/i,
      /lottery/i,
      /prize money/i,
      /claim your prize/i,
      /free reward/i,
      /cash reward/i,
      /gift voucher/i,
    ];

    if (prizePatterns.some(pattern => pattern.test(text))) {
      addWarning(25, "Prize, lottery or reward offer detected");
    }

    // 9. Suspicious payment requests
    const paymentPatterns = [
      /pay processing fee/i,
      /advance fee/i,
      /registration fee/i,
      /security deposit/i,
      /pay.*to receive/i,
      /send money.*first/i,
    ];

    if (paymentPatterns.some(pattern => pattern.test(text))) {
      addWarning(30, "Advance payment or fee request detected");
    }

    // 10. Generic suspicious keywords
    const suspiciousWords = [
      "free",
      "claim",
      "verify",
      "click here",
      "reward",
      "bank",
      "blocked",
      "winner",
      "prize",
    ];

    const foundWords = suspiciousWords.filter(word =>
      text.includes(word)
    );

    if (foundWords.length > 0) {
      addWarning(
        Math.min(foundWords.length * 5, 15),
        `Suspicious keywords detected: ${foundWords.join(", ")}`
      );
    }

    // Final score
    score = Math.min(score, 100);

    const level =
      score >= 60
        ? "HIGH RISK"
        : score >= 30
        ? "MEDIUM RISK"
        : "LOW RISK";

    setResult({
      score,
      level,
      warnings,
    });

    setLoading(false);
  };

  return (
    <div className="message-analyzer-page">
      <div className="analyzer-header">
        <span className="analyzer-eyebrow">
          SCAMSENTRY AI SECURITY TOOL
        </span>

        <h1>Message Analyzer</h1>

        <p>
          Detect suspicious messages, phishing, and scam attempts.
        </p>
      </div>

      <div className="analyzer-card">
        <div className="analyzer-icon">⚠</div>

        <h2>Analyze a Message</h2>

        <p className="analyzer-description">
          Paste any SMS, WhatsApp message, email, or suspicious text
          to check for potential scam indicators.
        </p>

        <textarea
          className="analyzer-textarea"
          placeholder="Paste your suspicious message here..."
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            setResult(null);
          }}
        />

        <button
          className="analyze-button"
          onClick={analyzeMessage}
          disabled={loading || !message.trim()}
        >
          {loading ? "Analyzing..." : "🔍 Analyze Message"}
        </button>

        {result && (
          <div
            className={`analyzer-result ${result.level
              .toLowerCase()
              .replace(" ", "-")}`}
          >
            <h3>{result.level}</h3>

            <div className="risk-score">
              Risk Score: {result.score}/100
            </div>

            <div className="risk-progress">
              <div
                className="risk-progress-fill"
                style={{ width: `${result.score}%` }}
              />
            </div>

            <p>
              {result.score === 0
                ? "No suspicious indicators were detected by current checks. This does not guarantee that the message is safe."
                : "Suspicious indicators were detected. Review this message carefully before clicking links or sharing information."}
            </p>

            {result.warnings.length > 0 && (
              <div className="analyzer-warnings">
                <h4>Detected Indicators</h4>

                {result.warnings.map((warning, index) => (
                  <div key={index} className="warning-item">
                    ⚠ {warning}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
