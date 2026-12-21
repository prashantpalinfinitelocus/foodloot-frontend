import "server-only";

import { API_ENDPOINTS } from "@/constants/api";
import { OTP_RESEND_SECONDS } from "@/constants/auth";
import { backendApi, internalKey } from "@/lib/api/server-api";
import type {
  AuthSession,
  MessageDto,
  OtpRequestResult,
  SessionDto,
} from "@/types/auth";

function toSession(dto: SessionDto): AuthSession {
  return {
    accessToken: dto.access_token,
    accessExpiresAt: dto.access_expires_at,
    refreshToken: dto.refresh_token,
    refreshExpiresAt: dto.refresh_expires_at,
    needsProfile: dto.needs_profile,
    user: {
      id: dto.user.id,
      mobile: dto.user.mobile,
      name: dto.user.name || undefined,
      email: dto.user.email || undefined,
      profileCompleted: Boolean(dto.user.profile_completed),
    },
  };
}

export async function requestOtp(mobile: string): Promise<OtpRequestResult> {
  await backendApi.post<MessageDto>(API_ENDPOINTS.auth.requestOtp, { mobile });
  return { resendAfterSeconds: OTP_RESEND_SECONDS };
}

export async function verifyOtp(mobile: string, otp: string): Promise<AuthSession> {
  return toSession(await backendApi.post<SessionDto>(API_ENDPOINTS.auth.verifyOtp, { mobile, otp }));
}

const REFRESH_GRACE_MS = 30_000;
const refreshes = new Map<string, Promise<AuthSession>>();

export function refreshSession(refreshToken: string, clientIp?: string): Promise<AuthSession> {
  const pending = refreshes.get(refreshToken);
  if (pending) return pending;

  const refresh = backendApi
    .post<SessionDto>(API_ENDPOINTS.auth.refresh, { refresh_token: refreshToken }, { headers: { ...internalKey(), ...(clientIp ? { "X-Client-IP": clientIp } : {}) } })
    .then(toSession);

  refreshes.set(refreshToken, refresh);
  refresh.then(
    () => {
      const timer = setTimeout(() => refreshes.delete(refreshToken), REFRESH_GRACE_MS);
      (timer as { unref?: () => void }).unref?.();
    },
    () => refreshes.delete(refreshToken),
  );
  return refresh;
}

export async function logout(refreshToken: string): Promise<void> {
  refreshes.delete(refreshToken);
  await backendApi.post<MessageDto>(API_ENDPOINTS.auth.logout, { refresh_token: refreshToken });
}
