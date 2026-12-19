export const MOBILE_PATTERN = /^[6-9]\d{9}$/;
export const OTP_LENGTH = 6;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Letters (any script), spaces and the common name punctuation: full stop, apostrophe, hyphen. */
const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u;
export const NAME_INVALID = "Use only letters, spaces and . ' - in your name.";

export function isValidName(name: string): boolean {
  return NAME_PATTERN.test(name.trim());
}

/** Length of a pack code (the backend's CODE_LENGTH). */
export const CODE_LENGTH = 10;

/** What a code field accepts: letters and digits only, upper-case, at most CODE_LENGTH. Applied as typed and pasted. */
export function sanitizeCode(value: string): string {
  return value.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, CODE_LENGTH);
}

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

/**
 * What the mobile field keeps from what is typed, pasted or autofilled: the 10-digit national number. A trunk
 * "0" and the "+91" / "91" country code are dropped, so "+91 95804 56194" or "09580456194" never turns into a
 * different person's number (QA B1-01). "91" is only taken for the country code once there are more than 10
 * digits, because Indian mobiles can themselves start with 91.
 */
export function normalizeMobileInput(value: string): string {
  let digits = onlyDigits(value).replace(/^0+/, "");
  if (digits.length > 10 && digits.startsWith("91")) digits = digits.slice(2).replace(/^0+/, "");
  return digits.slice(0, 10);
}

export function isValidMobile(digits: string): boolean {
  return MOBILE_PATTERN.test(digits);
}

export function isValidOtp(otp: string): boolean {
  return new RegExp(`^\\d{${OTP_LENGTH}}$`).test(otp);
}

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email);
}

export function isValidPinCode(pin: string): boolean {
  return /^[1-9]\d{5}$/.test(pin);
}

export interface ProfileErrors {
  name?: string;
  email?: string;
  pinCode?: string;
}

export function profileErrors(input: {
  name: string;
  email?: string;
  pinCode?: string;
}): ProfileErrors {
  const errors: ProfileErrors = {};
  if (!input.name.trim()) errors.name = "Please enter your name.";
  else if (!isValidName(input.name)) errors.name = NAME_INVALID;
  if (input.email?.trim() && !isValidEmail(input.email.trim())) errors.email = "Enter a valid email address.";
  if (input.pinCode?.trim() && !isValidPinCode(input.pinCode.trim())) errors.pinCode = "Enter a 6-digit PIN code.";
  return errors;
}
