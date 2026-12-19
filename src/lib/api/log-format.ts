const SECRET_KEY = /token|otp|password|secret/i;

export const MAX_LOGGED_BODY = 4000;

export function redactSecrets(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactSecrets);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, SECRET_KEY.test(key) ? "[redacted]" : redactSecrets(item)]),
    );
  }
  return value;
}

export function formatLoggedBody(body: unknown): string {
  if (body === undefined || body === "") return "(empty)";
  const text = typeof body === "string" ? body : JSON.stringify(redactSecrets(body), null, 2);
  if (text.length <= MAX_LOGGED_BODY) return text;
  return `${text.slice(0, MAX_LOGGED_BODY)}\n… (${text.length - MAX_LOGGED_BODY} more characters)`;
}
