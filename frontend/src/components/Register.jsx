
import { useState } from "react";
import "./Register.css";

const API_URL = "http://127.0.0.1:8001";

function getErrorMessage(detail, fallback) {
  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item) => item.msg || JSON.stringify(item))
      .join(", ");
  }

  return fallback;
}

export default function Register({ onLogin, onComplete }) {
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: ""
  });

  const [countryCode, setCountryCode] = useState("+91");
  const [emailOtp, setEmailOtp] = useState("");
  const [stage, setStage] = useState("register");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const register = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const fullPhone = `${countryCode}${form.phone}`;

      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          phone: fullPhone
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data.detail, "Registration failed.")
        );
      }

      setForm((previous) => ({
        ...previous,
        phone: fullPhone
      }));

      setStage("email");
      setMessage("A verification code has been sent to your email.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const verifyEmail = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/auth/verify-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email,
          otp: emailOtp
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data.detail, "Email verification failed.")
        );
      }

      if (!data.access_token || !data.user) {
        throw new Error(
          "Account created, but login session was not returned. Please log in."
        );
      }

      setMessage("Email verified. Your account has been created!");

      if (onComplete) {
        onComplete(data);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  
return (
  <div className="register-page">
    <div className="register-shell">

      <section className="register-brand-panel">
        <div className="register-brand">
          <div className="register-brand-icon">✦</div>
          <div>
            <h1>ScamSentry <span>AI</span></h1>
            <p>INTELLIGENT FRAUD PROTECTION</p>
          </div>
        </div>

        <div className="register-brand-content">
          <span className="register-status">
            <span className="register-status-dot"></span>
            JOIN THE SECURITY NETWORK
          </span>

          <h2>
            Your Security.
            <span> Your Control.</span>
          </h2>

          <p>
            Create your ScamSentry AI account and access intelligent
            tools designed to help identify suspicious digital activity.
          </p>

          <div className="register-benefits">
            <div className="register-benefit">
              <span>01</span>
              <div>
                <strong>Personal Security Dashboard</strong>
                <small>Keep your security scans organized</small>
              </div>
            </div>

            <div className="register-benefit">
              <span>02</span>
              <div>
                <strong>Multiple Scam Detection Tools</strong>
                <small>Analyze messages, URLs and transactions</small>
              </div>
            </div>

            <div className="register-benefit">
              <span>03</span>
              <div>
                <strong>Secure Account Access</strong>
                <small>Email verification for account activation</small>
              </div>
            </div>
          </div>
        </div>

        <div className="register-brand-footer">
          SCAMSENTRY AI <span>•</span> SECURITY INTELLIGENCE
        </div>
      </section>

      <section className="register-form-panel">
        <div className="register-card">

          <div className="register-heading">
            <span className="register-eyebrow">
              {stage === "register" ? "GET STARTED" : "ACCOUNT VERIFICATION"}
            </span>

            <h2>
              {stage === "register" ? "Create Account" : "Verify Your Email"}
            </h2>

            <p>
              {stage === "register"
                ? "Enter your details to create your secure account."
                : "One final step to activate your account."}
            </p>
          </div>

          {stage === "register" && (
            <form onSubmit={register}>
              <label>Full Name</label>
              <input
                name="full_name"
                value={form.full_name}
                onChange={handleChange}
                placeholder="Enter your full name"
                autoComplete="name"
                required
              />

              <label>Email Address</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="name@example.com"
                autoComplete="email"
                required
              />

              <label>Mobile Number</label>

              <div className="phone-input-group">
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                >
                  <option value="+91">India (+91)</option>
                  <option value="+1">USA / Canada (+1)</option>
                  <option value="+44">United Kingdom (+44)</option>
                  <option value="+971">UAE (+971)</option>
                  <option value="+61">Australia (+61)</option>
                  <option value="+65">Singapore (+65)</option>
                  <option value="+81">Japan (+81)</option>
                  <option value="+49">Germany (+49)</option>
                  <option value="+33">France (+33)</option>
                </select>

                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      phone: e.target.value.replace(/\D/g, "")
                    })
                  }
                  placeholder="Mobile number"
                  autoComplete="tel-national"
                  required
                />
              </div>

              <label>Password</label>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Create a password"
                minLength={8}
                autoComplete="new-password"
                required
              />

              <button type="submit" disabled={loading}>
                {loading ? "Creating account..." : "Create Secure Account"}
                {!loading && <span>→</span>}
              </button>
            </form>
          )}

          {stage === "email" && (
            <form className="email-verification-form" onSubmit={verifyEmail}>
              <div className="verification-icon">
                <span>✉</span>
              </div>

              <h3>Verify Your Email</h3>

              <p className="verification-description">
                We've sent a six-digit security code to your registered email address.
              </p>

              <div className="verification-email-box">
                <span>VERIFYING ACCOUNT</span>
                <strong>{form.email}</strong>
              </div>

              <label className="otp-label">EMAIL VERIFICATION CODE</label>

              <input
                className="verification-otp-input"
                type="text"
                inputMode="numeric"
                value={emailOtp}
                onChange={(e) =>
                  setEmailOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="000000"
                maxLength={6}
                autoComplete="one-time-code"
                required
              />

              <p className="otp-hint">
                Enter the six-digit code from your email.
              </p>

              <button
                type="submit"
                disabled={loading || emailOtp.length !== 6}
              >
                {loading ? "Verifying..." : "Verify & Activate Account"}
              </button>
            </form>
          )}

          {message && <p className="register-message">{message}</p>}
          {error && <p className="register-error">{error}</p>}

          <div className="register-footer">
            Already have an account?{" "}
            <button type="button" onClick={onLogin}>
              Sign In
            </button>
          </div>

        </div>
      </section>

    </div>
  </div>
);

}


