import UpiChecker from "./components/UpiChecker";
import MessageAnalyzer from "./components/MessageAnalyzer";
import TransactionAnalyzer from "./components/TransactionAnalyzer";
import TransactionSimulator from "./components/TransactionSimulator";
import URLChecker from "./components/URLChecker";
import ScanHistory from "./components/ScanHistory";
import Login from "./components/Login";
import Register from "./components/Register";
import SettingsPage from "./components/Settings";
import MyProfile from "./components/MyProfile";
import { getScanHistory } from "./utils/scanHistory";
import API_URL from "./utils/api";

import { useEffect, useState } from "react";
import {
  ShieldCheck, LayoutDashboard, ScanQrCode, AtSign,
  MessageSquareWarning, Activity, Globe, History,
  Settings, Bell, Search, ShieldAlert, ArrowUpRight,
  LockKeyhole, Zap, Menu, X, ChevronRight,
UserCircle, LogOut, ChevronDown, Mail
} from "lucide-react";
import QRScanner from "./QRScanner";
import "./App.css";

const modules = [
  { name: "QR Code Scanner", icon: ScanQrCode, desc: "Scan and inspect payment QR codes", color: "blue" },
  { name: "UPI ID Checker", icon: AtSign, desc: "Analyze suspicious UPI addresses", color: "purple" },
  { name: "Message Analyzer", icon: MessageSquareWarning, desc: "Detect phishing and scam messages", color: "orange" },
  { name: "Transaction Analyzer", icon: Activity, desc: "Identify unusual payment patterns", color: "green" },
  { name: "URL Checker", icon: Globe, desc: "Inspect suspicious payment links", color: "pink" },
  { name: "Transaction Simulator", icon: Zap, desc: "Test payment risk before confirmation", color: "yellow" }
];

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [authPage, setAuthPage] = useState("login");

const [isAuthenticated, setIsAuthenticated] = useState(
  Boolean(localStorage.getItem("scamsentry_token"))
);

const [authUser, setAuthUser] = useState(null);
const [scanHistory, setScanHistory] = useState([]);

const [searchOpen, setSearchOpen] = useState(false);
const [searchQuery, setSearchQuery] = useState("");
const [notificationsOpen, setNotificationsOpen] = useState(false);
const [profileOpen, setProfileOpen] = useState(false);
const [theme, setTheme] = useState(
  localStorage.getItem("scamsentry_theme") || "dark"
);


const totalScans = scanHistory.length;

const getRiskCategory = (scan) => {
  const level = String(scan.riskLevel || "").toLowerCase();
  const result = String(scan.result || scan.prediction || "").toLowerCase();

  if (
    level.includes("high") ||
    level.includes("fraud") ||
    level.includes("malicious") ||
    level.includes("spam") ||
    level.includes("danger")
  ) return "high";

  if (
    level.includes("medium") ||
    level.includes("review") ||
    level.includes("suspicious") ||
    level.includes("mismatch")
  ) return "medium";

  if (
    level === "low" ||
    level.includes("safe") ||
    level.includes("trusted match") ||
    level.includes("benign")
  ) return "low";

  if (
    result.includes("fraud") ||
    result.includes("malicious") ||
    result.includes("spam")
  ) return "high";

  if (
    result.includes("suspicious") ||
    result.includes("review") ||
    result.includes("mismatch")
  ) return "medium";

  if (
  result === "ham" ||
  result === "benign" ||
  result === "not suspicious"
) return "low";

  return "unknown";
};

const highRiskCount = scanHistory.filter(
  (scan) => getRiskCategory(scan) === "high"
).length;

const mediumRiskCount = scanHistory.filter(
  (scan) => getRiskCategory(scan) === "medium"
).length;

const lowRiskCount = scanHistory.filter(
  (scan) => getRiskCategory(scan) === "low"
).length;

const threatsDetected = highRiskCount + mediumRiskCount;

