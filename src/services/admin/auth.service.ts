import "server-only";

import { ADMIN_API } from "@/constants/admin";
import { adminApi, adminPublicApi } from "@/lib/admin/api";
import type { AdminUser } from "@/types/admin";

interface AdminDto {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface SessionDto {
  access_token: string;
  expires_at: string;
  admin: AdminDto;
}

const toUser = (dto: AdminDto): AdminUser => ({ id: dto.id, email: dto.email, name: dto.name, role: dto.role });

export async function adminLogin(email: string, password: string): Promise<{ token: string; expiresAt: string; admin: AdminUser }> {
  const session = await adminPublicApi.post<SessionDto>(ADMIN_API.login, { email, password });
  return { token: session.access_token, expiresAt: session.expires_at, admin: toUser(session.admin) };
}

export async function getAdminMe(): Promise<AdminUser> {
  return toUser(await adminApi.get<AdminDto>(ADMIN_API.me));
}
