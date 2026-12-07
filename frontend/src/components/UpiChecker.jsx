import { analyzeUpiRisk } from "../utils/upiRiskAnalyzer";
import { useState } from "react";
import { validateUpiId } from "../utils/upiValidator";
import upiDatabase from "../data/upiDatabase";

export default function UpiChecker() {
  const [upiId, setUpiId] = useState("");
  const [result, setResult] = useState(null);

  const handleCheck = () => {
    const cleanedId = upiId.trim();

    if (!cleanedId) return;

    const formatResult = validateUpiId(cleanedId);

    if (!formatResult.valid) {
      setResult({
        ...formatResult,
        databaseStatus: "INVALID_FORMAT",
        riskScore: null,
        reports: 0,
        databaseMessage: "Please enter a valid UPI ID format.",
      });
      return;
    }

    const riskAnalysis = analyzeUpiRisk(cleanedId);

setResult({
  ...formatResult,
  ...riskAnalysis,
  upiId: cleanedId,
  databaseStatus: "NOT_FOUND",
  riskScore: null,
  reports: 0,
  databaseMessage:
    "No individual fraud record was found. This does not mean the account is safe.",
});
  };

  const handleClear = () => {
    setUpiId("");
    setResult(null);
  };

  const getRiskInfo = (status) => {
    switch (status) {
      case "NOT_FOUND":
        return {
          title: "Unknown",
          color: "#94a3b8",
          background: "rgba(148, 163, 184, 0.12)",
          description:
            "No matching individual UPI account record is available.",
        };

      case "INVALID_FORMAT":
        return {
          title: "Invalid UPI ID",
          color: "#ef4444",
          background: "rgba(239, 68, 68, 0.12)",
          description: "The UPI ID format could not be validated.",
        };

      default:
        return {
          title: "Unknown",
          color: "#94a3b8",
          background: "rgba(148, 163, 184, 0.12)",
          description: "No individual account information is available.",
        };
    }
  };

  const riskInfo = result ? getRiskInfo(result.databaseStatus) : null;

  return (
    <div className="upi-checker">
      <div className="upi-checker-header">
        <h2>UPI ID Checker</h2>
        <p>Check UPI ID format and explore fraud intelligence.</p>
      </div>

      {/* INPUT */}
      <div className="upi-input-group">
        <input
          type="text"
          placeholder="Enter UPI ID (example@upi)"
          value={upiId}
          onChange={(e) => {
            setUpiId(e.target.value);
            setResult(null);
          }}
        />

        <button onClick={handleCheck} disabled={!upiId.trim()}>
          Check UPI ID
        </button>

        <button onClick={handleClear} className="clear-btn">
          Clear
        </button>
      </div>

      {/* RESULTS */}
      {result && (
        <div className={`upi-result ${result.valid ? "valid" : "invalid"}`}>
          {/* FORMAT RESULT */}
          <div className="upi-format-section">
            <h3>
              {result.valid
                ? "✓ Valid UPI Format"
                : "✕ Invalid UPI Format"}
            </h3>
            <p>{result.message}</p>
          </div>

          {/* VALID UPI RESULTS */}
          {result.valid && (
            <>
              {/* UPI DETAILS */}
              <div className="upi-details-card">
                <h3>UPI Details</h3>

                <div className="upi-detail-row">
                  <span>UPI ID</span>
                  <strong>{result.upiId}</strong>
                </div>

                <div className="upi-detail-row">
                  <span>Username</span>
                  <strong>{result.username}</strong>
                </div>

                <div className="upi-detail-row">
  <span>UPI Handle</span>
  <strong>@{result.handle}</strong>
</div>

<div className="upi-detail-row">
  <span>Mapped Provider</span>
  <strong>{result.provider}</strong>
</div>

<div className="upi-detail-row">
  <span>Handle Recognition</span>
  <strong>
    {result.providerRecognized ? "Recognized" : "Unknown"}
  </strong>
</div>
              </div>
{/* SUSPICIOUS KEYWORD ANALYSIS */}
<div className="upi-details-card">
  <h3>Suspicious Keyword Analysis</h3>

  <p>{result.message}</p>

  {(result.matchedKeywords || []).length > 0 && (
    <div>
      <strong>Matched keywords:</strong>
      <ul>
        {(result.matchedKeywords || []).map((keyword) => (
          <li key={keyword}>{keyword}</li>
        ))}
      </ul>
    </div>
  )}

  <p>
    <strong>Assessment:</strong> {result.riskLevel}
  </p>
</div>
              {/* DATABASE STATUS */}
              <div
                className="upi-risk-card"
                style={{
                  borderColor: riskInfo.color,
                  background: riskInfo.background,
                }}
              >
                <div className="upi-risk-heading">
                  <div>
                    <span className="upi-risk-label">
                      DATABASE STATUS
                    </span>
                    <h2 style={{ color: riskInfo.color }}>
                      {riskInfo.title}
                    </h2>
                  </div>

                  <span
                    className="upi-risk-badge"
                    style={{
                      color: riskInfo.color,
                      borderColor: riskInfo.color,
                    }}
                  >
                    {result.databaseStatus}
                  </span>
                </div>

                <p>{riskInfo.description}</p>
                <p>{result.databaseMessage}</p>

                <div className="upi-score-section">
                  <div className="upi-score-header">
                    <span>Individual Account Risk Score</span>
                    <strong>N/A</strong>
                  </div>

                  <div className="upi-score-scale">
                    <span>Low</span>
                    <span>Medium</span>
                    <span>High</span>
                  </div>
                </div>

                <div className="upi-report-card">
  <div className="upi-report-number">
    {result.databaseStatus === "NOT_FOUND" ? "N/A" : result.reports ?? "N/A"}
  </div>

  <div>
    <strong>Individual Account Reports</strong>
    <p>
      {result.databaseStatus === "NOT_FOUND"
        ? "No matching individual account record was found. Report count is unavailable."
        : result.reports > 0
        ? "Reports recorded in the available database."
        : "No verified account-specific report count is available."}
    </p>
  </div>
</div>
</div>
              {/* SCAM INTELLIGENCE */}
              <div className="upi-intelligence-section">
                <div className="upi-intelligence-header">
                  <h2>🛡️ Scam Intelligence Analysis</h2>
                  <p>
                    Common UPI fraud patterns from our source-based
                    intelligence database. These are general warnings,
                    not accusations against this UPI ID.
                  </p>
                </div>

                {upiDatabase.map((scam, index) => (
                  <div
                    className="upi-intelligence-card"
                    key={scam.id || index}
                  >
                    <div className="upi-intelligence-top">
                      <span className="upi-intelligence-category">
                        {scam.category}
                      </span>

                      <span className="upi-intelligence-risk">
                        {scam.riskLevel}
                      </span>
                    </div>

                    <h3>{scam.title}</h3>

                    <p>{scam.description}</p>

                    <h4>Warning Signs</h4>

                    <ul>
                      {scam.warningSigns.map((sign, i) => (
                        <li key={i}>{sign}</li>
                      ))}
                    </ul>

                    <div className="upi-recommended-action">
                      <strong>Recommended Action</strong>
                      <p>{scam.recommendedAction}</p>
                    </div>

                    {/* SOURCE */}
                    {scam.source && (
                      <div className="upi-intelligence-source">
                        <strong>Source: {scam.source.organization}</strong>
                        <p>{scam.source.title}</p>

                        <a
                          href={scam.source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          View Official Source ↗
                        </a>

                        {scam.source.publishedDate && (
                          <small>
                            Published: {scam.source.publishedDate}
                          </small>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* SAFETY NOTICE */}
              <div className="upi-safety-notice">
                <span>🛡️</span>
                <p>
                  A valid UPI format does not verify the account owner's
                  identity. No matching account record does not mean
                  this UPI ID is safe. Scam intelligence shown above
                  describes general fraud patterns, not confirmed
                  activity linked to the entered ID.
                </p>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
