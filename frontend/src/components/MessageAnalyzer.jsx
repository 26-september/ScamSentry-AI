
import { useState } from "react";
import "./MessageAnalyzer.css";
import { analyzeIndianFraudPatterns } from "../utils/messageRiskAnalyzer";
import { saveScanHistory } from "../utils/scanHistory";
import API_URL from "../utils/api";

export default function MessageAnalyzer() {
  const [message, setMessage] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const analyzeMessage = async () => {
    if (!message.trim()) return;

    setLoading(true);
    setResult(null);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/analyze/message`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: message.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to analyze the message."
        );
      }

      const fraudAnalysis = analyzeIndianFraudPatterns(message);
saveScanHistory({
  module: "Message Analyzer",
  category: "SMS / Message Analysis",
  result: data.classification || "UNKNOWN",
  riskLevel: data.classification === "SPAM" ? "HIGH" : "LOW",
  riskScore: data.spam_probability ?? null,
  prediction: data.classification || "UNKNOWN"
});

setResult({
  ...data,
  fraudAnalysis,
});
    } catch (err) {
      setError(
        err.message ||
        "Unable to connect to the ScamSentry AI backend. Please make sure the backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  const isSpam = result?.classification === "SPAM";
  const probability = isSpam
    ? result?.spam_probability
    : result?.ham_probability;

  const riskLevel = isSpam ? "HIGH RISK" : "LOW RISK";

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
        <div className="analyzer-icon">⚠ </div>

        <h2>Analyze a Message</h2>

        <p className="analyzer-description">
          Paste any SMS, WhatsApp message, email, or suspicious text
          to check for potential scam indicators.
        </p>

        <textarea
          className="analyzer-textarea"
          placeholder="Paste your suspicious message here..."
          value={message}
          maxLength={10000}
          onChange={(e) => {
            setMessage(e.target.value);
            setResult(null);
            setError("");
          }}
        />

        <button
          className="analyze-button"
          onClick={analyzeMessage}
          disabled={loading || !message.trim()}
        >
          {loading ? "Analyzing..." : "🔍 Analyze Message"}
        </button>

        {error && (
          <div className="analyzer-result high-risk">
            <h3>Analysis Failed</h3>
            <p>{error}</p>
          </div>
        )}

        {result && (
          <div
            className={`analyzer-result ${
              isSpam ? "high-risk" : "low-risk"
            }`}
          >
            <h3>
              {isSpam ? "⚠  SPAM DETECTED" : "✓ HAM — NOT CLASSIFIED AS SPAM"}
            </h3>

            <div className="risk-score">
              Spam Probability: {result.spam_probability}%
            </div>

            <div className="risk-progress">
              <div
                className="risk-progress-fill"
                style={{
                  width: `${result.spam_probability}%`,
                }}
              />
            </div>

            <p>{result.warning}</p>

{result.fraudAnalysis?.detected && (
  <div className="analyzer-warnings">
    <h4>🇮🇳 Indian Cyber Fraud Indicators</h4>

    <p>
      {result.fraudAnalysis.count} potential fraud pattern(s) detected.
    </p>

    {result.fraudAnalysis.indicators.map((indicator, index) => (
      <div className="warning-item" key={index}>
        <strong>
          {indicator.severity === "HIGH" ? "🔴" : "🟡 "}{" "}
          {indicator.category}
        </strong>

        <p>{indicator.message}</p>

        <small>Severity: {indicator.severity}</small>
      </div>
    ))}
  </div>
)}

{result.fraudAnalysis && !result.fraudAnalysis.detected && (
  <div className="analyzer-warnings">
    <h4>Indian Cyber Fraud Indicators</h4>
    <p>No matching patterns were detected by the current Indian fraud rules.</p>
  </div>
)}


            <div className="analyzer-warnings">
              <h4>Model Analysis</h4>

              <div className="warning-item">
                Spam probability: {result.spam_probability}%
              </div>

              <div className="warning-item">
                Legitimate (ham) probability: {result.ham_probability}%
              </div>

              <div className="warning-item">
                Prediction: {result.classification}
              </div>

              <div className="warning-item">
                Model: {result.model}
              </div>
            </div>

            <p>
              Note: This model identifies patterns learned from an SMS
              spam dataset. A HAM result does not guarantee that a
              message is genuine or safe.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

