
import { useEffect, useState } from "react";
import API_URL from "../utils/api";

import {
  UserRound,
  Mail,
  Smartphone,
  ShieldCheck,
  ScanLine,
  Activity,
  Pencil,
  Save,
  X,
  LoaderCircle
} from "lucide-react";

import "./MyProfile.css";

export default function MyProfile({
  user,
  scanHistory = [],
  onUserUpdated
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    setFullName(user?.full_name || "");
    setPhone(user?.phone || "");
  }, [user]);

  const initials = (user?.full_name || "User")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const emailVerified =
    user?.email_verified === true || user?.email_verified === 1;

  const phoneVerified =
    user?.phone_verified === true || user?.phone_verified === 1;

  const handleCancel = () => {
    setFullName(user?.full_name || "");
    setPhone(user?.phone || "");
    setError("");
    setSuccess("");
    setIsEditing(false);
  };

  const handleSave = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();

    if (cleanName.length < 2) {
      setError("Full name must contain at least 2 characters.");
      return;
    }

    if (!/^\+[1-9]\d{7,14}$/.test(cleanPhone.replace(/[ -]/g, ""))) {
      setError("Enter a valid phone number with country code, e.g. +919876543210.");
      return;
    }

    setSaving(true);

    try {
      const token = localStorage.getItem("scamsentry_token");

      const response = await fetch(`${API_URL}/auth/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          full_name: cleanName,
          phone: cleanPhone
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Unable to update your profile."
        );
      }

      onUserUpdated?.(data.user);

      setSuccess("Your profile has been updated successfully.");
      setIsEditing(false);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="my-profile-page">
      <div className="my-profile-heading">
        <span className="my-profile-eyebrow">ACCOUNT MANAGEMENT</span>
        <h1>My Profile</h1>
        <p>View and manage your personal information and account activity.</p>
      </div>

      <section className="profile-overview-card">
        <div className="profile-avatar-large">{initials}</div>

        <div className="profile-overview-info">
          <h2>{user?.full_name || "Account User"}</h2>
          <p>{user?.email || "Email unavailable"}</p>
          <span className="profile-account-label">
            <ShieldCheck size={15} />
            ScamSentry AI Account
          </span>
        </div>

        <button
          type="button"
          className="profile-edit-button"
          onClick={() => {
            setError("");
            setSuccess("");
            setIsEditing(true);
          }}
          disabled={isEditing}
        >
          <Pencil size={16} />
          Edit Profile
        </button>
      </section>

      {error && <div className="profile-message profile-error">{error}</div>}
      {success && <div className="profile-message profile-success">{success}</div>}

      <section className="profile-details-card">
        <div className="profile-section-heading">
          <UserRound size={20} />
          <div>
            <h2>Personal Information</h2>
            <p>Your registered account details</p>
          </div>
        </div>

        {isEditing ? (
          <form className="profile-edit-form" onSubmit={handleSave}>
            <label>
              Full Name
              <input
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                minLength={2}
                maxLength={80}
                required
              />
            </label>

            <label>
              Email Address
              <input
                type="email"
                value={user?.email || ""}
                disabled
              />
              <small>Email address cannot be changed here.</small>
            </label>

            <label>
              Mobile Number
              <input
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+919876543210"
                minLength={8}
                maxLength={16}
                required
              />
              <small>Include your country code, for example +91.</small>
            </label>

            <div className="profile-edit-actions">
              <button type="submit" disabled={saving}>
                {saving ? (
                  <LoaderCircle size={16} className="profile-spinner" />
                ) : (
                  <Save size={16} />
                )}
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                className="profile-cancel-button"
                onClick={handleCancel}
                disabled={saving}
              >
                <X size={16} />
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="profile-detail-grid">
            <div className="profile-detail-item">
              <span><UserRound size={16} /> Full Name</span>
              <strong>{user?.full_name || "Not available"}</strong>
            </div>

            <div className="profile-detail-item">
              <span><Mail size={16} /> Email Address</span>
              <strong>{user?.email || "Not available"}</strong>
            </div>

            <div className="profile-detail-item">
              <span><Smartphone size={16} /> Mobile Number</span>
              <strong>{user?.phone || "Not provided"}</strong>
            </div>
          </div>
        )}
      </section>

      <section className="profile-details-card">
        <div className="profile-section-heading">
          <ShieldCheck size={20} />
          <div>
            <h2>Verification Status</h2>
            <p>Current account verification details</p>
          </div>
        </div>

        <div className="profile-verification-list">
          <div>
            <span>Email Verification</span>
            <strong className={emailVerified ? "verified" : "unverified"}>
              {emailVerified ? "Verified" : "Not verified"}
            </strong>
          </div>

          <div>
            <span>Mobile Verification</span>
            <strong className={phoneVerified ? "verified" : "unverified"}>
              {phoneVerified ? "Verified" : "Not verified"}
            </strong>
          </div>
        </div>
      </section>

      <section className="profile-stat-grid">
        <div className="profile-stat-card">
          <ScanLine size={21} />
          <strong>{scanHistory.length}</strong>
          <span>Total Scans</span>
        </div>

        <div className="profile-stat-card">
          <Activity size={21} />
          <strong>
            {scanHistory.filter((scan) =>
              ["HIGH", "HIGH RISK", "FRAUD", "MALICIOUS"].includes(
                String(scan.riskLevel || "").toUpperCase()
              )
            ).length}
          </strong>
          <span>High-Risk Results</span>
        </div>
      </section>
    </div>
  );
}


