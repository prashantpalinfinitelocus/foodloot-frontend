export interface OtpRequestResult {
  resendAfterSeconds: number;
}

export interface OtpVerifyResult {
  isNewUser: boolean;
  /** Internal user ID, for analytics. */
  userId: string;
}

export interface RegistrationInput {
  name: string;
  mobile: string;
  email?: string;
  acceptedTerms: boolean;
}

export type AuthErrorCode =
  | "INVALID_MOBILE"
  | "OTP_INVALID"
  | "OTP_EXPIRED"
  | "TOO_MANY_ATTEMPTS"
  | "OTP_UNAVAILABLE"
  | "INVALID_DETAILS"
  | "SESSION_EXPIRED"
  | "SERVICE_ERROR";

export interface AddressDto {
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

export interface UserDto {
  id: string;
  mobile: string;
  name?: string;
  email?: string;
  profile_completed?: boolean;
  created_at?: string;
  address?: AddressDto;
}

export interface SessionDto {
  access_token: string;
  access_expires_at: string;
  refresh_token: string;
  refresh_expires_at: string;
  needs_profile: boolean;
  user: UserDto;
}

export interface MessageDto {
  message: string;
}

export interface AuthUser {
  id: string;
  mobile: string;
  name?: string;
  email?: string;
  profileCompleted: boolean;
}

export interface AuthSession {
  accessToken: string;
  accessExpiresAt: string;
  refreshToken: string;
  refreshExpiresAt: string;
  needsProfile: boolean;
  user: AuthUser;
}

export interface UserProfile {
  /** Internal user ID, for analytics. */
  id?: string;
  name: string;
  mobile: string;
  email?: string;
  address?: string;
  city?: string;
  pinCode?: string;
  state?: string;
  profileCompleted?: boolean;
}

export type ProfileInput = Pick<UserProfile, "name" | "email" | "address" | "city" | "pinCode" | "state">;

export interface ProfileChanges {
  details: boolean;
  address: boolean;
}

export interface UpdateProfileDto {
  name: string;
  email?: string;
}

export interface OnboardingDto {
  name: string;
  accepted_terms: boolean;
  email?: string;
  address?: AddressDto;
}
