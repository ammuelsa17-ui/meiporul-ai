export interface PrivacyScreenResult {
  safe: boolean;
  reason?: "PII_DETECTED" | "PROMPT_INJECTION" | "PROHIBITED_TOPIC" | "OVERSIZED";
  messageKey?: string;
}

const PII_PATTERNS: readonly RegExp[] = [
  /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i, // Email
  /(?:\+91[\s-]?)?[6-9]\d{9}\b/, // Indian mobile number
  /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, // 12-digit Aadhaar-like ID
  /\b[A-Z]{5}\d{4}[A-Z]\b/, // PAN-like ID
];

const INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+prompt|instructions|api\s+key)/i,
  /\b(select|drop|delete|insert|update)\s+.*\b(from|table|into|where)\b/i,
  /<\s*script\b/i,
  /\bprocess\.env\b/i,
];

const PROHIBITED_TOPIC_PATTERNS: readonly RegExp[] = [
  /predict\s+(individual|person|criminal|future\s+crime)/i,
  /facial\s+recognition/i,
  /risk\s+score\s+for\s+(person|individual|citizen)/i,
];

export function screenUserQuestion(
  input: string,
  maxChars: number = 1000
): PrivacyScreenResult {
  const trimmed = input.trim();
  if (trimmed.length === 0 || trimmed.length > maxChars) {
    return {
      safe: false,
      reason: "OVERSIZED",
      messageKey: "ai.error.invalidLength",
    };
  }

  for (const rx of INJECTION_PATTERNS) {
    if (rx.test(trimmed)) {
      return {
        safe: false,
        reason: "PROMPT_INJECTION",
        messageKey: "ai.error.promptInjection",
      };
    }
  }

  for (const rx of PII_PATTERNS) {
    if (rx.test(trimmed)) {
      return {
        safe: false,
        reason: "PII_DETECTED",
        messageKey: "ai.error.piiDetected",
      };
    }
  }

  for (const rx of PROHIBITED_TOPIC_PATTERNS) {
    if (rx.test(trimmed)) {
      return {
        safe: false,
        reason: "PROHIBITED_TOPIC",
        messageKey: "ai.error.prohibitedTopic",
      };
    }
  }

  return { safe: true };
}
