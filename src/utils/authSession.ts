export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  initials: string;
  signedInAt: string;
  verified?: boolean;
  authProvider?: 'otp-email' | 'otp-phone' | 'password';
  sessionToken?: string;
}

const AUTH_STORAGE_KEY = 'aaksha_auth_user_v1';

export function getInitials(nameOrEmail: string): string {
  const clean = nameOrEmail.trim();
  if (!clean) return 'AA';
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function loadAuthUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw =
      window.localStorage.getItem(AUTH_STORAGE_KEY) ||
      window.sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if ((!parsed.email && !parsed.phone) || !parsed.name) return null;
    return {
      id: parsed.id || `user-${Date.now()}`,
      name: parsed.name,
      email: parsed.email || '',
      phone: parsed.phone,
      initials: parsed.initials || getInitials(parsed.name),
      signedInAt: parsed.signedInAt || new Date().toISOString(),
      verified: parsed.verified,
      authProvider: parsed.authProvider,
      sessionToken: parsed.sessionToken,
    };
  } catch {
    return null;
  }
}

export function saveAuthUser(user: AuthUser, rememberMe = true): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(user);
    if (rememberMe) {
      window.localStorage.setItem(AUTH_STORAGE_KEY, serialized);
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(AUTH_STORAGE_KEY, serialized);
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota issues
  }
}

export function clearAuthUser(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
  window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
}

