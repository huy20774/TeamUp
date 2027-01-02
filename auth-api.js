const AUTH_SESSION_STORAGE_KEY = 'teamup_session_v1';

function normalizeAuthSession(user, sessionInfo) {
  if (!user || !sessionInfo?.token) return null;
  return {
    id: String(user.id),
    fullName: user.display_name || '',
    display_name: user.display_name || '',
    email: user.email || '',
    phone: user.phone || '',
    phoneVerified: Boolean(user.phone_verified),
    phone_verified: Boolean(user.phone_verified),
    verificationLevel: user.verification_level || (user.phone_verified ? 'phone_verified' : 'unverified'),
    badgeVerified: Boolean(user.badge_verified),
    badgeLabel: user.badge_label || 'Chưa xác minh',
    defaultSkillLevel: user.default_skill_level || 'intermediate',
    hasGoogle: Boolean(user.has_google),
    hasPassword: Boolean(user.has_password),
    canInteract: Boolean(user.can_interact),
    kycVerifiedAt: user.kyc_verified_at || null,
    accessToken: sessionInfo.token,
    rememberMe: Boolean(sessionInfo.remember_me),
    tokenExpiresAt: Number(sessionInfo.expires_at || 0),
  };
}

function saveSharedSession(normalized) {
  localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  if (!normalized) return;
  const target = normalized.rememberMe ? localStorage : sessionStorage;
  target.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(normalized));
}

function loadSharedSession() {
  const raw =
    localStorage.getItem(AUTH_SESSION_STORAGE_KEY) ||
    sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.tokenExpiresAt && Date.now() / 1000 >= Number(parsed.tokenExpiresAt)) {
      saveSharedSession(null);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

const TEAMUP_AUTH_API = {
  sendOtp: (phone, purpose = 'register') =>
    apiRequest('/auth/otp/send', {
      method: 'POST',
      body: JSON.stringify({ phone, purpose }),
    }),

  register: ({ phone, email, password, display_name, default_skill_level = 'intermediate', otp, remember_me = true }) =>
    apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ phone, email, password, display_name, default_skill_level, otp, remember_me }),
    }),

  login: ({ identifier, password, remember_me = true }) =>
    apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password, remember_me }),
    }),

  verifyPhone: ({ phone, otp }) =>
    apiRequest('/auth/verify-phone', {
      method: 'POST',
      body: JSON.stringify({ phone, otp }),
    }),

  changePhone: ({ phone, new_phone, otp }) =>
    apiRequest('/auth/change-phone', {
      method: 'POST',
      body: JSON.stringify({
        phone: new_phone ?? phone,
        new_phone: new_phone ?? phone,
        otp,
      }),
    }),

  resetPassword: ({ phone, otp, new_password }) =>
    apiRequest('/auth/password/reset', {
      method: 'POST',
      body: JSON.stringify({ phone, otp, new_password }),
    }),

  getMe: () => apiRequest('/auth/me'),

  updateMe: (payload) =>
    apiRequest('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(payload), // { display_name?, default_skill_level?, email?, current_password?, new_password? }
    }),

  getKyc: () => apiRequest('/auth/kyc'),

  submitKyc: ({ full_name, id_last4 }) =>
    apiRequest('/auth/kyc', {
      method: 'POST',
      body: JSON.stringify({ full_name, id_last4 }), // Worker chặn gửi ảnh CCCD
    }),

  getMyMatches: () => apiRequest('/auth/my-matches'),

  logout: () =>
    apiRequest('/auth/logout', { method: 'POST' }).finally(() => saveSharedSession(null)),
};
