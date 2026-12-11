
import { useState, useEffect } from "react";
import { History, Trash2, ShieldCheck, ShieldAlert, Search } from "lucide-react";
import { getScanHistory, clearScanHistory } from "../utils/scanHistory";
import "./ScanHistory.css";

function ScanHistory() {
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
  let active = true;

  getScanHistory().then((records) => {
    if (active) {
      setHistory(records);
    }
  });

  return () => {
    active = false;
  };
}, []);

  async function handleClear() {
  if (!window.confirm("Are you sure you want to clear all scan history?")) {
    return;
  }

  const success = await clearScanHistory();

  if (success) {
    setHistory([]);
  } else {
    alert("Unable to clear scan history. Please try again.");
  }
}

  const filteredHistory = history.filter((scan) =>
    `${scan.module} ${scan.category} ${scan.result} ${scan.riskLevel}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  function getRiskClass(level = "") {
    const value = level.toLowerCase();

    if (value.includes("high")) return "high";
    if (value.includes("medium") || value.includes("review")) return "medium";
    if (value.includes("low") || value.includes("no suspicious")) return "low";

    return "unknown";
  }

  return (
    <div className="history-page">
      <div className="history-header">
        <div>
          <div className="eyebrow">
            <span /> SECURITY ACTIVITY
          </div>
          <h1>Scan <span>History</span></h1>
          <p>Review your previously completed security scans.</p>
        </div>

        <button
          className="history-clear-btn"
          onClick={handleClear}
          disabled={history.length === 0}
        >
          <Trash2 size={17} /> Clear History
        </button>
      </div>

      <div className="history-stats">
        <div className="history-stat-card">
          <History size={22} />
          <div>
            <h2>{history.length}</h2>
            <p>Total Scans</p>
          </div>
        </div>

        <div className="history-stat-card">
          <ShieldAlert size={22} />
          <div>
            <h2>
              {history.filter((scan) =>
                getRiskClass(scan.riskLevel) === "high"
              ).length}
            </h2>
            <p>High Risk</p>
          </div>
        </div>

        <div className="history-stat-card">
          <ShieldCheck size={22} />
          <div>
            <h2>
              {history.filter((scan) =>
                getRiskClass(scan.riskLevel) === "low"
              ).length}
            </h2>
            <p>Low Risk</p>
          </div>
        </div>
      </div>

      <div className="history-panel">
        <div className="history-toolbar">
          <div>
            <h3>Recent Activity</h3>
            <p>Your saved scan records</p>
          </div>

          <div className="history-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search scan history..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="history-empty">
            <History size={42} />
            <h3>{history.length === 0 ? "No Scan History Yet" : "No Results Found"}</h3>
            <p>
              {history.length === 0
                ? "Completed security scans will appear here automatically."
                : "Try searching with another keyword."}
            </p>
          </div>
        ) : (
          <div className="history-table-wrapper">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Module</th>
                  <th>Category</th>
                  <th>Result</th>
                  <th>Risk Level</th>
                  <th>Risk Score</th>
                  <th>Date & Time</th>
                </tr>
              </thead>

              <tbody>
                {filteredHistory.map((scan) => (
                  <tr key={scan.id}>
                    <td>{scan.module}</td>
                    <td>{scan.category || "—"}</td>
                    <td>{scan.result || "—"}</td>
                    <td>
                      <span className={`history-risk ${getRiskClass(scan.riskLevel)}`}>
                        {scan.riskLevel || "Unknown"}
                      </span>
                    </td>
                    <td>
                      {Number.isFinite(scan.riskScore)
                        ? `${scan.riskScore}/100`
                        : "—"}
                    </td>
                    <td>
                      {new Date(scan.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default ScanHistory;
