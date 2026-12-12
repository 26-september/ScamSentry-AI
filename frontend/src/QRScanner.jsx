import { saveScanHistory } from "./utils/scanHistory";
import API_URL from "./utils/api";
import { useRef, useState, useEffect } from "react";
import { Html5Qrcode } from "html5-qrcode";
import jsQR from "jsqr";
import {
  Upload, ScanQrCode, ShieldCheck, ShieldAlert,
  AlertTriangle, FileImage, RotateCcw, Copy,
  CheckCircle, Info
} from "lucide-react";

import "./QRScanner.css";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_DIMENSION = 2000;

function makeCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

// Prepare different versions of the uploaded image.
function createImageVariants(image) {
  const scale = Math.min(
    1,
    MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight)
  );

  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));

  const original = makeCanvas(width, height);
  const originalContext = original.getContext("2d", {
    willReadFrequently: true
  });

  originalContext.drawImage(image, 0, 0, width, height);

  const variants = [original];

  // Grayscale and contrast enhancement.
  const enhanced = makeCanvas(width, height);
  const enhancedContext = enhanced.getContext("2d", {
    willReadFrequently: true
  });

  enhancedContext.drawImage(original, 0, 0);

  const pixels = enhancedContext.getImageData(0, 0, width, height);
  const data = pixels.data;

  for (let i = 0; i < data.length; i += 4) {
    const gray =
      0.299 * data[i] +
      0.587 * data[i + 1] +
      0.114 * data[i + 2];

    const contrast = Math.max(
      0,
      Math.min(255, (gray - 128) * 1.5 + 128)
    );

    data[i] = contrast;
    data[i + 1] = contrast;
    data[i + 2] = contrast;
  }

  enhancedContext.putImageData(pixels, 0, 0);
  variants.push(enhanced);

  // Black and white threshold version.
  const threshold = makeCanvas(width, height);
  const thresholdContext = threshold.getContext("2d", {
    willReadFrequently: true
  });

  thresholdContext.drawImage(enhanced, 0, 0);

  const thresholdPixels = thresholdContext.getImageData(
    0, 0, width, height
  );

  for (let i = 0; i < thresholdPixels.data.length; i += 4) {
    const value = thresholdPixels.data[i] > 150 ? 255 : 0;

    thresholdPixels.data[i] = value;
    thresholdPixels.data[i + 1] = value;
    thresholdPixels.data[i + 2] = value;
  }

  thresholdContext.putImageData(thresholdPixels, 0, 0);
  variants.push(threshold);

  // Rotated versions of the original image.
  for (const angle of [90, 180, 270]) {
    const rotated = makeCanvas(
      angle === 90 || angle === 270 ? height : width,
      angle === 90 || angle === 270 ? width : height
    );

    const ctx = rotated.getContext("2d", {
      willReadFrequently: true
    });

    ctx.translate(rotated.width / 2, rotated.height / 2);
    ctx.rotate((angle * Math.PI) / 180);

    ctx.drawImage(
      original,
      -width / 2,
      -height / 2,
      width,
      height
    );

    variants.push(rotated);
  }

  return variants;
}

// Decode multiple versions until a readable QR is found.
function decodeQR(image) {
  const variants = createImageVariants(image);

  for (const canvas of variants) {
    const context = canvas.getContext("2d", {
      willReadFrequently: true
    });

    const imageData = context.getImageData(
      0, 0, canvas.width, canvas.height
    );

    const decoded = jsQR(
      imageData.data,
      imageData.width,
      imageData.height,
      {
        inversionAttempts: "attemptBoth"
      }
    );

    if (decoded?.data) {
      return decoded.data;
    }
  }

  return null;
}


// Capture only the central QR scanning area from the camera.
function captureQrRegion(video) {
  if (!video || !video.videoWidth || !video.videoHeight) {
    throw new Error("Camera frame is not available.");
  }

  const rect = video.getBoundingClientRect();

  if (!rect.width || !rect.height) {
    throw new Error("Camera dimensions are unavailable.");
  }

  // Match the central scanning box configured in Html5Qrcode.
  const boxSize = Math.min(rect.width, rect.height, 350) * 0.8;

  const scaleX = video.videoWidth / rect.width;
  const scaleY = video.videoHeight / rect.height;

  const cropWidth = Math.min(
    video.videoWidth,
    Math.round(boxSize * scaleX)
  );

  const cropHeight = Math.min(
    video.videoHeight,
    Math.round(boxSize * scaleY)
  );

  const sourceX = Math.round((video.videoWidth - cropWidth) / 2);
  const sourceY = Math.round((video.videoHeight - cropHeight) / 2);

  const canvas = document.createElement("canvas");
  canvas.width = cropWidth;
  canvas.height = cropHeight;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Unable to create camera image.");
  }

  context.drawImage(
    video,
    sourceX,
    sourceY,
    cropWidth,
    cropHeight,
    0,
    0,
    cropWidth,
    cropHeight
  );

  return canvas;
}


