
import { useState } from "react";
import {
  UserRound,
  ShieldCheck,
  Bell,
  Palette,
  Info,
  LockKeyhole,
  Mail,
  Smartphone,
  LogOut,
  ChevronRight
} from "lucide-react";
import "./Settings.css";

export default function Settings({ user, onLogout }) {
  const [securityAlerts, setSecurityAlerts] = useState(true);
  const [scanNotifications, setScanNotifications] = useState(true);

  return (
    <div className="settings-page">
      <div className="settings-heading">
        <div>
          <span className="settings-eyebrow">PREFERENCES & ACCOUNT</span>
          <h1>Settings</h1>
          <p>Manage your account and application preferences.</p>
        </div>
      </div>

      <section className="settings-section">
        <div className="settings-section-title">
          <UserRound />
          <div>
            <h2>Account Settings</h2>
            <p>Your registered account information</p>
          </div>
        </div>

        <div className="settings-info-list">
          <div className="settings-info-row">
            <span>Full Name</span>
            <strong>{user?.full_name || "Account user"}</strong>
          </div>

          <div className="settings-info-row">
            <span>Email Address</span>
            <strong>{user?.email || "Not loaded"}</strong>
          </div>

          <div className="settings-info-row">
            <span>Mobile Number</span>
            <strong>{user?.phone || "Not available"}</strong>
          </div>
        </div>
      </section>

      <section className="settings-section">
        <div className="settings-section-title">
          <ShieldCheck />
          <div>
            <h2>Security</h2>
            <p>Your account protection status</p>
          </div>
        </div>

        <div className="settings-option">
          <div className="settings-option-icon">
            <Mail />
          </div>
          <div className="settings-option-content">
            <strong>Email Verification</strong>
            <span>Your email verification is complete.</span>
          </div>
          <span className="settings-status">Verified</span>
        </div>

        <div className="settings-option">
          <div className="settings-option-icon">
            <LockKeyhole />
          </div>
          <div className="settings-option-content">
            <strong>Password</strong>
            <span>Your password is securely hashed.</span>
          </div>
          <span className="settings-status">Protected</span>
        </div>

        <div className="settings-option">
          <div className="settings-option-icon">
            <Smartphone />
          </div>
          <div className="settings-option-content">
            <strong>Mobile Number</strong>
            <span>Mobile number is stored as contact information.</span>
          </div>
          <span className="settings-neutral">Not verified</span>
        </div>
      </section>

      <section className="settings-section">
        <div className="settings-section-title">
          <Bell />
          <div>
            <h2>Notifications</h2>
            <p>Manage notification preferences</p>
          </div>
        </div>

        <div className="settings-toggle-row">
          <div>
            <strong>Security Alerts</strong>
            <span>Receive alerts about suspicious activities.</span>
          </div>
          <input
            type="checkbox"
            checked={securityAlerts}
            onChange={(e) => setSecurityAlerts(e.target.checked)}
          />
        </div>

        <div className="settings-toggle-row">
          <div>
            <strong>Scan Notifications</strong>
            <span>Show preferences for scan-related notifications.</span>
          </div>
          <input
            type="checkbox"
            checked={scanNotifications}
            onChange={(e) => setScanNotifications(e.target.checked)}
          />
        </div>

        <p className="settings-note">
          These are currently local preferences. They do not send emails or
          push notifications.
        </p>
      </section>

      <section className="settings-section">
        <div className="settings-section-title">
          <Palette />
          <div>
            <h2>Appearance</h2>
            <p>Application display preferences</p>
          </div>
        </div>

        <div className="settings-option">
          <div className="settings-option-icon">
            <Palette />
          </div>
          <div className="settings-option-content">
            <strong>Current Theme</strong>
            <span>ScamSentry AI dashboard appearance</span>
          </div>
          <span className="settings-status">Light</span>
        </div>
      </section>

      <section className="settings-section">
        <div className="settings-section-title">
          <Info />
          <div>
            <h2>About ScamSentry AI</h2>
            <p>Application information</p>
          </div>
        </div>

        <div className="settings-info-list">
          <div className="settings-info-row">
            <span>Application</span>
            <strong>ScamSentry AI</strong>
          </div>
          <div className="settings-info-row">
            <span>Version</span>
            <strong>1.0.0</strong>
          </div>
          <div className="settings-info-row">
            <span>Platform</span>
            <strong>UPI Fraud Detection</strong>
          </div>
        </div>
      </section>

      <button
        className="settings-logout"
        type="button"
        onClick={onLogout}
      >
        <LogOut size={18} />
        Logout from ScamSentry AI
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