useEffect(() => {
  if (!isAuthenticated) {
    setScanHistory([]);
    return;
  }

  let active = true;

  getScanHistory().then((records) => {
    if (active) {
      setScanHistory(records);
    }
  });

  return () => {
    active = false;
  };
}, [activePage, isAuthenticated]);
useEffect(() => {
  const token = localStorage.getItem("scamsentry_token");

  if (!token) return;

  fetch(`${API_URL}/auth/me`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
    .then(async (response) => {
      if (response.status === 401) {
        localStorage.removeItem("scamsentry_token");
        setAuthUser(null);
        setIsAuthenticated(false);
        return null;
      }

      if (!response.ok) {
        throw new Error("Unable to load account information");
      }

      return response.json();
    })
    .then((data) => {
      if (data?.user) {
        setAuthUser(data.user);
      }
    })
    .catch((error) => {
      console.error("Account loading error:", error);
    });
}, []);

  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "QR Scanner", icon: ScanQrCode },
    { name: "UPI Checker", icon: AtSign },
    { name: "Message Analyzer", icon: MessageSquareWarning },
    { name: "Transaction Analyzer", icon: Activity },
    { name: "URL Checker", icon: Globe },
    { name: "Transaction Simulator", icon: Zap }
  ];

  const currentModule = modules.find(
    (module) => module.name === activePage ||
    module.name.replace(" ", "") === activePage.replace(" ", "")
  );

  function openModule(name) {
    setActivePage(name);
    setMobileMenu(false);
  }
  function handleAuthSuccess(data) {
  if (data?.access_token) {
    localStorage.setItem("scamsentry_token", data.access_token);
  }

  setAuthUser(data?.user || null);
  setIsAuthenticated(true);
  setActivePage("Dashboard");
}

function handleRegisterLogin() {
  setAuthPage("login");
}

function handleLogout() {
  localStorage.removeItem("scamsentry_token");
  setAuthUser(null);
  setScanHistory([]);
  setIsAuthenticated(false);
  setAuthPage("login");
}

if (!isAuthenticated) {
  if (authPage === "register") {
    return (
  <Register
    onLogin={handleRegisterLogin}
    onComplete={handleAuthSuccess}
  />
);
  }

  return (
    <Login
      onLogin={handleAuthSuccess}
      onRegister={() => setAuthPage("register")}
    />
  );
}

  return (
    <div className="app">

      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <ShieldCheck size={27} />
          </div>
          <div>
            <h2>ScamSentry<span>AI</span></h2>
            <small>PAYMENT SECURITY</small>
          </div>
          <button className="close-menu" onClick={() => setMobileMenu(false)}>
            <X size={20}/>
          </button>
        </div>

        <div className="nav-label">MAIN MENU</div>

        <nav>
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.name}
                onClick={() => openModule(item.name)}
                className={`nav-item ${activePage === item.name ? "active" : ""}`}
              >
                <Icon size={19}/>
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="nav-label history-label">MANAGEMENT</div>

        <button className="nav-item" onClick={() => openModule("Scan History")}>
          <History size={19}/> <span>Scan History</span>
        </button>

          <button
  className={`nav-item ${activePage === "My Profile" ? "active" : ""}`}
  onClick={() => openModule("My Profile")}
>
  <UserCircle size={19}/>
  <span>My Profile</span>
</button>
        <button className="nav-item" onClick={() => openModule("Settings")}>
          <Settings size={19}/> <span>Settings</span>
        </button>

        <div className="sidebar-bottom">
          <div className="security-card">
            <ShieldCheck size={24}/>
            <h4>Security Center</h4>
            <p>Your security assistant is ready.</p>
            <span><i/> Application running</span>
          </div>
          <div className="version">SCAMSENTRY AI · VERSION 1.0</div>
        </div>
      </aside>

      {mobileMenu && (
        <div className="mobile-overlay" onClick={() => setMobileMenu(false)}/>
      )}

      <main className="main">

        <header className="topbar">
          <div className="breadcrumb">
            <button className="menu-toggle" onClick={() => setMobileMenu(true)}>
              <Menu size={21}/>
            </button>
            <span>Workspace</span>
            <ChevronRight size={14}/>
            <strong>{activePage}</strong>
          </div>

          <div className="top-actions">
  <button
    className="icon-button"
    aria-label="Search"
    onClick={() => {
      setSearchOpen(!searchOpen);
      setNotificationsOpen(false);
      setSearchQuery("");
    }}
  >
    <Search size={19}/>
  </button>

  <button
    className="icon-button notification"
    aria-label="Notifications"
    onClick={() => {
      setNotificationsOpen(!notificationsOpen);
      setSearchOpen(false);
    }}
  >
    <Bell size={19}/>
    {scanHistory.length > 0 && <i/>}
  </button>
           