// Demo trusted-recipient database.
// These are fictional test records, NOT real verified merchants.
const trustedRecipients = [
  {
    upiId: "abcstores@okaxis",
    merchantName: "ABC Stores"
  },
  {
    upiId: "greenmart@oksbi",
    merchantName: "Green Mart"
  },
  {
    upiId: "citycafe@okicici",
    merchantName: "City Cafe"
  }
];

// Compare the QR recipient against the demo database.
function verifyRecipient(upiId, payeeName) {
  if (!upiId) {
    return {
      status: "NOT VERIFIED",
      message: "UPI ID is missing."
    };
  }

  const validUPI =
    /^[a-zA-Z0-9][a-zA-Z0-9._-]{1,}@[a-zA-Z0-9][a-zA-Z0-9.-]{1,}$/.test(upiId);

  if (!validUPI) {
    return {
      status: "NOT VERIFIED",
      message: "UPI ID format is invalid or unusual."
    };
  }

  const recipient = trustedRecipients.find(
    item => item.upiId.toLowerCase() === upiId.toLowerCase()
  );

  if (!recipient) {
    return {
      status: "NOT VERIFIED",
      message: "UPI ID was not found in the demo trusted-recipient database."
    };
  }

  if (!payeeName) {
    return {
      status: "NOT VERIFIED",
      message: "A payee name was not provided for comparison."
    };
  }

  const normalizeName = name =>
    name.toLowerCase().replace(/[^a-z0-9]/g, "");

  if (
    normalizeName(recipient.merchantName) !==
    normalizeName(payeeName)
  ) {
    return {
      status: "NAME MISMATCH",
      message: `Database name: ${recipient.merchantName}. QR name: ${payeeName}.`
    };
  }

  return {
    status: "TRUSTED MATCH",
    message: "UPI ID and payee name match a demo trusted-recipient record.",
    merchantName: recipient.merchantName
  };
}

function analyzeURL(urlString) {
  const findings = [];
  let score = 0;

  let parsedURL;

  try {
    parsedURL = new URL(urlString);
  } catch {
    return {
      score: 60,
      findings: ["Invalid or malformed URL."],
    };
  }

  const hostname = parsedURL.hostname.toLowerCase();
  const fullURL = urlString.toLowerCase();

  // 1. Check whether the website uses HTTPS
  if (parsedURL.protocol !== "https:") {
    findings.push("Website does not use HTTPS.");
    score += 30;
  }

  // 2. Check suspicious words in the URL
  const suspiciousKeywords = [
    "reward",
    "claim",
    "verify",
    "bonus",
    "prize",
    "free",
    "cash",
    "refund",
    "urgent",
    "winner",
    "kyc",
    "otp"
  ];

  const matchedKeywords = suspiciousKeywords.filter(keyword =>
    fullURL.includes(keyword)
  );

  if (matchedKeywords.length > 0) {
    findings.push(
      `Suspicious keywords detected: ${matchedKeywords.join(", ")}.`
    );
    score += Math.min(matchedKeywords.length * 10, 30);
  }

  // 3. Check whether the URL uses an IP address instead of a domain
  const ipv4Pattern =
    /^(?:\d{1,3}\.){3}\d{1,3}$/;

  const ipv6Pattern = hostname.includes(":");

  if (ipv4Pattern.test(hostname) || ipv6Pattern) {
    findings.push("Website uses an IP address instead of a domain name.");
    score += 25;
  }

  // 4. Check known URL-shortening services
  const shorteners = [
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "is.gd",
    "cutt.ly",
    "shorturl.at",
    "rb.gy",
    "rebrand.ly"
  ];

  if (shorteners.some(domain =>
    hostname === domain || hostname.endsWith("." + domain)
  )) {
    findings.push("URL uses a shortening service. Its final destination is not verified.");
    score += 20;
  }

  // 5. Check unusual domain patterns
  const domainLabels = hostname.split(".");

  if (hostname.startsWith("xn--") || hostname.includes(".xn--")) {
    findings.push("Domain contains encoded international characters (punycode).");
    score += 20;
  }

  if (domainLabels.length >= 5) {
    findings.push("Domain contains an unusually large number of subdomains.");
    score += 15;
  }

  if (parsedURL.username || parsedURL.password) {
    findings.push("URL contains embedded login credentials.");
    score += 25;
  }

  if (hostname.length > 50) {
    findings.push("Unusually long domain name detected.");
    score += 10;
  }

  // Redirects are not checked by this client-side analysis.
  return {
    score: Math.min(score, 100),
    findings,
    redirectStatus: "NOT CHECKED"
  };
}


