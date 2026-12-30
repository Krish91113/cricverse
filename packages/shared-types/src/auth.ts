export type UserRole = 'USER' | 'ADMIN';

export interface PublicUser {
  id: string;
  email: string;
  displayName: string;
  avatar: string;
  role: UserRole;
  disabled: boolean;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
}

export interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
  avatar?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UpdateProfileRequest {
  displayName?: string;
  avatar?: string;
}
