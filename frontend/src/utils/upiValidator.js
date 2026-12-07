
import upiProviderPatterns from "../data/upiProviderPatterns";

export function validateUpiId(upiId) {
  if (!upiId || typeof upiId !== "string") {
    return {
      valid: false,
      message: "Please enter a UPI ID.",
    };
  }

  const cleanedId = upiId.trim().toLowerCase();

  // Basic UPI ID structure validation
  const upiRegex = /^[a-z0-9][a-z0-9._-]{1,255}@[a-z0-9]{2,64}$/;

  if (!upiRegex.test(cleanedId)) {
    return {
      valid: false,
      message: "Invalid UPI ID format. Example: username@okaxis",
    };
  }

  const [username, handle] = cleanedId.split("@");

  if (!username || !handle) {
    return {
      valid: false,
      message: "Invalid UPI ID structure.",
    };
  }

  const provider = upiProviderPatterns.find(
    (item) => item.handle === handle
  );

  return {
    valid: true,
    upiId: cleanedId,
    username,
    handle,
    provider: provider ? provider.provider : "Unknown provider",
    providerRecognized: Boolean(provider),
    message: provider
      ? "Valid UPI ID format. Recognized handle."
      : "Valid-looking UPI ID format, but provider handle is not recognized.",
  };
}