function classifyQR(data) {
  const raw = data.trim();

  const result = {
    type: "Unknown / Custom QR",
    category: "OTHER",
    upiId: "",
    payee: "",
    amount: "",
    currency: "",
    merchantCode: "",
    transactionRef: "",
    note: "",
    content: raw,
    score: 0,
level: "NO KNOWN RISK",
verificationStatus: "NOT APPLICABLE",
verificationMessage: "Recipient verification is only available for UPI payment QR codes.",
warnings: [],
  };

  // 1. UPI payment QR
  if (/^upi:\/\/pay(?:\?|$)/i.test(raw)) {
    result.type = "UPI Payment QR";
    result.category = "UPI";

    try {
      const params = new URL(raw).searchParams;

      result.upiId = params.get("pa") || "";
      result.payee = params.get("pn") || "";
      result.amount = params.get("am") || "";
      result.currency = params.get("cu") || "";
      result.merchantCode = params.get("mc") || "";
      result.transactionRef = params.get("tr") || "";
      result.note = params.get("tn") || "";

      
const verification = verifyRecipient(
  result.upiId,
  result.payee
);

result.verificationStatus = verification.status;
result.verificationMessage = verification.message;
result.trustedMerchantName = verification.merchantName || "";


      if (!result.upiId) {
        result.score += 30;
        result.warnings.push("UPI ID is missing.");
      } else if (
        !/^[a-zA-Z0-9][a-zA-Z0-9._-]*@[a-zA-Z0-9][a-zA-Z0-9.-]*$/.test(
          result.upiId
        )
      ) {
        result.score += 35;
        result.warnings.push("UPI ID has an unusual format.");
      }

      if (result.amount) {
        const validAmount =
          /^\d+(\.\d{1,2})?$/.test(result.amount) &&
          Number(result.amount) > 0;

        if (!validAmount) {
          result.score += 35;
          result.warnings.push("Invalid payment amount.");
        }
      }

      if (result.currency && result.currency.toUpperCase() !== "INR") {
        result.score += 15;
        result.warnings.push("Unexpected currency.");
      }

      if (!result.payee) {
        result.warnings.push("Payee name is not provided.");
      }

      if (!result.warnings.length) {
        result.warnings.push(
          "UPI structure is readable. Receiver identity is not verified."
        );
      }
    } catch {
      result.score = 50;
      result.warnings.push("Unable to parse UPI payment information.");
    }
  }

  // 2. Website URL QR
  else if (/^https?:\/\//i.test(raw)) {
    result.type = "Website / URL QR";
    result.category = "URL";

    try {
      const url = new URL(raw);

      result.content = url.href;

      
// 1. HTTPS check
if (url.protocol !== "https:") {
  result.score += 30;
  result.warnings.push("Website does not use HTTPS.");
}

// 2. Embedded credentials
if (url.username || url.password) {
  result.score += 25;
  result.warnings.push("URL contains embedded credentials.");
}

// 3. Punycode domain check
if (url.hostname.includes("xn--")) {
  result.score += 20;
  result.warnings.push("Domain uses internationalized encoding.");
}

// 4. Suspicious keywords
const suspiciousKeywords = [
  "reward", "claim", "verify", "bonus",
  "prize", "free", "cash", "refund",
  "urgent", "winner", "kyc", "otp"
];

const matchedKeywords = suspiciousKeywords.filter(keyword =>
  raw.toLowerCase().includes(keyword)
);

if (matchedKeywords.length > 0) {
  result.score += Math.min(matchedKeywords.length * 10, 30);
  result.warnings.push(
    `Suspicious keywords detected: ${matchedKeywords.join(", ")}.`
  );
}

// 5. IP address instead of domain
const ipv4Pattern = /^(?:\d{1,3}\.){3}\d{1,3}$/;

if (ipv4Pattern.test(url.hostname)) {
  result.score += 25;
  result.warnings.push("Website uses an IP address instead of a domain.");
}

// 6. URL shorteners
const shorteners = [
  "bit.ly", "tinyurl.com", "t.co",
  "is.gd", "cutt.ly", "rb.gy",
  "shorturl.at", "rebrand.ly"
];

if (shorteners.some(domain =>
  url.hostname === domain || url.hostname.endsWith("." + domain)
)) {
  result.score += 20;
  result.warnings.push("URL shortening service detected.");
}

// 7. Unusual domain patterns
if (url.hostname.split(".").length >= 5) {
  result.score += 15;
  result.warnings.push("Unusually large number of subdomains detected.");
}

if (url.hostname.length > 50) {
  result.score += 10;
  result.warnings.push("Unusually long domain name detected.");
}

// Redirect checking is not performed in this frontend version.
result.redirectStatus = "NOT CHECKED";

    } catch {
      result.score = 40;
      result.warnings.push("Malformed website URL.");
    }
  }

  // 3. Wi-Fi QR
  else if (/^WIFI:/i.test(raw)) {
    result.type = "Wi-Fi Network QR";
    result.category = "WIFI";

    const getWifiField = (key) => {
      const match = raw.match(new RegExp(`(?:^|;)${key}:((?:\\\\.|[^;])*)`));
      return match ? match[1].replace(/\\(.)/g, "$1") : "";
    };

    result.ssid = getWifiField("S");
    result.security = getWifiField("T");
    result.password = getWifiField("P");
    result.hidden = getWifiField("H");

    result.warnings.push(
      "Contains Wi-Fi connection information. Only connect to networks you trust."
    );
  }

  // 4. Contact / vCard QR
  else if (/BEGIN:VCARD/i.test(raw)) {
    result.type = "Contact Card QR";
    result.category = "CONTACT";

    const getContact = (key) => {
      const match = raw.match(new RegExp(`^${key}[^:]*:(.*)$`, "im"));
      return match ? match[1].trim() : "";
    };

    result.contactName = getContact("FN");
    result.phone = getContact("TEL");
    result.email = getContact("EMAIL");
    result.organization = getContact("ORG");

    result.warnings.push(
      "Contact details extracted. Verify the contact before sharing personal information."
    );
  }

  // 5. Email QR
  else if (/^mailto:/i.test(raw) || /^MATMSG:/i.test(raw)) {
    result.type = "Email QR";
    result.category = "EMAIL";

    if (/^mailto:/i.test(raw)) {
      try {
        const url = new URL(raw);
        result.email = url.pathname;
        result.subject = url.searchParams.get("subject") || "";
        result.message = url.searchParams.get("body") || "";
      } catch {
        result.warnings.push("Email information could not be parsed.");
      }
    } else {
      result.email = (raw.match(/TO:([^;]+)/i) || [])[1] || "";
      result.subject = (raw.match(/SUB:([^;]+)/i) || [])[1] || "";
      result.message = (raw.match(/BODY:([^;]+)/i) || [])[1] || "";
    }

    if (!result.warnings.length) {
      result.warnings.push("Email details decoded. Verify the recipient before sending.");
    }
  }

  // 6. Phone QR
  else if (/^tel:/i.test(raw)) {
    result.type = "Phone Number QR";
    result.category = "PHONE";
    result.phone = raw.slice(4);

    result.warnings.push("Contains a phone number. Verify it before calling.");
  }

  // 7. SMS QR
  else if (/^(sms:|smsto:)/i.test(raw)) {
    result.type = "SMS Message QR";
    result.category = "SMS";

    const value = raw.replace(/^(sms:|smsto:)/i, "");
    const separator = value.indexOf(":");

    result.phone = separator >= 0
      ? value.slice(0, separator)
      : value;

    result.message = separator >= 0
      ? value.slice(separator + 1)
      : "";

    result.warnings.push("Contains a phone number or prefilled SMS.");
  }

  // 8. Location QR
  else if (/^geo:/i.test(raw)) {
    result.type = "Geographical Location QR";
    result.category = "LOCATION";
    result.location = raw.slice(4);

    result.warnings.push("Contains geographical location coordinates.");
  }

  // 9. Cryptocurrency QR
  else if (/^(bitcoin|ethereum|litecoin|dogecoin):/i.test(raw)) {
    result.type = "Cryptocurrency Payment QR";
    result.category = "CRYPTO";
    result.cryptoAddress = raw;

    result.warnings.push(
      "Contains cryptocurrency payment information. Verify the address independently."
    );
  }

  // 10. Calendar QR
  else if (/BEGIN:VCALENDAR/i.test(raw) || /BEGIN:VEVENT/i.test(raw)) {
    result.type = "Calendar Event QR";
    result.category = "CALENDAR";
    result.warnings.push("Contains calendar event information.");
  }

  // 11. Plain text / other QR
  else {
    result.type = "Plain Text / Custom QR";
    result.category = "TEXT";
    result.warnings.push(
      "QR code decoded successfully, but its content does not match a recognized format."
    );
  }

  result.score = Math.min(result.score, 100);

    if (result.score >= 60) {
    result.level = "HIGH RISK";
    } else if (result.score >= 30) {
    result.level = "MEDIUM RISK";
    } else {
    result.level = "NO KNOWN RISK";
    }

  return {
    ...result,
    rawData: raw,
  };
}


