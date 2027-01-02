/* =====================================================================
   TEAMUP - Core Application Logic (v2.0: Cloudflare Worker Connected)
   Data files: ./data/venues.json & ./data/products.json
   Backend API: https://team-up-api.huy20774.workers.dev
   ===================================================================== */

const TEAMUP_CONFIG = {
  SITE_URL: 'https://teamupfindyourteam.github.io/TeamUp/',
  API_BASE_URL: 'https://team-up-api.huy20774.workers.dev',
  HOST_TOKENS_KEY: 'teamup_host_tokens',
  MEMBER_TOKENS_KEY: 'teamup_member_tokens',
  VERSION: '2.0-worker',
};

const STORAGE_KEYS = {
  ACCOUNTS: 'teamup_accounts_v1',
  SESSION: 'teamup_session_v1',
  MATCHES: 'teamup_matches_v1',
  REVIEWS: 'teamup_reviews_v1',
  REPORTS: 'teamup_reports_v1',
  TOURNAMENT_REGS: 'teamup_tournament_regs_v1',
  CART: 'teamup_cart_v1',
  ORDERS: 'teamup_orders_v1',
  DARK_MODE: 'teamup_dark_mode',
  DEAL_DISMISS_PREFIX: 'teamup_deal_dismiss_',
  AFF_CLICKS: 'teamup_aff_clicks_v1',
};

const VN_PHONE_REGEX = /^0(3[2-9]|5[25689]|7[06-9]|8[1-9]|9[0-46-9])\d{7}$/;

const OTP_TTL_MS = 60 * 1000;
const OTP_COOLDOWN_MS = 15 * 1000;

const HCMC_DISTRICTS = [
  'TP. Thủ Đức',
  'Quận 1',
  'Quận 3',
  'Quận 4',
  'Quận 5',
  'Quận 6',
  'Quận 7',
  'Quận 8',
  'Quận 10',
  'Quận 11',
  'Quận 12',
  'Bình Tân',
  'Bình Thạnh',
  'Gò Vấp',
  'Phú Nhuận',
  'Tân Bình',
  'Tân Phú',
  'Bình Chánh',
  'Cần Giờ',
  'Củ Chi',
  'Hóc Môn',
  'Nhà Bè',
];

const SKILL_LABELS = {
  all: 'Mọi trình độ',
  beginner: 'Mới chơi',
  intermediate: 'Trung bình',
  advanced: 'Khá / Giỏi',
};

const SKILL_WEIGHT = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
};

const STATUS_LABELS = {
  open: 'Đang mở',
  full: 'Đã đủ',
  done: 'Đã xong',
  cancelled: 'Đã hủy',
};

const SPORTS_META = [
  { code: 'football', name: 'Bóng đá', icon: 'fa-futbol', color: 'from-emerald-600 to-teal-700', tag: 'Sân 5 / 7 / 11' },
  { code: 'basketball', name: 'Bóng rổ', icon: 'fa-basketball', color: 'from-orange-500 to-rose-600', tag: '3x3 / 5x5' },
  { code: 'badminton', name: 'Cầu lông', icon: 'fa-feather', color: 'from-sky-600 to-indigo-700', tag: 'Đơn / Đôi' },
  { code: 'pickleball', name: 'Pickleball', icon: 'fa-table-tennis-paddle-ball', color: 'from-pink-600 to-brandNavy', tag: 'Sân chuẩn' },
  { code: 'tennis', name: 'Tennis (Quần vợt)', icon: 'fa-baseball', color: 'from-indigo-600 to-purple-700', tag: 'Đơn / Đôi' },
  { code: 'swimming', name: 'Bơi lội', icon: 'fa-person-swimming', color: 'from-cyan-600 to-blue-700', tag: 'Hồ 25m / 50m' },
];

const SIX_STEPS = [
  { num: '01', title: 'Chọn môn yêu thích', desc: 'Bóng đá, Bóng rổ, Cầu lông, Pickleball, Tennis (Quần vợt) hoặc Bơi lội.', icon: 'fa-bullseye', actionTab: 'home' },
  { num: '02', title: 'Lọc theo khu vực & trình độ', desc: 'Tìm đúng nhóm cùng năng lực để trận đấu vui vẻ, cân bằng.', icon: 'fa-sliders', actionTab: 'dashboard' },
  { num: '03', title: 'Tra cứu sân & định vị', desc: 'Tìm sân theo môn/quận, xem thông tin liên hệ và chỉ đường Google Maps.', icon: 'fa-location-dot', actionTab: 'venues' },
  { num: '04', title: 'Đăng ký suất & chat nội bộ', desc: 'Giữ chỗ ngay, trao đổi trực tiếp trong phòng chat dành riêng cho thành viên.', icon: 'fa-bolt', actionTab: 'dashboard' },
  { num: '05', title: 'Chia đội cân trình & mời Zalo', desc: 'Chia đội/cặp cân trình độ và copy lời mời kèm link vào nhóm Zalo.', icon: 'fa-share-nodes', actionTab: 'dashboard' },
  { num: '06', title: 'Quản lý trạng thái nhóm', desc: 'Theo dõi nhóm Đang mở / Đã đủ / Đã hoàn thành / Đã hủy minh bạch.', icon: 'fa-shield-heart', actionTab: 'dashboard' },
];

const LEGACY_SKILL_TO_CODE = {
  'Mọi trình độ': 'all',
  'Mới chơi / Giao lưu': 'beginner',
  'Trung bình / Phong trào': 'intermediate',
  'Khá / Cạnh tranh': 'advanced',
  'Mới chơi': 'beginner',
  'Trung bình': 'intermediate',
  'Khá / Giỏi': 'advanced',
};

const DEFAULT_TOURNAMENTS = [
  {
    id: 'tm-1',
    title: 'Cúp Bóng Đá Sinh Viên Mở Rộng 2027',
    sport: 'Bóng đá',
    date: '24/01/2027 – 07/02/2027',
    venue: 'Sân thể thao Lam Sơn, Quận 5',
    format: 'Sân 7 người • Vòng bảng + Loại trực tiếp',
    fee: '1.200.000₫ / đội',
    prize: 'Cúp + Huy chương + 8.000.000₫',
    slotsTotal: 16,
    slotsUsed: 11,
  },
  {
    id: 'tm-2',
    title: 'Giải Cầu Lông Đôi Nam Nữ Phong Trào TP.HCM',
    sport: 'Cầu lông',
    date: '14/02/2027',
    venue: 'Rian Sports, Gò Vấp',
    format: 'Đôi nam nữ • Nhóm trình độ Phong trào',
    fee: '350.000₫ / cặp',
    prize: 'Vợt Yonex + 3.000.000₫',
    slotsTotal: 24,
    slotsUsed: 17,
  },
  {
    id: 'tm-3',
    title: 'TeamUP Pickleball Open Series #1',
    sport: 'Pickleball',
    date: '28/02/2027',
    venue: 'CLB TDTT Thành Thái, Quận 10',
    format: 'Đôi tự do • Bảng Mới chơi & Trung bình',
    fee: '400.000₫ / cặp',
    prize: 'Bộ vợt + Phụ kiện + 4.000.000₫',
    slotsTotal: 16,
    slotsUsed: 9,
  },
];

/* ==================== APPLICATION STATE ==================== */
let venues = [];
let products = [];
let venuesLoaded = false;
let productsLoaded = false;
let workerLoaded = false;
let workerLoadError = '';

let accounts = [];
let session = null;
let matches = [];
let matchReviews = {};
let matchReports = {};
let tournamentRegs = [];
let cart = [];
let orders = [];

let activeTab = 'home';
let selectedVenueId = null;
let showVenueRadar = true;
let venueLeafletMap = null;
let venueMarkersLayer = null;
let venueMarkersById = new Map();
let pendingVenueGeo = null;

let activeShopSport = 'ALL';
let activeShopSub = 'ALL';

let activeDetailMatchId = null;
let activeDetailData = null;
let detailChatTimer = null;
let detailChatLastId = 0;
let detailChatLoading = false;
let detailChatViewerPid = null;
let activeDetailDraftText = '';

let activeReviewMatchId = null;
let activeReviewRating = 5;
let activeTournamentId = null;
let activeProductId = null;
let activeProductColor = '';
let activeProductSize = '';
let activeProductQty = 1;

let pendingOtpCode = null;
let pendingOtpPhone = '';
let pendingOtpExpiresAt = 0;
let pendingOtpCooldownUntil = 0;
let otpVerifiedForPhone = '';

let profileOtpCode = null;
let profileOtpExpiresAt = 0;
let profileOtpCooldownUntil = 0;

let isChangePhoneOpen = false;
let changePhoneDraftValue = '';
let changePhoneOtpCode = null;
let changePhoneOtpTarget = '';
let changePhoneOtpExpiresAt = 0;
let changePhoneOtpCooldownUntil = 0;
let changePhoneOtpStatusText = '';
let changePhoneOtpStatusType = 'info';
let changePhoneSending = false;
let changePhoneSubmitting = false;

let currentDealProduct = null;
let toastTimer = null;

/* ==================== UTILITIES ==================== */
function safeReadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Bỏ qua nếu bộ nhớ trình duyệt đầy hoặc bị chặn
  }
}

function readMapStorage(key) {
  const val = safeReadJson(key, {});
  return val && typeof val === 'object' && !Array.isArray(val) ? val : {};
}

function writeMapStorage(key, map) {
  safeWriteJson(key, map);
}

function getHostToken(matchId) {
  return readMapStorage(TEAMUP_CONFIG.HOST_TOKENS_KEY)[String(matchId)] || '';
}

function saveHostToken(matchId, token) {
  const map = readMapStorage(TEAMUP_CONFIG.HOST_TOKENS_KEY);
  const key = String(matchId);
  if (token) map[key] = token;
  else delete map[key];
  writeMapStorage(TEAMUP_CONFIG.HOST_TOKENS_KEY, map);
}

function getMemberToken(matchId) {
  return readMapStorage(TEAMUP_CONFIG.MEMBER_TOKENS_KEY)[String(matchId)] || '';
}

function saveMemberToken(matchId, token) {
  const map = readMapStorage(TEAMUP_CONFIG.MEMBER_TOKENS_KEY);
  const key = String(matchId);
  if (token) map[key] = token;
  else delete map[key];
  writeMapStorage(TEAMUP_CONFIG.MEMBER_TOKENS_KEY, map);
}

// Hook gắn Bearer token khi triển khai Auth phía Worker (REQUIRE_AUTH = "true")
function getAuthAccessToken() {
  return session?.accessToken || '';
}

function getAuthHeaders(matchId) {
  const headers = {};
  const accessToken = getAuthAccessToken();
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (matchId !== undefined && matchId !== null) {
    const hostToken = getHostToken(matchId);
    const memberToken = getMemberToken(matchId);
    if (hostToken) headers['X-Host-Token'] = hostToken;
    if (memberToken) headers['X-Member-Token'] = memberToken;
  }
  return headers;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Dùng cho tham số truyền vào inline handler để an toàn trước dấu nháy/backslash
function escapeJsArg(value) {
  return escapeHtml(JSON.stringify(String(value ?? '')));
}

function formatVND(amount) {
  const n = Number(amount) || 0;
  return n.toLocaleString('vi-VN') + '₫';
}

function formatDateTime(iso) {
  if (!iso) return 'Chưa rõ giờ';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatChatTime(sqliteUtc) {
  if (!sqliteUtc) return '';
  const raw = String(sqliteUtc);
  const iso = raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  });
}

function formatWait(seconds) {
  const s = Math.max(1, Number(seconds) || 0);
  if (s >= 60) return `${Math.ceil(s / 60)} phút`;
  return `${s} giây`;
}

function normalizeVi(str = '') {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getSportMeta(sportKey) {
  const raw = String(sportKey || '').trim();
  const norm = normalizeVi(raw);
  return (
    SPORTS_META.find((s) => s.code === raw.toLowerCase() || s.name === raw || normalizeVi(s.name) === norm) ||
    (norm.includes('tennis') || norm.includes('quan vot') ? SPORTS_META.find((s) => s.code === 'tennis') : null) ||
    (norm.includes('boi') || norm.includes('swim') ? SPORTS_META.find((s) => s.code === 'swimming') : null) ||
    SPORTS_META[0]
  );
}

function sportCode(key) {
  return getSportMeta(key)?.code || 'football';
}

function sportLabel(key) {
  return getSportMeta(key)?.name || String(key || '');
}

function skillLabel(key) {
  if (!key) return SKILL_LABELS.all;
  return SKILL_LABELS[key] || SKILL_LABELS[LEGACY_SKILL_TO_CODE[key]] || String(key);
}

function toSkillCode(value) {
  const raw = String(value || '').trim();
  if (SKILL_LABELS[raw]) return raw;
  return LEGACY_SKILL_TO_CODE[raw] || 'intermediate';
}

function normalizeStatus(status) {
  const s = String(status || 'open').trim().toLowerCase();
  if (s === 'completed') return 'done';
  return STATUS_LABELS[s] ? s : 'open';
}

function statusLabel(status) {
  return STATUS_LABELS[normalizeStatus(status)] || 'Đang mở';
}

function normalizeVnPhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('84') && digits.length === 11) {
    digits = '0' + digits.slice(2);
  }
  return digits;
}

function toIsoWithVnOffset(localValue) {
  if (!localValue) return '';
  const base = localValue.length === 16 ? `${localValue}:00` : localValue;
  return `${base}+07:00`;
}

function getDefaultDateTimeLocal() {
  const d = new Date();
  d.setHours(d.getHours() + 2, 0, 0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}

function encodePasswordDemo(password) {
  const str = String(password || '');
  if (typeof TextEncoder !== 'undefined') {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    bytes.forEach((b) => {
      bin += String.fromCharCode(b);
    });
    return btoa(bin);
  }
  return btoa(encodeURIComponent(str));
}

function isSafeMapsUrl(raw) {
  if (!raw) return false;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const host = u.hostname.toLowerCase();
    return (
      host === 'maps.app.goo.gl' ||
      host === 'goo.gl' ||
      host === 'maps.google.com' ||
      host === 'maps.google.com.vn' ||
      ((host === 'google.com' ||
        host === 'www.google.com' ||
        host === 'google.com.vn' ||
        host === 'www.google.com.vn') &&
        u.pathname.startsWith('/maps'))
    );
  } catch {
    return false;
  }
}

function getGoogleMapsDirectionsUrl(place) {
  const lat = place?.lat ?? place?.location_lat;
  const lng = place?.lng ?? place?.location_lng;
  const hasCoords =
    lat !== null && lat !== undefined && lat !== '' &&
    lng !== null && lng !== undefined && lng !== '' &&
    Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));

  if (hasCoords) {
    return `https://www.google.com/maps/dir/?api=1&destination=${Number(lat)},${Number(lng)}`;
  }
  const mapsUrl = place?.mapsUrl || place?.maps_url || '';
  if (mapsUrl && isSafeMapsUrl(mapsUrl)) {
    return mapsUrl;
  }
  const name = place?.venueName || place?.venue_name || place?.name || '';
  const addr = place?.location || place?.address || place?.venue || '';
  const district = place?.district || place?.area || '';
  const queryParts = [name, addr, district, 'TP. Hồ Chí Minh'].filter(Boolean);
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryParts.join(', '))}`;
}

function fallbackImageDataUri(label = 'TEAMUP', bg1 = '#161B64', bg2 = '#E11D48') {
  const safeText = String(label || 'TEAMUP').slice(0, 26)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs>
    <rect width="640" height="360" fill="url(#g)"/>
    <circle cx="520" cy="70" r="90" fill="rgba(255,255,255,0.08)"/>
    <circle cx="110" cy="310" r="110" fill="rgba(255,255,255,0.08)"/>
    <text x="50%" y="48%" dominant-baseline="middle" text-anchor="middle" fill="rgba(255,255,255,0.92)" font-family="system-ui,sans-serif" font-weight="800" font-size="30">TEAMUP</text>
    <text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" fill="rgba(255,255,255,0.82)" font-family="system-ui,sans-serif" font-weight="600" font-size="18">${safeText}</text>
  </svg>`;
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

function handleBrokenImg(imgEl, fallbackLabel) {
  if (!imgEl || imgEl.dataset.fallbackApplied === '1') return;
  imgEl.dataset.fallbackApplied = '1';
  imgEl.src = fallbackImageDataUri(fallbackLabel || 'TEAMUP');
}

function splitVenueDisplay(match) {
  const venueName = String(match?.venue_name || match?.venueName || '').trim();
  const location = String(match?.location || '').trim();
  if (venueName) return { name: venueName, address: location };
  if (location.includes(' — ')) {
    const idx = location.indexOf(' — ');
    return { name: location.slice(0, idx).trim(), address: location.slice(idx + 3).trim() };
  }
  return { name: '', address: location || String(match?.venue || '').trim() };
}

function splitVenueInput(rawVenue, district) {
  const text = String(rawVenue || '').trim();
  if (text.includes(' — ')) {
    const idx = text.indexOf(' — ');
    return {
      venueName: text.slice(0, idx).trim(),
      location: text.slice(idx + 3).trim(),
    };
  }
  const parenMatch = text.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
  if (parenMatch) {
    return {
      venueName: parenMatch[1].trim(),
      location: parenMatch[2].trim(),
    };
  }
  return {
    venueName: text,
    location: String(district || '').trim() || 'TP. Hồ Chí Minh',
  };
}

function showToast(message, type = 'success') {
  const box = document.getElementById('toast');
  const text = document.getElementById('toastText');
  const icon = document.getElementById('toastIcon');
  if (!box || !text || !icon) return;

  text.textContent = message;
  icon.className = type === 'error'
    ? 'fa-solid fa-circle-exclamation text-rose-400'
    : type === 'info'
      ? 'fa-solid fa-circle-info text-sky-400'
      : 'fa-solid fa-circle-check text-emerald-400';

  box.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.add('hidden'), 3400);
}

async function copyTextToClipboard(text, successMsg, fallbackPromptLabel = 'Sao chép nội dung:') {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
      return;
    }
  } catch {
    // Fallback bên dưới
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    if (ok) {
      showToast(successMsg);
      return;
    }
  } catch {
    // Fallback prompt
  }
  prompt(fallbackPromptLabel, text);
}

