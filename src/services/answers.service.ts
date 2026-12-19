import "server-only";

import { API_ENDPOINTS } from "@/constants/api";
import type { ProfileAnswers } from "@/constants/profile-questions";
import { backendApi } from "@/lib/api/server-api";

interface AnswersDto {
  answers: ProfileAnswers | null;
}

export async function getAnswers(): Promise<ProfileAnswers> {
  const dto = await backendApi.get<AnswersDto>(API_ENDPOINTS.user.answers);
  return dto.answers ?? {};
}

export async function saveAnswers(answers: ProfileAnswers): Promise<ProfileAnswers> {
  const dto = await backendApi.put<AnswersDto>(API_ENDPOINTS.user.answers, { answers });
  return dto.answers ?? {};
}
