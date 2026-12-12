
import { useState } from "react";
import "./TransactionSimulator.css";
import { saveScanHistory } from "../utils/scanHistory";
import API_URL from "../utils/api";

const initialForm = {
  sender_upi: "",
  receiver_upi: "",
  amount: "",
  category: "",
  dateTime: "",
  frequency: "0"
};

function TransactionSimulator() {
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
    setError("");
    setResult(null);

    if (
      !form.sender_upi.trim() ||
      !form.receiver_upi.trim() ||
      !form.amount.trim() ||
      !form.category ||
      !form.dateTime ||
      form.frequency === ""
    ) {
      setError("Please fill in all transaction details.");
      return;
    }

    if (!form.sender_upi.includes("@") ||
        !form.receiver_upi.includes("@")) {
      setError("Please enter valid-looking Sender and Receiver UPI IDs.");
      return;
    }

    const amount = Number(form.amount);
    const frequency = Number(form.frequency);
    const selectedDate = new Date(form.dateTime);

    if (!Number.isFinite(amount) || amount < 10 || amount > 100000) {
      setError("Amount must be between ₹10 and ₹1,00,000.");
      return;
    }

    if (Number.isNaN(selectedDate.getTime())) {
      setError("Please select a valid transaction date and time.");
      return;
    }

    if (!Number.isInteger(frequency) || frequency < 0 || frequency > 3) {
      setError("Previous transactions must be between 0 and 3.");
      return;
    }

    const payload = {
      trans_hour: selectedDate.getHours(),
      trans_day: selectedDate.getDate(),
      trans_month: selectedDate.getMonth() + 1,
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
        throw new Error(data.detail || "Transaction analysis failed.");
      }
saveScanHistory({
  module: "Transaction Simulator",
  category: "UPI Transaction Simulation",
  result: data.prediction || "UNKNOWN",
  riskLevel: data.risk_level || "UNKNOWN",
  riskScore: data.fraud_probability ?? null,
  prediction: data.prediction || "UNKNOWN"
});
      setResult({
        ...data,
        transaction_details: {
          sender_upi: form.sender_upi.trim(),
          receiver_upi: form.receiver_upi.trim(),
          amount,
          category: form.category,
          dateTime: form.dateTime,
          frequency
        }
      });

    } catch (err) {
      setError(
        err.message || "Could not connect to the ML backend."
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

  const fraudProbability = Number(result?.fraud_probability ?? 0);
  const legitimateProbability = Number(result?.legitimate_probability ?? 0);
  const riskLevel = String(result?.risk_level ?? "LOW").toLowerCase();

  return (
    <div className="simulator-page">

      <div className="simulator-header">
        <div>
          <span className="simulator-eyebrow">
            AI SECURITY MODULE
          </span>

          <h1>Transaction Simulator</h1>

          <p>
            Simulate a UPI transaction and evaluate its potential
            fraud risk using your trained Random Forest model.
          </p>
        </div>

        <div className="simulator-model-tag">
          <span className="simulator-status-dot"></span>
          Random Forest ML
        </div>
      </div>

      <div className="simulator-layout">

        <div className="simulator-card">

          <div className="simulator-section-heading">
            <span className="simulator-section-icon">₹</span>

            <div>
              <h2>Transaction Details</h2>
              <p>Enter the sender, receiver and transaction information.</p>
            </div>
          </div>

          <div className="simulator-field-grid">

            <div className="simulator-field">
              <label>Sender UPI ID</label>
              <input
                type="text"
                placeholder="e.g. rahul@okaxis"
                value={form.sender_upi}
                onChange={(e) =>
                  updateField("sender_upi", e.target.value)
                }
              />
            </div>

            <div className="simulator-field">
              <label>Receiver UPI ID</label>
              <input
                type="text"
                placeholder="e.g. merchant@paytm"
                value={form.receiver_upi}
                onChange={(e) =>
                  updateField("receiver_upi", e.target.value)
                }
              />
            </div>

            <div className="simulator-field">
              <label>Transaction Amount (₹)</label>
              <input
                type="number"
                min="10"
                max="100000"
                step="0.01"
                placeholder="Enter amount"
                value={form.amount}
                onChange={(e) =>
                  updateField("amount", e.target.value)
                }
              />
            </div>

            <div className="simulator-field">
              <label>Transaction Category</label>
              <select
                value={form.category}
                onChange={(e) =>
                  updateField("category", e.target.value)
                }
              >
                <option value="">Select category</option>
                <option value="Shopping">Shopping</option>
                <option value="Food">Food & Restaurants</option>
                <option value="Bills">Utility Bills</option>
                <option value="Travel">Travel</option>
                <option value="Entertainment">Entertainment</option>
                <option value="Education">Education</option>
                <option value="Healthcare">Healthcare</option>
                <option value="Personal Transfer">Personal Transfer</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="simulator-field">
              <label>Transaction Date & Time</label>
              <input
                type="datetime-local"
                value={form.dateTime}
                onChange={(e) =>
                  updateField("dateTime", e.target.value)
                }
              />
            </div>

            <div className="simulator-field">
              <label>Previous Transactions (Last 24 Hours)</label>
              <select
                value={form.frequency}
                onChange={(e) =>
                  updateField("frequency", e.target.value)
                }
              >
                <option value="0">0 previous transactions</option>
                <option value="1">1 previous transaction</option>
                <option value="2">2 previous transactions</option>
                <option value="3">3 previous transactions</option>
              </select>
            </div>

          </div>

          <div className="simulator-actions">
            <button
              onClick={analyzeTransaction}
              disabled={loading}
            >
              {loading ? "Analyzing..." : "Simulate Transaction"}
            </button>

            <button
              className="simulator-clear"
              onClick={clearForm}
              disabled={loading}
            >
              Clear
            </button>
          </div>

          {error && (
            <p className="simulator-error">{error}</p>
          )}

        </div>

        <div className="simulator-info">

          <span className="simulator-info-label">
            SIMULATION INFORMATION
          </span>

          <h2>Transaction Simulation</h2>

          <p>
            Enter hypothetical payment details to examine
            transaction risk.
          </p>

          <div className="simulator-feature">
            <span>01</span>
            <div>
              <strong>Sender & Receiver</strong>
              <p>Record the UPI IDs involved in the simulated payment.</p>
            </div>
          </div>

          <div className="simulator-feature">
            <span>02</span>
            <div>
              <strong>Transaction Details</strong>
              <p>Specify amount, category, date and time.</p>
            </div>
          </div>

          <div className="simulator-feature">
            <span>03</span>
            <div>
              <strong>ML Risk Prediction</strong>
              <p>Estimate fraud probability using supported model features.</p>
            </div>
          </div>

          <div className="simulator-info-note">
            <strong>Model:</strong> Random Forest Classifier
            <br />
            <strong>Dataset:</strong> 10,000 synthetic transactions
          </div>

        </div>
      </div>

      {result && (
        <div className="simulator-dashboard">

          <div className="simulator-result-heading">
            <div>
              <span className="simulator-eyebrow">
                SIMULATION REPORT
              </span>
              <h2>Transaction Risk Assessment</h2>
              <p>Prediction generated by the trained ML model.</p>
            </div>

            <span className={`simulator-risk-badge ${riskLevel}`}>
              {result.risk_level} RISK
            </span>
          </div>

          <div className="simulator-transaction-summary">
            <h3>Simulated Transaction Summary</h3>

            <div>
              <span>Sender UPI ID</span>
              <strong>{result.transaction_details.sender_upi}</strong>
            </div>

            <div>
              <span>Receiver UPI ID</span>
              <strong>{result.transaction_details.receiver_upi}</strong>
            </div>

            <div>
              <span>Amount</span>
              <strong>₹{result.transaction_details.amount.toLocaleString("en-IN")}</strong>
            </div>

            <div>
              <span>Category</span>
              <strong>{result.transaction_details.category}</strong>
            </div>

            <div>
              <span>Previous Transactions</span>
              <strong>{result.transaction_details.frequency}</strong>
            </div>
          </div>

          <div className="simulator-metrics">

            <div className="simulator-metric-card fraud-metric">
              <span>Fraud Probability</span>
              <strong>{fraudProbability.toFixed(2)}%</strong>
              <div className="simulator-progress">
                <div
                  style={{
                    width: `${Math.min(100, Math.max(0, fraudProbability))}%`
                  }}
                />
              </div>
            </div>

            <div className="simulator-metric-card legitimate-metric">
              <span>Legitimate Probability</span>
              <strong>{legitimateProbability.toFixed(2)}%</strong>
              <div className="simulator-progress">
                <div
                  style={{
                    width: `${Math.min(100, Math.max(0, legitimateProbability))}%`
                  }}
                />
              </div>
            </div>

            <div className="simulator-metric-card prediction-metric">
              <span>Model Prediction</span>
              <strong>{result.prediction}</strong>
              <small>Random Forest output</small>
            </div>

          </div>

          <div className="simulator-analysis-grid">

            <div className="simulator-analysis-card">
              <h3>Detected Indicators</h3>

              {result.indicators?.length > 0 ? (
                <ul className="simulator-indicator-list">
                  {result.indicators.map((item, index) => (
                    <li key={index}>
                      <span>!</span>
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No indicators were returned by the analysis.</p>
              )}
            </div>

            <div className="simulator-analysis-card">
              <h3>Safety Recommendations</h3>

              {result.recommendations?.length > 0 ? (
                <ul className="simulator-recommendation-list">
                  {result.recommendations.map((item, index) => (
                    <li key={index}>
                      <span>✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No recommendations were returned.</p>
              )}
            </div>

          </div>

          <div className="simulator-disclaimer">
            <strong>Model limitations</strong>
            <p>{result.warning}</p>
            <p>
              The current ML model uses transaction amount,
              transaction hour, day, month and previous transaction
              frequency. Sender UPI ID, receiver UPI ID and category
              are collected for the simulation summary but are not
              ML prediction inputs. This model uses synthetic data
              and does not verify UPI accounts or establish actual fraud.
            </p>
          </div>

        </div>
      )}
    </div>
  );
}

export default TransactionSimulator;



