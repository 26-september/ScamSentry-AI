import UpiChecker from "./components/UpiChecker";
import MessageAnalyzer from "./components/MessageAnalyzer";
import TransactionAnalyzer from "./components/TransactionAnalyzer";
import TransactionSimulator from "./components/TransactionSimulator";
import URLChecker from "./components/URLChecker";
import ScanHistory from "./components/ScanHistory";

import { useState } from "react";
import {
  ShieldCheck, LayoutDashboard, ScanQrCode, AtSign,
  MessageSquareWarning, Activity, Globe, History,
  Settings, Bell, Search, ShieldAlert, ArrowUpRight,
  LockKeyhole, Zap, Menu, X, ChevronRight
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
            <button className="icon-button" aria-label="Search">
              <Search size={19}/>
            </button>
            <button className="icon-button notification" aria-label="Notifications">
              <Bell size={19}/>
              <i/>
            </button>
            <div className="profile">
              <div className="avatar">SA</div>
              <div>
                <strong>Security Admin</strong>
                <small>Administrator</small>
              </div>
            </div>
          </div>
        </header>

        <div className="content">

         {activePage === "Dashboard" ? (
            <>
              <section className="welcome">
                <div>
                  <div className="eyebrow">
                    <span/> AI SECURITY INTELLIGENCE
                  </div>
                  <h1>Security <span>Dashboard</span></h1>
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
                  <h2>0</h2>
                  <small>Scans performed</small>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Threats Detected</span>
                    <div className="stat-icon red"><ShieldAlert/></div>
                  </div>
                  <h2>0</h2>
                  <small>Suspicious activities flagged</small>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Safe Activities</span>
                    <div className="stat-icon green"><ShieldCheck/></div>
                  </div>
                  <h2>0</h2>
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
                        <strong>0</strong>
                        <small>Total scans</small>
                      </div>
                    </div>

                    <div className="legend">
                      <div><i className="low"/> Low Risk <strong>0</strong></div>
                      <div><i className="medium"/> Medium Risk <strong>0</strong></div>
                      <div><i className="high"/> High Risk <strong>0</strong></div>
                    </div>
                  </div>
                </div>

                <div className="panel activity-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>System Status</h3>
                      <p>Application readiness</p>
                    </div>
                    <LockKeyhole size={20} color="#38bdf8"/>
                  </div>

                  <div className="status-row">
                    <span>Frontend</span>
                    <strong className="online">Online</strong>
                  </div>
                  <div className="status-row">
                    <span>AI Detection</span>
                    <strong className="pending">Setup pending</strong>
                  </div>
                  <div className="status-row">
                    <span>Database</span>
                    <strong className="pending">Setup pending</strong>
                  </div>
                  <div className="status-row">
                    <span>Risk Engine</span>
                    <strong className="pending">Setup pending</strong>
                  </div>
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
          ) : activePage === "QR Scanner" ? (
  <QRScanner />
 ) : activePage === "UPI Checker" ? (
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
