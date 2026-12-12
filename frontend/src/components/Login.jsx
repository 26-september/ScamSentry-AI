
import { useState } from "react";
import "./Login.css";

const API_URL = "http://127.0.0.1:8001";

export default function Login({ onLogin, onRegister }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Login failed.");
      }

      if (!data.access_token) {
        throw new Error("Login response did not contain an access token.");
      }

      localStorage.setItem("scamsentry_token", data.access_token);

      if (onLogin) {
        onLogin(data);
      }
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  
  return (
    <div className="login-page">
      <div className="login-shell">

        <section className="login-brand-panel">
          <div className="login-brand">
            <div className="login-brand-icon">
              <span>✦</span>
            </div>
            <div>
              <h1>ScamSentry <span>AI</span></h1>
              <p>INTELLIGENT FRAUD PROTECTION</p>
            </div>
          </div>

          <div className="login-brand-content">
            <div className="login-status">
              <span className="login-status-dot"></span>
              YOUR DIGITAL SAFETY STARTS HERE
            </div>

            <h2>
              Stay Ahead of
              <span> Digital Threats.</span>
            </h2>

            <p>
              Detect suspicious messages, analyze transactions
              and identify potential scams with ScamSentry AI.
            </p>

            <div className="login-features">
              <div className="login-feature">
                <span>01</span>
                <div>
                  <strong>Smart Scam Detection</strong>
                  <small>AI-powered security analysis</small>
                </div>
              </div>

              <div className="login-feature">
                <span>02</span>
                <div>
                  <strong>Transaction Protection</strong>
                  <small>Identify suspicious activity</small>
                </div>
              </div>

              <div className="login-feature">
                <span>03</span>
                <div>
                  <strong>Unified Security Dashboard</strong>
                  <small>Monitor your security scans</small>
                </div>
              </div>
            </div>
          </div>

          <div className="login-brand-footer">
            SCAMSENTRY AI <span>•</span> SECURITY INTELLIGENCE
          </div>
        </section>

        <section className="login-form-panel">
          <div className="login-card">
            <div className="login-card-heading">
              <span className="login-eyebrow">SECURE ACCESS</span>
              <h2>Welcome Back</h2>
              <p>Sign in to continue to your security dashboard.</p>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                autoComplete="email"
                required
              />

              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />

              {error && <p className="login-error">{error}</p>}

              <button type="submit" disabled={loading}>
                {loading ? "Signing in..." : "Sign In to ScamSentry"}
                {!loading && <span>→</span>}
              </button>
            </form>

            <div className="login-security-note">
              <span>◈</span>
              Your account access is protected.
            </div>

            <div className="login-footer">
              Don't have an account?{" "}
              <button type="button" onClick={onRegister}>
                Create Account
              </button>
            </div>
          </div>
        </section>

      </div>
    </div>
  );

}