function getFinalAssessment(result) {
  const score = Number(result.score || 0);

  const prediction = String(
    result.mlAnalysis?.predicted_class || ""
  ).toLowerCase();

  // Content analysis takes priority when it detects strong indicators.
  if (score >= 60) {
    return {
      status: "HIGH RISK",
      className: "high",
      message: "Multiple or serious suspicious QR content indicators detected."
    };
  }

  if (score >= 30) {
    return {
      status: "MEDIUM RISK",
      className: "medium",
      message: "Suspicious QR content indicators detected. Review before proceeding."
    };
  }

  // CNN warning, even when QR content checks find no issue.
  if (prediction === "malicious") {
    return {
      status: "REVIEW REQUIRED",
      className: "medium",
      message: "The AI detected a potentially malicious image pattern. QR content checks did not detect suspicious indicators. Verify independently."
    };
  }

  // A name mismatch requires manual review.
  if (result.verificationStatus === "NAME MISMATCH") {
    return {
      status: "REVIEW REQUIRED",
      className: "medium",
      message: "The recipient name does not match the local reference record."
    };
  }

  // An unknown recipient must not be labelled safe.
  if (
    result.category === "UPI" &&
    result.verificationStatus === "NOT VERIFIED"
  ) {
    return {
      status: "REVIEW REQUIRED",
      className: "medium",
      message: "The UPI recipient could not be verified. Confirm the recipient independently."
    };
  }

  // Missing AI result means the analysis is incomplete.
  if (!prediction) {
    return {
      status: "ANALYSIS INCOMPLETE",
      className: "medium",
      message: "AI image classification is unavailable. The content checks alone cannot establish safety."
    };
  }

  return {
    status: "NO SUSPICIOUS INDICATORS DETECTED",
    className: "low",
    message: "The available image and content checks did not identify suspicious indicators. This does not guarantee safety."
  };
}