/* ==================== WORKER API LAYER ==================== */
async function apiRequest(path, options = {}) {
  if (!TEAMUP_CONFIG.API_BASE_URL) {
    throw new Error('Chưa cấu hình URL Cloudflare Worker API.');
  }
  const headers = { ...(options.headers || {}) };
  const accessToken = getAuthAccessToken();
  if (accessToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${TEAMUP_CONFIG.API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    if (res.status === 429) {
      const retryAfter = Number(res.headers.get('Retry-After') || data?.retry_after_seconds || 60);
      const err = new Error(
        `${data?.error || 'Bạn thao tác quá nhanh.'} Vui lòng thử lại sau khoảng ${formatWait(retryAfter)}.`
      );
      err.status = 429;
      throw err;
    }
    const err = new Error(data?.error || `Lỗi kết nối máy chủ (${res.status}).`);
    err.status = res.status;
    err.code = data?.code || '';
    err.data = data;
    throw err;
  }
  return data;
}

function normalizeWorkerMatch(m, extra = {}) {
  const v = splitVenueDisplay(m);
  const fullVenue = v.name && v.address ? `${v.name} — ${v.address}` : (v.name || v.address || m.area || 'TP.HCM');
  const maxPlayers = Math.max(0, Number(m.max_players ?? m.maxPlayers) || 0);
  const playerCount = Math.max(0, Number(m.player_count ?? m.playerCount ?? (Array.isArray(extra.participants) ? extra.participants.length : 0)) || 0);
  const slotsLeft = m.slots_left !== undefined && m.slots_left !== null
    ? Math.max(0, Number(m.slots_left) || 0)
    : Math.max(0, maxPlayers - playerCount);
  const status = normalizeStatus(m.status);
  const sCode = sportCode(m.sport);
  const skCode = toSkillCode(m.skill_level || m.level);
  const hostToken = getHostToken(m.id);
  const memberToken = getMemberToken(m.id);

  return {
    id: String(m.id),
    numericId: m.id,
    isDemo: false,
    title: String(m.title || 'Buổi chơi thể thao'),
    sportCode: sCode,
    sport: sportLabel(sCode),
    skillCode: skCode,
    level: skillLabel(skCode),
    venueName: v.name,
    location: v.address,
    venue: fullVenue,
    district: String(m.area || 'TP.HCM'),
    lat: m.location_lat !== undefined && m.location_lat !== null && m.location_lat !== '' ? Number(m.location_lat) : null,
    lng: m.location_lng !== undefined && m.location_lng !== null && m.location_lng !== '' ? Number(m.location_lng) : null,
    mapsUrl: String(m.maps_url || ''),
    time: String(m.start_time || ''),
    maxPlayers,
    playerCount,
    slotsLeft,
    pricePerPerson: Math.max(0, Number(m.fee ?? m.pricePerPerson) || 0),
    note: String(m.note || ''),
    status,
    addressWarning: m.address_warning || null,
    creatorAckWarning: Boolean(m.creator_ack_warning),
    isHost: Boolean(extra.viewer?.is_host ?? hostToken),
    isParticipant: Boolean(extra.viewer?.is_participant ?? (hostToken || memberToken)),
    participants: Array.isArray(extra.participants) ? extra.participants : [],
    messageCount: Number(extra.message_count ?? m.message_count ?? 0) || 0,
    hostName: String(
      (Array.isArray(extra.participants) ? extra.participants.find((p) => p.is_host)?.name : '') ||
      m.host_name ||
      m.creator_display_name ||
      'Trưởng nhóm'
    ),
    hostId: m.host_id ? String(m.host_id) : '',
    createdAt: String(m.created_at || ''),
  };
}

// Dùng ?status=all để lấy đầy đủ cả open/full/done/cancelled từ Worker (mặc định Worker chỉ trả open/full)
async function fetchWorkerMatches({ silent = false } = {}) {
  const countText = document.getElementById('dashCountText');
  if (!silent && countText) countText.textContent = 'Đang tải...';
  workerLoadError = '';

  try {
    const data = await apiRequest('/matches?status=all');
    const list = Array.isArray(data?.matches) ? data.matches : [];
    matches = list.map((m) => normalizeWorkerMatch(m));
    workerLoaded = true;
    workerLoadError = '';
  } catch (err) {
    workerLoaded = false;
    workerLoadError = err?.message || 'Không thể kết nối Cloudflare Worker API.';
    matches = [];
    console.error('Lỗi tải danh sách từ Worker:', err);
  }

  updateBackendStatusBadge();
  renderHome();
  renderDashboard();
  if (activeTab === 'profile') renderProfile();
}

async function retryLoadWorkerMatches() {
  await fetchWorkerMatches();
  if (workerLoaded) {
    showToast('Đã đồng bộ lại dữ liệu từ Cloudflare Worker!');
  } else {
    showToast(workerLoadError || 'Vẫn chưa kết nối được máy chủ.', 'error');
  }
}

/* ==================== INITIALIZATION ==================== */
function hydrateLocalState() {
  accounts = safeReadJson(STORAGE_KEYS.ACCOUNTS, []);
  session = typeof loadSharedSession === 'function'
    ? loadSharedSession()
    : safeReadJson(STORAGE_KEYS.SESSION, null);
  matchReviews = safeReadJson(STORAGE_KEYS.REVIEWS, {});
  matchReports = safeReadJson(STORAGE_KEYS.REPORTS, {});
  tournamentRegs = safeReadJson(STORAGE_KEYS.TOURNAMENT_REGS, []);
  cart = safeReadJson(STORAGE_KEYS.CART, []);
  orders = safeReadJson(STORAGE_KEYS.ORDERS, []);
  matches = [];
}

async function loadStaticData() {
  const [venuesRes, productsRes] = await Promise.allSettled([
    fetch('./data/venues.json', { cache: 'no-store' }),
    fetch('./data/products.json', { cache: 'no-store' }),
  ]);

  let hasError = false;

  if (venuesRes.status === 'fulfilled' && venuesRes.value.ok) {
    try {
      const data = await venuesRes.value.json();
      venues = Array.isArray(data) ? data : (Array.isArray(data?.venues) ? data.venues : []);
      venuesLoaded = true;
    } catch (err) {
      console.error('Lỗi phân tích venues.json:', err);
      venues = [];
      venuesLoaded = false;
      hasError = true;
    }
  } else {
    venues = [];
    venuesLoaded = false;
    hasError = true;
  }

  if (productsRes.status === 'fulfilled' && productsRes.value.ok) {
    try {
      const data = await productsRes.value.json();
      products = Array.isArray(data) ? data : (Array.isArray(data?.products) ? data.products : []);
      productsLoaded = true;
    } catch (err) {
      console.error('Lỗi phân tích products.json:', err);
      products = [];
      productsLoaded = false;
      hasError = true;
    }
  } else {
    products = [];
    productsLoaded = false;
    hasError = true;
  }

  if (hasError) {
    const banner = document.getElementById('dataLoadBanner');
    if (banner) banner.classList.remove('hidden');
  }
}

function populateSelectOptions() {
  const dashSport = document.getElementById('dashSportFilter');
  const dashType = document.getElementById('dashTypeFilter');
  const dashLevel = document.getElementById('dashLevelFilter');
  const venueSport = document.getElementById('venueSportFilter');
  const venueArea = document.getElementById('venueAreaFilter');
  const hostSport = document.getElementById('hostSport');
  const hostDistrict = document.getElementById('hostDistrict');
  const regSport = document.getElementById('regSport');
  const venueDatalist = document.getElementById('venueDatalist');

  const sportOptionsByName = SPORTS_META.map(
    (s) => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)}</option>`
  ).join('');
  const sportOptionsByCode = SPORTS_META.map(
    (s) => `<option value="${escapeHtml(s.code)}">${escapeHtml(s.name)}</option>`
  ).join('');

  if (dashSport) {
    dashSport.innerHTML = `<option value="ALL">Tất cả môn thể thao</option>${sportOptionsByCode}`;
  }
  if (dashType) {
    dashType.innerHTML = `
      <option value="OPEN">Đang mở nhận người</option>
      <option value="FULL">Đã đủ người</option>
      <option value="COMPLETED">Đã hoàn thành</option>
      <option value="CANCELLED">Đã hủy</option>
      <option value="ALL">Tất cả trạng thái</option>
    `;
  }
  if (dashLevel) {
    dashLevel.innerHTML = `
      <option value="ALL">Mọi trình độ</option>
      <option value="beginner">Mới chơi</option>
      <option value="intermediate">Trung bình</option>
      <option value="advanced">Khá / Giỏi</option>
    `;
  }
  if (venueSport) {
    venueSport.innerHTML = `<option value="ALL">Tất cả bộ môn</option>${sportOptionsByCode}`;
  }
  if (hostSport) {
    hostSport.innerHTML = sportOptionsByCode;
  }
  if (regSport) {
    regSport.innerHTML = sportOptionsByName;
  }

  if (hostDistrict && hostDistrict.tagName === 'SELECT') {
    hostDistrict.innerHTML = `<option value="">-- Chọn quận / huyện --</option>` +
      HCMC_DISTRICTS.map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('');
  }

  const venueAreas = venues.map((v) => String(v.area || v.district || '').trim()).filter(Boolean);
  const uniqueAreas = [...new Set(venueAreas)].sort((a, b) => a.localeCompare(b, 'vi'));
  if (venueArea) {
    venueArea.innerHTML = `<option value="ALL">Tất cả khu vực</option>` +
      uniqueAreas.map((a) => `<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`).join('');
  }

  if (venueDatalist) {
    venueDatalist.innerHTML = venues
      .map((v) => {
        const label = v.address ? `${v.name} — ${v.address}` : `${v.name}${v.district ? ` (${v.district})` : ''}`;
        return `<option value="${escapeHtml(label)}"></option>`;
      })
      .join('');
  }
}

function applySavedDarkMode() {
  const isDark = localStorage.getItem(STORAGE_KEYS.DARK_MODE) === '1';
  document.documentElement.classList.toggle('dark', isDark);
  const icon = document.getElementById('darkModeIcon');
  if (icon) icon.className = isDark ? 'fa-solid fa-sun text-sm' : 'fa-solid fa-moon text-sm';
}

function toggleDarkMode() {
  const isDark = document.documentElement.classList.toggle('dark');
  localStorage.setItem(STORAGE_KEYS.DARK_MODE, isDark ? '1' : '0');
  const icon = document.getElementById('darkModeIcon');
  if (icon) icon.className = isDark ? 'fa-solid fa-sun text-sm' : 'fa-solid fa-moon text-sm';
}

function updateBackendStatusBadge() {
  const el = document.getElementById('backendStatusText');
  if (!el) return;
  if (!TEAMUP_CONFIG.API_BASE_URL) {
    el.textContent = 'Chưa cấu hình URL Cloudflare Worker API';
  } else if (workerLoaded) {
    el.textContent = `Đã kết nối Cloudflare Worker (${matches.length} nhóm)`;
  } else if (workerLoadError) {
    el.textContent = 'Không kết nối được Cloudflare Worker API';
  } else {
    el.textContent = 'Đang kết nối Cloudflare Worker API...';
  }
}

function bindStaticListenersOnce() {
  const hostVenueInput = document.getElementById('hostVenue');
  if (hostVenueInput && hostVenueInput.dataset.geoBound !== '1') {
    hostVenueInput.dataset.geoBound = '1';
    hostVenueInput.addEventListener('input', () => {
      pendingVenueGeo = null;
    });
  }
}

function applyWorkerAuthSession(user, sessionInfo, extra = {}) {
  if (typeof normalizeAuthSession !== 'function' || typeof saveSharedSession !== 'function') {
    throw new Error('Không tải được auth-api.js. Vui lòng kiểm tra thứ tự thẻ <script>.');
  }
  const normalized = normalizeAuthSession(user, sessionInfo);
  if (!normalized) {
    throw new Error('Máy chủ không trả về phiên đăng nhập hợp lệ.');
  }
  const merged = {
    ...normalized,
    sport: extra.sport !== undefined ? extra.sport : (session?.sport || ''),
    level: normalized.defaultSkillLevel || extra.level || 'intermediate',
  };
  session = merged;
  saveSharedSession(merged);
  return merged;
}

async function syncSessionWithWorker() {
  if (!session) return;
  if (!session.accessToken) {
    // Dọn phiên cục bộ cũ chưa có Bearer token từ Worker để tránh lỗi 401
    session = null;
    if (typeof saveSharedSession === 'function') saveSharedSession(null);
    else {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
      sessionStorage.removeItem(STORAGE_KEYS.SESSION);
    }
    return;
  }
  if (typeof TEAMUP_AUTH_API === 'undefined') return;
  try {
    const res = await TEAMUP_AUTH_API.getMe();
    if (res?.user) {
      applyWorkerAuthSession(res.user, {
        token: session.accessToken,
        remember_me: session.rememberMe,
        expires_at: session.tokenExpiresAt,
      });
    }
  } catch (err) {
    if (err?.status === 401) {
      session = null;
      if (typeof saveSharedSession === 'function') saveSharedSession(null);
    }
  }
}
async function initApp() {
  applySavedDarkMode();
  hydrateLocalState();
  bindStaticListenersOnce();
  updateBackendStatusBadge();

  await Promise.all([
  loadStaticData(),
  syncSessionWithWorker().then(() => fetchWorkerMatches({ silent: true })),
]);
  populateSelectOptions();
  renderHeaderAuth();
  updateCartBadges();
  renderHome();
  renderDashboard();
  renderVenues();
  renderTournaments();
  renderShopControls();
  renderShop();
  renderProfile();

  const params = new URLSearchParams(window.location.search);
  const sharedMatchId = params.get('match');
  const sharedSport = params.get('sport');
  const sharedVenue = params.get('venue');

  if (sharedMatchId) {
    switchTab('dashboard');
    openMatchDetailModal(sharedMatchId);
  } else if (sharedVenue) {
    switchTab('venues');
    const matchedVenue = venues.find((v) => String(v.id) === String(sharedVenue));
    if (matchedVenue) selectRadarVenue(matchedVenue.id);
  } else if (sharedSport) {
    jumpToSportMatches(sharedSport);
  }
}

/* ==================== NAVIGATION ==================== */
function switchTab(tabName) {
  activeTab = tabName;
  document.querySelectorAll('.tab-content').forEach((sec) => sec.classList.remove('active'));
  const target = document.getElementById('tab-' + tabName);
  if (target) target.classList.add('active');

  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.classList.toggle('nav-pill-active', btn.dataset.nav === tabName);
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (tabName === 'profile') renderProfile();
  if (tabName === 'dashboard') renderDashboard();
  if (tabName === 'venues') {
    renderVenues();
    if (venueLeafletMap) {
      setTimeout(() => venueLeafletMap.invalidateSize(), 120);
    }
  }
  if (tabName === 'shop') renderShop();
}

function jumpToSportMatches(sportValue) {
  switchTab('dashboard');
  const sel = document.getElementById('dashSportFilter');
  if (sel) {
    const code = sportCode(sportValue);
    sel.value = Array.from(sel.options).some((o) => o.value === code) ? code : sportValue;
  }
  renderDashboard();
}

/* ==================== HEADER AUTH ==================== */
function renderHeaderAuth() {
  const area = document.getElementById('headerAuthArea');
  if (!area) return;

  if (session) {
    const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(session.fullName)}&background=161B64&color=fff&bold=true`;
    const badgeDot = session.phoneVerified
      ? '<i class="fa-solid fa-circle-check text-emerald-500 text-[10px]" title="Đã xác minh SĐT"></i>'
      : '<i class="fa-solid fa-circle-exclamation text-amber-500 text-[10px]" title="Chưa xác minh SĐT"></i>';
    area.innerHTML = `
      <button type="button" onclick="switchTab('profile')" class="flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition">
        <img src="${avatarUrl}" alt="${escapeHtml(session.fullName)}" class="w-7 h-7 rounded-full object-cover" />
        <span class="hidden sm:inline text-xs font-bold text-slate-800 dark:text-white max-w-[110px] truncate">${escapeHtml(session.fullName)}</span>
        ${badgeDot}
      </button>
    `;
  } else {
    area.innerHTML = `
      <button type="button" onclick="openAuthModal('login')" class="px-3.5 py-2 rounded-xl bg-brandNavy hover:bg-brandNavyDark text-white text-xs sm:text-sm font-bold shadow-sm transition">
        Đăng nhập
      </button>
    `;
  }
}

/* ==================== AUTH MODAL & SIMULATED OTP ==================== */
function openAuthModal(defaultTab = 'login') {
  const modal = document.getElementById('authModal');
  if (modal) modal.classList.remove('hidden');
  switchAuthTab(defaultTab);
}

function closeAuthModal() {
  const modal = document.getElementById('authModal');
  if (modal) modal.classList.add('hidden');
}

function switchAuthTab(tab) {
  const loginForm = document.getElementById('loginForm');
  const regForm = document.getElementById('registerForm');
  const btnLogin = document.getElementById('authTabLogin');
  const btnReg = document.getElementById('authTabRegister');
  if (!loginForm || !regForm || !btnLogin || !btnReg) return;

  const isLogin = tab === 'login';
  loginForm.classList.toggle('hidden', !isLogin);
  regForm.classList.toggle('hidden', isLogin);

  btnLogin.className = isLogin
    ? 'py-2 rounded-xl text-sm font-bold bg-white dark:bg-slate-900 text-brandNavy dark:text-white shadow-sm'
    : 'py-2 rounded-xl text-sm font-bold text-slate-500 dark:text-slate-400';
  btnReg.className = !isLogin
    ? 'py-2 rounded-xl text-sm font-bold bg-white dark:bg-slate-900 text-brandNavy dark:text-white shadow-sm'
    : 'py-2 rounded-xl text-sm font-bold text-slate-500 dark:text-slate-400';
}

async function sendRegisterOtp() {
  const phoneInput = document.getElementById('regPhone');
  const phone = normalizeVnPhone(phoneInput?.value || '');
  const status = document.getElementById('regOtpStatus');

  if (!VN_PHONE_REGEX.test(phone)) {
    showToast('Vui lòng nhập SĐT di động Việt Nam hợp lệ (10 số).', 'error');
    if (phoneInput) phoneInput.focus();
    return;
  }
  if (Date.now() < pendingOtpCooldownUntil) {
    const remain = Math.ceil((pendingOtpCooldownUntil - Date.now()) / 1000);
    showToast(`Vui lòng chờ ${remain} giây trước khi gửi lại mã OTP.`, 'info');
    return;
  }
  if (typeof TEAMUP_AUTH_API === 'undefined') {
    showToast('Không tải được auth-api.js.', 'error');
    return;
  }

  if (phoneInput) phoneInput.value = phone;
  if (status) {
    status.textContent = 'Đang tạo mã OTP từ máy chủ...';
    status.className = 'text-[11px] font-bold text-brandNavy dark:text-indigo-300';
  }

  try {
    const res = await TEAMUP_AUTH_API.sendOtp(phone, 'register');
    const ttlSec = Number(res?.expires_in_seconds || 60);
    const cdSec = Number(res?.resend_after_seconds || 15);
    pendingOtpCode = res?.demo_otp || null;
    pendingOtpPhone = phone;
    pendingOtpExpiresAt = Date.now() + ttlSec * 1000;
    pendingOtpCooldownUntil = Date.now() + cdSec * 1000;
    otpVerifiedForPhone = '';

    if (res?.demo_otp) {
      if (status) {
        status.textContent = `Mã OTP demo: ${res.demo_otp} (hiệu lực ${ttlSec} giây).`;
        status.className = 'text-[11px] font-bold text-brandNavy dark:text-indigo-300';
      }
      showToast(`Mã OTP demo: ${res.demo_otp}`, 'info');
    } else {
      if (status) {
        status.textContent = res?.message || `Đã gửi mã OTP đến ${phone} (hiệu lực ${ttlSec} giây).`;
        status.className = 'text-[11px] font-bold text-brandNavy dark:text-indigo-300';
      }
      showToast(res?.message || 'Đã gửi mã OTP!', 'info');
    }
  } catch (err) {
    if (status) {
      status.textContent = err.message || 'Không thể gửi mã OTP.';
      status.className = 'text-[11px] font-bold text-rose-600 dark:text-rose-400';
    }
    showToast(err.message || 'Không thể gửi mã OTP.', 'error');
  }
}

function verifyRegisterOtp() {
  const phone = normalizeVnPhone(document.getElementById('regPhone')?.value || '');
  const entered = (document.getElementById('regOtpInput')?.value || '').trim();
  const status = document.getElementById('regOtpStatus');

  if (!pendingOtpPhone || Date.now() > pendingOtpExpiresAt) {
    pendingOtpCode = null;
    pendingOtpPhone = '';
    if (status) {
      status.textContent = 'Chưa có mã hoặc mã OTP đã hết hạn. Vui lòng lấy mã mới.';
      status.className = 'text-[11px] font-bold text-rose-600 dark:text-rose-400';
    }
    showToast('Mã OTP chưa có hoặc đã hết hạn.', 'error');
    return;
  }
  if (phone !== pendingOtpPhone) {
    showToast('Số điện thoại vừa thay đổi. Vui lòng lấy mã OTP lại.', 'error');
    return;
  }
  if (!/^\d{6}$/.test(entered)) {
    showToast('Mã OTP phải gồm đúng 6 chữ số.', 'error');
    return;
  }
  if (pendingOtpCode && entered !== pendingOtpCode) {
    if (status) {
      status.textContent = 'Mã OTP chưa đúng. Vui lòng kiểm tra lại.';
      status.className = 'text-[11px] font-bold text-rose-600 dark:text-rose-400';
    }
    showToast('Mã OTP chưa chính xác.', 'error');
    return;
  }

  otpVerifiedForPhone = phone;
  if (status) {
    status.textContent = '✓ Mã hợp lệ — bấm Đăng ký ngay (máy chủ sẽ xác thực OTP khi tạo tài khoản).';
    status.className = 'text-[11px] font-bold text-emerald-600 dark:text-emerald-400';
  }
  showToast('Mã OTP hợp lệ, bấm Đăng ký để hoàn tất!');
}

