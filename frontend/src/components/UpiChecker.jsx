import { analyzeUpiRisk } from "../utils/upiRiskAnalyzer";
import { useState } from "react";
import { validateUpiId } from "../utils/upiValidator";
import upiDatabase from "../data/upiDatabase";
import { saveScanHistory } from "../utils/scanHistory";
import "./UpiChecker.css";
import API_URL from "../utils/api";

export default function UpiChecker() {
  const [upiId, setUpiId] = useState("");
const [result, setResult] = useState(null);
const [loading, setLoading] = useState(false);

  const handleCheck = async () => {{
    setResult(null);
  }
  const cleanedId = upiId.trim();

  if (!cleanedId) return;

  const formatResult = validateUpiId(cleanedId);

  if (!formatResult.valid) {
    saveScanHistory({
  module: "UPI Checker",
  category: "UPI Format Check",
  result: "INVALID_FORMAT",
  riskLevel: "UNKNOWN",
  riskScore: null,
  prediction: "INVALID_FORMAT"
});
    setResult({
      
      ...formatResult,
      formatMessage: formatResult.message,
      databaseStatus: "INVALID_FORMAT",
      riskScore: null,
      reports: 0,
      databaseMessage: "Please enter a valid UPI ID format.",
    });
    return;
  }

  setLoading(true);
  setResult(null);

  try {
    const riskAnalysis = analyzeUpiRisk(cleanedId);

    const response = await fetch(
      `${API_URL}/lookup/upi?upi_id=${encodeURIComponent(cleanedId)}`
    );

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`);
    }

    const databaseResult = await response.json();
    saveScanHistory({
  module: "UPI Checker",
  category: "UPI Lookup",
  result: databaseResult.status || "UNKNOWN",
  riskLevel: riskAnalysis.riskLevel || "UNKNOWN",
  riskScore: null,
  prediction: databaseResult.status || "UNKNOWN"
});

    setResult({
      ...formatResult,
      ...riskAnalysis,

      upiId: cleanedId,
      formatMessage: formatResult.message,
      riskMessage: riskAnalysis.message,

      databaseStatus: databaseResult.status,
      databaseMessage: databaseResult.message,

      riskScore: null,
      reports: null,

      transactionData: databaseResult,
    });
  } catch (error) {
    console.error("UPI database lookup error:", error);
    saveScanHistory({
  module: "UPI Checker",
  category: "UPI Lookup",
  result: "API_ERROR",
  riskLevel: "UNKNOWN",
  riskScore: null,
  prediction: "API_ERROR"
});
    setResult({
      ...formatResult,
      ...analyzeUpiRisk(cleanedId),

      upiId: cleanedId,
      formatMessage: formatResult.message,
      riskMessage: analyzeUpiRisk(cleanedId).message,

      databaseStatus: "API_ERROR",
      databaseMessage:
        "Unable to connect to the UPI database. Please check whether the backend is running.",
      riskScore: null,
      reports: null,
      transactionData: null,
    });
  } finally {
    setLoading(false);
  }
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
      case "FOUND_IN_DATASET":
  return {
    title: "Found in Dataset",
    color: "#22c55e",
    background: "rgba(34, 197, 94, 0.12)",
    description:
      "This UPI ID appears in the local transaction dataset. This is not bank verification.",
  };

case "NOT_FOUND_IN_DATASET":
  return {
    title: "Not Found in Dataset",
    color: "#94a3b8",
    background: "rgba(148, 163, 184, 0.12)",
    description:
      "No matching UPI ID was found in the local transaction dataset.",
  };

case "API_ERROR":
  return {
    title: "Backend Connection Failed",
    color: "#f59e0b",
    background: "rgba(245, 158, 11, 0.12)",
    description:
      "Unable to connect to the ScamSentry AI backend. Your UPI ID could not be checked against the local transaction dataset. Please start the backend server and try again.",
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

        <button
  onClick={handleCheck}
  disabled={!upiId.trim() || loading}
>
  {loading ? "Checking..." : "Check UPI ID"}
</button>

        <button onClick={handleClear} className="clear-btn">
          Clear
        </button>
      </div>

      {/* RESULTS */}
      {result && (
        <div className={`upi-result ${result.valid ? "valid" : "invalid"}`}>
          {/* FORMAT RESULT */}
          {/* FORMAT RESULT */}
{result.valid ? (
  <div className="upi-format-section">
    <h3>✓ Valid UPI Format</h3>
    <p>{result.formatMessage || result.message}</p>
  </div>
) : (
  <div className="upi-invalid-state">
    <div className="upi-invalid-icon">!</div>

    <div className="upi-invalid-content">
      <span className="upi-invalid-label">UPI VALIDATION FAILED</span>
      <h2>Invalid UPI ID</h2>
      <p>
        {result.formatMessage || result.message}
      </p>
    </div>

    <div className="upi-invalid-details">
      <strong>Why was this rejected?</strong>
      <p>
        The entered UPI ID does not match the required format.
        Please check the username and UPI handle.
      </p>
    </div>

    <div className="upi-invalid-entered">
      <span>Entered UPI ID</span>
      <strong>{upiId.trim()}</strong>
    </div>

    <button
      type="button"
      className="upi-invalid-action"
      onClick={handleClear}
    >
      Try Another UPI ID
    </button>

    <p className="upi-invalid-footnote">
      This is a format validation result. No bank account
      verification has been performed.
    </p>
  </div>
)}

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

  <p>{result.riskMessage || result.message}</p>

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
    <span>Recorded Transactions in Dataset</span>
    <strong>
      {result.transactionData?.record_count ?? 0}
    </strong>
  </div>

  <p>
    Number of transaction records associated with this UPI ID
    in the local dataset.
  </p>

  <p>
    This is transaction history information, not a fraud score.
  </p>
</div>

                <div className="upi-report-card">
  <div className="upi-report-number">
    {result.databaseStatus === "FOUND_IN_DATASET"
      ? result.transactionData?.transaction_summary?.successful ?? 0
      : 0}
  </div>

  <div>
    <strong>Successful Transactions</strong>
    <p>
      Transactions marked SUCCESS in the local dataset.
    </p>
  </div>

  <div className="upi-report-number">
    {result.databaseStatus === "FOUND_IN_DATASET"
      ? result.transactionData?.transaction_summary?.failed ?? 0
      : 0}
  </div>

  <div>
    <strong>Failed Transactions</strong>
    <p>
      Transactions marked FAILED in the local dataset.
    </p>
  </div>
</div>
</div>
{/* LOCAL TRANSACTION DATABASE RESULTS */}
{result.transactionData && (
  <div className="upi-details-card">
    <h3>UPI Transaction Database Results</h3>

    <div className="upi-detail-row">
      <span>Dataset Match</span>
      <strong>
        {result.transactionData.found
          ? "Found"
          : "Not Found"}
      </strong>
    </div>

    <div className="upi-detail-row">
      <span>Recorded Transactions</span>
      <strong>{result.transactionData.record_count}</strong>
    </div>

    {result.transactionData.found && (
      <>
        <div className="upi-detail-row">
          <span>Successful Transactions</span>
          <strong>
            {result.transactionData.transaction_summary.successful}
          </strong>
        </div>

        <div className="upi-detail-row">
          <span>Failed Transactions</span>
          <strong>
            {result.transactionData.transaction_summary.failed}
          </strong>
        </div>

        <h3 className="upi-transaction-heading">
  Transaction History
</h3>

        {result.transactionData.records.map((record, index) => (
  <div
    className="upi-transaction-item"
    key={`${record.transactionId}-${index}`}
  >
    <div className="upi-transaction-left">
      <div className="upi-transaction-icon">
        {record.status === "SUCCESS" ? "✓" : "!"}
      </div>

      <div className="upi-transaction-info">
        <strong>{record.name}</strong>
        <span>{record.role} · {record.timestamp}</span>
        <small>Transaction ID: {record.transactionId}</small>
      </div>
    </div>

    <div className="upi-transaction-right">
      <strong>₹{Number(record.amount).toFixed(2)}</strong>

      <span
        className={`upi-transaction-status ${
          record.status === "SUCCESS" ? "success" : "failed"
        }`}
      >
        {record.status}
      </span>
    </div>
  </div>
))}
      </>
    )}

    <p>
      <strong>Dataset notice:</strong>{" "}
      {result.transactionData.warning}
    </p>
  </div>
)}
              {/* SCAM INTELLIGENCE */}
              <div className="upi-intelligence-section">
                <div className="upi-intelligence-header">
                  <h2>🛡️️ Scam Intelligence Analysis</h2>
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

                      <span
  className={`upi-intelligence-risk ${String(
    scam.riskLevel
  ).toLowerCase()}`}
>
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
                <span>🛡️️</span>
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


