
export function validateUpiId(upiId) {
  const value = (upiId || "").trim().toLowerCase();

  if (!value) {
    return {
      valid: false,
      message: "Please enter a UPI ID.",
    };
  }

  if (/\s/.test(value)) {
    return {
      valid: false,
      message: "UPI ID cannot contain spaces.",
    };
  }

  if (value.length > 50) {
    return {
      valid: false,
      message: "UPI ID is too long.",
    };
  }

  const parts = value.split("@");

  if (parts.length !== 2) {
    return {
      valid: false,
      message: "UPI ID must contain exactly one @ symbol.",
    };
  }

  const [username, handle] = parts;

  const usernamePattern = /^[a-z0-9][a-z0-9._-]*[a-z0-9]$/;
  const handlePattern = /^[a-z0-9][a-z0-9.-]*[a-z0-9]$/;

  if (username.length < 3 || !usernamePattern.test(username)) {
    return {
      valid: false,
      message: "Invalid UPI username format.",
    };
  }

  if (handle.length < 2 || !handlePattern.test(handle)) {
    return {
      valid: false,
      message: "Invalid UPI provider handle.",
    };
  }

  return {
    valid: true,
    status: "VALID FORMAT",
    message: "UPI ID format appears valid. Recipient identity has not been verified.",
    upiId: value,
    username,
    handle,
    verificationStatus: "NOT VERIFIED",
    risk: "UNKNOWN",
  };
}
