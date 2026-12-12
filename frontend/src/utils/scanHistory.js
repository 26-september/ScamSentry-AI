import API_URL from "./api";

const HISTORY_URL = `${API_URL}/auth/scan-history`;

function getHeaders() {
  const token = localStorage.getItem("scamsentry_token");

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export async function saveScanHistory(scan) {
  const token = localStorage.getItem("scamsentry_token");
  if (!token) return null;

  try {
    const response = await fetch(HISTORY_URL, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(scan),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.detail || "Unable to save scan history.");
    }

    const data = await response.json();
    return data.scan;
  } catch (error) {
    console.error("Unable to save scan history:", error);
    return null;
  }
}

export async function getScanHistory() {
  const token = localStorage.getItem("scamsentry_token");
  if (!token) return [];

  try {
    const response = await fetch(HISTORY_URL, {
      headers: getHeaders(),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.detail || "Unable to load scan history.");
    }

    const data = await response.json();
    return data.history || [];
  } catch (error) {
    console.error("Unable to load scan history:", error);
    return [];
  }
}

export async function clearScanHistory() {
  const token = localStorage.getItem("scamsentry_token");
  if (!token) return false;

  try {
    const response = await fetch(HISTORY_URL, {
      method: "DELETE",
      headers: getHeaders(),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.detail || "Unable to clear scan history.");
    }

    return true;
  } catch (error) {
    console.error("Unable to clear scan history:", error);
    return false;
  }
}