<div className="profile-wrapper">
  <button
    type="button"
    className="profile-trigger"
    onClick={() => {
      setProfileOpen(!profileOpen);
      setSearchOpen(false);
      setNotificationsOpen(false);
    }}
  >
    <div className="avatar">
      {(authUser?.full_name || "User")
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()}
    </div>

    <div className="profile-info">
      <strong>{authUser?.full_name || "User"}</strong>
      <small>Account</small>
    </div>

    <ChevronDown size={16} />
  </button>

  {profileOpen && (
    <div className="profile-dropdown">
      <div className="profile-dropdown-header">
        <div className="avatar large">
          {(authUser?.full_name || "User")
            .split(" ")
            .map((part) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase()}
        </div>
        <div>
          <strong>{authUser?.full_name || "User"}</strong>
          <small>{authUser?.email || "Email unavailable"}</small>
        </div>
      </div>

      <div className="profile-verification">
        <ShieldCheck size={16} />
        <span>
          Email: {authUser?.email_verified ? "Verified" : "Not verified"}
        </span>
      </div>

      <button
        type="button"
        className="profile-menu-item"
        onClick={() => {
          openModule("Settings");
          setProfileOpen(false);
        }}
      >
        <Settings size={17} />
        <span>Account Settings</span>
      </button>

      <button
        type="button"
        className="profile-menu-item logout-menu-item"
        onClick={() => {
          setProfileOpen(false);
          handleLogout();
        }}
      >
        <LogOut size={17} />
        <span>Logout</span>
      </button>
    </div>
  )}
</div>

            </div>

          {searchOpen && (
            <div className="search-panel">
              <input
                type="text"
                placeholder="Search dashboard modules..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
              />

              <div className="search-results">
                {navigation
                  .filter((item) =>
                    item.name.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((item) => (
                    <button
                      key={item.name}
                      onClick={() => {
                        openModule(item.name);
                        setSearchOpen(false);
                        setSearchQuery("");
                      }}
                    >
                      <item.icon size={17}/>
                      <span>{item.name}</span>
                    </button>
                  ))}

                {navigation.filter((item) =>
                  item.name.toLowerCase().includes(searchQuery.toLowerCase())
                ).length === 0 && (
                  <p>No matching modules found.</p>
                )}
              </div>
            </div>
          )}

          {notificationsOpen && (
            <div className="notification-panel">
              <h3>Notifications</h3>
              <p className="notification-subtitle">Your recent security activity</p>

              {scanHistory.length === 0 ? (
                <p className="no-notifications">
                  No notifications yet. Your scan alerts will appear here.
                </p>
              ) : (
                scanHistory.slice(0, 5).map((scan) => (
                  <div className="notification-item" key={scan.id}>
                    <strong>{scan.module || "Security Scan"}</strong>
                    <span>
                      {scan.result || "Analysis completed"} —{" "}
                      {scan.riskLevel || "UNKNOWN"}
                    </span>
                    <small>
                      {new Date(scan.timestamp).toLocaleString()}
                    </small>
                  </div>
                ))
              )}
            </div>
          )}
        </header>

        <div className="content">

         {activePage === "Dashboard" ? (
            <>
              <section className="welcome">
                <div>
                  <div className="eyebrow">
                    <span/> AI SECURITY INTELLIGENCE
                  </div>
                  <h1>
  Welcome back,{" "}
  <span>
    {authUser?.full_name?.split(" ")[0] || "User"}
  </span>
</h1>
                  <p>Monitor, analyze and prevent suspicious UPI payment activities.</p>
                </div>
                <div className="system-status">
                  <span/> Frontend operational
                </div>
              </section>

              <section className="stats">
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Total Scans</span>
                    <div className="stat-icon blue"><ScanQrCode/></div>
                  </div>
                  <h2>{totalScans}</h2>
                  <small>Scans performed</small>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Threats Detected</span>
                    <div className="stat-icon red"><ShieldAlert/></div>
                  </div>
                  <h2>{threatsDetected}</h2>
                  <small>Suspicious activities flagged</small>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Safe Activities</span>
                    <div className="stat-icon green"><ShieldCheck/></div>
                  </div>
                  <h2>{lowRiskCount}</h2>
                  <small>Low-risk results</small>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Detection Modules</span>
                    <div className="stat-icon purple"><Activity/></div>
                  </div>
                  <h2>6</h2>
                  <small>Available security tools</small>
                </div>
              </section>

              <section className="dashboard-grid">

                <div className="panel risk-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Risk Overview</h3>
                      <p>Distribution of detected risk levels</p>
                    </div>
                    <span className="live-tag">● LIVE OVERVIEW</span>
                  </div>

                  <div className="risk-content">
                    <div className="donut">
  <div>
    <strong>{totalScans}</strong>
    <small>Total scans</small>
  </div>
</div>

<div className="legend">
  <div>
    <i className="low"/> Low Risk
    <strong>{lowRiskCount}</strong>
  </div>

  <div>
    <i className="medium"/> Medium Risk
    <strong>{mediumRiskCount}</strong>
  </div>

  <div>
    <i className="high"/> High Risk
    <strong>{highRiskCount}</strong>
  </div>
</div>
                  </div>
                </div>

                
<div className="panel activity-panel">
  <div className="panel-heading">
    <div>
      <h3>Recent Activity</h3>
      <p>Your latest security scans</p>
    </div>
    <History size={20} color="#38bdf8" />
  </div>

  {scanHistory.length === 0 ? (
    <div className="empty-activity">
      <History size={30} />
      <p>No scans recorded yet</p>
      <small>Your recent scans will appear here.</small>
    </div>
  ) : (
    <div className="recent-activity-list">
      {scanHistory.slice(0, 5).map((scan) => (
        <div className="status-row" key={scan.id}>
          <div>
            <strong>{scan.module || "Security Scan"}</strong>
            <small>
              {scan.result || "Analysis completed"}
            </small>
          </div>
          <strong className={getRiskCategory(scan)}>
            {scan.riskLevel || "UNKNOWN"}
          </strong>
        </div>
      ))}
    </div>
  )}
</div>

              </section>

              <section className="modules-section">
                <div className="section-heading">
                  <div>
                    <h3>Detection Modules</h3>
                    <p>Choose a tool to analyze potential threats</p>
                  </div>
                  <span>06 MODULES</span>
                </div>

                <div className="module-grid">
                  {modules.map((module) => {
                    const Icon = module.icon;
                    return (
                      <button
                        className="module-card"
                        key={module.name}
                        onClick={() => openModule(module.name)}
                      >
                        <div className={`module-icon ${module.color}`}>
                          <Icon size={23}/>
                        </div>
                        <div className="module-info">
                          <h4>{module.name}</h4>
                          <p>{module.desc}</p>
                        </div>
                        <ArrowUpRight className="module-arrow" size={18}/>
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          ) : activePage === "QR Scanner"||
    activePage === "QR Code Scanner" ? (
  <QRScanner />
 ) : activePage === "UPI Checker" ||
    activePage === "UPI ID Checker"? (
  <UpiChecker />
) : activePage === "Message Analyzer" ? (
  <MessageAnalyzer />
)  : activePage === "Transaction Analyzer" ? (
  <TransactionAnalyzer />
) : activePage === "URL Checker" ? (
  <URLChecker />
) : activePage === "Transaction Simulator" ? (
  <TransactionSimulator />
) : activePage === "Scan History" ? (
  <ScanHistory />
) : activePage === "My Profile" ? (
  <MyProfile
  user={authUser}
  scanHistory={scanHistory}
  onUserUpdated={setAuthUser}
/>
) : activePage === "Settings" ? (
  <SettingsPage
    user={authUser}
    onLogout={handleLogout}
  />
) : (
            <section className="tool-page">
              <div className="eyebrow"><span/> SCAMSENTRY AI SECURITY TOOL</div>
              <h1>{activePage}</h1>
              <p>
                {currentModule?.desc ||
                  "Manage your ScamSentry AI application."}
              </p>

              {currentModule ? (
                <div className="tool-placeholder">
                  <div className={`module-icon ${currentModule.color}`}>
                    <currentModule.icon size={32}/>
                  </div>
                  <h2>{currentModule.name}</h2>
                  <p>This module is ready for implementation.</p>
                  <span>AI integration pending</span>
                </div>
              ) : (
                <div className="tool-placeholder">
                  <History size={32}/>
                  <h2>{activePage}</h2>
                  <p>This section will be developed in the next phase.</p>
                </div>
              )}
            </section>
          )}

          <footer>
            © 2026 ScamSentry AI · Intelligent UPI Fraud Prevention
          </footer>
        </div>
      </main>
      
    </div>
  );
}

export default App;


