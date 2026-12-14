import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // 96-bit recommended IV for GCM
const VERSION_PREFIX = "v1";

function getEncryptionKey(): Buffer {
  const hexKey = process.env.SAFEGUARDING_ENCRYPTION_KEY;
  if (hexKey && /^[0-9a-fA-F]{64}$/.test(hexKey)) {
    return Buffer.from(hexKey, "hex");
  }
  // Safe deterministic dev fallback when .env.local is not configured yet
  return crypto
    .createHash("sha256")
    .update("child-guardians-syria-local-dev-key-replace-in-prod")
    .digest();
}

function getAnonymizationSalt(): string {
  return (
    process.env.MEAL_ANONYMIZATION_SALT ||
    "child-guardians-syria-meal-salt-replace-in-prod"
  );
}

/**
 * Encrypts sensitive safeguarding text using AES-256-GCM.
 * Envelope format: v1:<iv_hex>:<authTag_hex>:<ciphertext_hex>
 */
export function encryptSensitiveText(plaintext: string): string {
  if (!plaintext) return "";
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `${VERSION_PREFIX}:${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

/**
 * Decrypts AES-256-GCM encrypted text.
 * Must ONLY be invoked after verifying caller role === 'safeguarding_lead'.
 */
export function decryptSensitiveText(envelope: string): string {
  if (!envelope) return "";
  const parts = envelope.split(":");
  if (parts.length !== 4 || parts[0] !== VERSION_PREFIX) {
    return envelope;
  }

  const [, ivHex, authTagHex, cipherHex] = parts;
  const key = getEncryptionKey();
  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(authTagHex, "hex");
  const encrypted = Buffer.from(cipherHex, "hex");

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

/**
 * Produces a short, irreversible, consistent HMAC token for MEAL anonymized exports.
 */
export function createAnonymizedToken(rawValue: string, prefix = "ANON"): string {
  const digest = crypto
    .createHmac("sha256", getAnonymizationSalt())
    .update(rawValue)
    .digest("hex")
    .slice(0, 8)
    .toUpperCase();
  return `${prefix}-${digest}`;
}

/**
 * Produces a short display preview of an encrypted envelope for security audit UI.
 */
export function formatCipherPreview(envelope: string): string {
  const parts = envelope.split(":");
  if (parts.length !== 4) return "aes256gcm:encrypted";
  const [, iv, tag, cipher] = parts;
  return `aes256gcm:${cipher.slice(0, 14)}...${tag.slice(-8)} (iv:${iv.slice(0, 8)})`;
}
