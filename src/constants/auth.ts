export const SESSION_COOKIES = {
  access: "fl_access",
  refresh: "fl_refresh",
  hadSession: "fl_had_session",
  introPending: "fl_intro_pending",
  sessionExpired: "fl_session_expired",
} as const;

/** Where a signed-out visitor was headed (a protected page), kept so log-in can land there. Not a session cookie: it outlives a logout/expiry sweep. */
export const LOGIN_REDIRECT_COOKIE = "fl_login_redirect";

export const LOGIN_REDIRECT_MAX_AGE_SECONDS = 30 * 60;

export const INTRO_PENDING_MAX_AGE_SECONDS = 10 * 60;

export const HAD_SESSION_MAX_AGE_SECONDS = 400 * 24 * 60 * 60;

export const ACCESS_EXPIRY_SKEW_SECONDS = 30;

export const OTP_RESEND_SECONDS = 30;

export const AUTH_API_ERRORS = {
  invalidInput: "INVALID_INPUT",
  tokenInvalid: "TOKEN_INVALID",
} as const;

/** UI copy for the log-in, OTP, sign-up and session-expired screens (Figma "food loot" final frames). */
export const AUTH_COPY = {
  login: {
    title: "Log in",
    placeholder: "98765 43210",
    submit: "Get OTP",
    sending: "Sending OTP",
    invalidMobile: "Enter a valid 10-digit mobile number.",
  },
  otp: {
    title: "Enter the OTP",
    sentTo: "Sent to",
    edit: "Edit",
    tryAgainIn: "Try again in",
    resendIn: "Resend in",
    noCode: "Didn't get the code?",
    resend: "Resend OTP",
    resending: "Sending…",
    submit: "Submit",
    verifying: "Verifying",
  },
  register: {
    title: "Tell us a bit about yourself",
    nameLabel: "Your name*",
    mobileLabel: "Mobile number",
    nameRequired: "Please enter your name.",
    termsRequired: "Please confirm you're over 18 and accept the terms.",
    consentStart: "I hereby state that I am older than 18 years of age and agree to the",
    terms: "Terms and Conditions",
    privacy: "Privacy Policy",
    submit: "Submit",
    saving: "Saving",
  },
  sessionExpired: {
    title: "You’ve been logged out",
    body: "For your security we sign you out after a while. Log in again to continue.",
    action: "Login again",
    back: "Back to the start",
  },
  intro: {
    label: "Welcome to Coke Food Loot",
    title: "Food Loot",
    skip: "Skip",
  },
} as const;