function analyzeQR(data) {
  return classifyQR(data);
}


function QRScanner() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const scannerRef = useRef(null);

    const [cameraRunning, setCameraRunning] = useState(false);
    const [cameraError, setCameraError] = useState("");

  const inputRef = useRef(null);
  const imageUrlRef = useRef(null);
  async function analyzeQRImageWithML(imageFile) {
  const formData = new FormData();
  formData.append("file", imageFile);

  const response = await fetch(
    `${API_URL}/analyze/qr-image`,
    {
      method: "POST",
      body: formData
    }
  );

  if (!response.ok) {
    throw new Error("QR image ML analysis failed.");
  }

  return await response.json();
}

  function resetScanner() {
    stopCamera();
    if (imageUrlRef.current) {
      URL.revokeObjectURL(imageUrlRef.current);
      imageUrlRef.current = null;
    }

    setFile(null);
    setPreview("");
    setResult(null);
    setError("");
    setLoading(false);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function handleFile(event) {
    stopCamera();
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    setError("");
    setResult(null);

    if (!selectedFile.type.startsWith("image/")) {
      setError("Please upload a valid image file.");
      return;
    }

    if (selectedFile.size > MAX_IMAGE_SIZE) {
      setError("Image must be smaller than 5 MB.");
      return;
    }

    if (imageUrlRef.current) {
      URL.revokeObjectURL(imageUrlRef.current);
    }

    const imageURL = URL.createObjectURL(selectedFile);

    imageUrlRef.current = imageURL;

    setFile(selectedFile);
    setPreview(imageURL);
    setLoading(true);

    const image = new Image();

    image.onload = async () => {
  try {
    const decodedData = decodeQR(image);

    if (!decodedData) {
      setError(
        "QR code not detected. Try a sharper, brighter image with the complete QR code visible."
      );
      return;
    }

    // Existing QR content analysis
    const qrResult = analyzeQR(decodedData);

    // New CNN image classification
    try {
      const mlResult = await analyzeQRImageWithML(selectedFile);

qrResult.mlAnalysis = {
  ...mlResult,
  success: true
};

    } catch (mlError) {
      console.error("ML analysis error:", mlError);

      qrResult.mlAnalysis = {
        success: false,
        error: "AI image classification is currently unavailable."
      };
    }

    setResult(qrResult);

saveScanHistory({
  module: "QR Scanner",
  category: qrResult.category,
  result: qrResult.type,
  riskLevel: getFinalAssessment(qrResult).status,
  riskScore: qrResult.score,
  prediction: qrResult.mlAnalysis?.predicted_class || "Not available"
});

  } catch (err) {
    console.error("QR scanner error:", err);
    setError("Image processing failed. Please try another image.");

  } finally {
    setLoading(false);
  }
};

    image.onerror = () => {
      setLoading(false);
      setError("Unable to load this image.");
    };

    image.src = imageURL;
  }

  async function copyUPI() {
    if (!result?.upiId) return;

    try {
      await navigator.clipboard.writeText(result.upiId);
      setCopied(true);
    } catch {
      setError("Unable to copy the UPI ID.");
    }
  }
  

async function startCamera() {
  try {
    setCameraError("");
    setResult(null);
    setError("");

    // Prevent starting a second camera session.
    if (scannerRef.current?.isScanning) {
      return;
    }

    // Create a fresh scanner if one does not exist.
    if (!scannerRef.current) {
      scannerRef.current = new Html5Qrcode("qr-camera-reader");
    }

    const scanner = scannerRef.current;

    await scanner.start(
      { facingMode: "environment" },
      {
        fps: 10,
        qrbox: (viewWidth, viewHeight) => {
          const size = Math.floor(
            Math.min(viewWidth, viewHeight, 350) * 0.8
          );

          return { width: size, height: size };
        },
        aspectRatio: 1
      },
      
async (decodedText) => {
  if (!scanner.isScanning) return;

  // Stop duplicate processing of the same scan.
  if (scanner._qrScanHandled) return;
  scanner._qrScanHandled = true;

  setError("");
  setLoading(true);

  // First analyze the decoded QR content.
  const qrResult = analyzeQR(decodedText);

  try {
    // Capture the actual camera frame before stopping the camera.
    const video = document.querySelector(
      "#qr-camera-reader video"
    );

    if (!video || !video.videoWidth || !video.videoHeight) {
      throw new Error("Camera frame is not available.");
    }

    const canvas = captureQrRegion(video);

    // Convert camera frame into an image file.
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob((imageBlob) => {
        if (imageBlob) resolve(imageBlob);
        else reject(new Error("Unable to capture camera image."));
      }, "image/jpeg", 0.92);
    });

    const cameraImage = new File(
      [blob],
      "camera-qr-scan.jpg",
      { type: "image/jpeg" }
    );

    // Send camera image to the CNN backend.
    const mlResult = await analyzeQRImageWithML(cameraImage);

    qrResult.mlAnalysis = {
      ...mlResult,
      success: true
    };

  } catch (mlError) {
    console.error("Camera AI analysis error:", mlError);

    qrResult.mlAnalysis = {
      success: false,
      error: mlError.message ||
        "Camera AI classification is unavailable."
    };
  }

setResult(qrResult);

saveScanHistory({
  module: "QR Scanner",
  category: qrResult.category,
  result: qrResult.type,
  riskLevel: getFinalAssessment(qrResult).status,
  riskScore: qrResult.score,
  prediction: qrResult.mlAnalysis?.predicted_class || "Not available"
});

setLoading(false);

  try {
    await scanner.stop();
  } catch (stopError) {
    console.warn("Camera stop warning:", stopError);
  }

  scanner._qrScanHandled = false;
  setCameraRunning(false);
}

    );

    setCameraRunning(true);

    // Check whether the browser actually started the video stream.
    const video = document.querySelector(
      "#qr-camera-reader video"
    );

    if (video) {
      video.setAttribute("playsinline", "true");
      video.muted = true;

      await video.play().catch((playError) => {
        console.warn("Video playback warning:", playError);
      });
    }

  } catch (err) {
    console.error("Camera start error:", err);

    setCameraRunning(false);
    setCameraError(
      `Camera error: ${err?.message || String(err)}`
    );
  }
}

