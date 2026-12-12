
import { useState } from "react";
import {
  RecaptchaVerifier,
  signInWithPhoneNumber
} from "firebase/auth";

import { auth } from "../firebase";

const API_URL = "http://127.0.0.1:8001";

export default function PhoneVerification({
  email,
  phone,
  onComplete
}) {
  const [confirmation, setConfirmation] = useState(null);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const sendOTP = async () => {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      if (!window.recaptchaVerifier) {
        window.recaptchaVerifier = new RecaptchaVerifier(
          auth,
          "recaptcha-container",
          { size: "normal" }
        );
      }

      const confirmationResult = await signInWithPhoneNumber(
        auth,
        phone,
        window.recaptchaVerifier
      );

      setConfirmation(confirmationResult);
      setMessage("Phone verification code requested successfully.");

    } catch (err) {
      setError(err.message || "Unable to send verification code.");

      if (window.recaptchaVerifier) {
        window.recaptchaVerifier.clear();
        window.recaptchaVerifier = null;
      }
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter a valid six-digit verification code.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const result = await confirmation.confirm(otp);
      const firebaseToken = await result.user.getIdToken();

      const phoneResponse = await fetch(
        `${API_URL}/auth/verify-phone`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email,
            firebase_id_token: firebaseToken
          })
        }
      );

      const phoneData = await phoneResponse.json();

      if (!phoneResponse.ok) {
        throw new Error(phoneData.detail || "Phone verification failed.");
      }

      const registrationResponse = await fetch(
        `${API_URL}/auth/complete-registration`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email,
            firebase_id_token: firebaseToken
          })
        }
      );

      const registrationData = await registrationResponse.json();

      if (!registrationResponse.ok) {
        throw new Error(
          registrationData.detail || "Account activation failed."
        );
      }

      setMessage("Phone verified and account activated successfully.");

      if (onComplete) {
        onComplete(registrationData);
      }

    } catch (err) {
      setError(err.message || "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="phone-verification">
      <h2>Verify Mobile Number</h2>

      <p>Phone number: {phone}</p>

      {!confirmation && (
        <>
          <div id="recaptcha-container"></div>

          <button onClick={sendOTP} disabled={loading}>
            {loading ? "Please wait..." : "Send Verification Code"}
          </button>
        </>
      )}

      {confirmation && (
        <>
          <input
            type="text"
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            placeholder="Enter 6-digit code"
            maxLength={6}
          />

          <button onClick={verifyOTP} disabled={loading}>
            {loading ? "Verifying..." : "Verify & Complete Registration"}
          </button>
        </>
      )}

      {message && <p>{message}</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}
    </div>
  );
}


