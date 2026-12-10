
const STORAGE_KEY = "scamsentry_scan_history";

export function saveScanHistory(scan) {
  try {
    const existing = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    const newScan = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: new Date().toISOString(),
      ...scan
    };

    const updated = [newScan, ...existing].slice(0, 500);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

    return newScan;
  } catch (error) {
    console.error("Unable to save scan history:", error);
    return null;
  }
}

export function getScanHistory() {
  try {
    return JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );
  } catch {
    return [];
  }
}

export function clearScanHistory() {
  localStorage.removeItem(STORAGE_KEY);
}
