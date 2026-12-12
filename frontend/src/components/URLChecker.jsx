
import { useState } from "react";
import "./URLChecker.css";
import { saveScanHistory } from "../utils/scanHistory";
import API_URL from "../utils/api";

export default function URLChecker() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const analyzeURL = async () => {
    setResult(null);
    setError("");

    if (!url.trim()) {
      setError("Please enter a URL to analyze.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/analyze/url`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ url: url.trim() })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "URL analysis failed.");
      }

      saveScanHistory({
  module: "URL Checker",
  category: "Website URL Analysis",
  result: data.prediction || "UNKNOWN",
  riskLevel: data.risk_level || "UNKNOWN",
  riskScore: data.risk_score ?? null,
  prediction: data.prediction || "UNKNOWN"
});

setResult(data);

    } catch (err) {
      setError(
        err.message ||
        "Unable to connect to the URL analysis server."
      );
    } finally {
      setLoading(false);
    }
  };

  const clearForm = () => {
    setUrl("");
    setResult(null);
    setError("");
  };

  return (
    <div className="url-checker-page">
      <div className="url-checker-header">
        <span className="url-checker-eyebrow">
          SCAMSENTRY AI SECURITY TOOL
        </span>

        <h1>URL Checker</h1>

        <p>
          Analyze suspicious URLs and identify potential
          phishing and malicious website indicators.
        </p>
      </div>

      <div className="url-checker-card">
        <div className="url-checker-section-title">
          <h2>Website URL Analysis</h2>
          <p>Enter the website address you want to inspect.</p>
        </div>

        <div className="url-checker-field">
          <label>Website URL</label>

          <input
            type="text"
            placeholder="https://example.com"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setResult(null);
              setError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") analyzeURL();
            }}
          />
        </div>

        <div className="url-checker-actions">
          <button
            className="url-checker-analyze-btn"
            onClick={analyzeURL}
            disabled={loading}
          >
            {loading ? "Analyzing..." : "Analyze URL"}
          </button>

          <button
            className="url-checker-clear-btn"
            onClick={clearForm}
            disabled={loading}
          >
            Clear
          </button>
        </div>

        {error && (
          <div className="url-checker-result invalid">
            <h3>Analysis Error</h3>
            <p>{error}</p>
          </div>
        )}

        
{result && (
  <div className={`url-checker-result ${result.risk_level?.toLowerCase() || "low"}`}>

    <div className="url-result-header">
      <div>
        <span className="url-result-eyebrow">SECURITY SCAN COMPLETE</span>
        <h2>Analysis Result</h2>
      </div>

      <span className={`url-risk-badge ${result.risk_level?.toLowerCase()}`}>
        {result.risk_level} RISK
      </span>
    </div>

    <div className="url-result-summary">
      <div className="url-score-circle">
        <strong>{result.risk_score}%</strong>
        <span>Risk Score</span>
      </div>

      <div className="url-prediction-info">
        <span>Prediction</span>
        <h3>{result.prediction.replaceAll("_", " ")}</h3>
        <p>
          {result.risk_level === "HIGH"
            ? "Multiple warning indicators were detected."
            : result.risk_level === "MEDIUM"
            ? "Some suspicious URL patterns require attention."
            : "No major warning indicators were detected."}
        </p>
      </div>
    </div>

    <div className="url-score-meter">
      <div
        className="url-score-fill"
        style={{ width: `${Math.min(100, Math.max(0, result.risk_score))}%` }}
      />
    </div>

    <div className="url-domain-details">
      <div>
        <span>Analyzed URL</span>
        <strong>{result.url}</strong>
      </div>

      <div>
        <span>Domain</span>
        <strong>{result.domain}</strong>
      </div>
    </div>

    <div className="url-result-section">
      <h3>⚠  Detected Indicators</h3>

      <div className="url-indicator-list">
        {result.indicators?.map((item, index) => (
          <div className="url-indicator-item" key={index}>
            <span>!</span>
            <p>{item}</p>
          </div>
        ))}
      </div>
    </div>

    <div className="url-result-section">
      <h3>✓ Recommended Actions</h3>

      <div className="url-recommendation-list">
        {result.recommendations?.map((item, index) => (
          <div className="url-recommendation-item" key={index}>
            <span>✓</span>
            <p>{item}</p>
          </div>
        ))}
      </div>
    </div>

    <div className="url-result-warning">
      <strong>Important Security Notice</strong>
      <p>{result.warning}</p>
    </div>

  </div>
)}


        <p className="url-checker-disclaimer">
          URL analysis is experimental. A low-risk result
          does not guarantee that a website is safe.
        </p>
      </div>
    </div>
  );
}