async function stopCamera() {
  const scanner = scannerRef.current;
  scanner._qrScanHandled = false;

  if (!scanner) {
    setCameraRunning(false);
    return;
  }

  try {
    if (scanner.isScanning) {
      await scanner.stop();
    }
  } catch (err) {
    console.error("Camera stop error:", err);
  }

  setCameraRunning(false);
}


useEffect(() => {
  return () => {
    const scanner = scannerRef.current;

    if (scanner?.isScanning) {
      scanner.stop()
        .then(() => scanner.clear())
        .catch(console.error);
    }
  };
}, []);
const finalAssessment = result
  ? getFinalAssessment(result)
  : null;


  return (
    <div className="qr-page">

      <div className="qr-heading">
        <div>
          <div className="eyebrow">
            <span /> PAYMENT SECURITY ANALYSIS
          </div>
          <h1>QR Code <span>Scanner</span></h1>
          <p>Scan and inspect QR codes before making a payment.</p>
        </div>

        <div className="qr-secure-tag">
          <ShieldCheck size={16}/>
          Multi-pass QR Analysis
        </div>
      </div>

      <div className="qr-layout">

        <div className="qr-panel">
          <div className="qr-panel-heading">
            <div>
              <h3>Upload QR Code</h3>
              <p>Image enhancement and multiple decoding attempts.</p>
            </div>
            <ScanQrCode size={24} color="#49aaff"/>
          </div>
          
<div className="qr-camera-section">

  <div id="qr-camera-reader" />

  {!cameraRunning && (
    <div className="qr-camera-placeholder">
      <ScanQrCode size={32} />
      <p>Live camera scanner</p>
      <span>Position a QR code inside the camera frame</span>
    </div>
  )}

  <div className="qr-camera-buttons">
    {!cameraRunning ? (
      <button
        className="qr-primary-btn"
        onClick={startCamera}
      >
        <ScanQrCode size={17} />
        Start Camera
      </button>
    ) : (
      <button
        className="qr-reset-btn"
        onClick={stopCamera}
      >
        <RotateCcw size={17} />
        Stop Camera
      </button>
    )}
  </div>

  {cameraError && (
    <div className="qr-error">
      <AlertTriangle size={17} />
      {cameraError}
    </div>
  )}

</div>

<div className="qr-or-divider">
  <span>OR UPLOAD QR IMAGE</span>
</div>


          <label className="qr-upload-area">
            {preview ? (
              <img
                className="qr-preview"
                src={preview}
                alt="Uploaded QR code"
              />
            ) : (
              <>
                <div className="qr-upload-icon">
                  <Upload size={30}/>
                </div>
                <h3>Upload your QR image</h3>
                <p>Click here to browse your device</p>
                <span>PNG, JPG, JPEG · Maximum 5 MB</span>
              </>
            )}

            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={handleFile}
            />
          </label>

          {error && (
            <div className="qr-error">
              <AlertTriangle size={17}/>
              {error}
            </div>
          )}

          {loading && (
            <div className="qr-loading">
              <span className="qr-spinner"/>
              Enhancing image and decoding QR...
            </div>
          )}

          <div className="qr-buttons">
            <button
              className="qr-primary-btn"
              onClick={() => inputRef.current?.click()}
              disabled={loading}
            >
              <Upload size={17}/> Choose Image
            </button>

            <button
              className="qr-reset-btn"
              onClick={resetScanner}
            >
              <RotateCcw size={16}/> Reset
            </button>
          </div>
        </div>

        <div className="qr-panel qr-info-panel">

          <div className="qr-panel-heading">
            <div>
              <h3>Security Analysis</h3>
              <p>Decoded information and risk indicators.</p>
            </div>
            <ShieldCheck size={24} color="#49aaff"/>
          </div>

          {!result && !loading && (
            <div className="qr-empty">
              <FileImage size={44}/>
              <h3>Waiting for QR scan</h3>
              <p>Upload an image to view its decoded information.</p>
            </div>
          )}

          {loading && (
            <div className="qr-empty">
              <span className="qr-spinner"/>
              <p>Analyzing QR image...</p>
            </div>
          )}

          {result && (
            <div className="qr-result">
            {/* CNN IMAGE CLASSIFICATION */}

{result.mlAnalysis?.predicted_class && (
  <div className={`qr-ml-result ${
    result.mlAnalysis.predicted_class === "malicious"
      ? "ml-danger"
      : "ml-safe"
  }`}>

    <h4>AI Image Classification</h4>

    <div className="qr-detail">
      <span>Model Prediction</span>
      <strong>
        {result.mlAnalysis.predicted_class.toUpperCase()}
      </strong>
    </div>

    <div className="qr-detail">
      <span>Model Confidence</span>
      <strong>{result.mlAnalysis.confidence}%</strong>
    </div>

    <div className="qr-detail">
      <span>Malicious Probability</span>
      <strong>{result.mlAnalysis.malicious_probability}%</strong>
    </div>

    <div className="qr-detail">
      <span>AI Risk Level</span>
      <strong>{result.mlAnalysis.risk_level}</strong>
    </div>

    <p>{result.mlAnalysis.warning}</p>

    <small>Model: {result.mlAnalysis.model}</small>

  </div>
)}

{result.mlAnalysis && !result.mlAnalysis.predicted_class && (
  <div className="qr-error">
    {result.mlAnalysis.error}
  </div>
)}

              

<div className={`risk-status ${finalAssessment.className}`}>
  <h3>{finalAssessment.status}</h3>

  <p>QR Content Risk Score: {result.score}/100</p>

  <small>{finalAssessment.message}</small>

  <p>
    Recipient verification: {result.verificationStatus}
  </p>
</div>

<div className="qr-result-section">
  <h4>QR Information</h4>


  <h3>{result.level}</h3>

  <p>Risk Indicator Score: {result.score}/100</p>

  <small>
    {result.score === 0
      ? "No suspicious indicators detected by the current checks."
      : "Suspicious indicators were detected. Review the findings."}
  </small>

  <p>
    Recipient verification: {result.verificationStatus}
  </p>

</div>


              <div className="qr-result-section">
                <h4>QR Information</h4>

                <div className="qr-detail">
                  <span>QR Type</span>
                  <strong>{result.type}</strong>
                </div>

                {result.upiId && (
                  <div className="qr-detail">
                    <span>UPI ID</span>
                    <div className="qr-copy">
                      <strong>{result.upiId}</strong>
                      <button onClick={copyUPI}>
                        {copied ? <CheckCircle size={15}/> :
                          <Copy size={15}/>}
                      </button>
                    </div>
                  </div>
                )}

                {result.payee && (
                  <div className="qr-detail">
                    <span>Payee Name</span>
                    <strong>{result.payee}</strong>
                  </div>
                )}
                
{result.category === "UPI" && (
  <div className={`recipient-verification ${
    result.verificationStatus === "TRUSTED MATCH"
      ? "trusted"
      : result.verificationStatus === "NAME MISMATCH"
      ? "mismatch"
      : "unverified"
  }`}>
    <h4>Recipient Verification</h4>

    <strong>{result.verificationStatus}</strong>

    <p>{result.verificationMessage}</p>

    {result.trustedMerchantName && (
      <p>
        Database merchant: {result.trustedMerchantName}
      </p>
    )}

    <small>
      Demo database comparison only. Not bank-level verification.
    </small>
  </div>
)}


                {result.amount && (
                  <div className="qr-detail">
                    <span>Amount</span>
                    <strong>{result.currency || "INR"} {result.amount}</strong>
                  </div>
                )}

                {result.currency && (
                  <div className="qr-detail">
                    <span>Currency</span>
                    <strong>{result.currency}</strong>
                  </div>
                )}

                {result.merchantCode && (
                  <div className="qr-detail">
                    <span>Merchant Code</span>
                    <strong>{result.merchantCode}</strong>
                  </div>
                )}

                {result.transactionRef && (
                  <div className="qr-detail">
                    <span>Transaction Reference</span>
                    <strong>{result.transactionRef}</strong>
                  </div>
                )}

                {result.note && (
                  <div className="qr-detail">
                    <span>Payment Note</span>
                    <strong>{result.note}</strong>
                  </div>
                )}
                
{/* Dynamic QR information */}

{result.category === "WIFI" && (
  <>
    <div className="qr-detail">
      <span>Network Name</span>
      <strong>{result.ssid || "Not provided"}</strong>
    </div>
    <div className="qr-detail">
      <span>Security</span>
      <strong>{result.security || "Unknown"}</strong>
    </div>
    <div className="qr-detail">
      <span>Password</span>
      <strong>{result.password ? "Present (hidden)" : "Not provided"}</strong>
    </div>
  </>
)}

{result.category === "CONTACT" && (
  <>
    <div className="qr-detail">
      <span>Name</span>
      <strong>{result.contactName || "Not provided"}</strong>
    </div>
    <div className="qr-detail">
      <span>Phone</span>
      <strong>{result.phone || "Not provided"}</strong>
    </div>
    <div className="qr-detail">
      <span>Email</span>
      <strong>{result.email || "Not provided"}</strong>
    </div>
    <div className="qr-detail">
      <span>Organization</span>
      <strong>{result.organization || "Not provided"}</strong>
    </div>
  </>
)}

{result.category === "EMAIL" && (
  <>
    <div className="qr-detail">
      <span>Email Address</span>
      <strong>{result.email || "Not provided"}</strong>
    </div>
    <div className="qr-detail">
      <span>Subject</span>
      <strong>{result.subject || "Not provided"}</strong>
    </div>
    <div className="qr-detail">
      <span>Message</span>
      <strong>{result.message || "Not provided"}</strong>
    </div>
  </>
)}

{["PHONE", "SMS"].includes(result.category) && (
  <>
    <div className="qr-detail">
      <span>Phone Number</span>
      <strong>{result.phone || "Not provided"}</strong>
    </div>
    {result.category === "SMS" && (
      <div className="qr-detail">
        <span>Message</span>
        <strong>{result.message || "No message"}</strong>
      </div>
    )}
  </>
)}

{result.category === "LOCATION" && (
  <div className="qr-detail">
    <span>Coordinates</span>
    <strong>{result.location}</strong>
  </div>
)}

{result.category === "CRYPTO" && (
  <div className="qr-detail">
    <span>Payment Address</span>
    <strong>{result.cryptoAddress}</strong>
  </div>
)}

<div className="qr-detail">
  <span>Detected Category</span>
  <strong>{result.category}</strong>
</div>

              </div>

              <div className="qr-warning-section">
                <h4>Detection Findings</h4>

                
{result.warnings.length > 0 ? (
  result.warnings.map((warning, index) => (
    <div className="detection-finding" key={index}>
      <span>⚠ ️</span>
      <span>{warning}</span>
    </div>
  ))
) : (
  <div className="detection-finding">
    No suspicious indicators detected by current checks.
  </div>
)}

<p>
  Redirect Analysis: {result.redirectStatus || "NOT CHECKED"}
</p>

              </div>

              <div className="qr-raw">
                <h4>Decoded QR Data</h4>
                <code>{result.rawData}</code>
              </div>

              <p className="qr-disclaimer">
                Risk score represents preliminary technical indicators,
                not verified fraud probability. UPI format validation
                cannot verify account ownership or reputation.
                Never share your UPI PIN to receive money.
              </p>

            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default QRScanner;