async function handleRegisterAccount(event) {
  event.preventDefault();
  const fullName = (document.getElementById('regFullName')?.value || '').trim();
  const email = (document.getElementById('regEmail')?.value || '').trim().toLowerCase();
  const phone = normalizeVnPhone(document.getElementById('regPhone')?.value || '');
  const sport = document.getElementById('regSport')?.value || 'Bóng đá';
  const level = document.getElementById('regLevel')?.value || 'Trung bình / Phong trào';
  const password = document.getElementById('regPassword')?.value || '';
  const otp = (document.getElementById('regOtpInput')?.value || '').trim();
  const submitBtn = event.target?.querySelector?.('button[type="submit"]');

  if (!fullName || !email) {
    showToast('Vui lòng điền đầy đủ Họ tên và Email.', 'error');
    return;
  }
  if (!VN_PHONE_REGEX.test(phone)) {
    showToast('Số điện thoại di động Việt Nam không hợp lệ.', 'error');
    return;
  }
  if (password.length < 6) {
    showToast('Mật khẩu cần tối thiểu 6 ký tự.', 'error');
    return;
  }
  if (!/^\d{6}$/.test(otp) || (pendingOtpPhone && pendingOtpPhone !== phone)) {
    showToast('Vui lòng lấy mã OTP cho số điện thoại này và nhập đủ 6 số trước khi đăng ký.', 'error');
    return;
  }
  if (pendingOtpExpiresAt && Date.now() > pendingOtpExpiresAt) {
    otpVerifiedForPhone = '';
    showToast('Mã OTP đã hết hạn. Vui lòng lấy mã mới rồi đăng ký lại.', 'error');
    return;
  }
  if (typeof TEAMUP_AUTH_API === 'undefined') {
    showToast('Không tải được auth-api.js.', 'error');
    return;
  }

  if (submitBtn) submitBtn.disabled = true;
  try {
    const res = await TEAMUP_AUTH_API.register({
      phone,
      email,
      password,
      display_name: fullName,
      default_skill_level: toSkillCode(level),
      otp,
      remember_me: true,
    });
    applyWorkerAuthSession(res.user, res.session, { sport: sportLabel(sport) });
    pendingOtpCode = null;
    pendingOtpPhone = '';
    pendingOtpExpiresAt = 0;
    otpVerifiedForPhone = '';

    closeAuthModal();
    renderHeaderAuth();
    renderProfile();
    await fetchWorkerMatches({ silent: true });
    showToast(`Chào mừng ${session.fullName} gia nhập TEAMUP!`);
  } catch (err) {
    if (String(err?.code || '').includes('OTP')) {
      otpVerifiedForPhone = '';
    }
    showToast(err.message || 'Không thể đăng ký tài khoản.', 'error');
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

async function handleLoginAccount(event) {
  event.preventDefault();
  const rawIdentifier = (document.getElementById('loginIdentifier')?.value || '').trim();
  const phoneCandidate = normalizeVnPhone(rawIdentifier);
  const identifier = VN_PHONE_REGEX.test(phoneCandidate)
    ? phoneCandidate
    : rawIdentifier.toLowerCase();
  const password = document.getElementById('loginPassword')?.value || '';
  const submitBtn = event.target?.querySelector?.('button[type="submit"]');

  if (!identifier || !password) {
    showToast('Vui lòng nhập Email/SĐT và mật khẩu.', 'error');
    return;
  }
  if (typeof TEAMUP_AUTH_API === 'undefined') {
    showToast('Không tải được auth-api.js.', 'error');
    return;
  }

  if (submitBtn) submitBtn.disabled = true;
  try {
    const res = await TEAMUP_AUTH_API.login({
      identifier,
      password,
      remember_me: true,
    });
    applyWorkerAuthSession(res.user, res.session);
    closeAuthModal();
    renderHeaderAuth();
    renderProfile();
    await fetchWorkerMatches({ silent: true });

    if (res?.needs_phone_verification || !session.phoneVerified) {
      showToast('Đăng nhập thành công! Hãy xác minh SĐT trong Hồ sơ để tạo/tham gia nhóm.', 'info');
      switchTab('profile');
    } else {
      showToast(`Đăng nhập thành công: ${session.fullName}`);
    }
  } catch (err) {
    showToast(err.message || 'Sai tài khoản hoặc mật khẩu.', 'error');
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

async function sendProfileOtp() {
  if (!session) return;
  const phone = normalizeVnPhone(session.phone);
  const status = document.getElementById('profileOtpStatus');
  if (!VN_PHONE_REGEX.test(phone)) {
    showToast('Số điện thoại trong hồ sơ chưa hợp lệ.', 'error');
    return;
  }
  if (Date.now() < profileOtpCooldownUntil) {
    const remain = Math.ceil((profileOtpCooldownUntil - Date.now()) / 1000);
    showToast(`Vui lòng chờ ${remain} giây trước khi gửi lại mã.`, 'info');
    return;
  }
  if (!session.accessToken || typeof TEAMUP_AUTH_API === 'undefined') {
    showToast('Vui lòng đăng nhập lại để đồng bộ với máy chủ.', 'error');
    return;
  }
  try {
    const res = await TEAMUP_AUTH_API.sendOtp(phone, 'verify_phone');
    const ttlSec = Number(res?.expires_in_seconds || 60);
    const cdSec = Number(res?.resend_after_seconds || 15);
    profileOtpCode = res?.demo_otp || null;
    profileOtpExpiresAt = Date.now() + ttlSec * 1000;
    profileOtpCooldownUntil = Date.now() + cdSec * 1000;
    if (status) {
      status.textContent = res?.demo_otp
        ? `Mã OTP demo: ${res.demo_otp} (hiệu lực ${ttlSec} giây).`
        : (res?.message || `Đã gửi mã OTP (hiệu lực ${ttlSec} giây).`);
      status.className = 'text-[11px] font-bold text-brandNavy dark:text-indigo-300';
    }
    showToast(res?.demo_otp ? `Mã OTP demo: ${res.demo_otp}` : 'Đã gửi mã OTP!', 'info');
  } catch (err) {
    if (status) {
      status.textContent = err.message || 'Không thể gửi mã OTP.';
      status.className = 'text-[11px] font-bold text-rose-600 dark:text-rose-400';
    }
    showToast(err.message || 'Không thể gửi mã OTP.', 'error');
  }
}

async function verifyProfileOtp() {
  if (!session) return;
  const phone = normalizeVnPhone(session.phone);
  const entered = (document.getElementById('profileOtpInput')?.value || '').trim();
  const status = document.getElementById('profileOtpStatus');
  if (!/^\d{6}$/.test(entered)) {
    if (status) {
      status.textContent = 'Vui lòng nhập đủ 6 chữ số OTP.';
      status.className = 'text-[11px] font-bold text-rose-600 dark:text-rose-400';
    }
    return;
  }
  if (!session.accessToken || typeof TEAMUP_AUTH_API === 'undefined') {
    showToast('Vui lòng đăng nhập lại để đồng bộ với máy chủ.', 'error');
    return;
  }
  try {
    const res = await TEAMUP_AUTH_API.verifyPhone({ phone, otp: entered });
    if (res?.user) {
      applyWorkerAuthSession(res.user, {
        token: session.accessToken,
        remember_me: session.rememberMe,
        expires_at: session.tokenExpiresAt,
      });
    } else {
      session.phoneVerified = true;
      session.phone_verified = true;
      session.verificationLevel = 'phone_verified';
      saveSharedSession(session);
    }
    profileOtpCode = null;
    renderHeaderAuth();
    renderProfile();
    showToast('Đã xác minh số điện thoại tài khoản!');
  } catch (err) {
    if (status) {
      status.textContent = err.message || 'Mã OTP không khớp hoặc đã hết hạn.';
      status.className = 'text-[11px] font-bold text-rose-600 dark:text-rose-400';
    }
    showToast(err.message || 'Xác minh OTP thất bại.', 'error');
  }
}

function resetChangePhoneState() {
  isChangePhoneOpen = false;
  changePhoneDraftValue = '';
  changePhoneOtpCode = null;
  changePhoneOtpTarget = '';
  changePhoneOtpExpiresAt = 0;
  changePhoneOtpStatusText = '';
  changePhoneOtpStatusType = 'info';
  changePhoneSending = false;
  changePhoneSubmitting = false;
}

function getChangePhoneStatusClass(type = 'info') {
  if (type === 'error') return 'text-[11px] font-bold text-rose-600 dark:text-rose-400';
  if (type === 'success') return 'text-[11px] font-bold text-emerald-600 dark:text-emerald-400';
  return 'text-[11px] font-bold text-brandNavy dark:text-indigo-300';
}

function setChangePhoneStatus(text, type = 'info') {
  changePhoneOtpStatusText = text || '';
  changePhoneOtpStatusType = type;
  const statusEl = document.getElementById('changePhoneOtpStatus');
  if (!statusEl) return;
  statusEl.textContent = changePhoneOtpStatusText;
  statusEl.className = `${getChangePhoneStatusClass(type)}${changePhoneOtpStatusText ? '' : ' hidden'}`;
}

function toggleChangePhonePanel(forceOpen) {
  if (!session) return;
  const nextOpen = typeof forceOpen === 'boolean' ? forceOpen : !isChangePhoneOpen;
  isChangePhoneOpen = nextOpen;

  if (!nextOpen) {
    changePhoneDraftValue = '';
    changePhoneOtpCode = null;
    changePhoneOtpTarget = '';
    changePhoneOtpExpiresAt = 0;
    setChangePhoneStatus('', 'info');
    const phoneInput = document.getElementById('changePhoneNewInput');
    const otpInput = document.getElementById('changePhoneOtpInput');
    if (phoneInput) phoneInput.value = '';
    if (otpInput) otpInput.value = '';
  }

  const panel = document.getElementById('changePhonePanel');
  const toggleBtn = document.getElementById('btnToggleChangePhone');
  if (panel) panel.classList.toggle('hidden', !nextOpen);
  if (toggleBtn) toggleBtn.textContent = nextOpen ? 'Đóng' : 'Đổi số';
  if (nextOpen) {
    const phoneInput = document.getElementById('changePhoneNewInput');
    if (phoneInput) phoneInput.focus();
  }
}

function onChangePhoneInputChange(value) {
  changePhoneDraftValue = String(value || '');
  const normalized = normalizeVnPhone(changePhoneDraftValue);
  if (changePhoneOtpTarget && normalized !== changePhoneOtpTarget) {
    setChangePhoneStatus('Số điện thoại mới đã thay đổi. Vui lòng lấy mã OTP cho số mới này.', 'info');
  }
}

async function sendChangePhoneOtp() {
  if (!session || changePhoneSending) return;
  const phoneInput = document.getElementById('changePhoneNewInput');
  const sendBtn = document.getElementById('btnSendChangePhoneOtp');
  const newPhone = normalizeVnPhone(phoneInput ? phoneInput.value : changePhoneDraftValue);
  changePhoneDraftValue = phoneInput ? phoneInput.value : changePhoneDraftValue;

  if (!VN_PHONE_REGEX.test(newPhone)) {
    setChangePhoneStatus('Số điện thoại mới không hợp lệ (10 chữ số di động VN).', 'error');
    showToast('Số điện thoại mới không hợp lệ (10 số VN).', 'error');
    if (phoneInput) phoneInput.focus();
    return;
  }

  const currentPhone = normalizeVnPhone(session.phone || '');
  if (currentPhone && newPhone === currentPhone && session.phoneVerified) {
    setChangePhoneStatus('Số điện thoại mới trùng với số hiện tại của bạn.', 'error');
    showToast('Vui lòng nhập số điện thoại khác số hiện tại.', 'error');
    if (phoneInput) phoneInput.focus();
    return;
  }

  if (Date.now() < changePhoneOtpCooldownUntil) {
    const remain = Math.ceil((changePhoneOtpCooldownUntil - Date.now()) / 1000);
    setChangePhoneStatus(`Vui lòng chờ ${remain} giây trước khi gửi lại mã OTP.`, 'info');
    showToast(`Vui lòng chờ ${remain} giây trước khi gửi lại mã.`, 'info');
    return;
  }

  const useWorkerAuth = Boolean(session.accessToken && typeof TEAMUP_AUTH_API !== 'undefined');
  if (useWorkerAuth) {
    changePhoneSending = true;
    if (sendBtn) sendBtn.disabled = true;
    setChangePhoneStatus('Đang tạo mã OTP cho số điện thoại mới...', 'info');
    try {
      const res = await TEAMUP_AUTH_API.sendOtp(newPhone, 'change_phone');
      const ttlSec = Number(res?.expires_in_seconds || 60);
      const cdSec = Number(res?.resend_after_seconds || 15);
      changePhoneOtpTarget = newPhone;
      changePhoneOtpCode = res?.demo_otp || null;
      changePhoneOtpExpiresAt = Date.now() + ttlSec * 1000;
      changePhoneOtpCooldownUntil = Date.now() + cdSec * 1000;

      if (res?.demo_otp) {
        setChangePhoneStatus(
          `Mã OTP demo cho số ${newPhone}: ${res.demo_otp} (hiệu lực ${ttlSec} giây).`,
          'info'
        );
        showToast(`Mã OTP demo: ${res.demo_otp}`, 'info');
      } else {
        setChangePhoneStatus(
          res?.message || `Đã gửi mã OTP đến số ${newPhone} (hiệu lực ${ttlSec} giây).`,
          'info'
        );
        showToast(res?.message || 'Đã gửi mã OTP!', 'info');
      }
    } catch (err) {
      setChangePhoneStatus(err.message || 'Không thể gửi mã OTP.', 'error');
      showToast(err.message || 'Không thể gửi mã OTP.', 'error');
    } finally {
      changePhoneSending = false;
      if (sendBtn) sendBtn.disabled = false;
    }
    return;
  }

  // Chế độ tài khoản cục bộ (localStorage demo)
  if (accounts.some((a) => a.id !== session.id && normalizeVnPhone(a.phone) === newPhone)) {
    setChangePhoneStatus('Số điện thoại này đã được liên kết với tài khoản khác.', 'error');
    showToast('Số điện thoại này đã được liên kết với tài khoản khác.', 'error');
    return;
  }

  changePhoneOtpTarget = newPhone;
  changePhoneOtpCode = String(Math.floor(100000 + Math.random() * 900000));
  changePhoneOtpExpiresAt = Date.now() + OTP_TTL_MS;
  changePhoneOtpCooldownUntil = Date.now() + OTP_COOLDOWN_MS;
  setChangePhoneStatus(
    `Mã OTP demo cho số ${newPhone}: ${changePhoneOtpCode} (hiệu lực 2 phút).`,
    'info'
  );
  showToast(`Mã OTP demo: ${changePhoneOtpCode}`, 'info');
}

async function confirmChangePhone() {
  if (!session || changePhoneSubmitting) return;
  const phoneInput = document.getElementById('changePhoneNewInput');
  const otpInput = document.getElementById('changePhoneOtpInput');
  const confirmBtn = document.getElementById('btnConfirmChangePhone');

  const oldPhone = normalizeVnPhone(session.phone || '');
  const newPhone = normalizeVnPhone(phoneInput ? phoneInput.value : changePhoneDraftValue);
  const enteredOtp = (otpInput?.value || '').trim();
  changePhoneDraftValue = phoneInput ? phoneInput.value : changePhoneDraftValue;

  if (!VN_PHONE_REGEX.test(newPhone)) {
    setChangePhoneStatus('Số điện thoại mới không hợp lệ (10 chữ số di động VN).', 'error');
    showToast('Số điện thoại mới không hợp lệ.', 'error');
    if (phoneInput) phoneInput.focus();
    return;
  }
  if (oldPhone && newPhone === oldPhone && session.phoneVerified) {
    setChangePhoneStatus('Số điện thoại mới trùng với số hiện tại của bạn.', 'error');
    showToast('Vui lòng nhập số điện thoại khác số hiện tại.', 'error');
    return;
  }
  if (!changePhoneOtpTarget || changePhoneOtpTarget !== newPhone) {
    setChangePhoneStatus('Vui lòng bấm "Lấy mã OTP" cho số điện thoại mới này trước khi xác nhận.', 'error');
    showToast('Hãy lấy mã OTP cho số điện thoại mới trước.', 'info');
    return;
  }
  if (!/^\d{6}$/.test(enteredOtp)) {
    setChangePhoneStatus('Mã OTP phải gồm đúng 6 chữ số.', 'error');
    showToast('Vui lòng nhập đủ 6 số OTP.', 'error');
    if (otpInput) otpInput.focus();
    return;
  }

  const useWorkerAuth = Boolean(session.accessToken && typeof TEAMUP_AUTH_API !== 'undefined');
  if (useWorkerAuth) {
    changePhoneSubmitting = true;
    if (confirmBtn) confirmBtn.disabled = true;
    try {
      const res = await TEAMUP_AUTH_API.changePhone({ phone: newPhone, otp: enteredOtp });
      const updatedUser = res?.user;
      if (updatedUser) {
        const normalized = typeof normalizeAuthSession === 'function'
          ? normalizeAuthSession(updatedUser, {
              token: session.accessToken,
              remember_me: session.rememberMe,
              expires_at: session.tokenExpiresAt,
            })
          : null;
        session = normalized
          ? { ...session, ...normalized }
          : {
              ...session,
              phone: updatedUser.phone || newPhone,
              phoneVerified: Boolean(updatedUser.phone_verified),
              phone_verified: Boolean(updatedUser.phone_verified),
              verificationLevel: updatedUser.verification_level || session.verificationLevel,
            };
      } else {
        session = {
          ...session,
          phone: newPhone,
          phoneVerified: true,
          phone_verified: true,
        };
      }

      if (typeof saveSharedSession === 'function') {
        saveSharedSession(session);
      } else {
        safeWriteJson(STORAGE_KEYS.SESSION, session);
      }

      const hostPhoneEl = document.getElementById('hostPhone');
      if (hostPhoneEl && (!hostPhoneEl.value || normalizeVnPhone(hostPhoneEl.value) === oldPhone)) {
        hostPhoneEl.value = newPhone;
      }

      resetChangePhoneState();
      renderHeaderAuth();
      renderProfile();
      showToast(`Đã đổi số điện thoại sang ${newPhone}!`);
    } catch (err) {
      setChangePhoneStatus(err.message || 'Không thể đổi số điện thoại.', 'error');
      showToast(err.message || 'Không thể đổi số điện thoại.', 'error');
    } finally {
      changePhoneSubmitting = false;
      if (confirmBtn) confirmBtn.disabled = false;
    }
    return;
  }

  // Chế độ tài khoản cục bộ (localStorage demo)
  if (!changePhoneOtpCode || Date.now() > changePhoneOtpExpiresAt) {
    changePhoneOtpCode = null;
    setChangePhoneStatus('Chưa có mã hoặc mã OTP đã hết hạn. Vui lòng bấm "Lấy mã OTP".', 'error');
    return;
  }
  if (enteredOtp !== changePhoneOtpCode) {
    setChangePhoneStatus('Mã OTP không khớp.', 'error');
    showToast('Mã OTP không chính xác.', 'error');
    return;
  }
  if (accounts.some((a) => a.id !== session.id && normalizeVnPhone(a.phone) === newPhone)) {
    setChangePhoneStatus('Số điện thoại này đã được liên kết với tài khoản khác.', 'error');
    showToast('Số điện thoại này đã được liên kết với tài khoản khác.', 'error');
    return;
  }

  const nextLevel = session.verificationLevel === 'kyc_verified' ? 'kyc_verified' : 'phone_verified';
  session = {
    ...session,
    phone: newPhone,
    phoneVerified: true,
    phone_verified: true,
    verificationLevel: nextLevel,
  };
  safeWriteJson(STORAGE_KEYS.SESSION, session);

  const idx = accounts.findIndex((a) => a.id === session.id);
  if (idx !== -1) {
    accounts[idx] = {
      ...accounts[idx],
      phone: newPhone,
      phoneVerified: true,
      verificationLevel: nextLevel,
    };
    safeWriteJson(STORAGE_KEYS.ACCOUNTS, accounts);
  }

  const hostPhoneEl = document.getElementById('hostPhone');
  if (hostPhoneEl && (!hostPhoneEl.value || normalizeVnPhone(hostPhoneEl.value) === oldPhone)) {
    hostPhoneEl.value = newPhone;
  }

  resetChangePhoneState();
  renderHeaderAuth();
  renderProfile();
  showToast(`Đã đổi số điện thoại sang ${newPhone}!`);
}

async function logoutAccount() {
  if (session?.accessToken && typeof TEAMUP_AUTH_API !== 'undefined') {
    try {
      await TEAMUP_AUTH_API.logout();
    } catch {
      // Vẫn xóa phiên cục bộ nếu token đã hết hạn hoặc lỗi mạng
    }
  }
  session = null;
  resetChangePhoneState();
  if (typeof saveSharedSession === 'function') {
    saveSharedSession(null);
  } else {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
    sessionStorage.removeItem(STORAGE_KEYS.SESSION);
  }
  renderHeaderAuth();
  renderProfile();
  await fetchWorkerMatches({ silent: true });
  showToast('Đã đăng xuất tài khoản.', 'info');
}

function ensureVerifiedSessionForAction(actionLabel = 'thao tác này') {
  if (!session || !session.accessToken) {
    showToast(`Vui lòng đăng nhập lại để ${actionLabel}.`, 'info');
    openAuthModal('login');
    return false;
  }
  if (!session.phoneVerified) {
    showToast(`Hãy xác minh SĐT bằng OTP trong mục Hồ sơ trước khi ${actionLabel}.`, 'info');
    switchTab('profile');
    return false;
  }
  return true;
}

/* ==================== TAB 1: HOME ==================== */
function renderHome() {
  const openWithSlotsCount = matches.filter((m) => m.status === 'open' && m.slotsLeft > 0).length;
  const elOpen = document.getElementById('heroActiveMatches');
  const elVenue = document.getElementById('heroVenueCount');
  const elProd = document.getElementById('heroProductCount');

  if (elOpen) elOpen.textContent = workerLoaded ? String(openWithSlotsCount) : '—';
  if (elVenue) elVenue.textContent = venuesLoaded ? String(venues.length) : '—';
  if (elProd) elProd.textContent = productsLoaded ? String(products.length) : '—';

  const stepsGrid = document.getElementById('sixStepsGrid');
  if (stepsGrid) {
    stepsGrid.innerHTML = SIX_STEPS.map((st) => `
      <button type="button" onclick="switchTab(${escapeJsArg(st.actionTab)})" class="step-tile text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex gap-4 items-start shadow-sm">
        <div class="w-11 h-11 rounded-xl bg-teamup-gradient text-white flex items-center justify-center shrink-0 shadow">
          <i class="fa-solid ${st.icon}"></i>
        </div>
        <div class="min-w-0">
          <div class="text-[11px] font-black text-brandPink tracking-wider">BƯỚC ${st.num}</div>
          <div class="font-extrabold text-slate-900 dark:text-white mt-0.5">${escapeHtml(st.title)}</div>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">${escapeHtml(st.desc)}</p>
        </div>
      </button>
    `).join('');
  }

  const sportsGrid = document.getElementById('homeSportsGrid');
  if (sportsGrid) {
    sportsGrid.innerHTML = SPORTS_META.map((sp) => {
      const count = matches.filter((m) => m.sportCode === sp.code && m.status === 'open' && m.slotsLeft > 0).length;
      return `
        <button type="button" onclick="jumpToSportMatches(${escapeJsArg(sp.code)})" class="group rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brandPink/50 p-4 text-left transition shadow-sm hover:-translate-y-1">
          <div class="w-11 h-11 rounded-xl bg-gradient-to-br ${sp.color} text-white flex items-center justify-center shadow mb-3 group-hover:scale-105 transition">
            <i class="fa-solid ${sp.icon} text-lg"></i>
          </div>
          <div class="font-extrabold text-sm text-slate-900 dark:text-white">${escapeHtml(sp.name)}</div>
          <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">${escapeHtml(sp.tag)}</div>
          <div class="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-brandNavy dark:text-rose-300">
            ${workerLoaded ? `${count} buổi mở` : 'Xem lịch'} <i class="fa-solid fa-chevron-right text-[9px]"></i>
          </div>
        </button>
      `;
    }).join('');
  }
}

/* ==================== TAB 2: DASHBOARD ==================== */
function renderDashboard() {
  const grid = document.getElementById('dashboardMatchesGrid');
  const countText = document.getElementById('dashCountText');
  if (!grid) return;

  if (workerLoadError && !workerLoaded) {
    if (countText) countText.textContent = 'Lỗi kết nối';
    grid.innerHTML = `
      <div class="col-span-full rounded-3xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 p-8 text-center space-y-3">
        <div class="w-12 h-12 mx-auto rounded-2xl bg-rose-100 dark:bg-rose-900/60 flex items-center justify-center text-rose-600 dark:text-rose-300">
          <i class="fa-solid fa-cloud-exclamation text-xl"></i>
        </div>
        <div class="font-bold text-rose-800 dark:text-rose-200">Không tải được lịch chơi từ Cloudflare Worker</div>
        <p class="text-xs text-rose-700/80 dark:text-rose-300/80">${escapeHtml(workerLoadError)}</p>
        <button type="button" onclick="retryLoadWorkerMatches()" class="px-4 py-2 rounded-xl bg-brandNavy text-white text-xs font-extrabold">
          <i class="fa-solid fa-rotate-right mr-1"></i> Thử tải lại
        </button>
      </div>
    `;
    return;
  }

  const q = normalizeVi(document.getElementById('dashSearchInput')?.value || '');
  const sport = document.getElementById('dashSportFilter')?.value || 'ALL';
  const level = document.getElementById('dashLevelFilter')?.value || 'ALL';
  const type = document.getElementById('dashTypeFilter')?.value || 'OPEN';

  const filterSportCode = sport === 'ALL' ? 'ALL' : sportCode(sport);
  const filterLevelCode = level === 'ALL' ? 'ALL' : toSkillCode(level);

  const filtered = matches.filter((m) => {
    if (filterSportCode !== 'ALL' && m.sportCode !== filterSportCode) return false;
    if (filterLevelCode !== 'ALL' && m.skillCode !== filterLevelCode) return false;
    if (type === 'OPEN' && m.status !== 'open') return false;
    if (type === 'FULL' && m.status !== 'full') return false;
    if (type === 'COMPLETED' && m.status !== 'done') return false;
    if (type === 'CANCELLED' && m.status !== 'cancelled') return false;
    if (type === 'REAL' && (m.isDemo || m.status !== 'open')) return false;
    if (type === 'DEMO' && (!m.isDemo || m.status !== 'open')) return false;
    if (q) {
      const hay = normalizeVi(`${m.title} ${m.venue} ${m.district} ${m.sport} ${m.hostName}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (countText) countText.textContent = `${filtered.length} buổi chơi`;

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-3">
        <div class="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
          <i class="fa-regular fa-calendar-xmark text-xl"></i>
        </div>
        <div class="font-bold text-slate-800 dark:text-slate-100">Chưa có buổi chơi nào khớp bộ lọc</div>
        <p class="text-xs text-slate-500 dark:text-slate-400">Thử đổi bộ môn, trạng thái hoặc tạo nhóm mới để mời đồng đội quanh bạn.</p>
        <div class="flex justify-center gap-2">
          <button type="button" onclick="resetDashboardFilters()" class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold">Đặt lại bộ lọc</button>
          <button type="button" onclick="openCreateHostModal()" class="px-4 py-2 rounded-xl bg-brandNavy text-white text-xs font-bold">+ Tạo nhóm mới</button>
        </div>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered.map((m) => {
    const sp = getSportMeta(m.sportCode);
    const joined = m.playerCount;
    const isFull = m.status === 'full' || (m.maxPlayers > 0 && joined >= m.maxPlayers);
    const hasWarn = Boolean(m.addressWarning?.has_warning);
    const isReportedHidden = (matchReports[String(m.id)] || []).length >= 3;
    const isHost = Boolean(m.isHost || getHostToken(m.id));
    const mapsHref = getGoogleMapsDirectionsUrl(m);

    const badgeType = m.status === 'done'
      ? '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">Đã xong</span>'
      : m.status === 'cancelled'
        ? '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">Đã hủy</span>'
        : isFull
          ? '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">Đã đủ</span>'
          : '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">Đang mở</span>';

    const pct = m.maxPlayers > 0 ? Math.min(100, Math.round((joined / m.maxPlayers) * 100)) : 0;

    return `
      <article class="rounded-3xl bg-white dark:bg-slate-900 border ${hasWarn ? 'border-amber-400 dark:border-amber-600' : 'border-slate-200 dark:border-slate-800'} p-5 flex flex-col justify-between gap-4 shadow-sm hover:shadow-lg hover:border-brandNavy/25 dark:hover:border-brandPink/40 transition">
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-extrabold text-white bg-gradient-to-r ${sp.color}">
              <i class="fa-solid ${sp.icon}"></i> ${escapeHtml(m.sport)}
            </span>
            <div class="flex items-center gap-1.5">
              ${isHost ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950 text-brandNavy dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800">Trưởng nhóm</span>' : ''}
              ${badgeType}
            </div>
          </div>

          ${hasWarn ? `<div class="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-[11px] font-bold text-amber-800 dark:text-amber-300"><i class="fa-solid fa-triangle-exclamation mr-1"></i> ${escapeHtml(m.addressWarning.summary || 'Địa chỉ sân có dấu hiệu chưa khớp — kiểm tra kỹ trước khi đi.')}</div>` : ''}
          ${isReportedHidden ? '<div class="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-[11px] font-bold text-rose-700 dark:text-rose-300"><i class="fa-solid fa-flag mr-1"></i> Tin đang được rà soát (nhận ≥ 3 báo cáo)</div>' : ''}

          <h3 class="font-extrabold text-slate-900 dark:text-white leading-snug line-clamp-2">${escapeHtml(m.title)}</h3>

          <div class="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
            <div class="flex items-start gap-2">
              <i class="fa-solid fa-location-dot text-brandPink mt-0.5 w-3.5 text-center"></i>
              <span class="line-clamp-2">${escapeHtml(m.venue)} (${escapeHtml(m.district)})</span>
            </div>
            <div class="flex items-center gap-2">
              <i class="fa-regular fa-clock text-brandNavy dark:text-indigo-300 w-3.5 text-center"></i>
              <span>${escapeHtml(formatDateTime(m.time))}</span>
            </div>
            <div class="flex items-center gap-2">
              <i class="fa-solid fa-signal text-amber-500 w-3.5 text-center"></i>
              <span>${escapeHtml(m.level)}</span>
            </div>
          </div>

          <div class="space-y-1 pt-1">
            <div class="flex items-center justify-between text-[11px] font-bold">
              <span class="text-slate-500 dark:text-slate-400">Số suất đã đăng ký</span>
              <span class="${isFull ? 'text-rose-600' : 'text-brandNavy dark:text-indigo-200'}">${joined}/${m.maxPlayers} người</span>
            </div>
            <div class="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div class="h-full rounded-full ${isFull ? 'bg-rose-500' : 'bg-teamup-gradient'}" style="width:${pct}%"></div>
            </div>
          </div>
        </div>

        <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <div>
            <div class="text-[10px] uppercase tracking-wider font-bold text-slate-400">Chi phí chia sân</div>
            <div class="text-sm font-black text-brandNavy dark:text-rose-300">${m.pricePerPerson > 0 ? formatVND(m.pricePerPerson) + '/người' : 'Miễn phí'}</div>
          </div>
          <div class="flex items-center gap-1.5">
            <a href="${escapeHtml(mapsHref)}" target="_blank" rel="noopener noreferrer" class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-emerald-600 dark:text-emerald-400 flex items-center justify-center" title="Chỉ đường Google Maps">
              <i class="fa-solid fa-diamond-turn-right text-xs"></i>
            </a>
            <button type="button" onclick="shareMatchLink(${escapeJsArg(m.id)})" class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-200 flex items-center justify-center" title="Copy lời mời Zalo / Messenger">
              <i class="fa-solid fa-share-nodes text-xs"></i>
            </button>
            <button type="button" onclick="openMatchDetailModal(${escapeJsArg(m.id)})" class="px-3.5 py-2 rounded-xl bg-brandNavy hover:bg-brandNavyDark text-white text-xs font-extrabold transition whitespace-nowrap">
              ${m.status === 'open' && !isFull ? 'Xem & Tham gia' : 'Xem chi tiết'}
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function resetDashboardFilters() {
  const s = document.getElementById('dashSearchInput');
  const sp = document.getElementById('dashSportFilter');
  const lv = document.getElementById('dashLevelFilter');
  const tp = document.getElementById('dashTypeFilter');
  if (s) s.value = '';
  if (sp) sp.value = 'ALL';
  if (lv) lv.value = 'ALL';
  if (tp) tp.value = 'OPEN';
  renderDashboard();
}

/* ==================== CREATE HOST / SESSION (POST /matches) ==================== */
function openCreateHostModal(prefillVenue = '', prefillSport = '', prefillDistrict = '', geoInfo = null) {
  if (!ensureVerifiedSessionForAction('đăng buổi chơi')) return;
  const modal = document.getElementById('createHostModal');
  if (!modal) return;

  pendingVenueGeo = geoInfo || null;

  const phoneInput = document.getElementById('hostPhone');
  const venueInput = document.getElementById('hostVenue');
  const sportInput = document.getElementById('hostSport');
  const distInput = document.getElementById('hostDistrict');
  const timeInput = document.getElementById('hostTime');

  if (phoneInput && !phoneInput.value) phoneInput.value = normalizeVnPhone(session.phone || '');
  if (venueInput && prefillVenue) venueInput.value = prefillVenue;
  if (sportInput && prefillSport) {
    const code = sportCode(prefillSport);
    sportInput.value = Array.from(sportInput.options).some((o) => o.value === code) ? code : sportLabel(code);
  }
  if (distInput && prefillDistrict) distInput.value = prefillDistrict;
  if (timeInput && !timeInput.value) {
    timeInput.value = getDefaultDateTimeLocal();
  }

  modal.classList.remove('hidden');
}

function closeCreateHostModal() {
  const modal = document.getElementById('createHostModal');
  if (modal) modal.classList.add('hidden');
}

async function handleCreateHost(event) {
  event.preventDefault();
  if (!ensureVerifiedSessionForAction('tạo nhóm chơi')) return;

  const form = document.getElementById('createHostForm');
  const submitBtn = form ? form.querySelector('button[type="submit"]') : null;

  const title = (document.getElementById('hostTitle')?.value || '').trim();
  const sCode = sportCode(document.getElementById('hostSport')?.value || 'football');
  const skCode = toSkillCode(document.getElementById('hostLevel')?.value || 'intermediate');
  const rawVenue = (document.getElementById('hostVenue')?.value || '').trim();
  const area = (document.getElementById('hostDistrict')?.value || '').trim() || 'TP.HCM';
  const rawTime = document.getElementById('hostTime')?.value || '';
  const maxPlayers = Number(document.getElementById('hostMaxPlayers')?.value) || 10;
  const fee = Number(document.getElementById('hostPrice')?.value || 0);
  const hostPhone = normalizeVnPhone(document.getElementById('hostPhone')?.value || session.phone || '');
  const note = (document.getElementById('hostNote')?.value || '').trim();

  if (!title || !rawVenue || !rawTime) {
    showToast('Vui lòng điền đầy đủ Tiêu đề, Sân thi đấu và Thời gian.', 'error');
    return;
  }
  if (!VN_PHONE_REGEX.test(hostPhone)) {
    showToast('Số điện thoại trưởng nhóm không hợp lệ (10 số di động VN).', 'error');
    return;
  }
  if (!Number.isInteger(maxPlayers) || maxPlayers < 2 || maxPlayers > 100) {
    showToast('Số người tối đa phải là số nguyên từ 2 đến 100.', 'error');
    return;
  }
  if (!Number.isInteger(fee) || fee < 0 || fee > 10000000) {
    showToast('Phí chia sân phải là số nguyên >= 0.', 'error');
    return;
  }

  let venueName = '';
  let location = '';
  if (pendingVenueGeo && pendingVenueGeo.name) {
    venueName = pendingVenueGeo.name;
    location = pendingVenueGeo.address || area;
  } else {
    const split = splitVenueInput(rawVenue, area);
    venueName = split.venueName;
    location = split.location;
  }

  if (`${venueName} — ${location}`.length > 300) {
    showToast('Tên sân và địa chỉ gộp lại tối đa 300 ký tự.', 'error');
    return;
  }

  const payload = {
    sport: sCode,
    skill_level: skCode,
    title,
    area,
    venue_name: venueName,
    location,
    location_lat: pendingVenueGeo && Number.isFinite(pendingVenueGeo.lat) ? pendingVenueGeo.lat : null,
    location_lng: pendingVenueGeo && Number.isFinite(pendingVenueGeo.lng) ? pendingVenueGeo.lng : null,
    venue_source: pendingVenueGeo?.source || 'user',
    maps_url: pendingVenueGeo?.mapsUrl || '',
    start_time: toIsoWithVnOffset(rawTime),
    max_players: maxPlayers,
    fee,
    note,
    host_name: session.fullName,
    host_contact: hostPhone,
    host_skill_level: toSkillCode(session.level),
    host_note: '',
    client_edited_after_maps_pick: false,
    confirm_address_warning: false,
  };

  if (submitBtn) submitBtn.disabled = true;
  try {
    let res;
    try {
      res = await apiRequest('/matches', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (err) {
      if (err.status === 409 && err.code === 'ADDRESS_WARNING_CONFIRM_REQUIRED') {
        const reasons = (err.data?.address_warning?.reasons || []).join('\n• ');
        const ok = confirm(`Địa chỉ sân có dấu hiệu chưa khớp:\n• ${reasons || 'Hãy kiểm tra lại quận/huyện và tên sân.'}\n\nBạn vẫn muốn tạo nhóm?`);
        if (!ok) return;
        payload.confirm_address_warning = true;
        res = await apiRequest('/matches', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      } else {
        throw err;
      }
    }

    if (res?.id !== undefined) {
      if (res.host_token) saveHostToken(res.id, res.host_token);
      if (res.member_token) saveMemberToken(res.id, res.member_token);
    }

    pendingVenueGeo = null;
    if (form) form.reset();
    closeCreateHostModal();
    showToast(
      res?.address_warning?.has_warning
        ? 'Đã tạo nhóm (kèm cảnh báo vàng vì địa chỉ chưa khớp).'
        : 'Đã đăng buổi chơi mới lên hệ thống thành công!'
    );
    await fetchWorkerMatches({ silent: true });
    switchTab('dashboard');
    if (res?.id !== undefined) {
      openMatchDetailModal(String(res.id));
    }
  } catch (err) {
    showToast(err.message || 'Không thể tạo buổi chơi.', 'error');
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

/* ==================== MATCH DETAIL, JOIN, CHAT, DRAFT, HOST ACTIONS ==================== */
function stopDetailChatPolling() {
  if (detailChatTimer) {
    clearInterval(detailChatTimer);
    detailChatTimer = null;
  }
}

function startDetailChatPolling(matchId) {
  stopDetailChatPolling();
  detailChatTimer = setInterval(() => {
    if (document.hidden || String(activeDetailMatchId) !== String(matchId)) return;
    loadMatchChatMessages(matchId, { reset: false });
  }, 5000);
}

async function openMatchDetailModal(matchId) {
  stopDetailChatPolling();
  const idStr = String(matchId);
  activeDetailMatchId = idStr;
  detailChatLastId = 0;
  detailChatViewerPid = null;
  activeDetailDraftText = '';

  const modal = document.getElementById('matchDetailModal');
  const container = document.getElementById('matchDetailContent');
  if (!modal || !container) return;

  container.innerHTML = `
    <div class="p-10 text-center space-y-2 text-slate-500">
      <i class="fa-solid fa-circle-notch fa-spin text-2xl text-brandNavy"></i>
      <div class="text-sm font-bold">Đang tải chi tiết buổi chơi...</div>
    </div>
  `;
  modal.classList.remove('hidden');

  try {
    const data = await apiRequest(`/matches/${encodeURIComponent(idStr)}`, {
      headers: getAuthHeaders(idStr),
    });
    if (String(activeDetailMatchId) !== idStr) return;

    const normalized = normalizeWorkerMatch(data.match, {
      participants: data.participants,
      viewer: data.viewer,
      message_count: data.message_count,
    });
    activeDetailData = { match: normalized, participants: data.participants || [], viewer: data.viewer || {} };

    const idx = matches.findIndex((m) => String(m.id) === idStr);
    if (idx !== -1) {
      matches[idx] = { ...matches[idx], ...normalized };
    } else {
      matches.unshift(normalized);
    }

    renderMatchDetailContent();

    if (normalized.isParticipant) {
      await loadMatchChatMessages(idStr, { reset: true });
      startDetailChatPolling(idStr);
    }
  } catch (err) {
    if (String(activeDetailMatchId) !== idStr) return;
    container.innerHTML = `
      <div class="p-8 text-center space-y-3">
        <div class="w-12 h-12 mx-auto rounded-2xl bg-rose-100 dark:bg-rose-950 text-rose-600 flex items-center justify-center">
          <i class="fa-solid fa-triangle-exclamation text-xl"></i>
        </div>
        <div class="font-bold text-slate-900 dark:text-white">Không mở được chi tiết nhóm</div>
        <p class="text-xs text-slate-500">${escapeHtml(err.message || 'Lỗi kết nối máy chủ.')}</p>
        <button type="button" onclick="closeMatchDetailModal()" class="px-4 py-2 rounded-xl bg-brandNavy text-white text-xs font-bold">Đóng</button>
      </div>
    `;
  }
}

function closeMatchDetailModal() {
  stopDetailChatPolling();
  document.getElementById('matchDetailModal')?.classList.add('hidden');
  activeDetailMatchId = null;
  activeDetailData = null;
  detailChatLastId = 0;
  detailChatViewerPid = null;
  activeDetailDraftText = '';
}

function buildDetailDraftOptions(sportCodeVal, count) {
  const opts = [];
  if (sportCodeVal === 'badminton' || sportCodeVal === 'pickleball' || sportCodeVal === 'tennis') {
    opts.push('<option value="pairs">Cặp đôi</option>');
  }
  if (count >= 4) opts.push('<option value="2">2 đội</option>');
  if (count >= 6) opts.push('<option value="3">3 đội</option>');
  if (count >= 8) opts.push('<option value="4">4 đội</option>');
  return opts.join('');
}

function renderMatchDetailContent() {
  const container = document.getElementById('matchDetailContent');
  if (!container || !activeDetailData) return;

  const { match: m, participants } = activeDetailData;
  const sp = getSportMeta(m.sportCode);
  const isHost = Boolean(m.isHost);
  const isJoined = Boolean(m.isParticipant);
  const isFull = m.status === 'full' || (m.maxPlayers > 0 && participants.length >= m.maxPlayers);
  const hasWarn = Boolean(m.addressWarning?.has_warning);
  const mapsHref = getGoogleMapsDirectionsUrl(m);
  const reportsCount = (matchReports[String(m.id)] || []).length;
  const reviews = matchReviews[String(m.id)] || [];
  const draftOpts = buildDetailDraftOptions(m.sportCode, participants.length);
  const defaultJoinPhone = session ? normalizeVnPhone(session.phone) : '';
  const needPhoneField = !VN_PHONE_REGEX.test(defaultJoinPhone);

  container.innerHTML = `
    <div class="bg-gradient-to-r ${sp.color} text-white px-6 py-5 flex items-start justify-between gap-4 shrink-0">
      <div class="space-y-1.5">
        <div class="flex flex-wrap items-center gap-2">
          <span class="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-bold"><i class="fa-solid ${sp.icon} mr-1"></i>${escapeHtml(m.sport)}</span>
          <span class="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-bold">${escapeHtml(statusLabel(m.status))}</span>
          ${isHost ? '<span class="px-2.5 py-0.5 rounded-full bg-slate-950/35 text-[11px] font-bold">Trưởng nhóm</span>' : ''}
        </div>
        <h3 class="text-lg sm:text-xl font-black leading-snug">${escapeHtml(m.title)}</h3>
      </div>
      <button type="button" onclick="closeMatchDetailModal()" class="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0" aria-label="Đóng">
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>

    <div class="p-6 overflow-y-auto space-y-5 flex-1">
      ${hasWarn ? `
        <div class="rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 p-4 text-xs space-y-1.5 text-amber-900 dark:text-amber-200">
          <div class="font-extrabold"><i class="fa-solid fa-triangle-exclamation mr-1"></i> Cảnh báo vàng: Địa chỉ nhóm có dấu hiệu chưa khớp</div>
          <ul class="list-disc pl-5 space-y-0.5">
            ${(m.addressWarning.reasons || [m.addressWarning.summary || 'Hãy tự kiểm tra kỹ địa điểm trước khi di chuyển.']).map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
          </ul>
          <a href="${escapeHtml(mapsHref)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 font-bold underline mt-1">Kiểm tra trên Google Maps <i class="fa-solid fa-arrow-up-right-from-square text-[10px]"></i></a>
        </div>
      ` : ''}

      <div class="grid sm:grid-cols-2 gap-3 text-xs sm:text-sm">
        <div class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3.5 space-y-2 border border-slate-200 dark:border-slate-700">
          <div class="flex items-start gap-2">
            <i class="fa-solid fa-location-dot text-brandPink mt-1"></i>
            <div>
              <div class="font-bold text-slate-900 dark:text-white">${escapeHtml(m.venueName || m.venue)}</div>
              ${m.venueName && m.location ? `<div class="text-xs text-slate-500">${escapeHtml(m.location)}</div>` : ''}
              <div class="text-xs text-slate-500">${escapeHtml(m.district)}</div>
            </div>
          </div>
          <div class="flex items-center gap-2"><i class="fa-regular fa-clock text-brandNavy dark:text-indigo-300"></i><span class="font-semibold">${escapeHtml(formatDateTime(m.time))}</span></div>
          <div class="flex items-center gap-2"><i class="fa-solid fa-signal text-amber-500"></i><span>${escapeHtml(m.level)}</span></div>
        </div>

        <div class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3.5 space-y-2 border border-slate-200 dark:border-slate-700">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs text-slate-500 dark:text-slate-400">Trưởng nhóm</span>
            <span class="font-bold text-slate-900 dark:text-white">${escapeHtml(m.hostName)}</span>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs text-slate-500 dark:text-slate-400">Số suất</span>
            <span class="font-extrabold text-brandNavy dark:text-indigo-200">${participants.length}/${m.maxPlayers}</span>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs text-slate-500 dark:text-slate-400">Phí chia sân</span>
            <span class="font-black text-brandPink">${m.pricePerPerson > 0 ? formatVND(m.pricePerPerson) + '/người' : 'Miễn phí'}</span>
          </div>
          <div class="pt-1 flex flex-wrap gap-2">
            <a href="${escapeHtml(mapsHref)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-800">
              <i class="fa-solid fa-diamond-turn-right"></i> Chỉ đường
            </a>
            <button type="button" onclick="shareMatchLink(${escapeJsArg(m.id)})" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-200/70 hover:bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold">
              <i class="fa-solid fa-share-nodes"></i> Copy lời mời Zalo
            </button>
          </div>
        </div>
      </div>

      ${m.note ? `<div class="rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 px-4 py-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200"><i class="fa-solid fa-circle-info text-brandNavy dark:text-indigo-300 mr-1.5"></i>${escapeHtml(m.note)}</div>` : ''}

      ${m.status === 'open' && !isJoined && !isFull ? `
        <div class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div class="text-xs font-extrabold uppercase tracking-wider text-slate-500">Đăng ký giữ chỗ</div>
          ${session ? `
            <div class="grid sm:grid-cols-2 gap-2.5 text-xs">
              ${needPhoneField ? `<input id="detailJoinPhone" type="tel" inputmode="numeric" maxlength="15" placeholder="SĐT di động VN (bắt buộc)" class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />` : `<div class="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold"><i class="fa-solid fa-user mr-1"></i>${escapeHtml(session.fullName)} • ${escapeHtml(defaultJoinPhone)}</div>`}
              <input id="detailJoinNote" type="text" maxlength="300" placeholder="Ghi chú (vd: mang sẵn cầu, đến muộn 10p...)" class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
            </div>
            ${hasWarn ? `
              <label class="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                <input id="detailJoinWarnAck" type="checkbox" class="mt-0.5" />
                <span>Tôi đã đọc cảnh báo địa chỉ chưa khớp và xác nhận vẫn muốn tham gia.</span>
              </label>
            ` : ''}
            <button type="button" onclick="joinMatch(${escapeJsArg(m.id)})" class="px-5 py-2.5 rounded-xl bg-brandPink hover:bg-brandPinkSoft text-white text-xs sm:text-sm font-extrabold shadow">
              Đăng ký tham gia
            </button>
          ` : `
            <div class="flex flex-wrap items-center justify-between gap-3">
              <p class="text-xs text-slate-500">Đăng nhập &amp; xác minh OTP để giữ chỗ, xem SĐT liên hệ và vào phòng chat.</p>
              <button type="button" onclick="openAuthModal('login')" class="px-4 py-2 rounded-xl bg-brandPink text-white text-xs font-extrabold">Đăng nhập để tham gia</button>
            </div>
          `}
        </div>
      ` : isJoined ? `
        <div class="rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-xs font-bold text-emerald-800 dark:text-emerald-300 flex flex-wrap items-center justify-between gap-2">
          <span><i class="fa-solid fa-circle-check mr-1"></i>Bạn đã tham gia nhóm này${isHost ? ' (Trưởng nhóm)' : ''}.</span>
          ${m.status === 'done' ? `<button type="button" onclick="openReviewModal(${escapeJsArg(m.id)})" class="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold"><i class="fa-solid fa-star mr-1"></i>Đánh giá</button>` : ''}
        </div>
      ` : `
        <div class="flex flex-wrap items-center gap-2">
          <span class="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300">Nhóm đang ở trạng thái "${escapeHtml(statusLabel(m.status))}" (${participants.length}/${m.maxPlayers}).</span>
          ${m.status === 'done' ? `<button type="button" onclick="openReviewModal(${escapeJsArg(m.id)})" class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold"><i class="fa-solid fa-star mr-1"></i>Đánh giá buổi chơi</button>` : ''}
        </div>
      `}

      ${isHost ? `
        <div class="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 space-y-2.5">
          <div class="text-xs font-extrabold uppercase tracking-wider text-slate-500">Quản lý nhóm (Trưởng nhóm)</div>
          <div class="flex flex-wrap items-center gap-2">
            <select id="detailHostStatusSelect" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold">
              <option value="open" ${m.status === 'open' ? 'selected' : ''}>Đang mở</option>
              <option value="full" ${m.status === 'full' ? 'selected' : ''}>Đã đủ</option>
              <option value="done" ${m.status === 'done' ? 'selected' : ''}>Đã hoàn thành</option>
              <option value="cancelled" ${m.status === 'cancelled' ? 'selected' : ''}>Đã hủy</option>
            </select>
            <button type="button" onclick="updateWorkerMatchStatus(${escapeJsArg(m.id)})" class="px-4 py-2 rounded-xl bg-brandNavy hover:bg-brandNavyDark text-white text-xs font-extrabold">Cập nhật trạng thái</button>
            <button type="button" onclick="deleteMatch(${escapeJsArg(m.id)})" class="ml-auto px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-bold border border-rose-200 dark:border-rose-800">Xóa nhóm</button>
          </div>
        </div>
      ` : ''}

      <div class="space-y-2">
        <div class="flex items-center justify-between gap-2">
          <div class="text-xs font-bold uppercase tracking-wider text-slate-400">Danh sách thành viên (${participants.length}/${m.maxPlayers})</div>
          <button type="button" onclick="reportMatch(${escapeJsArg(m.id)})" class="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition">
            <i class="fa-regular fa-flag mr-1"></i>Báo cáo${reportsCount > 0 ? ` (${reportsCount})` : ''}
          </button>
        </div>
        <div class="space-y-2">
          ${participants.length === 0
            ? '<div class="text-xs text-slate-400 italic">Chưa có thành viên đăng ký.</div>'
            : participants.map((p) => {
              const phone = p.can_contact && p.contact && isJoined ? normalizeVnPhone(p.contact) : '';
              return `
                <div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 px-3.5 py-2.5 text-xs">
                  <div class="min-w-0">
                    <div class="font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-1.5">
                      <span>${escapeHtml(p.name)}</span>
                      ${p.is_host ? '<span class="px-1.5 py-0.5 rounded bg-brandPink/15 text-brandPink text-[10px] font-extrabold">Trưởng nhóm</span>' : ''}
                      ${p.is_self ? '<span class="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-brandNavy dark:text-indigo-200 text-[10px] font-extrabold">Bạn</span>' : ''}
                      <span class="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-semibold">${escapeHtml(skillLabel(p.skill_level))}</span>
                    </div>
                    ${p.note ? `<div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(p.note)}</div>` : ''}
                  </div>
                  <div class="flex flex-wrap items-center gap-1.5">
                    ${phone ? `
                      <a href="https://zalo.me/${escapeHtml(phone)}" target="_blank" rel="noopener noreferrer" class="px-2 py-1 rounded-lg bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 font-bold border border-sky-200 dark:border-sky-800">Zalo</a>
                      <a href="tel:${escapeHtml(phone)}" class="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800">Gọi</a>
                      <button type="button" onclick="copyTextToClipboard(${escapeJsArg(phone)}, 'Đã sao chép số điện thoại!')" class="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold">${escapeHtml(phone)}</button>
                    ` : (!isJoined && p.is_host ? '<span class="text-[11px] text-slate-400 italic">Tham gia để liên hệ</span>' : '')}
                    ${isHost && !p.is_host ? `<button type="button" onclick="kickParticipant(${escapeJsArg(m.id)}, ${escapeJsArg(p.id)})" class="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-bold border border-rose-200 dark:border-rose-800">Xóa</button>` : ''}
                  </div>
                </div>
              `;
            }).join('')}
        </div>
      </div>

      <div class="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div class="text-xs font-bold uppercase tracking-wider text-slate-400">Phòng chat nội bộ (${m.messageCount || 0} tin)</div>
        ${isJoined ? `
          <div id="matchChatMessages" class="max-h-48 overflow-y-auto space-y-2 pr-1">
            <div class="text-xs text-slate-400 italic">Đang tải tin nhắn...</div>
          </div>
          ${m.status === 'cancelled'
            ? '<div class="text-xs text-rose-500 font-semibold">Nhóm đã hủy nên phòng chat đã khóa gửi tin mới.</div>'
            : `<form onsubmit="sendMatchChat(event, ${escapeJsArg(m.id)})" class="flex gap-2">
                <input id="matchChatInput" type="text" maxlength="500" required placeholder="Nhập tin nhắn (tối đa 500 ký tự)..." class="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brandNavy/30" />
                <button id="matchChatSendBtn" type="submit" class="px-4 py-2 rounded-xl bg-brandNavy text-white text-xs font-extrabold">Gửi</button>
              </form>`
          }
        ` : '<div class="text-xs text-slate-400 italic">Tham gia nhóm để xem và nhắn tin trong phòng chat nội bộ.</div>'}
      </div>

      ${isJoined && draftOpts ? `
        <div class="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div class="text-xs font-bold uppercase tracking-wider text-slate-400">Chia đội cân trình nhanh</div>
          <div class="flex flex-wrap items-center gap-2">
            <select id="detailDraftMode" class="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">${draftOpts}</select>
            <button type="button" onclick="runDetailSnakeDraft()" class="px-3.5 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 text-xs font-extrabold">Chia đội ngẫu nhiên</button>
            <button type="button" id="btnCopyDetailDraft" onclick="copyDetailDraft()" class="hidden px-3.5 py-1.5 rounded-xl bg-brandNavy text-white text-xs font-bold">Sao chép đội hình</button>
          </div>
          <div id="detailDraftResult" class="grid sm:grid-cols-2 gap-2"></div>
        </div>
      ` : ''}

      ${reviews.length > 0 ? `
        <div class="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div class="text-xs font-bold uppercase tracking-wider text-slate-400">Đánh giá cộng đồng (${reviews.length})</div>
          ${reviews.map((r) => `
            <div class="rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900 px-3.5 py-2.5 text-xs">
              <div class="flex items-center justify-between">
                <span class="font-bold">${escapeHtml(r.author)}</span>
                <span class="text-amber-500 font-bold">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
              </div>
              <p class="text-slate-700 dark:text-slate-200 mt-1">${escapeHtml(r.comment)}</p>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

function appendDetailChatEl(container, msg) {
  const isMine = Number(msg.participant_id) === Number(detailChatViewerPid);
  const div = document.createElement('div');
  div.className = `rounded-2xl px-3.5 py-2 text-xs ${isMine ? 'bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-100 dark:border-indigo-900' : 'bg-slate-50 dark:bg-slate-800'}`;
  div.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <span class="font-bold text-brandNavy dark:text-indigo-300">${escapeHtml(msg.sender_name)}${msg.is_host ? ' <span class="text-[10px] text-brandPink">(Trưởng nhóm)</span>' : ''}</span>
      <span class="text-[10px] text-slate-400">${escapeHtml(formatChatTime(msg.created_at))}</span>
    </div>
    <div class="text-slate-700 dark:text-slate-200 mt-0.5 break-words">${escapeHtml(msg.content)}</div>
  `;
  container.appendChild(div);
}

async function loadMatchChatMessages(matchId, { reset = false } = {}) {
  if (detailChatLoading || String(activeDetailMatchId) !== String(matchId)) return;
  const container = document.getElementById('matchChatMessages');
  if (!container) return;

  detailChatLoading = true;
  const afterId = reset ? 0 : detailChatLastId;
  try {
    const data = await apiRequest(`/matches/${encodeURIComponent(matchId)}/messages?after_id=${afterId}`, {
      headers: getAuthHeaders(matchId),
    });
    if (String(activeDetailMatchId) !== String(matchId)) return;

    detailChatViewerPid = data.viewer_participant_id;
    const msgs = Array.isArray(data.messages) ? data.messages : [];
    const nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 60;

    if (reset) {
      container.innerHTML = '';
      detailChatLastId = 0;
      if (msgs.length === 0) {
        container.innerHTML = '<div class="text-xs text-slate-400 italic">Chưa có tin nhắn. Hãy nhắn lời chào đầu tiên!</div>';
        return;
      }
    } else if (msgs.length > 0 && container.querySelector('.italic')) {
      container.innerHTML = '';
    }

    msgs.forEach((msg) => {
      if (msg.id > detailChatLastId) {
        appendDetailChatEl(container, msg);
        detailChatLastId = msg.id;
      }
    });
    if (reset || nearBottom) {
      container.scrollTop = container.scrollHeight;
    }
  } catch (err) {
    if (reset) {
      container.innerHTML = `<div class="text-xs text-rose-500">${escapeHtml(err.message)}</div>`;
    }
  } finally {
    detailChatLoading = false;
  }
}

async function sendMatchChat(event, matchId) {
  event.preventDefault();
  if (!ensureVerifiedSessionForAction('nhắn tin trong phòng')) return;
  const input = document.getElementById('matchChatInput');
  const sendBtn = document.getElementById('matchChatSendBtn');
  const content = (input?.value || '').trim();
  if (!content) return;
  if (content.length > 500) {
    showToast('Tin nhắn tối đa 500 ký tự.', 'error');
    return;
  }

  if (sendBtn) sendBtn.disabled = true;
  try {
    const res = await apiRequest(`/matches/${encodeURIComponent(matchId)}/messages`, {
      method: 'POST',
      headers: getAuthHeaders(matchId),
      body: JSON.stringify({ content }),
    });
    if (input) input.value = '';
    const container = document.getElementById('matchChatMessages');
    if (container && res?.message) {
      if (container.querySelector('.italic')) container.innerHTML = '';
      if (res.message.id > detailChatLastId) {
        appendDetailChatEl(container, res.message);
        detailChatLastId = res.message.id;
      }
      container.scrollTop = container.scrollHeight;
    }
  } catch (err) {
    showToast(err.message || 'Không gửi được tin nhắn.', 'error');
  } finally {
    if (sendBtn) sendBtn.disabled = false;
    if (input) input.focus();
  }
}

async function joinMatch(matchId) {
  if (!ensureVerifiedSessionForAction('đăng ký suất chơi')) return;
  const idStr = String(matchId);
  const phoneInput = document.getElementById('detailJoinPhone');
  const noteInput = document.getElementById('detailJoinNote');
  const ackBox = document.getElementById('detailJoinWarnAck');

  const phone = normalizeVnPhone(phoneInput ? phoneInput.value : session.phone);
  if (!VN_PHONE_REGEX.test(phone)) {
    showToast('Số điện thoại di động không hợp lệ (10 số VN).', 'error');
    if (phoneInput) phoneInput.focus();
    return;
  }

  const hasWarn = Boolean(activeDetailData?.match?.addressWarning?.has_warning);
  if (hasWarn && ackBox && !ackBox.checked) {
    showToast('Vui lòng tick xác nhận đã đọc cảnh báo địa chỉ trước khi tham gia.', 'info');
    return;
  }

  const payload = {
    name: session.fullName,
    contact: phone,
    skill_level: toSkillCode(session.level),
    note: (noteInput?.value || '').trim(),
    confirm_address_warning: hasWarn ? Boolean(ackBox?.checked) : false,
  };

  try {
    let res;
    try {
      res = await apiRequest(`/matches/${encodeURIComponent(idStr)}/join`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (err) {
      if (err.status === 409 && err.code === 'ADDRESS_WARNING_CONFIRM_REQUIRED') {
        const reasons = (err.data?.address_warning?.reasons || []).join('\n• ');
        const confirmed = confirm(`Địa chỉ sân có cảnh báo chưa khớp:\n• ${reasons || 'Hãy kiểm tra kỹ địa điểm.'}\n\nBạn vẫn xác nhận tham gia?`);
        if (!confirmed) return;
        payload.confirm_address_warning = true;
        res = await apiRequest(`/matches/${encodeURIComponent(idStr)}/join`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      } else {
        throw err;
      }
    }

    if (res?.member_token) {
      saveMemberToken(idStr, res.member_token);
    }

    showToast('Đăng ký suất chơi thành công! Hãy đến đúng giờ nhé.');
    const sportName = activeDetailData?.match?.sport || '';
    await fetchWorkerMatches({ silent: true });
    await openMatchDetailModal(idStr);
    if (sportName) maybeShowPostJoinDeal(sportName);
  } catch (err) {
    showToast(err.message || 'Không thể tham gia nhóm.', 'error');
  }
}

function leaveMatch() {
  showToast('Hiện tại chỉ Trưởng nhóm mới xóa thành viên khỏi nhóm trên máy chủ. Hãy nhắn trong phòng chat để báo Trưởng nhóm nhé.', 'info');
}

async function updateWorkerMatchStatus(matchId, forcedStatus = '') {
  const idStr = String(matchId);
  const status = forcedStatus || document.getElementById('detailHostStatusSelect')?.value || 'open';
  try {
    await apiRequest(`/matches/${encodeURIComponent(idStr)}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(idStr),
      body: JSON.stringify({ status }),
    });
    showToast(`Đã cập nhật trạng thái: ${statusLabel(status)}.`);
    await fetchWorkerMatches({ silent: true });
    if (String(activeDetailMatchId) === idStr) {
      await openMatchDetailModal(idStr);
    }
  } catch (err) {
    showToast(err.message || 'Không cập nhật được trạng thái.', 'error');
  }
}

function completeMatch(matchId) {
  return updateWorkerMatchStatus(matchId, 'done');
}

async function kickParticipant(matchId, pid) {
  if (!confirm('Xóa thành viên này khỏi nhóm?')) return;
  const idStr = String(matchId);
  try {
    await apiRequest(`/matches/${encodeURIComponent(idStr)}/participants/${encodeURIComponent(pid)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(idStr),
    });
    showToast('Đã xóa thành viên khỏi nhóm.');
    await fetchWorkerMatches({ silent: true });
    await openMatchDetailModal(idStr);
  } catch (err) {
    showToast(err.message || 'Không xóa được thành viên.', 'error');
  }
}

async function deleteMatch(matchId) {
  if (!confirm('Xóa vĩnh viễn nhóm này cùng toàn bộ thành viên và tin nhắn chat?')) return;
  const idStr = String(matchId);
  try {
    await apiRequest(`/matches/${encodeURIComponent(idStr)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(idStr),
    });
    saveHostToken(idStr, '');
    saveMemberToken(idStr, '');
    closeMatchDetailModal();
    showToast('Đã xóa nhóm thành công.', 'info');
    await fetchWorkerMatches({ silent: true });
  } catch (err) {
    showToast(err.message || 'Không thể xóa nhóm.', 'error');
  }
}

function runDetailSnakeDraft() {
  if (!activeDetailData) return;
  const { match, participants } = activeDetailData;
  const mode = document.getElementById('detailDraftMode')?.value || '2';
  const isPairs = mode === 'pairs';
  const groupCount = isPairs
    ? Math.max(1, Math.ceil(participants.length / 2))
    : Math.min(Number(mode) || 2, Math.max(1, Math.floor(participants.length / 2)));

  const sorted = [...participants]
    .map((p) => ({ ...p, weight: SKILL_WEIGHT[toSkillCode(p.skill_level)] || 2, rand: Math.random() }))
    .sort((a, b) => b.weight - a.weight || a.rand - b.rand);

  const teams = Array.from({ length: groupCount }, () => []);
  sorted.forEach((p, idx) => {
    const round = Math.floor(idx / groupCount);
    const pos = idx % groupCount;
    const teamIdx = round % 2 === 0 ? pos : groupCount - 1 - pos;
    teams[teamIdx].push(p);
  });

  const labelPrefix = isPairs ? 'Cặp' : 'Đội';
  const resultEl = document.getElementById('detailDraftResult');
  if (resultEl) {
    resultEl.innerHTML = teams.map((members, i) => {
      const score = members.reduce((sum, x) => sum + x.weight, 0);
      return `
        <div class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 text-xs space-y-1.5">
          <div class="font-extrabold text-brandNavy dark:text-indigo-200">${labelPrefix} ${i + 1} · Điểm trình ${score}</div>
          <ul class="space-y-1">${members.map((x) => `<li>${escapeHtml(x.name)} <span class="text-[10px] text-slate-400">(${escapeHtml(skillLabel(x.skill_level))})</span></li>`).join('')}</ul>
        </div>
      `;
    }).join('');
  }

  activeDetailDraftText = [
    `Chia ${isPairs ? 'cặp' : 'đội'} — ${match.title}`,
    ...teams.map((members, i) => `${labelPrefix} ${i + 1}: ${members.map((x) => `${x.name} (${skillLabel(x.skill_level)})`).join(', ')}`),
  ].join('\n');

  document.getElementById('btnCopyDetailDraft')?.classList.remove('hidden');
}

function copyDetailDraft() {
  if (!activeDetailDraftText) return;
  copyTextToClipboard(activeDetailDraftText, 'Đã sao chép đội hình để gửi Zalo!');
}

function shareMatchLink(matchId) {
  const m = matches.find((item) => String(item.id) === String(matchId)) || (activeDetailData?.match && String(activeDetailData.match.id) === String(matchId) ? activeDetailData.match : null);
  if (!m) return;
  const shareUrl = `${TEAMUP_CONFIG.SITE_URL}?match=${encodeURIComponent(m.id)}`;
  const summary = [
    `[TeamUP] ${m.title}`,
    `Môn: ${m.sport} | Trình độ: ${m.level}`,
    `Thời gian: ${formatDateTime(m.time)}`,
    `Địa điểm: ${m.venue} (${m.district})`,
    `Bản đồ: ${getGoogleMapsDirectionsUrl(m)}`,
    `Phí: ${m.pricePerPerson > 0 ? formatVND(m.pricePerPerson) + '/người' : 'Miễn phí'} | Slot: ${m.playerCount}/${m.maxPlayers}`,
    `Tham gia nhóm: ${shareUrl}`,
  ].join('\n');
  copyTextToClipboard(summary, 'Đã copy lời mời & link nhóm để dán vào Zalo/Messenger!', 'Copy link buổi chơi:');
}

function reportMatch(matchId) {
  const key = String(matchId);
  const reporter = session ? session.id : 'guest';
  if (!Array.isArray(matchReports[key])) matchReports[key] = [];
  if (matchReports[key].includes(reporter)) {
    showToast('Bạn đã gửi báo cáo cho tin đăng này rồi.', 'info');
    return;
  }
  matchReports[key].push(reporter);
  safeWriteJson(STORAGE_KEYS.REPORTS, matchReports);
  if (activeDetailData && String(activeDetailData.match.id) === key) renderMatchDetailContent();
  renderDashboard();
  if (matchReports[key].length >= 3) {
    showToast('Tin đã nhận ≥ 3 báo cáo và được gắn nhãn chờ rà soát.', 'info');
  } else {
    showToast('Đã ghi nhận báo cáo để kiểm tra.', 'info');
  }
}

/* ==================== REVIEWS ==================== */
function openReviewModal(matchId) {
  if (!session) {
    openAuthModal('login');
    return;
  }
  const m = matches.find((item) => String(item.id) === String(matchId));
  if (!m) return;
  activeReviewMatchId = String(matchId);
  activeReviewRating = 5;
  const titleEl = document.getElementById('reviewMatchTitle');
  if (titleEl) titleEl.textContent = m.title;
  renderStarPicker();
  document.getElementById('reviewModal')?.classList.remove('hidden');
}

function closeReviewModal() {
  document.getElementById('reviewModal')?.classList.add('hidden');
  activeReviewMatchId = null;
}

function setReviewStar(n) {
  activeReviewRating = n;
  renderStarPicker();
}

function renderStarPicker() {
  const wrap = document.getElementById('reviewStarPicker');
  if (!wrap) return;
  wrap.innerHTML = [1, 2, 3, 4, 5].map((n) => `
    <button type="button" onclick="setReviewStar(${n})" class="${n <= activeReviewRating ? 'text-amber-400' : 'text-slate-300 dark:text-slate-600'} hover:scale-110 transition">
      <i class="fa-solid fa-star"></i>
    </button>
  `).join('');
}

function submitMatchReview(event) {
  event.preventDefault();
  if (!activeReviewMatchId || !session) return;
  const comment = (document.getElementById('reviewComment')?.value || '').trim();
  if (!comment) return;
  const key = String(activeReviewMatchId);
  if (!Array.isArray(matchReviews[key])) matchReviews[key] = [];
  matchReviews[key].push({
    author: session.fullName,
    authorId: session.id,
    rating: activeReviewRating,
    comment,
    createdAt: new Date().toISOString(),
  });
  safeWriteJson(STORAGE_KEYS.REVIEWS, matchReviews);
  const input = document.getElementById('reviewComment');
  if (input) input.value = '';
  closeReviewModal();
  if (String(activeDetailMatchId) === key) renderMatchDetailContent();
  showToast('Cảm ơn bạn đã gửi đánh giá!');
}

/* ==================== TAB 3: VENUES & MAP ==================== */
function toggleVenueRadar() {
  showVenueRadar = !showVenueRadar;
  const sec = document.getElementById('venueRadarSection');
  const txt = document.getElementById('toggleRadarBtnText');
  if (sec) sec.classList.toggle('hidden', !showVenueRadar);
  if (txt) txt.textContent = showVenueRadar ? 'Ẩn bản đồ' : 'Hiện bản đồ';
  if (showVenueRadar && venueLeafletMap) {
    setTimeout(() => venueLeafletMap.invalidateSize(), 100);
  }
}

function computePinCoords(list) {
  const geoList = list.filter((v) => Number.isFinite(Number(v.lat)) && Number.isFinite(Number(v.lng)));
  let minLat = 10.70, maxLat = 10.88, minLng = 106.60, maxLng = 106.82;
  if (geoList.length >= 2) {
    minLat = Math.min(...geoList.map((v) => Number(v.lat)));
    maxLat = Math.max(...geoList.map((v) => Number(v.lat)));
    minLng = Math.min(...geoList.map((v) => Number(v.lng)));
    maxLng = Math.max(...geoList.map((v) => Number(v.lng)));
  }
  const latSpan = Math.max(0.01, maxLat - minLat);
  const lngSpan = Math.max(0.01, maxLng - minLng);

  return list.map((v, idx) => {
    if (Number.isFinite(Number(v.x)) && Number.isFinite(Number(v.y))) {
      return { x: Number(v.x), y: Number(v.y) };
    }
    if (Number.isFinite(Number(v.lat)) && Number.isFinite(Number(v.lng)) && geoList.length > 0) {
      const px = 12 + ((Number(v.lng) - minLng) / lngSpan) * 76;
      const py = 86 - ((Number(v.lat) - minLat) / latSpan) * 72;
      return { x: Math.max(8, Math.min(92, px)), y: Math.max(10, Math.min(90, py)) };
    }
    const angle = (idx / Math.max(1, list.length)) * Math.PI * 2;
    const radius = 22 + (idx % 3) * 11;
    return { x: 50 + Math.cos(angle) * radius, y: 50 + Math.sin(angle) * radius };
  });
}

function renderLeafletVenuesMap(mapEl, summaryEl, list) {
  if (!venueLeafletMap) {
    mapEl.innerHTML = '';
    venueLeafletMap = L.map(mapEl).setView([10.7769, 106.7009], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(venueLeafletMap);
    venueMarkersLayer = L.layerGroup().addTo(venueLeafletMap);
  }
  venueMarkersLayer.clearLayers();
  venueMarkersById.clear();

  const bounds = [];
  list.forEach((v, idx) => {
    const lat = Number(v.lat);
    const lng = Number(v.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    bounds.push([lat, lng]);
    const mapsHref = getGoogleMapsDirectionsUrl(v);
    const sLabel = sportLabel(v.sport);
    const addrText = v.address || v.district || 'TP.HCM';
    const marker = L.marker([lat, lng]).addTo(venueMarkersLayer);
    marker.bindPopup(`
      <div style="min-width:190px;font-family:inherit;line-height:1.4">
        <div style="font-weight:800;margin-bottom:2px">${idx + 1}. ${escapeHtml(v.name)}</div>
        <div style="font-size:11px;color:#475569">${escapeHtml(sLabel)} • ${escapeHtml(addrText)}</div>
        ${v.phone ? `<div style="font-size:11px;margin-top:3px">SĐT: <a href="tel:${escapeHtml(normalizeVnPhone(v.phone))}">${escapeHtml(v.phone)}</a></div>` : ''}
        <div style="display:flex;gap:8px;margin-top:6px;font-size:11px;font-weight:700">
          <a href="${escapeHtml(mapsHref)}" target="_blank" rel="noopener noreferrer">Chỉ đường ↗</a>
          <a href="#" onclick="openCreateHostFromVenue(${escapeJsArg(v.id)});return false;">Tạo kèo tại sân</a>
        </div>
      </div>
    `);
    marker.on('click', () => {
      selectedVenueId = v.id;
      if (summaryEl) {
        summaryEl.innerHTML = `<span class="text-brandPink font-extrabold">${escapeHtml(v.name)}</span> • ${escapeHtml(sLabel)}${v.distance ? ` • ${escapeHtml(v.distance)}` : ''}${v.price ? ` • ${escapeHtml(v.price)}` : ''}`;
      }
      const card = document.getElementById('venue-card-' + v.id);
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    venueMarkersById.set(String(v.id), marker);
  });

  if (bounds.length === 1) {
    venueLeafletMap.setView(bounds[0], 15);
  } else if (bounds.length > 1) {
    venueLeafletMap.fitBounds(bounds, { padding: [28, 28], maxZoom: 15 });
  }

  const activeMarker = selectedVenueId !== null ? venueMarkersById.get(String(selectedVenueId)) : null;
  if (activeMarker) {
    activeMarker.openPopup();
    venueLeafletMap.panTo(activeMarker.getLatLng());
  }

  if (summaryEl) {
    const chosen = list.find((v) => String(v.id) === String(selectedVenueId));
    if (chosen) {
      summaryEl.innerHTML = `<span class="text-brandPink font-extrabold">${escapeHtml(chosen.name)}</span> • ${escapeHtml(sportLabel(chosen.sport))}${chosen.distance ? ` • ${escapeHtml(chosen.distance)}` : ''}${chosen.price ? ` • ${escapeHtml(chosen.price)}` : ''}`;
    } else {
      summaryEl.textContent = `Đang hiển thị ${bounds.length}/${list.length} sân có tọa độ trên bản đồ OpenStreetMap`;
    }
  }
}

function renderRadarMapMarkup(list) {
  const mapEl = document.getElementById('venueRadarMap');
  const summaryEl = document.getElementById('radarSelectedSummary');
  if (!mapEl) return;

  if (!list || list.length === 0) {
    if (venueMarkersLayer) venueMarkersLayer.clearLayers();
    if (!venueLeafletMap) {
      mapEl.innerHTML = '<div class="h-full flex items-center justify-center text-xs font-semibold text-slate-400">Không có sân nào khớp bộ lọc để hiển thị.</div>';
    }
    if (summaryEl) summaryEl.textContent = '0 điểm trên bản đồ';
    return;
  }

  // Tự động kích hoạt bản đồ thật OpenStreetMap nếu index.html đã nhúng Leaflet
  if (typeof L !== 'undefined' && list.some((v) => Number.isFinite(Number(v.lat)) && Number.isFinite(Number(v.lng)))) {
    renderLeafletVenuesMap(mapEl, summaryEl, list);
    return;
  }

  const coords = computePinCoords(list);
  const pinsHtml = list.map((v, idx) => {
    const active = String(selectedVenueId) === String(v.id);
    return `
      <button
        type="button"
        class="radar-pin ${active ? 'is-active' : ''}"
        style="left:${coords[idx].x}%; top:${coords[idx].y}%;"
        title="${escapeHtml(v.name)} (${escapeHtml(sportLabel(v.sport))})"
        onclick="selectRadarVenue(${escapeJsArg(v.id)})"
      >${idx + 1}</button>
    `;
  }).join('');

  mapEl.innerHTML = `<div class="radar-center-dot" title="Vị trí tham chiếu trung tâm"></div>${pinsHtml}`;

  if (summaryEl) {
    const chosen = list.find((v) => String(v.id) === String(selectedVenueId));
    if (chosen) {
      summaryEl.innerHTML = `<span class="text-brandPink font-extrabold">${escapeHtml(chosen.name)}</span> • ${escapeHtml(sportLabel(chosen.sport))}${chosen.distance ? ` • ${escapeHtml(chosen.distance)}` : ''}${chosen.price ? ` • ${escapeHtml(chosen.price)}` : ''}`;
    } else {
      summaryEl.textContent = `Đang hiển thị ${list.length} sân trên bản đồ — chạm số để xem nhanh`;
    }
  }
}

function selectRadarVenue(id) {
  selectedVenueId = id;
  renderVenues();
  const card = document.getElementById('venue-card-' + id);
  if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function copyVenueLink(venueId) {
  const v = venues.find((item) => String(item.id) === String(venueId));
  if (!v) return;
  const link = `${TEAMUP_CONFIG.SITE_URL}?venue=${encodeURIComponent(v.id)}`;
  const mapsHref = getGoogleMapsDirectionsUrl(v);
  const text = `${v.name} (${sportLabel(v.sport)})\nĐịa chỉ: ${v.address || v.district || 'TP.HCM'}\nChỉ đường: ${mapsHref}\nXem trên TeamUP: ${link}`;
  copyTextToClipboard(text, 'Đã copy thông tin & link sân!', 'Copy link sân:');
}

function renderVenues() {
  const grid = document.getElementById('venuesGrid');
  const countText = document.getElementById('venuesCountText');
  if (!grid) return;

  const q = normalizeVi(document.getElementById('venueSearchInput')?.value || '');
  const sport = document.getElementById('venueSportFilter')?.value || 'ALL';
  const area = document.getElementById('venueAreaFilter')?.value || 'ALL';
  const sort = document.getElementById('venueSortSelect')?.value || 'distance';

  const filterSportCode = sport === 'ALL' ? 'ALL' : sportCode(sport);

  const list = venues.filter((v) => {
    if (filterSportCode !== 'ALL' && sportCode(v.sport) !== filterSportCode) return false;
    if (area !== 'ALL' && (v.area || v.district) !== area) return false;
    if (q) {
      const hay = normalizeVi(`${v.name} ${v.district || ''} ${v.area || ''} ${v.address || ''} ${sportLabel(v.sport)} ${v.perks || ''}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (sort === 'distance') list.sort((a, b) => (Number(a.distanceKm) || 999) - (Number(b.distanceKm) || 999));
  if (sort === 'rating') list.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
  if (sort === 'name') list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'vi'));

  if (countText) countText.textContent = venuesLoaded ? `${list.length} sân` : '—';
  renderRadarMapMarkup(list);

  if (list.length === 0) {
    grid.innerHTML = `<div class="col-span-full rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">${venuesLoaded ? 'Không tìm thấy sân phù hợp bộ lọc.' : 'Chưa tải được dữ liệu sân từ venues.json.'}</div>`;
    return;
  }

  grid.innerHTML = list.map((v, idx) => {
    const sp = getSportMeta(v.sport);
    const isHighlighted = String(selectedVenueId) === String(v.id);
    const imgSrc = v.image || v.img || fallbackImageDataUri(v.name || sp.name);
    const ratingNum = Number(v.rating);
    const hasRating = Number.isFinite(ratingNum) && ratingNum > 0;
    const mapsHref = getGoogleMapsDirectionsUrl(v);
    const addressLine = v.address || v.district || 'TP.HCM';
    const phoneDigits = normalizeVnPhone(v.phone || '');

    return `
      <article id="venue-card-${escapeHtml(v.id)}" class="rounded-3xl bg-white dark:bg-slate-900 border ${isHighlighted ? 'border-brandPink ring-2 ring-brandPink/30' : 'border-slate-200 dark:border-slate-800'} overflow-hidden shadow-sm hover:shadow-lg transition flex flex-col">
        <div class="relative h-40 overflow-hidden bg-slate-200 dark:bg-slate-800">
          <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(v.name)}" loading="lazy" onerror="handleBrokenImg(this, ${escapeJsArg(v.name || sp.name)})" class="w-full h-full object-cover" />
          <div class="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent"></div>
          <span class="absolute top-3 left-3 w-7 h-7 rounded-full bg-white text-brandNavy text-xs font-black flex items-center justify-center shadow">${idx + 1}</span>
          <span class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-slate-950/65 backdrop-blur text-white text-[11px] font-bold">
            <i class="fa-solid ${sp.icon} mr-1"></i>${escapeHtml(sp.name)}
          </span>
          <div class="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs font-bold">
            <span>${hasRating ? `<i class="fa-solid fa-star text-amber-400 mr-1"></i>${ratingNum.toFixed(1).replace(/\.0$/, '')}` : '<span class="opacity-85">Đang cập nhật</span>'}</span>
            <span>${v.distance ? `<i class="fa-solid fa-route mr-1"></i>${escapeHtml(v.distance)}` : ''}</span>
          </div>
        </div>
        <div class="p-4 flex-1 flex flex-col justify-between gap-3">
          <div class="space-y-1.5">
            <h3 class="font-extrabold text-slate-900 dark:text-white leading-snug">${escapeHtml(v.name)}</h3>
            <p class="text-xs text-slate-500 dark:text-slate-400"><i class="fa-solid fa-location-dot text-brandPink mr-1"></i>${escapeHtml(addressLine)}</p>
            ${v.perks ? `<p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHtml(v.perks)}</p>` : ''}
          </div>
          <div class="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="font-black text-brandNavy dark:text-rose-300">${escapeHtml(v.price || 'Liên hệ báo giá')}</span>
              ${phoneDigits ? `<a href="tel:${escapeHtml(phoneDigits)}" class="font-bold text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"><i class="fa-solid fa-phone mr-1"></i>${escapeHtml(v.phone)}</a>` : ''}
            </div>
            <div class="grid grid-cols-2 gap-2">
              <a href="${escapeHtml(mapsHref)}" target="_blank" rel="noopener noreferrer" class="py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold text-center border border-emerald-200 dark:border-emerald-800">
                <i class="fa-solid fa-diamond-turn-right mr-1"></i>Chỉ đường
              </a>
              <button type="button" onclick="copyVenueLink(${escapeJsArg(v.id)})" class="py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold">
                <i class="fa-solid fa-link mr-1"></i>Copy link
              </button>
            </div>
            <button type="button" onclick="openCreateHostFromVenue(${escapeJsArg(v.id)})" class="w-full py-2 rounded-xl bg-slate-100 hover:bg-brandNavy hover:text-white dark:bg-slate-800 dark:hover:bg-brandPink text-xs font-extrabold text-slate-800 dark:text-slate-100 transition">
              Lập lịch chơi tại sân này
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function openCreateHostFromVenue(venueId) {
  const v = venues.find((item) => String(item.id) === String(venueId));
  if (!v) return;
  const lat = Number(v.lat);
  const lng = Number(v.lng);
  const geoInfo = {
    name: String(v.name || '').trim(),
    address: String(v.address || v.district || '').trim(),
    lat: Number.isFinite(lat) ? lat : null,
    lng: Number.isFinite(lng) ? lng : null,
    mapsUrl: String(v.maps_url || ''),
    source: 'local_file',
  };
  const label = v.address ? `${v.name} — ${v.address}` : `${v.name}${v.district ? ` (${v.district})` : ''}`;
  openCreateHostModal(label, sportCode(v.sport), v.area || v.district || '', geoInfo);
}

/* ==================== TAB 4: TOURNAMENTS ==================== */
function renderTournaments() {
  const grid = document.getElementById('tournamentsGrid');
  if (!grid) return;

  grid.innerHTML = DEFAULT_TOURNAMENTS.map((tm) => {
    const sp = getSportMeta(tm.sport);
    const alreadyReg = tournamentRegs.find((r) => r.tournamentId === tm.id && (!session || r.userId === session.id));
    const left = Math.max(0, tm.slotsTotal - tm.slotsUsed);

    return `
      <article class="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4 shadow-sm">
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <span class="px-2.5 py-1 rounded-xl text-[11px] font-extrabold text-white bg-gradient-to-r ${sp.color}"><i class="fa-solid ${sp.icon} mr-1"></i>${escapeHtml(sp.name)}</span>
            <span class="text-[11px] font-bold text-brandPink">Còn ${left}/${tm.slotsTotal} suất</span>
          </div>
          <h3 class="text-lg font-black text-slate-900 dark:text-white leading-snug">${escapeHtml(tm.title)}</h3>
          <div class="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
            <div><i class="fa-regular fa-calendar text-brandNavy dark:text-indigo-300 w-4"></i>${escapeHtml(tm.date)}</div>
            <div><i class="fa-solid fa-location-dot text-brandPink w-4"></i>${escapeHtml(tm.venue)}</div>
            <div><i class="fa-solid fa-sitemap text-sky-500 w-4"></i>${escapeHtml(tm.format)}</div>
            <div><i class="fa-solid fa-award text-amber-500 w-4"></i>${escapeHtml(tm.prize)}</div>
          </div>
        </div>
        <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <div class="text-[10px] uppercase font-bold text-slate-400">Lệ phí</div>
            <div class="text-sm font-black text-brandNavy dark:text-rose-300">${escapeHtml(tm.fee)}</div>
          </div>
          ${alreadyReg
            ? '<span class="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold border border-emerald-200 dark:border-emerald-800"><i class="fa-solid fa-check mr-1"></i>Đã đăng ký</span>'
            : `<button type="button" onclick="openTournamentModal(${escapeJsArg(tm.id)})" class="px-4 py-2.5 rounded-xl bg-brandPink hover:bg-brandPinkSoft text-white text-xs font-extrabold shadow transition">Đăng ký đội ngay</button>`
          }
        </div>
      </article>
    `;
  }).join('');
}

function openTournamentModal(tmId) {
  const tm = DEFAULT_TOURNAMENTS.find((t) => t.id === tmId);
  if (!tm) return;
  activeTournamentId = tmId;
  const titleEl = document.getElementById('tmModalTitle');
  if (titleEl) titleEl.textContent = tm.title;
  const cap = document.getElementById('tmCaptain');
  const phone = document.getElementById('tmPhone');
  if (session && cap && !cap.value) cap.value = session.fullName;
  if (session && phone && !phone.value) phone.value = normalizeVnPhone(session.phone);
  document.getElementById('tournamentModal')?.classList.remove('hidden');
}

function closeTournamentModal() {
  document.getElementById('tournamentModal')?.classList.add('hidden');
  activeTournamentId = null;
}

function submitTournamentReg(event) {
  event.preventDefault();
  const tm = DEFAULT_TOURNAMENTS.find((t) => t.id === activeTournamentId);
  if (!tm) return;
  const teamName = (document.getElementById('tmTeamName')?.value || '').trim();
  const captain = (document.getElementById('tmCaptain')?.value || '').trim();
  const phone = normalizeVnPhone(document.getElementById('tmPhone')?.value || '');

  if (!teamName || !captain || !VN_PHONE_REGEX.test(phone)) {
    showToast('Vui lòng nhập tên đội, đội trưởng và SĐT di động hợp lệ.', 'error');
    return;
  }

  tournamentRegs.push({
    id: 'tr-' + Date.now(),
    tournamentId: tm.id,
    tournamentTitle: tm.title,
    teamName,
    captain,
    phone,
    userId: session ? session.id : 'guest',
    createdAt: new Date().toISOString(),
  });
  safeWriteJson(STORAGE_KEYS.TOURNAMENT_REGS, tournamentRegs);
  closeTournamentModal();
  renderTournaments();
  renderProfile();
  showToast(`Đã ghi nhận đăng ký đội "${teamName}"!`);
}

/* ==================== TAB 5: STORE & AFFILIATE LINKS ==================== */
function trackAffiliateClick(productId) {
  try {
    const clicks = readMapStorage(STORAGE_KEYS.AFF_CLICKS);
    const key = String(productId);
    clicks[key] = (Number(clicks[key]) || 0) + 1;
    writeMapStorage(STORAGE_KEYS.AFF_CLICKS, clicks);
  } catch {
    // Không chặn điều hướng liên kết đối tác
  }
}

function renderShopControls() {
  const sportWrap = document.getElementById('shopSportChips');
  const subWrap = document.getElementById('shopSubChips');

  if (sportWrap) {
    const allSports = ['ALL', ...SPORTS_META.map((s) => s.code)];
    sportWrap.innerHTML = allSports.map((spKey) => {
      const active = activeShopSport === spKey || (spKey !== 'ALL' && sportCode(activeShopSport) === spKey && activeShopSport !== 'ALL');
      const meta = spKey === 'ALL' ? null : getSportMeta(spKey);
      return `
        <button type="button" onclick="selectShopSport(${escapeJsArg(spKey)})" class="shop-chip ${active ? 'is-active' : ''}">
          ${meta ? `<i class="fa-solid ${meta.icon} text-xs"></i>` : '<i class="fa-solid fa-layer-group text-xs"></i>'}
          ${spKey === 'ALL' ? 'Tất cả' : escapeHtml(meta.name)}
        </button>
      `;
    }).join('');
  }

  if (subWrap) {
    const source = activeShopSport === 'ALL'
      ? products
      : products.filter((p) => sportCode(p.sport) === sportCode(activeShopSport));
    const subs = ['ALL', ...new Set(source.map((p) => p.subCategory).filter(Boolean))];
    if (!subs.includes(activeShopSub)) activeShopSub = 'ALL';
    subWrap.innerHTML = subs.map((sub) => {
      const active = activeShopSub === sub;
      return `
        <button type="button" onclick="selectShopSub(${escapeJsArg(sub)})" class="shop-sub-chip ${active ? 'is-active' : ''}">
          ${sub === 'ALL' ? 'Tất cả danh mục' : escapeHtml(sub)}
        </button>
      `;
    }).join('');
  }
}

function selectShopSport(sportValue) {
  activeShopSport = sportValue === 'ALL' ? 'ALL' : sportCode(sportValue);
  activeShopSub = 'ALL';
  renderShopControls();
  renderShop();
}

function selectShopSub(subName) {
  activeShopSub = subName;
  renderShopControls();
  renderShop();
}

function isDealExpired(item) {
  if (!item.expiredAt) return false;
  const t = new Date(item.expiredAt).getTime();
  return !Number.isNaN(t) && t < Date.now();
}

function renderShop() {
  const grid = document.getElementById('shopProductsGrid');
  const countEl = document.getElementById('shopResultCount');
  if (!grid) return;

  const q = normalizeVi(document.getElementById('shopSearchInput')?.value || '');
  const sort = document.getElementById('shopSortSelect')?.value || 'featured';
  const filterSportCode = activeShopSport === 'ALL' ? 'ALL' : sportCode(activeShopSport);

  const list = products.filter((p) => {
    if (isDealExpired(p)) return false;
    if (filterSportCode !== 'ALL' && sportCode(p.sport) !== filterSportCode) return false;
    if (activeShopSub !== 'ALL' && p.subCategory !== activeShopSub) return false;
    if (q) {
      const hay = normalizeVi(`${p.name} ${p.brand || ''} ${sportLabel(p.sport)} ${p.subCategory || ''} ${p.spec || ''}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (sort === 'featured') list.sort((a, b) => Number(!!b.featuredDeal) - Number(!!a.featuredDeal));
  if (sort === 'price-asc') list.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
  if (sort === 'price-desc') list.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
  if (sort === 'name') list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'vi'));

  if (countEl) countEl.textContent = productsLoaded ? `${list.length} sản phẩm` : '—';

  if (list.length === 0) {
    grid.innerHTML = `<div class="col-span-full rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">${productsLoaded ? 'Không tìm thấy sản phẩm phù hợp. Hãy thử đổi từ khóa hoặc danh mục.' : 'Chưa tải được danh mục sản phẩm từ products.json.'}</div>`;
    return;
  }

  grid.innerHTML = list.map((p) => {
    const hasAff = Boolean(p.affiliateUrl && String(p.affiliateUrl).trim());
    const badgeText = p.dealLabel || (hasAff ? 'Liên kết tiếp thị' : '');
    const imgSrc = p.img || p.image || fallbackImageDataUri(p.name || 'TEAMUP');
    return `
      <article class="shop-card rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
        <button type="button" onclick="openProductDetailModal(${escapeJsArg(p.id)})" class="relative h-44 bg-slate-100 dark:bg-slate-800 overflow-hidden text-left w-full">
          <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="handleBrokenImg(this, ${escapeJsArg(p.brand || p.name)})" class="w-full h-full object-cover hover:scale-105 transition duration-300" />
          <div class="absolute top-3 left-3 flex flex-wrap gap-1.5">
            ${p.brand ? `<span class="px-2.5 py-0.5 rounded-full bg-white/95 dark:bg-slate-900/90 text-brandNavy dark:text-white text-[10px] font-extrabold shadow-sm">${escapeHtml(p.brand)}</span>` : ''}
            ${badgeText ? `<span class="px-2.5 py-0.5 rounded-full bg-brandPink text-white text-[10px] font-extrabold shadow-sm">${escapeHtml(badgeText)}</span>` : ''}
          </div>
          ${p.subCategory ? `<span class="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-full bg-slate-950/65 text-white text-[10px] font-bold">${escapeHtml(p.subCategory)}</span>` : ''}
        </button>

        <div class="p-4 flex-1 flex flex-col justify-between gap-3">
          <div class="space-y-1.5">
            <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wide">${escapeHtml(sportLabel(p.sport))}${hasAff ? ' · Đối tác' : ''}</div>
            <h3 onclick="openProductDetailModal(${escapeJsArg(p.id)})" class="font-extrabold text-sm text-slate-900 dark:text-white leading-snug line-clamp-2 cursor-pointer hover:text-brandNavy dark:hover:text-rose-300 transition">${escapeHtml(p.name)}</h3>
            ${p.spec ? `<p class="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">${escapeHtml(p.spec)}</p>` : ''}
          </div>

          <div class="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div class="flex items-end justify-between gap-2">
              <div class="text-base font-black text-brandNavy dark:text-rose-300">${formatVND(p.price)}</div>
              <div class="text-[10px] font-semibold text-slate-400">${(p.colors || []).length} màu • ${(p.sizes || []).length} cỡ</div>
            </div>
            <div class="grid grid-cols-5 gap-2">
              <button type="button" onclick="openProductDetailModal(${escapeJsArg(p.id)})" class="col-span-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition">
                Chi tiết
              </button>
              ${hasAff
                ? `<a href="${escapeHtml(p.affiliateUrl)}" onclick="trackAffiliateClick(${escapeJsArg(p.id)})" target="_blank" rel="noopener noreferrer sponsored nofollow" class="col-span-3 py-2 rounded-xl bg-brandPink hover:bg-brandPinkSoft text-white text-xs font-extrabold text-center transition flex items-center justify-center gap-1">Xem ưu đãi <i class="fa-solid fa-arrow-up-right-from-square text-[10px]"></i></a>`
                : `<button type="button" onclick="quickAddToCart(${escapeJsArg(p.id)})" class="col-span-3 py-2 rounded-xl bg-brandNavy hover:bg-brandNavyDark dark:bg-brandPink dark:hover:bg-brandPinkSoft text-white text-xs font-extrabold transition flex items-center justify-center gap-1.5"><i class="fa-solid fa-plus text-[10px]"></i> Thêm giỏ</button>`
              }
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

/* ==================== PRODUCT DETAIL MODAL ==================== */
function openProductDetailModal(productId) {
  const p = products.find((item) => String(item.id) === String(productId));
  if (!p) return;
  activeProductId = p.id;
  activeProductColor = (p.colors && p.colors[0]) || 'Mặc định';
  activeProductSize = (p.sizes && p.sizes[0]) || 'Tiêu chuẩn';
  activeProductQty = 1;
  renderProductDetailContent();
  document.getElementById('productDetailModal')?.classList.remove('hidden');
}

function closeProductDetailModal() {
  document.getElementById('productDetailModal')?.classList.add('hidden');
  activeProductId = null;
}

function selectProductVariant(kind, value) {
  if (kind === 'color') activeProductColor = value;
  if (kind === 'size') activeProductSize = value;
  renderProductDetailContent();
}

function changeProductQty(delta) {
  activeProductQty = Math.max(1, Math.min(20, activeProductQty + delta));
  const qtyEl = document.getElementById('pdQtyText');
  if (qtyEl) qtyEl.textContent = String(activeProductQty);
}

function renderProductDetailContent() {
  const box = document.getElementById('productDetailContent');
  const p = products.find((item) => String(item.id) === String(activeProductId));
  if (!box || !p) return;

  const hasAff = Boolean(p.affiliateUrl && String(p.affiliateUrl).trim());
  const imgSrc = p.img || p.image || fallbackImageDataUri(p.name || 'TEAMUP');

  box.innerHTML = `
    <div class="relative h-56 sm:h-64 bg-slate-100 dark:bg-slate-800 shrink-0">
      <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(p.name)}" onerror="handleBrokenImg(this, ${escapeJsArg(p.brand || p.name)})" class="w-full h-full object-cover" />
      <button type="button" onclick="closeProductDetailModal()" class="absolute top-4 right-4 w-9 h-9 rounded-xl bg-slate-900/60 hover:bg-slate-900/80 text-white flex items-center justify-center backdrop-blur" aria-label="Đóng">
        <i class="fa-solid fa-xmark"></i>
      </button>
      <div class="absolute bottom-4 left-4 flex gap-2">
        ${p.brand ? `<span class="px-3 py-1 rounded-full bg-white/95 text-brandNavy text-xs font-extrabold shadow">${escapeHtml(p.brand)}</span>` : ''}
        <span class="px-3 py-1 rounded-full bg-brandPink text-white text-xs font-extrabold shadow">${escapeHtml(sportLabel(p.sport))}${p.subCategory ? ` • ${escapeHtml(p.subCategory)}` : ''}</span>
      </div>
    </div>

    <div class="p-6 overflow-y-auto space-y-4 flex-1">
      <div>
        <h3 class="text-xl font-black text-slate-900 dark:text-white leading-snug">${escapeHtml(p.name)}</h3>
        <div class="text-2xl font-black text-brandNavy dark:text-rose-300 mt-1">${formatVND(p.price)}</div>
        ${hasAff ? '<div class="text-[11px] text-slate-400 mt-1"><i class="fa-solid fa-circle-info mr-1"></i>Sản phẩm mở sang trang đối tác chính chủ (liên kết tiếp thị).</div>' : ''}
      </div>

      ${p.description ? `<p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHtml(p.description)}</p>` : ''}

      <div class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5 text-xs space-y-1.5">
        ${p.material ? `<div><span class="font-bold text-slate-500">Chất liệu:</span> <span class="font-semibold text-slate-800 dark:text-slate-100">${escapeHtml(p.material)}</span></div>` : ''}
        ${p.spec ? `<div><span class="font-bold text-slate-500">Đặc điểm:</span> <span class="font-semibold text-slate-800 dark:text-slate-100">${escapeHtml(p.spec)}</span></div>` : ''}
        ${p.partnerName ? `<div><span class="font-bold text-slate-500">Nhà phân phối tham khảo:</span> <span class="font-semibold text-brandNavy dark:text-indigo-300">${escapeHtml(p.partnerName)}</span></div>` : ''}
      </div>

      ${(p.colors || []).length > 0 ? `
        <div class="space-y-2">
          <div class="text-xs font-bold text-slate-500">Màu sắc</div>
          <div class="flex flex-wrap gap-2">
            ${p.colors.map((c) => `
              <button type="button" onclick="selectProductVariant('color', ${escapeJsArg(c)})" class="px-3 py-1.5 rounded-xl text-xs font-bold border ${activeProductColor === c ? 'bg-brandNavy text-white border-brandNavy dark:bg-brandPink dark:border-brandPink' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'}">
                ${escapeHtml(c)}
              </button>
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${(p.sizes || []).length > 0 ? `
        <div class="space-y-2">
          <div class="text-xs font-bold text-slate-500">Kích cỡ / Phiên bản</div>
          <div class="flex flex-wrap gap-2">
            ${p.sizes.map((s) => `
              <button type="button" onclick="selectProductVariant('size', ${escapeJsArg(s)})" class="px-3 py-1.5 rounded-xl text-xs font-bold border ${activeProductSize === s ? 'bg-brandNavy text-white border-brandNavy dark:bg-brandPink dark:border-brandPink' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'}">
                ${escapeHtml(s)}
              </button>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
        ${hasAff
          ? `<a href="${escapeHtml(p.affiliateUrl)}" onclick="trackAffiliateClick(${escapeJsArg(p.id)})" target="_blank" rel="noopener noreferrer sponsored nofollow" class="flex-1 py-3 rounded-2xl bg-brandPink hover:bg-brandPinkSoft text-white text-sm font-extrabold text-center shadow transition">Mở trang ưu đãi đối tác <i class="fa-solid fa-arrow-up-right-from-square ml-1 text-xs"></i></a>`
          : `
            <div class="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
              <button type="button" onclick="changeProductQty(-1)" class="w-9 h-10 font-black hover:bg-slate-200 dark:hover:bg-slate-700 rounded-l-xl">-</button>
              <span id="pdQtyText" class="w-10 text-center text-sm font-extrabold">${activeProductQty}</span>
              <button type="button" onclick="changeProductQty(1)" class="w-9 h-10 font-black hover:bg-slate-200 dark:hover:bg-slate-700 rounded-r-xl">+</button>
            </div>
            <button type="button" onclick="addActiveProductToCart()" class="flex-1 py-3 rounded-2xl bg-brandPink hover:bg-brandPinkSoft text-white text-sm font-extrabold shadow transition">
              <i class="fa-solid fa-cart-plus mr-1.5"></i> Thêm vào giỏ hàng
            </button>
          `
        }
      </div>
    </div>
  `;
}

/* ==================== CART DRAWER & CHECKOUT ==================== */
function quickAddToCart(productId) {
  const p = products.find((item) => String(item.id) === String(productId));
  if (!p) return;
  addToCartItem(p, (p.colors && p.colors[0]) || 'Mặc định', (p.sizes && p.sizes[0]) || 'Tiêu chuẩn', 1);
}

function addActiveProductToCart() {
  const p = products.find((item) => String(item.id) === String(activeProductId));
  if (!p) return;
  addToCartItem(p, activeProductColor, activeProductSize, activeProductQty);
  closeProductDetailModal();
  openCartDrawer();
}

function addToCartItem(product, color, size, qty) {
  const key = `${product.id}|${color}|${size}`;
  const existing = cart.find((item) => item.key === key);
  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({
      key,
      id: product.id,
      name: product.name,
      price: Number(product.price) || 0,
      img: product.img || product.image || fallbackImageDataUri(product.name),
      brand: product.brand || '',
      color,
      size,
      qty,
    });
  }
  safeWriteJson(STORAGE_KEYS.CART, cart);
  updateCartBadges();
  showToast(`Đã thêm "${product.name}" vào giỏ!`);
}

function updateCartItemQty(key, delta) {
  const idx = cart.findIndex((i) => i.key === key);
  if (idx === -1) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  safeWriteJson(STORAGE_KEYS.CART, cart);
  updateCartBadges();
  renderCartDrawer();
}

function clearCart() {
  cart = [];
  safeWriteJson(STORAGE_KEYS.CART, cart);
  updateCartBadges();
  renderCartDrawer();
}

function updateCartBadges() {
  const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
  const badge = document.getElementById('cartBadgeCount');
  const inline = document.getElementById('shopCartCountInline');
  if (badge) {
    badge.textContent = String(totalQty);
    badge.classList.toggle('hidden', totalQty === 0);
  }
  if (inline) inline.textContent = String(totalQty);
}

function openCartDrawer() {
  renderCartDrawer();
  document.getElementById('cartDrawerOverlay')?.classList.remove('hidden');
}

function closeCartDrawer() {
  document.getElementById('cartDrawerOverlay')?.classList.add('hidden');
}

function renderCartDrawer() {
  const listEl = document.getElementById('cartItemsList');
  const totalEl = document.getElementById('cartTotalText');
  if (!listEl || !totalEl) return;

  const total = cart.reduce((sum, i) => sum + (Number(i.price) || 0) * i.qty, 0);
  totalEl.textContent = formatVND(total);

  if (cart.length === 0) {
    listEl.innerHTML = `
      <div class="py-12 text-center space-y-2.5 text-slate-400">
        <i class="fa-solid fa-cart-shopping text-3xl opacity-40"></i>
        <div class="text-sm font-bold">Giỏ hàng đang trống</div>
        <p class="text-xs">Hãy chọn thêm dụng cụ yêu thích trong tab Cửa hàng.</p>
      </div>
    `;
    return;
  }

  listEl.innerHTML = cart.map((item) => `
    <div class="flex gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
      <img src="${escapeHtml(item.img)}" alt="${escapeHtml(item.name)}" onerror="handleBrokenImg(this, ${escapeJsArg(item.brand || item.name)})" class="w-16 h-16 rounded-xl object-cover shrink-0" />
      <div class="min-w-0 flex-1 space-y-1">
        <div class="text-xs font-extrabold text-slate-900 dark:text-white line-clamp-2">${escapeHtml(item.name)}</div>
        <div class="text-[11px] text-slate-500">${escapeHtml(item.color)} • ${escapeHtml(item.size)}</div>
        <div class="flex items-center justify-between gap-2 pt-1">
          <span class="text-xs font-black text-brandNavy dark:text-rose-300">${formatVND(item.price * item.qty)}</span>
          <div class="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs">
            <button type="button" onclick="updateCartItemQty(${escapeJsArg(item.key)}, -1)" class="w-6 h-6 font-black">-</button>
            <span class="w-6 text-center font-bold">${item.qty}</span>
            <button type="button" onclick="updateCartItemQty(${escapeJsArg(item.key)}, 1)" class="w-6 h-6 font-black">+</button>
          </div>
        </div>
      </div>
    </div>
  `).join('');
}

function openCheckoutModal() {
  if (cart.length === 0) {
    showToast('Giỏ hàng đang trống.', 'info');
    return;
  }
  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const totalEl = document.getElementById('checkoutTotalText');
  if (totalEl) totalEl.textContent = formatVND(total);
  if (session) {
    const n = document.getElementById('checkoutName');
    const ph = document.getElementById('checkoutPhone');
    if (n && !n.value) n.value = session.fullName;
    if (ph && !ph.value) ph.value = normalizeVnPhone(session.phone);
  }
  closeCartDrawer();
  document.getElementById('checkoutModal')?.classList.remove('hidden');
}

function closeCheckoutModal() {
  document.getElementById('checkoutModal')?.classList.add('hidden');
}

function handleCheckoutSubmit(event) {
  event.preventDefault();
  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  orders.unshift({
    id: 'ORD-' + Date.now().toString().slice(-6),
    userId: session ? session.id : 'guest',
    customer: (document.getElementById('checkoutName')?.value || '').trim(),
    phone: normalizeVnPhone(document.getElementById('checkoutPhone')?.value || ''),
    address: (document.getElementById('checkoutAddress')?.value || '').trim(),
    items: JSON.parse(JSON.stringify(cart)),
    total,
    status: 'Đơn mẫu (Demo)',
    createdAt: new Date().toISOString(),
  });
  safeWriteJson(STORAGE_KEYS.ORDERS, orders);
  clearCart();
  closeCheckoutModal();
  renderProfile();
  showToast('Đã lưu đơn hàng mẫu vào mục Hồ sơ!');
}

/* ==================== CONTEXTUAL POST-JOIN DEAL TOAST (24h cap) ==================== */
function maybeShowPostJoinDeal(sportName) {
  const sCode = sportCode(sportName);
  const dismissKey = STORAGE_KEYS.DEAL_DISMISS_PREFIX + sCode;
  const lastDismiss = Number(localStorage.getItem(dismissKey) || 0);
  if (Date.now() - lastDismiss < 24 * 60 * 60 * 1000) return;

  const candidate = products.find((p) => sportCode(p.sport) === sCode && !isDealExpired(p) && p.featuredDeal)
    || products.find((p) => sportCode(p.sport) === sCode && !isDealExpired(p));
  if (!candidate) return;

  currentDealProduct = candidate;
  const toastEl = document.getElementById('dealToast');
  if (!toastEl) return;

  const imgEl = document.getElementById('dealToastImg');
  const titleEl = document.getElementById('dealToastTitle');
  const priceEl = document.getElementById('dealToastPrice');
  const badgeEl = document.getElementById('dealToastBadge');
  const btnEl = document.getElementById('dealToastBtn');

  if (imgEl) {
    imgEl.src = candidate.img || candidate.image || fallbackImageDataUri(candidate.name);
    imgEl.onerror = () => handleBrokenImg(imgEl, candidate.name);
  }
  if (titleEl) titleEl.textContent = candidate.name;
  if (priceEl) priceEl.textContent = formatVND(candidate.price);
  if (badgeEl) badgeEl.textContent = candidate.dealLabel || `Gợi ý đồ ${sportLabel(sCode)}`;
  if (btnEl) {
    btnEl.onclick = () => {
      toastEl.classList.add('hidden');
      openProductDetailModal(candidate.id);
    };
  }
  toastEl.classList.remove('hidden');
}

function dismissDealToast() {
  const toastEl = document.getElementById('dealToast');
  if (toastEl) toastEl.classList.add('hidden');
  if (currentDealProduct) {
    localStorage.setItem(STORAGE_KEYS.DEAL_DISMISS_PREFIX + sportCode(currentDealProduct.sport), String(Date.now()));
  }
}

/* ==================== TAB 6: PROFILE ==================== */
function renderProfile() {
  const wrap = document.getElementById('profileContainer');
  if (!wrap) return;

  if (!session) {
    wrap.innerHTML = `
      <div class="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center space-y-4 shadow-sm max-w-xl mx-auto">
        <div class="w-16 h-16 mx-auto rounded-2xl bg-teamup-gradient text-white flex items-center justify-center shadow-lg">
          <i class="fa-solid fa-user-plus text-2xl"></i>
        </div>
        <h2 class="text-xl font-black text-slate-900 dark:text-white">Đăng nhập để quản lý lịch chơi</h2>
        <p class="text-sm text-slate-500 dark:text-slate-400">
          Theo dõi buổi chơi đã tham gia, lịch đã tổ chức, xác minh OTP và đơn hàng tham khảo ngay trên thiết bị của bạn.
        </p>
        <div class="flex justify-center gap-3 pt-1">
          <button type="button" onclick="openAuthModal('login')" class="px-5 py-2.5 rounded-2xl bg-brandNavy text-white text-sm font-extrabold">Đăng nhập</button>
          <button type="button" onclick="openAuthModal('register')" class="px-5 py-2.5 rounded-2xl bg-brandPink text-white text-sm font-extrabold">Đăng ký mới</button>
        </div>
      </div>
    `;
    return;
  }

  const hostTokenMap = readMapStorage(TEAMUP_CONFIG.HOST_TOKENS_KEY);
  const memberTokenMap = readMapStorage(TEAMUP_CONFIG.MEMBER_TOKENS_KEY);
  const created = matches.filter((m) => Boolean(hostTokenMap[String(m.id)]) || m.isHost);
  const joined = matches.filter((m) => Boolean(hostTokenMap[String(m.id)] || memberTokenMap[String(m.id)]) || m.isParticipant);
  const myRegs = tournamentRegs.filter((r) => r.userId === session.id);
  const myOrders = orders.filter((o) => o.userId === session.id);
  const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(session.fullName)}&background=161B64&color=fff&size=128&bold=true`;

  wrap.innerHTML = `
    <div class="grid lg:grid-cols-3 gap-6">
      <aside class="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-sm h-fit">
        <div class="flex items-center gap-4">
          <img src="${avatarUrl}" alt="${escapeHtml(session.fullName)}" class="w-16 h-16 rounded-2xl shadow" />
          <div class="min-w-0">
            <h2 class="text-lg font-black text-slate-900 dark:text-white truncate">${escapeHtml(session.fullName)}</h2>
            <p class="text-xs text-slate-500 truncate">${escapeHtml(session.email)}</p>
            ${session.phoneVerified
              ? `<span class="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold border border-emerald-200 dark:border-emerald-800"><i class="fa-solid fa-shield-halved"></i> Đã xác minh SĐT</span>`
              : `<span class="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[11px] font-extrabold border border-amber-200 dark:border-amber-800"><i class="fa-solid fa-triangle-exclamation"></i> Chưa xác minh OTP</span>`
            }
          </div>
        </div>

        ${!session.phoneVerified ? `
          <div class="rounded-2xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3.5 space-y-2 text-xs">
            <div class="font-bold text-amber-900 dark:text-amber-200">Xác minh SĐT để tạo/tham gia nhóm:</div>
            <div class="flex gap-2">
              <input id="profileOtpInput" type="text" inputmode="numeric" maxlength="6" placeholder="Nhập OTP 6 số" class="flex-1 min-w-0 px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-xs" />
              <button type="button" onclick="sendProfileOtp()" class="px-2.5 py-1.5 rounded-xl bg-brandNavy text-white font-bold shrink-0">Lấy mã thử</button>
              <button type="button" onclick="verifyProfileOtp()" class="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white font-bold shrink-0">Xác nhận</button>
            </div>
            <div id="profileOtpStatus" class="text-[11px] text-amber-800 dark:text-amber-300"></div>
          </div>
        ` : ''}

        <div class="space-y-2 text-xs border-t border-slate-100 dark:border-slate-800 pt-4">
          <div class="flex justify-between items-center gap-2">
            <span class="text-slate-500">Số điện thoại</span>
            <span class="font-bold flex items-center gap-1.5 min-w-0">
              <span class="truncate">${escapeHtml(session.phone || 'Chưa cập nhật')} ${session.phoneVerified ? '<i class="fa-solid fa-circle-check text-emerald-500 ml-0.5"></i>' : ''}</span>
              <button id="btnToggleChangePhone" type="button" onclick="toggleChangePhonePanel()" class="text-[11px] font-bold text-brandNavy dark:text-indigo-300 hover:underline shrink-0">${isChangePhoneOpen ? 'Đóng' : 'Đổi số'}</button>
            </span>
          </div>
          <div id="changePhonePanel" class="${isChangePhoneOpen ? '' : 'hidden'} rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5 text-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="font-extrabold text-slate-800 dark:text-slate-100">Đổi số điện thoại</span>
              <button type="button" onclick="toggleChangePhonePanel(false)" class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200" aria-label="Đóng khung đổi số">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>
            <input id="changePhoneNewInput" type="tel" inputmode="numeric" maxlength="15" value="${escapeHtml(changePhoneDraftValue)}" oninput="onChangePhoneInputChange(this.value)" placeholder="Nhập SĐT mới (10 số VN)" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-brandNavy/30" />
            <div class="flex gap-2">
              <input id="changePhoneOtpInput" type="text" inputmode="numeric" maxlength="6" placeholder="Mã OTP 6 số" class="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-brandNavy/30" />
              <button id="btnSendChangePhoneOtp" type="button" onclick="sendChangePhoneOtp()" class="px-3 py-2 rounded-xl bg-brandNavy hover:bg-brandNavyDark text-white font-bold shrink-0 whitespace-nowrap disabled:opacity-60">Lấy mã OTP</button>
            </div>
            <div id="changePhoneOtpStatus" class="${escapeHtml(getChangePhoneStatusClass(changePhoneOtpStatusType))}${changePhoneOtpStatusText ? '' : ' hidden'}">${escapeHtml(changePhoneOtpStatusText)}</div>
            <div class="flex gap-2 pt-0.5">
              <button id="btnConfirmChangePhone" type="button" onclick="confirmChangePhone()" class="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold disabled:opacity-60">Xác nhận đổi số</button>
              <button type="button" onclick="toggleChangePhonePanel(false)" class="px-3 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold">Hủy</button>
            </div>
            <p class="text-[10px] text-slate-400 leading-relaxed">Bắt buộc nhập mã OTP (demo) của số điện thoại mới. Số mới không được trùng với tài khoản khác.</p>
          </div>
         <div class="flex justify-between"><span class="text-slate-500">Môn sở trường</span><span class="font-bold">${session.sport ? escapeHtml(sportLabel(session.sport)) : 'Chưa chọn'}</span></div>
         <div class="flex justify-between"><span class="text-slate-500">Trình độ</span><span class="font-bold">${escapeHtml(skillLabel(session.level || session.defaultSkillLevel))}</span></div>
        </div>

        <div class="grid grid-cols-2 gap-2.5 pt-2">
          <div class="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3 text-center">
            <div class="text-xl font-black text-brandNavy dark:text-indigo-300">${created.length}</div>
            <div class="text-[11px] text-slate-500">Đã tổ chức</div>
          </div>
          <div class="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3 text-center">
            <div class="text-xl font-black text-brandPink">${joined.length}</div>
            <div class="text-[11px] text-slate-500">Đã tham gia</div>
          </div>
        </div>

        <div class="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button type="button" onclick="retryLoadWorkerMatches()" class="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200">
            <i class="fa-solid fa-rotate-right mr-1"></i> Làm mới dữ liệu từ Worker
          </button>
          <button type="button" onclick="logoutAccount()" class="w-full py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-xs font-bold text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            <i class="fa-solid fa-right-from-bracket mr-1"></i> Đăng xuất
          </button>
        </div>
      </aside>

      <div class="lg:col-span-2 space-y-5">
        <div class="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-sm">
          <h3 class="font-black text-slate-900 dark:text-white flex items-center gap-2"><i class="fa-solid fa-calendar-check text-brandPink"></i> Lịch chơi của bạn (${joined.length})</h3>
          ${joined.length === 0
            ? '<p class="text-xs text-slate-400">Bạn chưa đăng ký buổi chơi nào trên thiết bị này.</p>'
            : `<div class="space-y-2">${joined.map((m) => `
              <button type="button" onclick="openMatchDetailModal(${escapeJsArg(m.id)})" class="w-full text-left rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/70 p-3.5 flex items-center justify-between gap-3 transition">
                <div class="min-w-0">
                  <div class="font-bold text-sm truncate">${escapeHtml(m.title)}</div>
                  <div class="text-xs text-slate-500 mt-0.5">${escapeHtml(m.sport)} • ${escapeHtml(formatDateTime(m.time))}</div>
                </div>
                <span class="text-xs font-bold text-brandNavy dark:text-rose-300 shrink-0">${escapeHtml(statusLabel(m.status))} →</span>
              </button>
            `).join('')}</div>`
          }
        </div>

        <div class="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-sm">
          <h3 class="font-black text-slate-900 dark:text-white flex items-center gap-2"><i class="fa-solid fa-trophy text-amber-500"></i> Giải đấu đã đăng ký (${myRegs.length})</h3>
          ${myRegs.length === 0
            ? '<p class="text-xs text-slate-400">Chưa có đội nào được đăng ký.</p>'
            : `<div class="space-y-2">${myRegs.map((r) => `
              <div class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3.5 text-xs flex items-center justify-between gap-2">
                <div><div class="font-bold text-sm">${escapeHtml(r.tournamentTitle)}</div><div class="text-slate-500 mt-0.5">Đội: ${escapeHtml(r.teamName)} • Đội trưởng: ${escapeHtml(r.captain)}</div></div>
                <span class="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold">Đã ghi nhận</span>
              </div>
            `).join('')}</div>`
          }
        </div>

        <div class="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-sm">
          <h3 class="font-black text-slate-900 dark:text-white flex items-center gap-2"><i class="fa-solid fa-bag-shopping text-brandNavy dark:text-indigo-300"></i> Đơn hàng tham khảo (${myOrders.length})</h3>
          ${myOrders.length === 0
            ? '<p class="text-xs text-slate-400">Chưa có đơn hàng mẫu nào.</p>'
            : `<div class="space-y-2">${myOrders.map((o) => `
              <div class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3.5 text-xs flex items-center justify-between gap-2">
                <div><div class="font-bold text-sm">${escapeHtml(o.id)} • ${o.items.length} món</div><div class="text-slate-500 mt-0.5">${escapeHtml(o.address)}</div></div>
                <div class="text-right"><div class="font-black text-brandNavy dark:text-rose-300">${formatVND(o.total)}</div><div class="text-[10px] text-slate-400">${escapeHtml(o.status)}</div></div>
              </div>
            `).join('')}</div>`
          }
        </div>
      </div>
    </div>
  `;
}

function resetDemoData() {
  if (!confirm('Xóa cache báo cáo cục bộ và đồng bộ lại dữ liệu từ Cloudflare Worker?')) return;
  matchReports = {};
  safeWriteJson(STORAGE_KEYS.REPORTS, matchReports);
  retryLoadWorkerMatches();
}

// Start app when DOM is ready
document.addEventListener('DOMContentLoaded', initApp);
const tabParam = new URLSearchParams(window.location.search).get('tab');
if (tabParam && typeof switchTab === 'function') switchTab(tabParam);
