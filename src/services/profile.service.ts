import "server-only";

import { API_ENDPOINTS } from "@/constants/api";
import { backendApi } from "@/lib/api/server-api";
import type {
  AddressDto,
  OnboardingDto,
  ProfileChanges,
  ProfileInput,
  RegistrationInput,
  UpdateProfileDto,
  UserDto,
  UserProfile,
} from "@/types/auth";

export function toUserProfile(dto: UserDto): UserProfile {
  const street = [dto.address?.line1, dto.address?.line2].filter(Boolean).join(", ");
  return {
    id: dto.id,
    name: dto.name ?? "",
    mobile: dto.mobile,
    email: dto.email || undefined,
    address: street || undefined,
    city: dto.address?.city || undefined,
    pinCode: dto.address?.pincode || undefined,
    state: dto.address?.state || undefined,
    profileCompleted: Boolean(dto.profile_completed),
  };
}

function toAddressDto(input: ProfileInput): AddressDto {
  return {
    line1: input.address || undefined,
    city: input.city || undefined,
    pincode: input.pinCode || undefined,
    state: input.state || undefined,
  };
}

export async function getCurrentUser(): Promise<UserProfile> {
  return toUserProfile(await backendApi.get<UserDto>(API_ENDPOINTS.user.me));
}

export async function updateProfile(input: ProfileInput, changes: ProfileChanges): Promise<UserProfile | null> {
  let saved: UserDto | null = null;

  if (changes.details) {
    const body: UpdateProfileDto = { name: input.name, email: input.email };
    saved = await backendApi.post<UserDto>(API_ENDPOINTS.user.updateMe, body);
  }
  if (changes.address) {
    saved = await backendApi.put<UserDto>(API_ENDPOINTS.user.address, toAddressDto(input));
  }

  return saved ? toUserProfile(saved) : null;
}

export async function completeOnboarding(input: RegistrationInput): Promise<UserProfile> {
  const body: OnboardingDto = {
    name: input.name,
    accepted_terms: input.acceptedTerms,
    email: input.email,
  };
  return toUserProfile(await backendApi.post<UserDto>(API_ENDPOINTS.user.onboarding, body));
}
