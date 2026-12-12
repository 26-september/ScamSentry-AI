
import { useState } from "react";
import "./TransactionAnalyzer.css";
import { saveScanHistory } from "../utils/scanHistory";
import API_URL from "../utils/api";

const initialForm = {
  trans_datetime: "",
  trans_amount: "",
  transaction_frequency: ""
};

export default function TransactionAnalyzer() {
  const [form, setForm] = useState(initialForm);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const updateField = (name, value) => {
    setForm((previous) => ({
      ...previous,
      [name]: value
    }));

    setResult(null);
    setError("");
  };

  const analyzeTransaction = async () => {
    setResult(null);
    setError("");

    if (
      !form.trans_datetime ||
      !form.trans_amount.trim() ||
      form.transaction_frequency.trim() === ""
    ) {
      setError("Please fill in all three fields.");
      return;
    }

    const transactionDate = new Date(form.trans_datetime);
    const amount = Number(form.trans_amount);
    const frequency = Number(form.transaction_frequency);

    if (Number.isNaN(transactionDate.getTime())) {
      setError("Please select a valid transaction date and time.");
      return;
    }

    if (
      !Number.isFinite(amount) ||
      amount < 10 ||
      amount > 100000
    ) {
      setError("Amount must be between ₹10 and ₹1,00,000.");
      return;
    }

    if (
      !Number.isInteger(frequency) ||
      frequency < 0 ||
      frequency > 3
    ) {
      setError(
        "Transaction frequency must be between 0 and 3 for this model's training range."
      );
      return;
    }

    const payload = {
      trans_hour: transactionDate.getHours(),
      trans_day: transactionDate.getDate(),
      trans_month: transactionDate.getMonth() + 1,
      trans_amount: amount,
      transaction_frequency: frequency
    };

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/analyze/transaction`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Transaction analysis failed."
        );
      }

      saveScanHistory({
  module: "Transaction Analyzer",
  category: "Transaction Fraud Analysis",
  result: data.prediction || "UNKNOWN",
  riskLevel: data.risk_level || "UNKNOWN",
  riskScore: data.fraud_probability ?? null,
  prediction: data.prediction || "UNKNOWN"
});

setResult(data);

    } catch (err) {
      setError(
        err.message ||
        "Unable to connect to the transaction analysis server."
      );
    } finally {
      setLoading(false);
    }
  };

  const clearForm = () => {
    setForm(initialForm);
    setResult(null);
    setError("");
  };

  return (
    <div className="transaction-analyzer-page">
      <div className="transaction-header">
        <span className="transaction-eyebrow">
          SCAMSENTRY AI SECURITY TOOL
        </span>

        <h1>Transaction Analyzer</h1>

        <p>
          Analyze transaction activity using a machine-learning
          fraud detection model.
        </p>
      </div>

      <div className="transaction-card">
        <div className="transaction-section-title">
          <h2>Transaction Details</h2>
          <p>Enter the following transaction information.</p>
        </div>

        <div className="transaction-form-grid">

          <div className="transaction-field">
            <label>Transaction Amount (₹)</label>

            <input
              type="number"
              min="10"
              max="100000"
              step="0.01"
              placeholder="e.g. 1200"
              value={form.trans_amount}
              onChange={(e) =>
                updateField("trans_amount", e.target.value)
              }
            />
          </div>

          <div className="transaction-field">
            <label>Transaction Date & Time</label>

            <input
              type="datetime-local"
              value={form.trans_datetime}
              onChange={(e) =>
                updateField("trans_datetime", e.target.value)
              }
            />
          </div>

          <div className="transaction-field">
            <label>Previous Transactions (Last 24 Hours)</label>

            <input
              type="number"
              min="0"
              max="3"
              step="1"
              placeholder="e.g. 2"
              value={form.transaction_frequency}
              onChange={(e) =>
                updateField(
                  "transaction_frequency",
                  e.target.value
                )
              }
            />

            <small>
              Enter the number of transactions made by this sender
              before the current transaction.
            </small>
          </div>

        </div>

        <div className="transaction-actions">
          <button
            className="transaction-analyze-btn"
            onClick={analyzeTransaction}
            disabled={loading}
          >
            {loading ? "Analyzing..." : "Analyze Transaction"}
          </button>

          <button
            className="transaction-clear-btn"
            onClick={clearForm}
            disabled={loading}
          >
            Clear
          </button>
        </div>

        {error && (
          <div className="transaction-result invalid">
            <h3>Analysis Error</h3>
            <p>{error}</p>
          </div>
        )}

        {result && (
          <div className={`transaction-result ${result.risk_level.toLowerCase()}`}>
            <div className="result-heading">
              <div>
                <span className="result-label">
                  MACHINE LEARNING ASSESSMENT
                </span>

                <h2>{result.risk_level} RISK</h2>

                <p>
                  Prediction: <strong>{result.prediction}</strong>
                </p>
              </div>

              <div className="risk-score-circle">
                <strong>{result.fraud_probability}%</strong>
              </div>
            </div>

            <p className="result-description">
              Model-estimated fraud probability for this transaction.
            </p>

            <div className="risk-meter">
              <div
                className="risk-meter-fill"
                style={{
                  width: `${result.fraud_probability}%`
                }}
              />
            </div>

            <p>
              Legitimate probability:{" "}
              <strong>{result.legitimate_probability}%</strong>
            </p>

            <div className="result-subsection">
              <h3>Detected Indicators</h3>

              {result.indicators.map((item, index) => (
                <div className="transaction-indicator" key={index}>
                  <span>⚠ </span>
                  <p>{item}</p>
                </div>
              ))}
            </div>

            <div className="result-subsection">
              <h3>Recommended Actions</h3>

              {result.recommendations.map((item, index) => (
                <div
                  className="transaction-recommendation"
                  key={index}
                >
                  <span>✓</span>
                  <p>{item}</p>
                </div>
              ))}
            </div>

            <p className="transaction-disclaimer">
              {result.warning}
            </p>

            <p className="transaction-disclaimer">
              Model: {result.model}
            </p>
          </div>
        )}

        <p className="transaction-disclaimer">
          This is an experimental model trained on a synthetic dataset
          of 10,000 transactions. Its predictions do not establish
          real-world fraud or account safety. The model currently
          supports a transaction-frequency input range of 0 to 3.
        </p>
      </div>
    </div>
  );
}


