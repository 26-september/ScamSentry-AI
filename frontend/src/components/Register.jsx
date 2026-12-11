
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
      <div className="register-card">
        <h1>ScamSentry AI</h1>
        <h2>Create Your Account</h2>

        <p className="register-subtitle">
          Verify your email to activate your account.
        </p>

        {stage === "register" && (
          <form onSubmit={register}>
            <label>Full Name</label>
            <input
              name="full_name"
              value={form.full_name}
              onChange={handleChange}
              placeholder="Enter your full name"
              required
            />

            <label>Email Address</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Enter your email"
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
                placeholder="Enter mobile number"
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
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>
        )}

        {stage === "email" && (
          <form onSubmit={verifyEmail}>
            <h3>Verify Your Email</h3>
            <p>Enter the six-digit code sent to {form.email}.</p>

            <input
              type="text"
              inputMode="numeric"
              value={emailOtp}
              onChange={(e) =>
                setEmailOtp(
                  e.target.value.replace(/\D/g, "").slice(0, 6)
                )
              }
              placeholder="Enter email OTP"
              maxLength={6}
              required
            />

            <button
              type="submit"
              disabled={loading || emailOtp.length !== 6}
            >
              {loading ? "Verifying..." : "Verify Email"}
            </button>
          </form>
        )}

        {message && <p className="register-message">{message}</p>}
        {error && <p className="register-error">{error}</p>}

        <div className="register-footer">
          Already have an account?{" "}
          <button type="button" onClick={onLogin}>
            Login
          </button>
        </div>
      </div>
    </div>
  );
}
