const API_BASE = 'https://team-up-api.huy20774.workers.dev';
const HOST_TOKENS_KEY = 'teamup_host_tokens';
const MEMBER_TOKENS_KEY = 'teamup_member_tokens';
const DARK_MODE_KEY = 'teamup_dark_mode';
const AUTH_SESSION_KEY = 'teamup_session_v1';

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

const SPORTS = [
  { value: 'football', label: 'Bóng đá' },
  { value: 'basketball', label: 'Bóng rổ' },
  { value: 'badminton', label: 'Cầu lông' },
  { value: 'pickleball', label: 'Pickleball' },
  { value: 'tennis', label: 'Tennis (Quần vợt)' },
  { value: 'swimming', label: 'Bơi lội' },
];

const SPORT_LABELS = Object.fromEntries(SPORTS.map((s) => [s.value, s.label]));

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
  cancelled: 'Đã hủy',
  done: 'Đã xong',
};

const VN_PHONE_REGEX = /^0(3[2-9]|5[25689]|7[06-9]|8[1-9]|9[0-46-9])\d{7}$/;

// Quy tắc nhận diện môn khớp với Worker
const MULTI_SPORT_KEYS = [
  'da nang',
  'to hop',
  'phuc hop',
  'trung tam the thao',
  'trung tam tdtt',
  'nha thi dau',
  'clb the thao',
  'the duc the thao',
  'tdtt',
  'sport complex',
  'sports complex',
];

// Quy tắc nhận diện môn (khớp chuẩn 6 môn)
const SPORT_RULES = {
  football: {
    label: 'Bóng đá',
    test: (norm) =>
      /\b(?:bong da|football|soccer|futsal|san co|san 5|san 7|san 11)\b/.test(norm) ||
      /\bsan bong\b(?!\s*(?:ro|chuyen|ban|chay|nem|bau duc|pickleball|pickle|tennis|quan vot))/.test(norm),
  },
  basketball: {
    label: 'Bóng rổ',
    test: (norm) => /\b(?:bong ro|basketball)\b/.test(norm),
  },
  badminton: {
    label: 'Cầu lông',
    test: (norm) => /\b(?:cau long|badminton|smash)\b/.test(norm),
  },
  pickleball: {
    label: 'Pickleball',
    test: (norm) => /\b(?:pickleball|pickle ball)\b/.test(norm),
  },
  tennis: {
    label: 'Tennis (Quần vợt)',
    test: (norm) => {
      const cleaned = norm.replace(/\btable tennis\b/g, ' ');
      return /\b(?:tennis|quan vot)\b/.test(cleaned);
    },
  },
  swimming: {
    label: 'Bơi lội',
    test: (norm) => {
      if (/\b(?:billiards|bida|bi a)\b/.test(norm) && !/\b(?:ho boi|be boi|boi loi|swimming|aquatic)\b/.test(norm)) {
        return false;
      }
      return /\b(?:ho boi|be boi|boi loi|swimming|pool|aquatic)\b/.test(norm);
    },
  },
};

const OTHER_SPORT_KEYWORDS = [
  'bong chuyen',
  'volleyball',
  'bong ban',
  'table tennis',
  'billiards',
  'bida',
  'cau may',
  'golf',
];

const VENUE_SOURCE_LABELS = {
  local_file: 'Có sẵn',
  d1: 'Đã xác thực',
  osm: 'Bản đồ',
  osm_address: 'Địa chỉ',
};

const state = {
  matches: [],
  currentDetail: null,
  lastDraftText: '',
  toastTimer: null,
  venueTimer: null,
  addrTimer: null,
  venueController: null,
  addrController: null,
  localVenues: [],
  localVenuesLoaded: false,
  chatTimer: null,
  chatLastId: 0,
  chatLoading: false,
  chatViewerPid: null,
  activeMatchId: null,
  resolvedVenueSnapshot: null,
  clientEditedAfterMapsPick: false,
  lastCreateWarning: null,
  confirmResolver: null,
};

const els = {
  filterSport: document.getElementById('filterSport'),
  filterArea: document.getElementById('filterArea'),
  filterSkill: document.getElementById('filterSkill'),
  filterTime: document.getElementById('filterTime'),
  filterStatus: document.getElementById('filterStatus'),
  filterOnlyAvailable: document.getElementById('filterOnlyAvailable'),
  matchStats: document.getElementById('matchStats'),
  matchList: document.getElementById('matchList'),
  statusBanner: document.getElementById('statusBanner'),
  btnRefresh: document.getElementById('btnRefresh'),
  btnResetFilters: document.getElementById('btnResetFilters'),
  btnOpenCreate: document.getElementById('btnOpenCreate'),
  createModal: document.getElementById('createModal'),
  createForm: document.getElementById('createForm'),
  btnCloseCreate: document.getElementById('btnCloseCreate'),
  btnCancelCreate: document.getElementById('btnCancelCreate'),
  btnSubmitCreate: document.getElementById('btnSubmitCreate'),
  createError: document.getElementById('createError'),
  cSport: document.getElementById('cSport'),
  cSkill: document.getElementById('cSkill'),
  cTitle: document.getElementById('cTitle'),
  cArea: document.getElementById('cArea'),
  cStartTime: document.getElementById('cStartTime'),
  cSearchMapsLink: document.getElementById('cSearchMapsLink'),
  cVenueName: document.getElementById('cVenueName'),
  venueNameSuggestions: document.getElementById('venueNameSuggestions'),
  cVenueAddr: document.getElementById('cVenueAddr'),
  venueAddrSuggestions: document.getElementById('venueAddrSuggestions'),
  cMapsUrl: document.getElementById('cMapsUrl'),
  btnResolveMaps: document.getElementById('btnResolveMaps'),
  mapsResolveStatus: document.getElementById('mapsResolveStatus'),
  venueGeoStatus: document.getElementById('venueGeoStatus'),
  venueMismatchWarning: document.getElementById('venueMismatchWarning'),
  venueSportWarning: document.getElementById('venueSportWarning'),
  cLat: document.getElementById('cLat'),
  cLng: document.getElementById('cLng'),
  cVenueSource: document.getElementById('cVenueSource'),
  cMaxPlayers: document.getElementById('cMaxPlayers'),
  cFee: document.getElementById('cFee'),
  cNote: document.getElementById('cNote'),
  cHostName: document.getElementById('cHostName'),
  cHostContact: document.getElementById('cHostContact'),
  cHostPhoneHint: document.getElementById('cHostPhoneHint'),
  cHostSkill: document.getElementById('cHostSkill'),
  cHostNote: document.getElementById('cHostNote'),
  detailModal: document.getElementById('detailModal'),
  detailModalTitle: document.getElementById('detailModalTitle'),
  detailContent: document.getElementById('detailContent'),
  btnCloseDetail: document.getElementById('btnCloseDetail'),
  confirmModal: document.getElementById('confirmModal'),
  confirmModalTitle: document.getElementById('confirmModalTitle'),
  confirmModalLead: document.getElementById('confirmModalLead'),
  confirmWarningList: document.getElementById('confirmWarningList'),
  confirmModalNote: document.getElementById('confirmModalNote'),
  btnCloseConfirm: document.getElementById('btnCloseConfirm'),
  btnConfirmCancel: document.getElementById('btnConfirmCancel'),
  btnConfirmProceed: document.getElementById('btnConfirmProceed'),
  toast: document.getElementById('toast'),
  btnToggleDark: document.getElementById('btnToggleDark'),
  darkModeIcon: document.getElementById('darkModeIcon'),
  themeColorMeta: document.getElementById('themeColorMeta'),
  headerAuthArea: document.getElementById('headerAuthArea'),
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sportLabel(code) {
  return SPORT_LABELS[code] || code;
}

function skillLabel(code) {
  return SKILL_LABELS[code] || code;
}

function statusLabel(code) {
  return STATUS_LABELS[code] || code;
}

function formatMoney(fee) {
  const n = Number(fee || 0);
  if (!n) return 'Miễn phí';
  return `${n.toLocaleString('vi-VN')}đ / người`;
}

function formatDateTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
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
  const iso = sqliteUtc.includes('T') ? sqliteUtc : `${sqliteUtc.replace(' ', 'T')}Z`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return sqliteUtc;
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

function splitVenueDisplay(match) {
  const venueName = cleanGoogleMapsAddress(match.venue_name || '');
  const location = cleanGoogleMapsAddress(match.location || '');
  if (venueName) {
    return { name: venueName, address: location };
  }
  if (location.includes(' — ')) {
    const idx = location.indexOf(' — ');
    return { name: location.slice(0, idx).trim(), address: location.slice(idx + 3).trim() };
  }
  return { name: '', address: location };
}

// --- SĐT Việt Nam: chỉ hiện ✓ / ✕ ---
function sanitizePhoneInput(inputEl) {
  let digits = inputEl.value.replace(/\D/g, '');
  if (digits.startsWith('84') && digits.length === 11) {
    digits = '0' + digits.slice(2);
  } else if (!digits.startsWith('84') && digits.length > 10) {
    digits = digits.slice(0, 10);
  } else if (digits.length > 11) {
    digits = digits.slice(0, 11);
  }
  if (inputEl.value !== digits) inputEl.value = digits;
  return digits;
}

function normalizeVnPhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('84') && digits.length === 11) {
    digits = '0' + digits.slice(2);
  }
  return digits;
}

function updatePhoneHint(inputEl, hintEl) {
  const digits = sanitizePhoneInput(inputEl);
  if (!digits) {
    hintEl.textContent = '';
    hintEl.className = 'field-hint';
    return;
  }
  if (VN_PHONE_REGEX.test(digits)) {
    hintEl.textContent = '✓ SĐT hợp lệ';
    hintEl.className = 'field-hint ok';
  } else {
    hintEl.textContent = '✕ SĐT không hợp lệ';
    hintEl.className = 'field-hint err';
  }
}

// --- Google Maps, chuẩn hóa tiếng Việt & Tìm sân 2 chiều ---

function cleanGoogleMapsAddress(raw = '') {
  return String(raw || '')
    .normalize('NFC')
    // Lọc câu mô tả mặc định tiếng Việt của Google Maps (kể cả khi dính sát số nhà)
    .replace(/tìm\s*kiếm\s*các\s*doanh\s*nghiệp\s*địa\s*phương\s*,?\s*xem\s*bản\s*đồ\s*và\s*tìm\s*/gi, '')
    .replace(/\s*chỉ\s*đường\s*trên\s*google\s*maps\.?/gi, '')
    // Dự phòng nếu Google Maps trả mô tả tiếng Anh
    .replace(/find\s+local\s+businesses\s*,?\s*view\s+maps\s+and\s+get\s+driving\s+directions\s+in\s+google\s+maps\.?/gi, '')
    .replace(/^\s*[,·•\-–—|]+\s*|\s*[,·•\-–—|]+\s*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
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

function hasKeyword(normText, kw) {
  return new RegExp(`(?:^|\\s)${kw}(?:\\s|$)`).test(normText);
}

function detectSportsFromName(text = '') {
  const norm = normalizeVi(text);
  if (!norm) return [];
  if (MULTI_SPORT_KEYS.some((kw) => hasKeyword(norm, kw))) return [];
  const matched = [];
  for (const [sport, rule] of Object.entries(SPORT_RULES)) {
    if (rule.test(norm)) matched.push(sport);
  }
  if (matched.length > 0) return matched;
  if (OTHER_SPORT_KEYWORDS.some((kw) => hasKeyword(norm, kw))) return ['other'];
  return [];
}

function detectSportFromName(text = '') {
  const list = detectSportsFromName(text);
  return list[0] || null;
}

function isSafeMapsUrl(raw) {
  if (!raw) return true;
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

function isSafeMapsResolveUrl(raw) {
  if (!raw) return false;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    return (
      host === 'maps.app.goo.gl' ||
      host === 'maps.google.com' ||
      host === 'maps.google.com.vn' ||
      (host === 'goo.gl' && u.pathname.startsWith('/maps')) ||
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

function getGoogleMapsDirectionsUrl(match) {
  const hasCoords =
    match.location_lat !== null &&
    match.location_lat !== undefined &&
    match.location_lat !== '' &&
    match.location_lng !== null &&
    match.location_lng !== undefined &&
    match.location_lng !== '' &&
    Number.isFinite(Number(match.location_lat)) &&
    Number.isFinite(Number(match.location_lng));

  if (hasCoords) {
    return `https://www.google.com/maps/dir/?api=1&destination=${Number(match.location_lat)},${Number(match.location_lng)}`;
  }
  if (match.maps_url && isSafeMapsUrl(match.maps_url)) {
    return match.maps_url;
  }
  const v = splitVenueDisplay(match);
  const queryParts = [v.name, v.address, match.area, 'TP. Hồ Chí Minh'].filter(Boolean);
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryParts.join(', '))}`;
}

function updateSearchMapsShortcut() {
  const parts = [
    els.cVenueName.value.trim(),
    els.cVenueAddr.value.trim(),
    els.cArea.value.trim(),
    'TP. Hồ Chí Minh',
  ].filter(Boolean);
  els.cSearchMapsLink.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.join(', '))}`;
}

function hideAllVenueSuggestions() {
  [els.venueNameSuggestions, els.venueAddrSuggestions].forEach((menu) => {
    menu.classList.add('hidden');
    menu.innerHTML = '';
    menu._items = [];
  });
}

function clearVenueCoords({ resetHint = true } = {}) {
  els.cLat.value = '';
  els.cLng.value = '';
  els.cVenueSource.value = 'user';
  if (resetHint) {
    els.venueGeoStatus.className = 'field-hint';
    els.venueGeoStatus.textContent =
      'Có thể chọn từ gợi ý, dán link Google Maps hoặc tự nhập tay tên sân + địa chỉ.';
  }
}

function resetVenueFields() {
  els.cVenueName.value = '';
  els.cVenueAddr.value = '';
  els.cMapsUrl.value = '';
  els.mapsResolveStatus.className = 'field-hint';
  els.mapsResolveStatus.textContent = '';
  state.resolvedVenueSnapshot = null;
  state.clientEditedAfterMapsPick = false;
  clearVenueCoords();
  hideAllVenueSuggestions();
  updateVenueMismatchWarning();
  updateVenueSportWarning();
}

function autoPickDistrictFromText(text) {
  if (els.cArea.value || !text) return;
  const detected = extractDistrictsFromText(text);
  if (detected.length === 1 && HCMC_DISTRICTS.includes(detected[0].canonical)) {
    els.cArea.value = detected[0].canonical;
  }
}

function evaluateCreateSportWarning() {
  const venueName = els.cVenueName.value.trim();
  const selectedSport = els.cSport.value;
  if (!venueName || !selectedSport) {
    return { has_warning: false, suggested_sport: '', suggested_label: '', selected_label: '', reason: '' };
  }
  const matched = detectSportsFromName(venueName).filter((s) => s !== 'other');
  if (!matched.length || matched.includes(selectedSport)) {
    return { has_warning: false, suggested_sport: '', suggested_label: '', selected_label: '', reason: '' };
  }
  const suggested = matched[0];
  const suggestedLabel = SPORT_RULES[suggested]?.label || SPORT_LABELS[suggested] || suggested;
  const selectedLabel = SPORT_RULES[selectedSport]?.label || SPORT_LABELS[selectedSport] || selectedSport;
  return {
    has_warning: true,
    suggested_sport: suggested,
    suggested_label: suggestedLabel,
    selected_label: selectedLabel,
    reason: `Tên sân "${venueName}" có dấu hiệu là sân ${suggestedLabel}, nhưng môn đang chọn là ${selectedLabel}.`,
  };
}

function updateVenueSportWarning() {
  const warn = evaluateCreateSportWarning();
  if (!els.venueSportWarning) return warn;
  if (!warn.has_warning) {
    els.venueSportWarning.classList.add('hidden');
    els.venueSportWarning.innerHTML = '';
    return warn;
  }
  els.venueSportWarning.innerHTML = `
    <div class="warning-box-title">⚠ Cảnh báo môn thể thao chưa khớp</div>
    <ul class="warning-box-list"><li>${escapeHtml(warn.reason)}</li></ul>
    <div class="warning-box-note">Nếu sân thực tế có tổ chức môn ${escapeHtml(warn.selected_label)}, bạn vẫn có thể xác nhận khi tạo nhóm.</div>
    <div class="warning-fix-row">
      <button type="button" class="btn-warn-outline" data-sport-fix="${escapeHtml(warn.suggested_sport)}">Đổi sang ${escapeHtml(warn.suggested_label)}</button>
    </div>
  `;
  els.venueSportWarning.classList.remove('hidden');
  return warn;
}

function checkVenueSportWarning() {
  return updateVenueSportWarning().has_warning;
}

function refreshGeoStatusAfterFix() {
  const addrWarn = evaluateCreateAddressWarning();
  const sportWarn = evaluateCreateSportWarning();
  const hasCoords = els.cLat.value !== '' && els.cLng.value !== '';
  if (addrWarn.has_warning && sportWarn.has_warning) {
    els.venueGeoStatus.className = 'field-hint warn';
    els.venueGeoStatus.textContent = 'Hãy kiểm tra cảnh báo môn thể thao và cảnh báo khu vực bên dưới.';
  } else if (sportWarn.has_warning) {
    els.venueGeoStatus.className = 'field-hint warn';
    els.venueGeoStatus.textContent = 'Hãy kiểm tra cảnh báo môn thể thao bên dưới.';
  } else if (addrWarn.has_warning) {
    els.venueGeoStatus.className = 'field-hint warn';
    els.venueGeoStatus.textContent = 'Hãy kiểm tra cảnh báo địa chỉ bên dưới hoặc đổi lại Quận/Huyện.';
  } else if (hasCoords) {
    const mapsDir = `https://www.google.com/maps/dir/?api=1&destination=${Number(els.cLat.value)},${Number(els.cLng.value)}`;
    els.venueGeoStatus.className = 'field-hint ok';
    els.venueGeoStatus.innerHTML =
      `✓ Đã gắn tọa độ sân · ` +
      `<a href="${escapeHtml(mapsDir)}" target="_blank" rel="noopener noreferrer" class="mini-link">Xem Google Maps ↗</a>`;
    if (els.cMapsUrl.value.trim() && els.mapsResolveStatus.classList.contains('warn')) {
      els.mapsResolveStatus.className = 'field-hint ok';
      els.mapsResolveStatus.textContent = '✓ Thông tin sân đã khớp môn thể thao và khu vực.';
    }
  } else {
    els.venueGeoStatus.className = 'field-hint';
    els.venueGeoStatus.textContent =
      'Có thể chọn từ gợi ý, dán link Google Maps hoặc tự nhập tay tên sân + địa chỉ.';
  }
}

const HCMC_BBOX = { minLon: 106.35, minLat: 10.35, maxLon: 107.03, maxLat: 11.16 };

const HCMC_DISTRICT_ALIASES = [
  {
    canonical: 'TP. Thủ Đức',
    names: ['thanh pho thu duc', 'tp thu duc', 'quan thu duc', 'thu duc'],
    nums: [2, 9],
  },
  { canonical: 'Quận 1', names: [], nums: [1] },
  { canonical: 'Quận 3', names: [], nums: [3] },
  { canonical: 'Quận 4', names: [], nums: [4] },
  { canonical: 'Quận 5', names: [], nums: [5] },
  { canonical: 'Quận 6', names: [], nums: [6] },
  { canonical: 'Quận 7', names: [], nums: [7] },
  { canonical: 'Quận 8', names: [], nums: [8] },
  { canonical: 'Quận 10', names: [], nums: [10] },
  { canonical: 'Quận 11', names: [], nums: [11] },
  { canonical: 'Quận 12', names: [], nums: [12] },
  { canonical: 'Bình Tân', names: ['binh tan'], nums: [] },
  { canonical: 'Bình Thạnh', names: ['binh thanh'], nums: [] },
  { canonical: 'Gò Vấp', names: ['go vap'], nums: [] },
  { canonical: 'Phú Nhuận', names: ['phu nhuan'], nums: [] },
  { canonical: 'Tân Bình', names: ['tan binh'], nums: [] },
  { canonical: 'Tân Phú', names: ['tan phu'], nums: [] },
  { canonical: 'Bình Chánh', names: ['binh chanh'], nums: [] },
  { canonical: 'Cần Giờ', names: ['can gio'], nums: [] },
  { canonical: 'Củ Chi', names: ['cu chi'], nums: [] },
  { canonical: 'Hóc Môn', names: ['hoc mon'], nums: [] },
  { canonical: 'Nhà Bè', names: ['nha be'], nums: [] },
];

const STREET_PREFIX_BEFORE_NAME_RE = /\b(?:duong|hem|ngo|pho|lo|khu|chung cu|cau|cong vien|so)\s*$/;
const ADDR_STOPWORDS = new Set([
  'duong', 'hem', 'ngo', 'pho', 'so', 'lo', 'khu', 'ap', 'to',
  'phuong', 'p', 'xa', 'thi', 'tran', 'quan', 'q', 'huyen', 'tp',
  'thanh', 'viet', 'nam', 'vn', 'ho', 'chi', 'minh', 'hcm', 'tphcm',
  'street', 'str', 'road', 'rd', 'ward', 'district', 'dist', 'city',
  'san', 'cau', 'long', 'bong', 'da', 'ro', 'boi', 'loi', 'be', 'clb',
  'club', 'tennis', 'pickleball', 'ball', 'pickle', 'futsal', 'soccer',
  'badminton', 'football', 'swimming', 'pool', 'the', 'thao', 'center', 'centre',
]);

function normalizeViKeepComma(str = '') {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9,\s]/g, ' ')
    .replace(/\s*,\s*/g, ' , ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeAddr(str = '') {
  return normalizeVi(str)
    .replace(/\b\d{5,6}\b/g, ' ')
    .replace(/\b(viet nam|vn|thanh pho ho chi minh|tp ho chi minh|ho chi minh|tp hcm|tphcm|hcm|thanh pho|tp|duong|phuong|xa|thi tran)\b/g, ' ')
    .replace(/\bp\b(?=\s+(?:[a-z]|\d))/g, ' ')
    .replace(/\bquan\b/g, 'q')
    .replace(/\s+/g, ' ')
    .trim();
}

function inHcmcClient(lat, lng) {
  return (
    lat >= HCMC_BBOX.minLat &&
    lat <= HCMC_BBOX.maxLat &&
    lng >= HCMC_BBOX.minLon &&
    lng <= HCMC_BBOX.maxLon
  );
}

function normalizeDistrictName(raw = '') {
  const n = normalizeVi(raw);
  if (!n) return '';
  if (
    n === 'thu duc' || n === 'tp thu duc' || n === 'thanh pho thu duc' ||
    n === 'quan thu duc' || n === 'q thu duc' ||
    n === 'quan 2' || n === 'q 2' || n === 'q2' || n === 'district 2' ||
    n === 'quan 9' || n === 'q 9' || n === 'q9' || n === 'district 9'
  ) {
    return 'TP. Thủ Đức';
  }
  const numMatch = n.match(/^(?:quan|q|district)\s*(10|11|12|1|2|3|4|5|6|7|8|9)$/);
  if (numMatch) {
    const num = Number(numMatch[1]);
    if (num === 2 || num === 9) return 'TP. Thủ Đức';
    return `Quận ${num}`;
  }
  for (const entry of HCMC_DISTRICT_ALIASES) {
    if (normalizeVi(entry.canonical) === n) return entry.canonical;
    if (entry.names.includes(n)) return entry.canonical;
  }
  return String(raw).trim();
}

const HCMC_WARD_TO_DISTRICT = {
  'Quận 1': ['ben nghe', 'ben thanh', 'da kao', 'tan dinh', 'cau kho', 'cau ong lanh', 'co giang', 'nguyen cu trinh', 'nguyen thai binh', 'pham ngu lao'],
  'Quận 3': ['vo thi sau', 'ban co', 'nhieu loc'],
  'Quận 4': ['xom chieu', 'khanh hoi', 'vinh hoi'],
  'Quận 5': ['cho quan', 'an dong', 'cho lon'],
  'Quận 6': ['binh tay', 'binh tien', 'binh phu', 'phu lam'],
  'Quận 7': ['tan thuan', 'tan thuan dong', 'tan thuan tay', 'binh thuan', 'phu thuan', 'tan hung', 'tan kieng', 'tan phong', 'tan quy', 'phu my hung', 'tan my'],
  'Quận 8': ['chanh hung', 'binh dong', 'phu dinh', 'rach ong', 'hung phu'],
  'Quận 10': ['dien hong', 'vuon lai', 'hoa hung'],
  'Quận 11': ['hoa binh', 'phu tho', 'binh thoi', 'minh phung'],
  'Quận 12': ['dong hung thuan', 'trung my tay', 'tan thoi hiep', 'thoi an', 'an phu dong', 'tan hung thuan', 'thanh loc', 'thanh xuan', 'tan chanh hiep'],
  'Bình Tân': ['binh hung hoa', 'binh tri dong', 'tan tao', 'an lac'],
  'Bình Thạnh': ['gia dinh', 'binh loi trung', 'thanh my tay', 'binh quoi'],
  'Gò Vấp': ['hanh thong', 'an nhon', 'thong tay hoi', 'an hoi dong', 'an hoi tay'],
  'Phú Nhuận': ['duc nhuan', 'cau kieu'],
  'Tân Bình': ['tan son hoa', 'tan son nhat', 'bay hien'],
  'Tân Phú': ['tay thanh', 'tan son nhi', 'phu tho hoa', 'hiep tan', 'son ky', 'phu thanh', 'phu trung', 'hoa thanh'],
  'TP. Thủ Đức': [
    'hiep binh', 'hiep binh chanh', 'hiep binh phuoc', 'tam binh', 'tam phu',
    'linh xuan', 'linh trung', 'linh tay', 'linh dong', 'linh chieu', 'truong tho',
    'binh chieu', 'binh tho', 'tang nhon phu', 'long binh', 'long phuoc', 'long truong',
    'long thanh my', 'phuoc long', 'phuoc long a', 'phuoc long b', 'hiep phu', 'phu huu',
    'truong thanh', 'cat lai', 'binh trung', 'binh trung dong', 'binh trung tay',
    'an khanh', 'thao dien', 'thu thiem', 'thanh my loi', 'an phu',
  ],
  'Bình Chánh': [
    'vinh loc a', 'vinh loc b', 'vinh loc', 'tan vinh loc', 'binh loi', 'tan nhut',
    'hung long', 'binh hung', 'phong phu', 'da phuoc', 'quy duc', 'tan kien',
    'an phu tay', 'le minh xuan', 'pham van hai', 'tan tuc',
  ],
  'Nhà Bè': ['hiep phuoc', 'phu xuan', 'phuoc kien', 'phuoc loc', 'nhon duc', 'long thoi'],
  'Hóc Môn': ['xuan thoi son', 'ba diem', 'dong thanh', 'nhi binh', 'thoi tam thon', 'trung chanh', 'xuan thoi thuong', 'xuan thoi dong'],
  'Củ Chi': ['an nhon tay', 'thai my', 'nhuan duc', 'tan an hoi', 'phu hoa dong', 'tan phu trung', 'phuoc vinh an', 'hoa phu', 'trung an', 'phuoc hiep', 'pham van coi'],
  'Cần Giờ': ['binh khanh', 'an thoi dong', 'thanh an', 'can thanh', 'long hoa', 'ly nhon', 'tam thon hiep'],
};

const WARD_LOOKUP = new Map();
for (const [district, wards] of Object.entries(HCMC_WARD_TO_DISTRICT)) {
  for (const w of wards) {
    WARD_LOOKUP.set(w, district);
  }
}
const WARD_KEYS_SORTED = Array.from(WARD_LOOKUP.keys()).sort((a, b) => b.length - a.length);

// Tọa độ tham khảo (nhiều điểm neo cho địa bàn rộng để tránh cảnh báo nhầm)
const HCMC_DISTRICT_CENTERS = {
  'TP. Thủ Đức': [[10.849, 106.762], [10.793, 106.743], [10.771, 106.765], [10.845, 106.785], [10.838, 106.835]],
  'Quận 1': [[10.775, 106.700]],
  'Quận 3': [[10.784, 106.684]],
  'Quận 4': [[10.758, 106.705]],
  'Quận 5': [[10.754, 106.663]],
  'Quận 6': [[10.748, 106.635]],
  'Quận 7': [[10.734, 106.721], [10.751, 106.729]],
  'Quận 8': [[10.724, 106.628], [10.740, 106.670]],
  'Quận 10': [[10.773, 106.668]],
  'Quận 11': [[10.763, 106.647]],
  'Quận 12': [[10.867, 106.641], [10.845, 106.615], [10.862, 106.695]],
  'Bình Tân': [[10.765, 106.603], [10.790, 106.601]],
  'Bình Thạnh': [[10.810, 106.709]],
  'Gò Vấp': [[10.839, 106.665]],
  'Phú Nhuận': [[10.799, 106.680]],
  'Tân Bình': [[10.801, 106.653]],
  'Tân Phú': [[10.790, 106.628]],
  'Bình Chánh': [[10.717, 106.597], [10.818, 106.582], [10.723, 106.672]],
  'Cần Giờ': [[10.411, 106.955], [10.562, 106.820]],
  'Củ Chi': [[10.973, 106.493], [11.005, 106.560]],
  'Hóc Môn': [[10.886, 106.592]],
  'Nhà Bè': [[10.695, 106.705], [10.635, 106.740]],
};

function minDistanceToDistrictAnchors(lat, lng, canonical) {
  const anchors = HCMC_DISTRICT_CENTERS[canonical];
  if (!anchors || !anchors.length) return Infinity;
  let best = Infinity;
  for (const [aLat, aLng] of anchors) {
    const d = haversineMeters(lat, lng, aLat, aLng);
    if (d < best) best = d;
  }
  return best;
}

function estimateDistrictMismatchFromCoords(lat, lng, selectedCanonical) {
  if (!selectedCanonical || !HCMC_DISTRICT_CENTERS[selectedCanonical]) return null;
  if (!inHcmcClient(lat, lng)) return null;
  const ranked = Object.keys(HCMC_DISTRICT_CENTERS)
    .map((canonical) => ({
      canonical,
      dist: minDistanceToDistrictAnchors(lat, lng, canonical),
    }))
    .sort((a, b) => a.dist - b.dist);
  const nearest = ranked[0];
  const selectedDist = minDistanceToDistrictAnchors(lat, lng, selectedCanonical);
  if (
    nearest.canonical !== selectedCanonical &&
    selectedDist > 5000 &&
    nearest.dist < 8000 &&
    selectedDist - nearest.dist > 3500
  ) {
    return { nearest, selectedDist };
  }
  return null;
}

function extractDistrictsFromText(text = '') {
  const raw = String(text || '').trim();
  if (!raw) return [];
  const normComma = normalizeViKeepComma(raw);
  const found = new Map();

  const addFound = (canonical, label) => {
    if (!found.has(canonical)) found.set(canonical, { canonical, label });
  };

  // Lớp 1a: tên quận/huyện/thành phố ghi rõ trong chuỗi
  const numRe = /(?:^|[\s,])(?:quan|q|district)\s*(10|11|12|1|2|3|4|5|6|7|8|9)(?=$|[\s,])/g;
  let m;
  while ((m = numRe.exec(normComma)) !== null) {
    const num = Number(m[1]);
    if (num === 2 || num === 9) {
      addFound('TP. Thủ Đức', `Quận ${num} cũ`);
    } else {
      addFound(`Quận ${num}`, `Quận ${num}`);
    }
  }

  for (const entry of HCMC_DISTRICT_ALIASES) {
    for (const alias of entry.names) {
      const re = new RegExp(`(?:^|[\\s,])${alias}(?=$|[\\s,])`, 'g');
      let nm;
      while ((nm = re.exec(normComma)) !== null) {
        const before = normComma.slice(0, nm.index).trimEnd();
        const after = normComma.slice(nm.index + nm[0].length).trimStart();
        const precededByStreet = STREET_PREFIX_BEFORE_NAME_RE.test(before);
        if (precededByStreet && after.length > 0 && !after.startsWith(',')) {
          continue;
        }
        addFound(entry.canonical, entry.canonical);
      }
    }
  }

  // Lớp 1b: địa chỉ Google Maps mới không ghi "Quận X" (vd: "Tân Thuận, Thành phố Hồ Chí Minh")
  if (found.size === 0) {
    const rawSegments = raw.split(',').map((s) => s.trim()).filter(Boolean);
    for (const rawSeg of rawSegments) {
      const cleanSeg = normalizeVi(rawSeg)
        .replace(/\b\d{5,6}\b/g, ' ')
        .replace(/^(?:phuong|ward|xa|thi tran|p)\s+/, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (cleanSeg && WARD_LOOKUP.has(cleanSeg)) {
        addFound(WARD_LOOKUP.get(cleanSeg), `phường/khu vực ${rawSeg}`);
      }
    }

    if (found.size === 0) {
      for (const w of WARD_KEYS_SORTED) {
        const re = new RegExp(`(?:^|[\\s,])(?:phuong|ward|xa|thi tran|p)\\s+${w}(?=$|[\\s,])`, 'g');
        if (re.test(normComma)) {
          addFound(WARD_LOOKUP.get(w), `phường/khu vực ${w}`);
          break;
        }
      }
    }
  }

  return Array.from(found.values());
}

function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistanceLabel(meters) {
  if (!Number.isFinite(meters)) return '';
  if (meters >= 1000) return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
  return `${Math.round(meters)} m`;
}

function extractAddressCoreTokens(addr = '') {
  const firstPart = String(addr || '').split(',')[0] || '';
  const cleaned = firstPart
    .replace(/\b(\d+)\s*\/\s*[0-9a-zA-Z]+\b/g, '$1')
    .replace(/\b\d+[a-zA-Z]\b/g, (w) => w.replace(/[a-zA-Z]+$/g, ''));
  return normalizeAddr(cleaned)
    .split(/\s+/)
    .filter((t) => t && !ADDR_STOPWORDS.has(t) && (t.length >= 2 || /^\d+$/.test(t)));
}

function extractAllAddressTokens(addr = '') {
  const cleaned = String(addr || '').replace(/\b(\d+)\s*\/\s*[0-9a-zA-Z]+\b/g, '$1');
  return normalizeAddr(cleaned)
    .split(/\s+/)
    .filter((t) => t && t.length >= 2 && !ADDR_STOPWORDS.has(t));
}

function extractVenueNameCoreTokens(name = '') {
  return normalizeVi(name)
    .split(/\s+/)
    .filter((t) => t && t.length >= 2 && !ADDR_STOPWORDS.has(t));
}

function computeTokenOverlap(tokensA, tokensB) {
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  if (!setA.size || !setB.size) return { intersection: 0, jaccard: 0, containment: 0 };
  let intersection = 0;
  for (const t of setA) {
    if (setB.has(t)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  const minSize = Math.min(setA.size, setB.size);
  return {
    intersection,
    jaccard: union > 0 ? intersection / union : 0,
    containment: minSize > 0 ? intersection / minSize : 0,
  };
}

function areAddressesConflicting(typedAddr, refAddr) {
  if (!typedAddr || !refAddr) return false;
  const typedCore = extractAddressCoreTokens(typedAddr);
  const refCore = extractAddressCoreTokens(refAddr);
  const typedAll = extractAllAddressTokens(typedAddr);
  const refAll = extractAllAddressTokens(refAddr);

  const typedStreetWords = typedCore.filter((t) => !/^\d+$/.test(t));
  const refStreetWords = refCore.filter((t) => !/^\d+$/.test(t));

  if (typedStreetWords.length >= 2 && refStreetWords.length >= 2) {
    const coreOv = computeTokenOverlap(typedStreetWords, refStreetWords);
    const allOv = computeTokenOverlap(typedAll, refAll);
    if (coreOv.containment < 0.5 && coreOv.jaccard < 0.35 && allOv.containment < 0.55) {
      return true;
    }
  } else if (typedAll.length >= 2 && refAll.length >= 2) {
    const allOv = computeTokenOverlap(typedAll, refAll);
    if (allOv.containment < 0.45 && allOv.jaccard < 0.3) {
      return true;
    }
  }
  return false;
}

function splitPlaceNameAndAddress(text = '') {
  const raw = String(text || '').trim();
  if (!raw) return { name: '', address: '' };
  let depth = 0;
  let splitIdx = -1;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;
    else if (ch === ',' && depth === 0) {
      splitIdx = i;
      break;
    }
  }
  if (splitIdx > 0) {
    return {
      name: raw.slice(0, splitIdx).trim(),
      address: raw.slice(splitIdx + 1).trim(),
    };
  }
  return { name: raw, address: '' };
}

function parseGoogleMapsUrlClient(rawUrl) {
  let name = '';
  let address = '';
  let lat = null;
  let lng = null;
  try {
    const u = new URL(rawUrl);
    const placeMatch = u.pathname.match(/\/maps\/place\/([^/@?]+)/);
    if (placeMatch) {
      const rawPlace = placeMatch[1].replace(/\+/g, ' ');
      let decoded = rawPlace.trim();
      try { decoded = decodeURIComponent(rawPlace).trim(); } catch { /* ignore */ }
      const parsedPlace = splitPlaceNameAndAddress(decoded);
   name = parsedPlace.name;
   address = parsedPlace.address;
    }
    const pinMatch = rawUrl.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    const atMatch = rawUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    const coordMatch = pinMatch || atMatch;
    if (coordMatch) {
      const cLat = parseFloat(coordMatch[1]);
      const cLng = parseFloat(coordMatch[2]);
      if (Number.isFinite(cLat) && Number.isFinite(cLng) && Math.abs(cLat) <= 90 && Math.abs(cLng) <= 180) {
        lat = cLat;
        lng = cLng;
      }
    }
    const qVal = u.searchParams.get('q') || u.searchParams.get('query') || u.searchParams.get('destination') || '';
    if (qVal) {
      const coordQ = qVal.match(/^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$/);
      if (coordQ && lat === null) {
        lat = parseFloat(coordQ[1]);
        lng = parseFloat(coordQ[2]);
      } else if (!coordQ && !name) {
        const parsedQ = splitPlaceNameAndAddress(qVal);
     name = parsedQ.name;
     address = parsedQ.address;
      }
    }
  } catch {
    // ignore invalid URL
  }
 return {
  name: cleanGoogleMapsAddress(name),
  address: cleanGoogleMapsAddress(address),
  lat,
  lng,
};
}

function evaluateCreateAddressWarning() {
  const area = els.cArea.value.trim();
  const venueName = els.cVenueName.value.trim();
  const address = els.cVenueAddr.value.trim();
  const mapsUrl = els.cMapsUrl.value.trim();
  const lat = els.cLat.value !== '' ? Number(els.cLat.value) : null;
  const lng = els.cLng.value !== '' ? Number(els.cLng.value) : null;
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);

  const codes = new Set();
  const reasons = [];
  const addWarn = (code, reason) => {
    codes.add(code);
    if (reason && !reasons.includes(reason)) reasons.push(reason);
  };

  let suggestedArea = '';
  let canRestoreSnapshot = false;
  let canClearOldMapsUrl = false;

  const areaNorm = normalizeDistrictName(area);
  const addrDistricts = extractDistrictsFromText(address);

  // 1) Địa chỉ chữ vs Quận/Huyện đã chọn
  if (areaNorm && addrDistricts.length > 0 && !addrDistricts.some((d) => d.canonical === areaNorm)) {
    const displayFound = addrDistricts
      .map((d) => (d.label !== d.canonical ? `${d.canonical} (${d.label})` : d.canonical))
      .join(', ');
    addWarn(
      'district_mismatch',
      `Địa chỉ sân ghi ${displayFound} nhưng Quận/Huyện đang chọn là ${area}.`
    );
    if (addrDistricts.length === 1) suggestedArea = addrDistricts[0].canonical;
  } else if (areaNorm && venueName) {
    const nameDistricts = extractDistrictsFromText(venueName);
    if (nameDistricts.length > 0 && !nameDistricts.some((d) => d.canonical === areaNorm)) {
      addWarn(
        'district_mismatch',
        `Tên sân nhắc tới ${nameDistricts.map((d) => d.canonical).join(', ')} nhưng Quận/Huyện đang chọn là ${area}.`
      );
      if (nameDistricts.length === 1 && !suggestedArea) suggestedArea = nameDistricts[0].canonical;
    }
  }

  // 2) Tọa độ ngoài TP.HCM
  if (hasCoords && !inHcmcClient(lat, lng)) {
    addWarn('coords_outside_hcmc', 'Tọa độ ghim sân nằm ngoài khu vực TP.HCM.');
  }

  // 2b) Lớp 2: so khoảng cách tọa độ tới tâm quận/huyện khi địa chỉ chữ không ghi rõ quận/phường
  if (hasCoords && inHcmcClient(lat, lng) && areaNorm && addrDistricts.length === 0) {
    const geoMismatch = estimateDistrictMismatchFromCoords(lat, lng, areaNorm);
    if (geoMismatch) {
      addWarn(
        'coords_district_mismatch',
        `Tọa độ ghim sân gần ${geoMismatch.nearest.canonical} (cách khoảng ${formatDistanceLabel(geoMismatch.nearest.dist)}), lệch xa so với ${area} (cách khoảng ${formatDistanceLabel(geoMismatch.selectedDist)}).`
      );
      if (!suggestedArea) suggestedArea = geoMismatch.nearest.canonical;
    }
  }
  // 3) So sánh với snapshot đã lấy từ link Google Maps / gợi ý (nếu vẫn giữ link đó)
  const snap = state.resolvedVenueSnapshot;
  const usingSnapForCurrentUrl = Boolean(snap && mapsUrl && snap.mapsUrl && snap.mapsUrl === mapsUrl);
  const refInfo = usingSnapForCurrentUrl
    ? {
        name: snap.name || '',
        address: snap.address || '',
        district: snap.district || '',
        lat: snap.lat,
        lng: snap.lng,
        sourceLabel: snap.source === 'google_link' ? 'link Google Maps' : 'sân đã chọn',
      }
    : mapsUrl && isSafeMapsUrl(mapsUrl)
      ? (() => {
          const p = parseGoogleMapsUrlClient(mapsUrl);
          return p.name || p.address || p.lat !== null
            ? { ...p, district: '', sourceLabel: 'link Google Maps' }
            : null;
        })()
      : null;

  if (refInfo) {
    const rLat = Number.isFinite(Number(refInfo.lat)) ? Number(refInfo.lat) : null;
    const rLng = Number.isFinite(Number(refInfo.lng)) ? Number(refInfo.lng) : null;
    const refDistricts = extractDistrictsFromText(`${refInfo.address || ''} ${refInfo.district || ''}`);

    if (rLat !== null && rLng !== null && !inHcmcClient(rLat, rLng)) {
      addWarn('maps_coords_outside_hcmc', 'Vị trí trong link Google Maps nằm ngoài khu vực TP.HCM.');
    }

    if (hasCoords && rLat !== null && rLng !== null) {
      const dist = haversineMeters(lat, lng, rLat, rLng);
      if (dist > 300) {
        addWarn(
          'maps_coords_mismatch',
          `Tọa độ trong link Google Maps lệch khoảng ${formatDistanceLabel(dist)} so với tọa độ sân đã chọn.`
        );
        canClearOldMapsUrl = true;
      }
    }

    if (areaNorm && refDistricts.length > 0 && !refDistricts.some((d) => d.canonical === areaNorm)) {
      addWarn(
        'maps_district_mismatch',
        `Địa điểm từ ${refInfo.sourceLabel} thuộc ${refDistricts.map((d) => d.canonical).join(', ')}, không khớp Quận/Huyện đang chọn (${area}).`
      );
      if (!suggestedArea && refDistricts.length === 1) suggestedArea = refDistricts[0].canonical;
      canClearOldMapsUrl = true;
    }

    if (addrDistricts.length > 0 && refDistricts.length > 0) {
      const hasCommon = addrDistricts.some((d) => refDistricts.some((rd) => rd.canonical === d.canonical));
      if (!hasCommon) {
        addWarn(
          'maps_address_mismatch',
          `Quận/huyện trong địa chỉ chữ (${addrDistricts.map((d) => d.canonical).join(', ')}) không khớp với ${refInfo.sourceLabel} (${refDistricts.map((d) => d.canonical).join(', ')}).`
        );
        canClearOldMapsUrl = true;
        if (usingSnapForCurrentUrl) canRestoreSnapshot = true;
      }
    }

    if (refInfo.address && address && areAddressesConflicting(address, refInfo.address)) {
      addWarn(
        'maps_address_mismatch',
        `Địa chỉ nhập tay khác với địa chỉ lấy từ ${refInfo.sourceLabel} ("${refInfo.address}").`
      );
      canClearOldMapsUrl = true;
      if (usingSnapForCurrentUrl) canRestoreSnapshot = true;
    }

    if (refInfo.name && venueName && !refInfo.address) {
      const rTokens = extractVenueNameCoreTokens(refInfo.name);
      const tTokens = extractVenueNameCoreTokens(venueName);
      const aTokens = extractAllAddressTokens(address);
      if (rTokens.length >= 2 && tTokens.length >= 2) {
        const nOv = computeTokenOverlap(rTokens, tTokens);
        const aOv = computeTokenOverlap(rTokens, aTokens);
        if (nOv.intersection === 0 && aOv.containment < 0.5) {
          addWarn(
            'maps_name_mismatch',
            `Tên sân "${venueName}" không khớp với địa điểm trong ${refInfo.sourceLabel} ("${refInfo.name}").`
          );
          canClearOldMapsUrl = true;
          if (usingSnapForCurrentUrl) canRestoreSnapshot = true;
        }
      }
    }
  }

  return {
    has_warning: reasons.length > 0,
    codes: Array.from(codes),
    reasons,
    suggested_area: suggestedArea,
    can_restore_snapshot: canRestoreSnapshot,
    can_clear_old_maps_url: canClearOldMapsUrl,
  };
}

function updateVenueMismatchWarning() {
  const warn = evaluateCreateAddressWarning();
  state.lastCreateWarning = warn;

  if (!warn.has_warning) {
    els.venueMismatchWarning.classList.add('hidden');
    els.venueMismatchWarning.innerHTML = '';
    return warn;
  }

  const listHtml = warn.reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join('');
  const fixes = [];
  if (warn.suggested_area && HCMC_DISTRICTS.includes(warn.suggested_area)) {
    fixes.push(
      `<button type="button" class="btn-warn-outline" data-warn-fix="set-area" data-area="${escapeHtml(warn.suggested_area)}">Đổi sang ${escapeHtml(warn.suggested_area)}</button>`
    );
  }
  if (warn.can_restore_snapshot && state.resolvedVenueSnapshot) {
    fixes.push(
      '<button type="button" class="btn-warn-outline" data-warn-fix="restore-snap">Khôi phục theo link Maps</button>'
    );
  }
  if (warn.can_clear_old_maps_url && els.cMapsUrl.value.trim()) {
    fixes.push(
      '<button type="button" class="btn-warn-outline" data-warn-fix="clear-maps-url">Xóa link Maps cũ</button>'
    );
  }

  els.venueMismatchWarning.innerHTML = `
    <div class="warning-box-title">⚠ Cảnh báo địa chỉ chưa khớp</div>
    <ul class="warning-box-list">${listHtml}</ul>
    <div class="warning-box-note">Bạn vẫn có thể tạo nhóm, nhưng nhóm sẽ hiện cảnh báo vàng để người xem và người tham gia tự kiểm tra.</div>
    ${fixes.length ? `<div class="warning-fix-row">${fixes.join('')}</div>` : ''}
  `;
  els.venueMismatchWarning.classList.remove('hidden');
  return warn;
}

async function loadLocalVenues() {
  if (state.localVenuesLoaded) return state.localVenues;
  state.localVenuesLoaded = true;
  try {
    const res = await fetch('./data/venues.json');
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data) ? data : Array.isArray(data?.venues) ? data.venues : [];
    state.localVenues = list.map((v) => ({
      name: String(v.name || '').trim(),
      address: String(v.address || '').trim(),
      sport: String(v.sport || '').trim().toLowerCase(),
      district: String(v.district || '').trim(),
      lat: Number.isFinite(Number(v.lat)) ? Number(v.lat) : null,
      lng: Number.isFinite(Number(v.lng)) ? Number(v.lng) : null,
      maps_url: String(v.maps_url || '').trim(),
      source: 'local_file',
    }));
  } catch {
    state.localVenues = [];
  }
  return state.localVenues;
}

function searchLocalVenues(query, sport, mode) {
  const qNorm = normalizeVi(query);
  if (qNorm.length < 2 || !state.localVenues.length) return [];
  return state.localVenues
    .filter((v) => {
      if (v.sport && v.sport !== sport) return false;
      const target = mode === 'address' ? normalizeVi(v.address) : normalizeVi(`${v.name} ${v.address}`);
      return target.includes(qNorm);
    })
    .slice(0, 4);
}

function renderVenueSuggestions(menuEl, items, mode) {
  if (!items.length) {
    menuEl.innerHTML =
      '<div class="autocomplete-empty">Chưa có gợi ý khớp. Bạn có thể tự nhập tiếp tên sân + địa chỉ hoặc dán link Google Maps.</div>';
    menuEl._items = [];
    menuEl.classList.remove('hidden');
    return;
  }

  menuEl.innerHTML = items
    .map((item, idx) => {
      const cleanName = cleanGoogleMapsAddress(item.name);
      const cleanAddr = cleanGoogleMapsAddress(item.address);
      const primary = cleanName || cleanAddr || 'Sân thể thao';
      const secondary = cleanName ? cleanAddr || item.district || 'TP. Hồ Chí Minh' : item.district || 'TP. Hồ Chí Minh';
      const badgeLabel = VENUE_SOURCE_LABELS[item.source] || '';
      const badgeCls =
        item.source === 'd1'
          ? 'ac-source ac-source-d1'
          : item.source === 'local_file'
            ? 'ac-source ac-source-local'
            : 'ac-source';
      return `
        <button type="button" class="autocomplete-item" role="option" data-idx="${idx}" data-mode="${mode}">
          <div class="ac-top-row">
            <span class="ac-name">${escapeHtml(primary)}</span>
            ${badgeLabel ? `<span class="${badgeCls}">${escapeHtml(badgeLabel)}</span>` : ''}
          </div>
          <span class="ac-addr">${escapeHtml(secondary)}</span>
        </button>
      `;
    })
    .join('');
  menuEl._items = items;
  menuEl.classList.remove('hidden');
}

async function fetchVenueSuggestions(query, mode) {
  const menuEl = mode === 'address' ? els.venueAddrSuggestions : els.venueNameSuggestions;
  const ctrlKey = mode === 'address' ? 'addrController' : 'venueController';
  if (state[ctrlKey]) state[ctrlKey].abort();
  state[ctrlKey] = new AbortController();

  const sport = els.cSport.value;
  const district = els.cArea.value.trim();

  await loadLocalVenues();
  const localHits = searchLocalVenues(query, sport, mode);

  const params = new URLSearchParams({ q: query, sport, mode });
  if (district) params.set('district', district);

  try {
    const res = await fetch(`${API_BASE}/api/venues/search?${params.toString()}`, {
      signal: state[ctrlKey].signal,
    });
    const data = res.ok ? await res.json() : { items: [] };
    const remoteItems = Array.isArray(data?.items) ? data.items : [];

    const merged = [...localHits];
    remoteItems.forEach((item) => {
      const key = normalizeVi(item.name || item.address);
      if (key && !merged.some((x) => normalizeVi(x.name || x.address) === key)) {
        merged.push(item);
      }
    });

    renderVenueSuggestions(menuEl, merged.slice(0, 8), mode);
  } catch (err) {
    if (err.name === 'AbortError') return;
    if (localHits.length) {
      renderVenueSuggestions(menuEl, localHits, mode);
    } else {
      menuEl.classList.add('hidden');
    }
  }
}

function selectVenueSuggestion(item) {
  const cleanName = cleanGoogleMapsAddress(item.name);
  const cleanAddr = cleanGoogleMapsAddress(item.address);
  if (cleanName) els.cVenueName.value = cleanName;
  if (cleanAddr) els.cVenueAddr.value = cleanAddr;
  if (item.maps_url && !els.cMapsUrl.value.trim() && isSafeMapsUrl(item.maps_url)) {
    els.cMapsUrl.value = item.maps_url;
  }

  const hasCoords =
    item.lat !== null &&
    item.lat !== undefined &&
    item.lat !== '' &&
    item.lng !== null &&
    item.lng !== undefined &&
    item.lng !== '' &&
    Number.isFinite(Number(item.lat)) &&
    Number.isFinite(Number(item.lng));
  if (hasCoords) {
    els.cLat.value = String(item.lat);
    els.cLng.value = String(item.lng);
  } else {
    els.cLat.value = '';
    els.cLng.value = '';
  }
  els.cVenueSource.value = item.source || 'user';

  state.resolvedVenueSnapshot = {
    name: els.cVenueName.value.trim(),
    address: els.cVenueAddr.value.trim(),
    district: String(item.district || '').trim(),
    lat: hasCoords ? Number(item.lat) : null,
    lng: hasCoords ? Number(item.lng) : null,
    mapsUrl: els.cMapsUrl.value.trim(),
    source: item.source || 'd1',
  };
  state.clientEditedAfterMapsPick = false;

  autoPickDistrictFromText(`${item.district || ''} ${cleanAddr}`);
  updateSearchMapsShortcut();
  hideAllVenueSuggestions();
  const addrWarn = updateVenueMismatchWarning();
  const sportWarn = updateVenueSportWarning();

  if (addrWarn.has_warning || sportWarn.has_warning) {
    refreshGeoStatusAfterFix();
  } else if (!els.cVenueName.value.trim()) {
    els.venueGeoStatus.className = 'field-hint';
    els.venueGeoStatus.textContent = 'Đã chọn địa chỉ — hãy nhập thêm Tên sân.';
  } else if (hasCoords) {
    const mapsDir = `https://www.google.com/maps/dir/?api=1&destination=${Number(item.lat)},${Number(item.lng)}`;
    els.venueGeoStatus.className = 'field-hint ok';
    els.venueGeoStatus.innerHTML =
      `✓ Đã chọn sân (${escapeHtml(VENUE_SOURCE_LABELS[item.source] || 'Đã gắn tọa độ')}) · ` +
      `<a href="${escapeHtml(mapsDir)}" target="_blank" rel="noopener noreferrer" class="mini-link">Xem Google Maps ↗</a>`;
  } else {
    els.venueGeoStatus.className = 'field-hint';
    els.venueGeoStatus.textContent = 'Đã điền thông tin sân (chưa có tọa độ).';
  }
}

async function handleResolveMapsLink() {
  const rawUrl = els.cMapsUrl.value.trim();
  els.mapsResolveStatus.className = 'field-hint';
  els.mapsResolveStatus.textContent = '';

  if (!isSafeMapsResolveUrl(rawUrl)) {
    els.mapsResolveStatus.className = 'field-hint err';
    els.mapsResolveStatus.textContent =
      '✕ Hãy dán link Google Maps dạng https:// (maps.app.goo.gl, goo.gl/maps hoặc google.com/maps).';
    return;
  }

  els.btnResolveMaps.disabled = true;
  els.btnResolveMaps.textContent = 'Đang lấy...';
  try {
    const params = new URLSearchParams({
      url: rawUrl,
      sport: els.cSport.value,
      area: els.cArea.value.trim(),
    });
    const data = await apiRequest(`/api/venues/resolve-link?${params.toString()}`);

    if (!data?.ok) {
      els.mapsResolveStatus.className = 'field-hint warn';
      els.mapsResolveStatus.textContent = data?.error || 'Chưa đọc được thông tin từ link.';
      return;
    }

    const cleanName = cleanGoogleMapsAddress(data.name);
    const cleanAddr = cleanGoogleMapsAddress(data.address);
    if (cleanName) els.cVenueName.value = cleanName;
    if (cleanAddr) els.cVenueAddr.value = cleanAddr;
    if (data.lat !== null && data.lng !== null && Number.isFinite(Number(data.lat)) && Number.isFinite(Number(data.lng))) {
      els.cLat.value = String(data.lat);
      els.cLng.value = String(data.lng);
    } else {
      els.cLat.value = '';
      els.cLng.value = '';
    }
    els.cVenueSource.value = data.source === 'd1' ? 'd1' : 'google_link';

    const resolvedLat =
      data.lat !== null && data.lng !== null && Number.isFinite(Number(data.lat)) && Number.isFinite(Number(data.lng))
        ? Number(data.lat)
        : null;
    const resolvedLng = resolvedLat !== null ? Number(data.lng) : null;
    state.resolvedVenueSnapshot = {
      name: cleanName,
      address: cleanAddr,
      district: Array.isArray(data.detectedDistricts) && data.detectedDistricts.length === 1
        ? data.detectedDistricts[0]
        : '',
      lat: resolvedLat,
      lng: resolvedLng,
      mapsUrl: rawUrl,
      source: 'google_link',
    };
    state.clientEditedAfterMapsPick = false;

    autoPickDistrictFromText(`${cleanName} ${cleanAddr}`);
    updateSearchMapsShortcut();
    hideAllVenueSuggestions();
    const addrWarn = updateVenueMismatchWarning();
    const sportWarn = updateVenueSportWarning();
    const hasClientSportEval = Boolean(els.cVenueName.value.trim());
    const hasSportIssue = hasClientSportEval ? sportWarn.has_warning : Boolean(data.sportMismatch);

    if (hasSportIssue && addrWarn.has_warning) {
      els.mapsResolveStatus.className = 'field-hint warn';
      els.mapsResolveStatus.textContent =
        '⚠ Đã lấy thông tin từ link, nhưng môn thể thao và khu vực đều chưa khớp lựa chọn hiện tại.';
      els.venueGeoStatus.className = 'field-hint warn';
      els.venueGeoStatus.textContent =
        'Hãy kiểm tra cả 2 khung cảnh báo vàng bên dưới trước khi tạo nhóm.';
    } else if (hasSportIssue) {
      els.mapsResolveStatus.className = 'field-hint warn';
      els.mapsResolveStatus.textContent =
        `⚠ Đã lấy thông tin từ link, nhưng sân giống môn "${sportWarn.suggested_label || data.detectedSportLabel}", khác với môn đang chọn.`;
      els.venueGeoStatus.className = 'field-hint warn';
      els.venueGeoStatus.textContent = 'Hãy kiểm tra cảnh báo môn thể thao bên dưới.';
    } else if (addrWarn.has_warning) {
      els.mapsResolveStatus.className = 'field-hint warn';
      els.mapsResolveStatus.textContent =
        '⚠ Đã lấy thông tin từ link, nhưng địa chỉ/quận chưa khớp với lựa chọn hiện tại.';
      els.venueGeoStatus.className = 'field-hint warn';
      els.venueGeoStatus.textContent =
        data.addressMissing || !cleanAddr
          ? 'Link chưa kèm địa chỉ chi tiết — hãy tự nhập Địa chỉ sân và kiểm tra cảnh báo vàng bên dưới.'
          : 'Hãy kiểm tra cảnh báo vàng bên dưới hoặc đổi lại Quận/Huyện.';
    } else {
      els.mapsResolveStatus.className = 'field-hint ok';
      els.mapsResolveStatus.textContent = '✓ Đã lấy thông tin sân từ link Google Maps.';
      els.venueGeoStatus.className = 'field-hint ok';
      els.venueGeoStatus.textContent =
        data.lat !== null && data.lng !== null
          ? '✓ Đã gắn tọa độ từ Google Maps.'
          : '✓ Đã điền tên/địa chỉ từ link Google Maps.';
    }
  } catch (err) {
    els.mapsResolveStatus.className = 'field-hint err';
    els.mapsResolveStatus.textContent = `✕ ${err.message}`;
  } finally {
    els.btnResolveMaps.disabled = false;
    els.btnResolveMaps.textContent = 'Lấy từ link';
  }
}

// --- Storage helpers (giữ phiên test trong lúc chưa gắn Auth) ---
function readMapStorage(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeMapStorage(key, map) {
  try {
    localStorage.setItem(key, JSON.stringify(map));
  } catch {
    // Bỏ qua nếu bị chặn
  }
}

function getHostToken(matchId) {
  return readMapStorage(HOST_TOKENS_KEY)[String(matchId)] || '';
}

function saveHostToken(matchId, token) {
  const map = readMapStorage(HOST_TOKENS_KEY);
  if (token) map[String(matchId)] = token;
  else delete map[String(matchId)];
  writeMapStorage(HOST_TOKENS_KEY, map);
}

function getMemberToken(matchId) {
  return readMapStorage(MEMBER_TOKENS_KEY)[String(matchId)] || '';
}

function saveMemberToken(matchId, token) {
  const map = readMapStorage(MEMBER_TOKENS_KEY);
  if (token) map[String(matchId)] = token;
  else delete map[String(matchId)];
  writeMapStorage(MEMBER_TOKENS_KEY, map);
}

// Hook tạm để gắn Auth JWT/session sau này (hiện để trống để test với Worker REQUIRE_AUTH != "true")
function readSharedSession() {
  try {
    const raw =
      localStorage.getItem(AUTH_SESSION_KEY) ||
      sessionStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.tokenExpiresAt && Date.now() / 1000 >= Number(parsed.tokenExpiresAt)) {
      localStorage.removeItem(AUTH_SESSION_KEY);
      sessionStorage.removeItem(AUTH_SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
} 
  function prefillCreateHostFields() {
  const s = readSharedSession();
  const u = s?.user || s;
  if (!u || typeof u !== 'object') return;

  const name = String(u.display_name || u.fullName || u.full_name || u.name || '').trim();
  const rawPhone = String(u.phone || u.phone_number || u.contact || '').trim();
  const phone = rawPhone ? normalizeVnPhone(rawPhone) : '';
  const rawSkill = String(
    u.default_skill_level || u.defaultSkillLevel || u.skill_level || u.skillLevel || ''
  ).trim().toLowerCase();

  if (name && !els.cHostName.value.trim()) els.cHostName.value = name;
  if (phone && !els.cHostContact.value.trim()) {
    els.cHostContact.value = phone;
    updatePhoneHint(els.cHostContact, els.cHostPhoneHint);
  }
  if (['beginner', 'intermediate', 'advanced'].includes(rawSkill)) {
    els.cHostSkill.value = rawSkill;
  }
}

function getAuthAccessToken() {
  const s = readSharedSession();
  return String(s?.accessToken || s?.token || '').trim();
}

function getAuthHeaders(matchId) {
  const headers = {};
  const accessToken = getAuthAccessToken();
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }
  const hostToken = getHostToken(matchId);
  const memberToken = getMemberToken(matchId);
  if (hostToken) headers['X-Host-Token'] = hostToken;
  if (memberToken) headers['X-Member-Token'] = memberToken;
  return headers;
}

function applySavedDarkMode() {
  let isDark = false;
  try {
    isDark = localStorage.getItem(DARK_MODE_KEY) === '1';
  } catch {
    isDark = false;
  }
  document.documentElement.classList.toggle('dark', isDark);
  if (els.darkModeIcon) {
    els.darkModeIcon.className = isDark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
  }
  if (els.themeColorMeta) {
    els.themeColorMeta.setAttribute('content', isDark ? '#0F172A' : '#161B64');
  }
}

function toggleDarkMode() {
  const isDark = document.documentElement.classList.toggle('dark');
  try {
    localStorage.setItem(DARK_MODE_KEY, isDark ? '1' : '0');
  } catch {}
  if (els.darkModeIcon) {
    els.darkModeIcon.className = isDark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
  }
  if (els.themeColorMeta) {
    els.themeColorMeta.setAttribute('content', isDark ? '#0F172A' : '#161B64');
  }
}

function renderHeaderAuthBadge() {
  if (!els.headerAuthArea) return;
  const s = readSharedSession();
  if (s && (s.display_name || s.fullName)) {
    const name = s.display_name || s.fullName;
    const verified = Boolean(s.phone_verified ?? s.phoneVerified);
    const dotClass = verified ? 'ok' : 'warn';
    const dotTitle = verified ? 'Đã xác minh SĐT' : 'Chưa xác minh SĐT';
    els.headerAuthArea.innerHTML = `
      <a href="./index.html?tab=profile" class="auth-chip-btn" title="${escapeHtml(dotTitle)}">
        <span>${escapeHtml(name)}</span>
        <i class="fa-solid ${verified ? 'fa-circle-check' : 'fa-circle-exclamation'} auth-chip-dot ${dotClass}"></i>
      </a>
    `;
  } else {
    els.headerAuthArea.innerHTML = `
      <a href="./index.html?tab=profile" class="auth-chip-btn">Đăng nhập</a>
    `;
  }
}

// --- Share, Toast & Modal ---
function getMatchShareUrl(matchId) {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('match', String(matchId));
  return url.toString();
}

function buildShareMessage(match) {
  const v = splitVenueDisplay(match);
  const place = v.name ? `${v.name} — ${v.address}` : v.address;
  return [
    `[TeamUP] ${match.title}`,
    `Môn: ${sportLabel(match.sport)} | Trình độ: ${skillLabel(match.skill_level)}`,
    `Thời gian: ${formatDateTime(match.start_time)}`,
    `Địa điểm: ${place} (${match.area})`,
    `Bản đồ: ${getGoogleMapsDirectionsUrl(match)}`,
    `Phí: ${formatMoney(match.fee)} | Slot: ${match.player_count}/${match.max_players}`,
    `Tham gia nhóm: ${getMatchShareUrl(match.id)}`,
  ].join('\n');
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove('hidden');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    els.toast.classList.add('hidden');
  }, 3200);
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast(successMsg);
  }
}

function setBanner(message, isError = false) {
  if (!message) {
    els.statusBanner.classList.add('hidden');
    els.statusBanner.textContent = '';
    return;
  }
  els.statusBanner.textContent = message;
  els.statusBanner.classList.toggle('error', isError);
  els.statusBanner.classList.remove('hidden');
}

function closeAllContactMenus() {
  document.querySelectorAll('.contact-menu').forEach((m) => m.classList.add('hidden'));
}

function updateBodyScroll() {
  const anyOpen = [els.createModal, els.detailModal, els.confirmModal].some(
    (m) => m && !m.classList.contains('hidden')
  );
  document.body.classList.toggle('modal-open', anyOpen);
}

function resolveConfirmModal(accepted) {
  if (!els.confirmModal.classList.contains('hidden')) {
    els.confirmModal.classList.add('hidden');
    updateBodyScroll();
  }
  const resolver = state.confirmResolver;
  state.confirmResolver = null;
  if (typeof resolver === 'function') resolver(Boolean(accepted));
}

function openWarningConfirmModal({
  title = '⚠ Cảnh báo địa chỉ không khớp',
  lead = '',
  reasons = [],
  note = '',
  cancelText = 'Quay lại kiểm tra',
  proceedText = 'Vẫn tiếp tục',
} = {}) {
  if (state.confirmResolver) {
    state.confirmResolver(false);
    state.confirmResolver = null;
  }
  els.confirmModalTitle.textContent = title;
  els.confirmModalLead.textContent = lead;
  const list = Array.isArray(reasons) && reasons.length
    ? reasons
    : ['Địa chỉ nhóm có dấu hiệu chưa khớp.'];
  els.confirmWarningList.innerHTML = list.map((r) => `<li>${escapeHtml(r)}</li>`).join('');
  els.confirmModalNote.textContent = note;
  els.btnConfirmCancel.textContent = cancelText;
  els.btnConfirmProceed.textContent = proceedText;
  openModal(els.confirmModal);
  return new Promise((resolve) => {
    state.confirmResolver = resolve;
  });
}

function openModal(modal) {
  modal.classList.remove('hidden');
  updateBodyScroll();
}

function stopChatPolling() {
  if (state.chatTimer) {
    clearInterval(state.chatTimer);
    state.chatTimer = null;
  }
}

function closeModal(modal) {
  if (modal === els.confirmModal) {
    resolveConfirmModal(false);
    return;
  }
  modal.classList.add('hidden');
  updateBodyScroll();
  if (modal === els.createModal) {
    hideAllVenueSuggestions();
  }
  if (modal === els.detailModal) {
    stopChatPolling();
    closeAllContactMenus();
    state.currentDetail = null;
    state.lastDraftText = '';
    state.activeMatchId = null;
    state.chatLastId = 0;
    state.chatViewerPid = null;
    const url = new URL(window.location.href);
    if (url.searchParams.has('match')) {
      url.searchParams.delete('match');
      window.history.replaceState({}, '', url.pathname + (url.search || '') + url.hash);
    }
  }
}

async function apiRequest(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const accessToken = getAuthAccessToken();
  if (accessToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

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
        `${data?.error || 'Bạn thao tác quá nhanh.'} Thử lại sau khoảng ${formatWait(retryAfter)}.`
      );
      err.status = 429;
      throw err;
    }
    const err = new Error(data?.error || `Lỗi kết nối (${res.status})`);
    err.status = res.status;
    err.code = data?.code || '';
    err.data = data;
    throw err;
  }
  return data;
}

function fillSportSelect(selectEl, { includeAll = false, preserveValue = true } = {}) {
  if (!selectEl) return;
  const prev = preserveValue ? selectEl.value : '';
  const opts = [];
  if (includeAll) opts.push('<option value="">Tất cả môn</option>');
  for (const s of SPORTS) {
    opts.push(`<option value="${escapeHtml(s.value)}">${escapeHtml(s.label)}</option>`);
  }
  selectEl.innerHTML = opts.join('');
  if (prev && Array.from(selectEl.options).some((o) => o.value === prev)) {
    selectEl.value = prev;
  }
}

function populateSportSelects() {
  fillSportSelect(els.filterSport, { includeAll: true });
  fillSportSelect(els.cSport, { includeAll: false });
}

// --- Lọc & Hiển thị danh sách nhóm ---
function populateDistrictSelects() {
  const filterOpts = ['<option value="">Tất cả quận/huyện</option>']
    .concat(HCMC_DISTRICTS.map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`))
    .join('');
  els.filterArea.innerHTML = filterOpts;

  const createOpts = ['<option value="">-- Chọn quận / huyện --</option>']
    .concat(HCMC_DISTRICTS.map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`))
    .join('');
  els.cArea.innerHTML = createOpts;
}

function matchesTimeFilter(isoString, timeFilter) {
  if (!timeFilter) return true;
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return true;

  const now = new Date();
  const sameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (timeFilter === 'today') return sameDay(d, now);
  if (timeFilter === 'tomorrow') {
    const tmr = new Date(now);
    tmr.setDate(now.getDate() + 1);
    return sameDay(d, tmr);
  }
  if (timeFilter === 'weekend') return d.getDay() === 0 || d.getDay() === 6;

  const minutes = d.getHours() * 60 + d.getMinutes();
  if (timeFilter === 'morning') return minutes < 720;
  if (timeFilter === 'afternoon') return minutes >= 720 && minutes < 1050;
  if (timeFilter === 'evening') return minutes >= 1050;
  return true;
}

function applyClientFilters(matches) {
  const timeFilter = els.filterTime.value;
  const onlyAvailable = els.filterOnlyAvailable.checked;
  return matches.filter((m) => {
    if (onlyAvailable && (m.status !== 'open' || m.slots_left <= 0)) return false;
    return matchesTimeFilter(m.start_time, timeFilter);
  });
}

function renderMatches() {
  const list = applyClientFilters(state.matches);
  els.matchStats.textContent = `Hiển thị ${list.length} nhóm`;

  if (list.length === 0) {
    els.matchList.innerHTML = `
      <div class="empty-state">
        Chưa tìm thấy nhóm phù hợp với bộ lọc hiện tại.<br/>
        Hãy thử đổi bộ lọc hoặc bấm <strong>+ Tạo nhóm</strong> để rủ đồng đội mới.
      </div>
    `;
    return;
  }

  els.matchList.innerHTML = list
    .map((m) => {
      const pct = m.max_players > 0 ? Math.min(100, Math.round((m.player_count / m.max_players) * 100)) : 0;
      const isHost = Boolean(getHostToken(m.id));
      const mapsHref = getGoogleMapsDirectionsUrl(m);
      const v = splitVenueDisplay(m);
      const addrWarn = m.address_warning;
      const hasAddrWarn = Boolean(addrWarn?.has_warning);
      return `
        <article class="match-card${hasAddrWarn ? ' has-warning' : ''}">
          <div class="card-top">
            <div>
              <span class="badge badge-sport">${escapeHtml(sportLabel(m.sport))}</span>
              <span class="badge badge-skill">${escapeHtml(skillLabel(m.skill_level))}</span>
              ${hasAddrWarn ? '<span class="badge badge-warn">⚠ Địa chỉ không khớp</span>' : ''}
            </div>
            <span class="badge badge-${escapeHtml(m.status)}">${escapeHtml(statusLabel(m.status))}</span>
          </div>

          <h3 class="card-title">${escapeHtml(m.title)} ${isHost ? '<span class="badge badge-host">Trưởng nhóm</span>' : ''}</h3>

          <div class="card-meta">
            <div><strong>Giờ:</strong> ${escapeHtml(formatDateTime(m.start_time))}</div>
            <div><strong>Khu vực:</strong> ${escapeHtml(m.area)}</div>
            <div class="venue-block">
              ${v.name ? `<span class="venue-name">${escapeHtml(v.name)}</span>` : ''}
              <span class="venue-addr">${escapeHtml(v.address)}</span>
            </div>
            <div><strong>Phí:</strong> ${escapeHtml(formatMoney(m.fee))}</div>
          </div>

          ${hasAddrWarn ? `<div class="card-warning-strip"><strong>⚠ Cảnh báo địa chỉ:</strong> ${escapeHtml(addrWarn.summary || 'Địa chỉ sân có dấu hiệu không khớp, hãy kiểm tra kỹ.')}</div>` : ''}

          <div class="slot-bar-wrap">
            <div class="slot-bar"><div class="slot-fill" style="width:${pct}%"></div></div>
            <span class="slot-label">${m.player_count}/${m.max_players}</span>
          </div>

          <div class="card-actions">
            <button type="button" class="btn btn-primary btn-sm" data-action="view" data-id="${m.id}">
              ${m.status === 'open' && m.slots_left > 0 ? 'Tham gia' : 'Xem chi tiết'}
            </button>
            <a class="btn btn-maps btn-sm" href="${escapeHtml(mapsHref)}" target="_blank" rel="noopener noreferrer">Chỉ đường</a>
            <button type="button" class="btn btn-ghost btn-sm" data-action="copy-link" data-id="${m.id}">Sao chép link</button>
          </div>
        </article>
      `;
    })
    .join('');
}

async function loadMatches({ silent = false } = {}) {
  if (!silent) {
    els.matchStats.textContent = 'Đang tải...';
    setBanner('');
  }

  const params = new URLSearchParams();
  if (els.filterSport.value) params.set('sport', els.filterSport.value);
  if (els.filterArea.value) params.set('area', els.filterArea.value);
  if (els.filterSkill.value) params.set('skill_level', els.filterSkill.value);
  if (els.filterStatus.value) params.set('status', els.filterStatus.value);

  const query = params.toString() ? `?${params.toString()}` : '';
  try {
    const data = await apiRequest(`/matches${query}`);
    state.matches = Array.isArray(data.matches) ? data.matches : [];
    renderMatches();
  } catch (err) {
    setBanner(err.message, true);
    els.matchStats.textContent = 'Lỗi tải dữ liệu';
  }
}

// --- Chi tiết nhóm & Liên hệ phân quyền ---
function renderParticipantItem(p, isViewerHost, isViewerParticipant, matchStatus = '') {
  let contactHtml = '';
  if (p.can_contact && p.contact && isViewerParticipant) {
    const phone = normalizeVnPhone(p.contact);
    contactHtml = `
      <div class="contact-dropdown">
        <button type="button" class="btn btn-contact btn-sm" data-action="toggle-contact">Liên hệ ▾</button>
        <div class="contact-menu hidden">
          <div class="contact-menu-header">SĐT: ${escapeHtml(phone)}</div>
          <a class="contact-menu-item" href="https://zalo.me/${escapeHtml(phone)}" target="_blank" rel="noopener noreferrer">Nhắn Zalo</a>
          <a class="contact-menu-item" href="tel:${escapeHtml(phone)}">Gọi điện</a>
          <a class="contact-menu-item" href="sms:${escapeHtml(phone)}">Gửi SMS</a>
          <button type="button" class="contact-menu-item" data-action="copy-phone" data-phone="${escapeHtml(phone)}">Sao chép số</button>
        </div>
      </div>
    `;
  } else if (!p.is_self && !isViewerParticipant && p.is_host) {
    contactHtml = '<span class="privacy-tag">Tham gia để liên hệ</span>';
  } else if (!p.is_self && !p.is_host && !isViewerHost) {
    contactHtml = '<span class="privacy-tag">Chỉ trưởng nhóm liên hệ</span>';
  }

  const removeBtn =
    isViewerHost && !p.is_host
      ? `<button type="button" class="btn btn-danger btn-sm" data-action="delete-participant" data-pid="${p.id}">Xóa</button>`
      : '';
const leaveBtn =
  p.is_self && !p.is_host && matchStatus !== 'done' && matchStatus !== 'cancelled'
    ? `<button type="button" class="btn btn-danger btn-sm" data-action="leave-match">Rời đội</button>`
    : '';
  return `
    <div class="participant-item">
      <div class="participant-main">
        <div class="participant-name">
          <span>${escapeHtml(p.name)}</span>
          ${p.is_host ? '<span class="badge badge-host">Trưởng nhóm</span>' : ''}
          ${p.is_self ? '<span class="badge badge-sport">Bạn</span>' : ''}
          <span class="badge badge-skill">${escapeHtml(skillLabel(p.skill_level))}</span>
          ${(isViewerHost || p.is_self) && p.ack_address_warning ? '<span class="badge badge-ack">Đã xác nhận cảnh báo</span>' : ''}
        </div>
        ${p.note ? `<div class="participant-note">${escapeHtml(p.note)}</div>` : ''}
      </div>
        <div class="participant-actions">
      ${contactHtml}
      ${removeBtn}
      ${leaveBtn}
    </div>
    </div>
  `;
}

function buildDraftOptions(match, count) {
  const opts = [];
  if (match.sport === 'badminton' || match.sport === 'pickleball' || match.sport === 'tennis') {
    opts.push('<option value="pairs">Cặp đôi</option>');
  }
  if (count >= 4) {
    opts.push('<option value="2">2 đội</option>');
  }
  if (count >= 6) {
    opts.push('<option value="3">3 đội</option>');
  }
  if (count >= 8) {
    opts.push('<option value="4">4 đội</option>');
  }
  return opts.join('');
}

function renderDetailModal(detail) {
  const { match, participants, viewer } = detail;
  const isViewerHost = Boolean(viewer?.is_host);
  const isParticipant = Boolean(viewer?.is_participant);
  const canJoin = match.status === 'open' && match.slots_left > 0 && !isParticipant;
  const mapsHref = getGoogleMapsDirectionsUrl(match);
  const v = splitVenueDisplay(match);
  const addrWarn = match.address_warning;
  const hasAddrWarn = Boolean(addrWarn?.has_warning);
  const detailWarningHtml = hasAddrWarn
    ? `
      <div class="warning-box warning-box-detail" role="alert">
        <div class="warning-box-title">⚠ Cảnh báo vàng: Địa chỉ nhóm không khớp</div>
        <ul class="warning-box-list">
          ${(addrWarn.reasons || []).map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
        </ul>
        <div class="warning-box-note">
          Người xem và người tham gia vui lòng tự kiểm tra kỹ
          <a href="${escapeHtml(mapsHref)}" target="_blank" rel="noopener noreferrer" class="mini-link" style="color:var(--warn-strong); text-decoration:underline;">Google Maps ↗</a>
          hoặc liên hệ trưởng nhóm trước khi di chuyển.
          ${match.creator_ack_warning ? ' (Người tạo đã xem cảnh báo khi đăng nhóm.)' : ''}
        </div>
      </div>
    `
    : '';

  els.detailModalTitle.textContent = match.title;

 const participantHtml = participants.length
  ? participants.map((p) => renderParticipantItem(p, isViewerHost, isParticipant, match.status)).join('')
  : '<p class="stats-text">Chưa có thành viên tham gia.</p>';

  const sessionUser = readSharedSession();
  const prefillName = String(
    sessionUser?.display_name ||
    sessionUser?.fullName ||
    sessionUser?.full_name ||
    sessionUser?.name ||
    sessionUser?.user?.display_name ||
    sessionUser?.user?.fullName ||
    sessionUser?.user?.full_name ||
    sessionUser?.user?.name ||
    ''
  ).trim();
  const rawPrefillPhone = String(
    sessionUser?.phone ||
    sessionUser?.phone_number ||
    sessionUser?.contact ||
    sessionUser?.user?.phone ||
    sessionUser?.user?.phone_number ||
    ''
  ).trim();
  const prefillPhone = rawPrefillPhone ? normalizeVnPhone(rawPrefillPhone) : '';
  
  const joinSectionHtml = isParticipant
    ? `<div class="detail-section"><div class="banner" style="background:var(--ok-bg); color:var(--ok-text); border-color:#bde7cf; margin-bottom:0;">Bạn đã tham gia nhóm này${isViewerHost ? ' · Trưởng nhóm' : ''}.</div></div>`
    : canJoin
      ? `
        <div class="detail-section">
          <h3>Tham gia nhóm này</h3>
          <form id="joinForm" class="form-stack" novalidate>
            <div class="form-row-2">
              <label class="field">
                <span>Tên / Nickname *</span>
                <input type="text" id="jName" required maxlength="80" placeholder="VD: Nguyễn Văn A" value="${escapeHtml(prefillName)}" />
              </label>
              <label class="field">
                <span>Số điện thoại *</span>
                <input type="tel" id="jContact" inputmode="numeric" maxlength="15" autocomplete="tel" required placeholder="VD: 0912345678" value="${escapeHtml(prefillPhone)}" />
                <div id="jPhoneHint" class="field-hint"></div>
              </label>
            </div>
            <div class="form-row-2">
              <label class="field">
                <span>Trình độ của bạn *</span>
                <select id="jSkill">
                  <option value="beginner">Mới chơi</option>
                  <option value="intermediate" selected>Trung bình</option>
                  <option value="advanced">Khá / Giỏi</option>
                </select>
              </label>
              <label class="field">
                <span>Ghi chú</span>
                <input type="text" id="jNote" maxlength="300" placeholder="VD: Có sẵn cầu, về sớm 20h..." />
              </label>
            </div>
            ${
              hasAddrWarn
                ? `
                  <div class="join-warning-confirm" id="joinWarningConfirmBox">
                    <div><strong>⚠ Xác nhận trước khi tham gia:</strong> Nhóm này đang có cảnh báo địa chỉ chưa khớp.</div>
                    <label class="checkbox-label">
                      <input type="checkbox" id="jConfirmAddrWarning" />
                      <span>Tôi đã đọc cảnh báo địa chỉ không khớp và xác nhận vẫn muốn tham gia nhóm này.</span>
                    </label>
                    <div>
                      <a href="${escapeHtml(mapsHref)}" target="_blank" rel="noopener noreferrer" class="mini-link">Kiểm tra trên Google Maps ↗</a>
                    </div>
                  </div>
                `
                : ''
            }
            <div id="joinError" class="form-error hidden"></div>
            <div>
              <button type="submit" class="btn ${hasAddrWarn ? 'btn-warn' : 'btn-primary'}" id="btnSubmitJoin">Xác nhận tham gia</button>
            </div>
          </form>
        </div>
      `
      : `
        <div class="detail-section">
          <div class="banner" style="margin-bottom:0;">Nhóm đang ở trạng thái <strong>${escapeHtml(statusLabel(match.status))}</strong> (${match.player_count}/${match.max_players}) nên không nhận thêm thành viên.</div>
        </div>
      `;

  const chatSectionHtml = isParticipant
    ? `
      <div class="detail-section">
        <h3>Phòng chat nhóm (${detail.message_count || 0} tin)</h3>
        <div class="chat-box" id="chatBox">
          <div class="chat-note">Chỉ nhận tin nhắn chữ, tối đa 500 ký tự.</div>
          <div class="chat-messages" id="chatMessages">
            <div class="chat-empty">Đang tải tin nhắn...</div>
          </div>
          ${
            match.status === 'cancelled'
              ? '<div class="chat-note">Nhóm đã hủy nên phòng chat đã khóa gửi tin mới.</div>'
              : `
                <form id="chatForm" class="chat-form" novalidate>
                  <textarea id="chatInput" rows="1" maxlength="500" placeholder="Nhắn với cả nhóm..."></textarea>
                  <button type="submit" class="btn btn-primary btn-sm" id="btnSendChat">Gửi</button>
                </form>
              `
          }
        </div>
        <div id="chatError" class="form-error hidden" style="margin-top:8px;"></div>
      </div>
    `
    : `
      <div class="detail-section">
        <h3>Phòng chat nhóm</h3>
        <div class="detail-note" style="margin:0;">Tham gia nhóm để xem và nhắn tin trong phòng chat nội bộ.</div>
      </div>
    `;

  const draftOptions = buildDraftOptions(match, participants.length);
  const draftSectionHtml = !isParticipant
    ? `
      <div class="detail-section">
        <h3>Chia đội cân trình nhanh</h3>
        <div class="detail-note" style="margin:0;">Tham gia nhóm để xem và sử dụng chia đội cân trình.</div>
      </div>
    `
    : !draftOptions
      ? `
        <div class="detail-section">
          <h3>Chia đội cân trình nhanh</h3>
          <div class="detail-note" style="margin:0;">Cần tối thiểu 4 thành viên để chia đội.</div>
        </div>
      `
      : `
        <div class="detail-section">
          <h3>Chia đội cân trình nhanh</h3>
          <div class="team-controls">
            <select id="draftMode">${draftOptions}</select>
            <button type="button" class="btn btn-secondary btn-sm" data-action="run-draft">Chia đội ngẫu nhiên</button>
            <button type="button" class="btn btn-ghost btn-sm hidden" id="btnCopyDraft" data-action="copy-draft">Sao chép đội hình</button>
          </div>
          <div id="draftResult" class="teams-grid"></div>
        </div>
      `;

  const hostSectionHtml = isViewerHost
    ? `
      <div class="detail-section host-panel">
        <h3>Quản lý nhóm</h3>
        <div class="host-actions-row">
          <select id="hostStatusSelect" style="padding:7px 10px; border-radius:8px; border:1px solid var(--border); font:inherit; background:#fff;">
            <option value="open" ${match.status === 'open' ? 'selected' : ''}>Đang mở</option>
            <option value="full" ${match.status === 'full' ? 'selected' : ''}>Đã đủ</option>
            <option value="done" ${match.status === 'done' ? 'selected' : ''}>Đã hoàn thành</option>
            <option value="cancelled" ${match.status === 'cancelled' ? 'selected' : ''}>Đã hủy</option>
          </select>
          <button type="button" class="btn btn-secondary btn-sm" data-action="update-status">Cập nhật trạng thái</button>
          <button type="button" class="btn btn-danger btn-sm" data-action="delete-match">Xóa nhóm</button>
        </div>
        <div id="hostError" class="form-error hidden" style="margin-top:8px;"></div>
      </div>
    `
    : '';

  els.detailContent.innerHTML = `
    <div class="card-top">
      <div>
        <span class="badge badge-sport">${escapeHtml(sportLabel(match.sport))}</span>
        <span class="badge badge-skill">${escapeHtml(skillLabel(match.skill_level))}</span>
      </div>
      <span class="badge badge-${escapeHtml(match.status)}">${escapeHtml(statusLabel(match.status))}</span>
    </div>

    ${detailWarningHtml}

    <div class="detail-info-grid">
      <div><strong>Thời gian:</strong> ${escapeHtml(formatDateTime(match.start_time))}</div>
      <div><strong>Khu vực:</strong> ${escapeHtml(match.area)}</div>
      <div class="venue-block">
        <strong>Địa điểm:</strong>
        ${v.name ? `<span class="venue-name">${escapeHtml(v.name)}</span>` : ''}
        <span class="venue-addr">${escapeHtml(v.address)}</span>
      </div>
      <div><strong>Phí:</strong> ${escapeHtml(formatMoney(match.fee))}</div>
      <div><strong>Slot:</strong> ${match.player_count}/${match.max_players}</div>
    </div>

    ${match.note ? `<div class="detail-note"><strong>Ghi chú:</strong> ${escapeHtml(match.note)}</div>` : ''}

    <div class="btn-row">
      <a class="btn btn-maps btn-sm" href="${escapeHtml(mapsHref)}" target="_blank" rel="noopener noreferrer">Chỉ đường ↗</a>
      <button type="button" class="btn btn-secondary btn-sm" data-action="detail-copy-link">Sao chép link nhóm</button>
      <button type="button" class="btn btn-ghost btn-sm" data-action="detail-copy-invite">Sao chép lời mời nhóm</button>
    </div>

    ${joinSectionHtml}

    <div class="detail-section">
      <h3>Danh sách thành viên (${participants.length}/${match.max_players})</h3>
      <div class="participant-list">${participantHtml}</div>
    </div>

    ${chatSectionHtml}
    ${draftSectionHtml}
    ${hostSectionHtml}
  `;

  const joinForm = document.getElementById('joinForm');
  if (joinForm) {
    const jContact = document.getElementById('jContact');
    const jHint = document.getElementById('jPhoneHint');
    jContact.addEventListener('input', () => updatePhoneHint(jContact, jHint));
    joinForm.addEventListener('submit', (e) => handleJoinSubmit(e, match.id));
    if (jContact.value.trim()) updatePhoneHint(jContact, jHint);
  }

  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');
  const chatBox = document.getElementById('chatBox');
  if (chatForm && chatInput) {
    chatForm.addEventListener('submit', (e) => handleChatSubmit(e, match.id));
    chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        chatForm.requestSubmit();
      }
    });
    chatInput.addEventListener('paste', (e) => {
      if (e.clipboardData && e.clipboardData.files && e.clipboardData.files.length > 0) {
        e.preventDefault();
        showToast('Phòng chat chỉ hỗ trợ tin nhắn chữ, không gửi ảnh hoặc tệp.');
      }
    });
  }
  if (chatBox) {
    chatBox.addEventListener('dragover', (e) => e.preventDefault());
    chatBox.addEventListener('drop', (e) => {
      e.preventDefault();
      showToast('Phòng chat chỉ hỗ trợ tin nhắn chữ, không gửi ảnh hoặc tệp.');
    });
  }
}

async function openMatchDetail(matchId, { updateUrl = true } = {}) {
  stopChatPolling();
  state.activeMatchId = matchId;
  state.chatLastId = 0;

  els.detailModalTitle.textContent = 'Đang tải nhóm...';
  els.detailContent.innerHTML = '<p class="stats-text">Đang tải chi tiết nhóm...</p>';
  openModal(els.detailModal);

  if (updateUrl) {
    const url = new URL(window.location.href);
    url.searchParams.set('match', String(matchId));
    window.history.replaceState({}, '', url.pathname + url.search + url.hash);
  }

  try {
    const data = await apiRequest(`/matches/${matchId}`, {
      headers: getAuthHeaders(matchId),
    });
    if (state.activeMatchId !== matchId) return;
    state.currentDetail = data;
    state.lastDraftText = '';
    renderDetailModal(data);

    if (data.viewer?.is_participant) {
      await loadChatMessages(matchId, { reset: true });
      startChatPolling(matchId);
    }
  } catch (err) {
    els.detailModalTitle.textContent = 'Không thể mở nhóm';
    els.detailContent.innerHTML = `<div class="form-error">${escapeHtml(err.message)}</div>`;
  }
}

// --- Chat polling ---
function appendChatMessageEl(container, msg) {
  const div = document.createElement('div');
  const isSystem = Boolean(msg.is_system) || msg.message_type === 'system';

  if (isSystem) {
    const content = String(msg.content || '').trim();
    const eventType =
      msg.system_event ||
      (/đã tham gia (?:đội|nhóm)\.?$/i.test(content)
        ? 'join'
        : /đã (?:được mời )?rời (?:đội|nhóm)\.?$/i.test(content)
          ? 'leave'
          : '');
    div.className = `chat-msg system${eventType ? ` system-${eventType}` : ''}`;
    div.innerHTML = `<span class="chat-system-text">${escapeHtml(content)}</span>`;
    container.appendChild(div);
    return;
  }

  const isMine = Number(msg.participant_id) === Number(state.chatViewerPid);
  div.className = `chat-msg${isMine ? ' mine' : ''}`;
  div.innerHTML = `
    <div class="chat-msg-meta">
      <strong>${escapeHtml(msg.sender_name)}</strong>
      ${msg.is_host ? '<span class="badge badge-host" style="padding:1px 6px; font-size:0.68rem;">Trưởng nhóm</span>' : ''}
      <span>${escapeHtml(formatChatTime(msg.created_at))}</span>
    </div>
    <div class="chat-msg-body">${escapeHtml(msg.content)}</div>
  `;
  container.appendChild(div);
}

async function loadChatMessages(matchId, { reset = false } = {}) {
  if (state.chatLoading || state.activeMatchId !== matchId) return;
  const container = document.getElementById('chatMessages');
  if (!container) return;

  state.chatLoading = true;
  const afterId = reset ? 0 : state.chatLastId;
  try {
    const data = await apiRequest(`/matches/${matchId}/messages?after_id=${afterId}`, {
      headers: getAuthHeaders(matchId),
    });
    if (state.activeMatchId !== matchId) return;

    state.chatViewerPid = data.viewer_participant_id;
    const msgs = Array.isArray(data.messages) ? data.messages : [];
    const nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 60;

    if (reset) {
      container.innerHTML = '';
      state.chatLastId = 0;
      if (msgs.length === 0) {
        container.innerHTML = '<div class="chat-empty">Chưa có tin nhắn nào. Hãy gửi lời chào đầu tiên!</div>';
        return;
      }
    } else if (msgs.length > 0) {
      const emptyEl = container.querySelector('.chat-empty');
      if (emptyEl) emptyEl.remove();
    }

    msgs.forEach((m) => {
      if (m.id > state.chatLastId) {
        appendChatMessageEl(container, m);
        state.chatLastId = m.id;
      }
    });

    if (reset || nearBottom) {
      container.scrollTop = container.scrollHeight;
    }
  } catch (err) {
    if (reset) {
      container.innerHTML = `<div class="chat-empty">${escapeHtml(err.message)}</div>`;
    }
  } finally {
    state.chatLoading = false;
  }
}

function startChatPolling(matchId) {
  stopChatPolling();
  state.chatTimer = setInterval(() => {
    if (document.hidden || state.activeMatchId !== matchId) return;
    loadChatMessages(matchId, { reset: false });
  }, 5000);
}

async function handleChatSubmit(event, matchId) {
  event.preventDefault();
  const input = document.getElementById('chatInput');
  const sendBtn = document.getElementById('btnSendChat');
  const errEl = document.getElementById('chatError');
  errEl.classList.add('hidden');

  const content = input.value.trim();
  if (!content) return;
  if (content.length > 500) {
    errEl.textContent = 'Tin nhắn tối đa 500 ký tự.';
    errEl.classList.remove('hidden');
    return;
  }

  sendBtn.disabled = true;
  try {
    const res = await apiRequest(`/matches/${matchId}/messages`, {
      method: 'POST',
      headers: getAuthHeaders(matchId),
      body: JSON.stringify({ content }),
    });
    input.value = '';
    const container = document.getElementById('chatMessages');
    if (container && res.message) {
      const emptyEl = container.querySelector('.chat-empty');
      if (emptyEl) emptyEl.remove();
      if (res.message.id > state.chatLastId) {
        appendChatMessageEl(container, res.message);
        state.chatLastId = res.message.id;
      }
      container.scrollTop = container.scrollHeight;
    }
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove('hidden');
  } finally {
    sendBtn.disabled = false;
    input.focus();
  }
}

// --- Chia đội Snake Draft ---
function runSnakeDraft() {
  if (!state.currentDetail) return;
  const { match, participants, viewer } = state.currentDetail;
  if (!viewer?.is_participant) return;

  const mode = document.getElementById('draftMode').value;
  const isPairs = mode === 'pairs';
  const groupCount = isPairs
    ? Math.max(1, Math.ceil(participants.length / 2))
    : Math.min(Number(mode) || 2, Math.floor(participants.length / 2) || 1);

  const sorted = [...participants]
    .map((p) => ({ ...p, weight: SKILL_WEIGHT[p.skill_level] || 2, rand: Math.random() }))
    .sort((a, b) => b.weight - a.weight || a.rand - b.rand);

  const teams = Array.from({ length: groupCount }, () => []);
  sorted.forEach((p, idx) => {
    const round = Math.floor(idx / groupCount);
    const pos = idx % groupCount;
    const teamIdx = round % 2 === 0 ? pos : groupCount - 1 - pos;
    teams[teamIdx].push(p);
  });

  const labelPrefix = isPairs ? 'Cặp' : 'Đội';
  document.getElementById('draftResult').innerHTML = teams
    .map((members, i) => {
      const score = members.reduce((sum, m) => sum + m.weight, 0);
      const items = members
        .map(
          (m) =>
            `<li>${escapeHtml(m.name)} <span class="badge badge-skill" style="padding:1px 7px; font-size:0.7rem;">${escapeHtml(skillLabel(m.skill_level))}</span></li>`
        )
        .join('');
      return `
        <div class="team-card">
          <h4>${labelPrefix} ${i + 1} · Tổng điểm ${score}</h4>
          <ul>${items}</ul>
        </div>
      `;
    })
    .join('');

  state.lastDraftText = [
    `Chia ${isPairs ? 'cặp' : 'đội'} — ${match.title}`,
    ...teams.map((members, i) => {
      const names = members.map((m) => `${m.name} - ${skillLabel(m.skill_level)}`).join(', ');
      return `${labelPrefix} ${i + 1}: ${names}`;
    }),
  ].join('\n');

  document.getElementById('btnCopyDraft').classList.remove('hidden');
}

// --- Submit Tạo nhóm & Tham gia ---
async function handleCreateSubmit(event) {
  event.preventDefault();
  els.createError.classList.add('hidden');

  const hostPhone = normalizeVnPhone(els.cHostContact.value);
  const mapsUrl = els.cMapsUrl.value.trim();
  const venueName = cleanGoogleMapsAddress(els.cVenueName.value);
  const venueAddr = cleanGoogleMapsAddress(els.cVenueAddr.value);
  if (els.cVenueName.value.trim() !== venueName) els.cVenueName.value = venueName;
  if (els.cVenueAddr.value.trim() !== venueAddr) els.cVenueAddr.value = venueAddr;
  const lat = els.cLat.value !== '' ? Number(els.cLat.value) : null;
  const lng = els.cLng.value !== '' ? Number(els.cLng.value) : null;
  const venueSource = els.cVenueSource.value || 'user';

  if (!venueName || !venueAddr) {
    els.createError.textContent = 'Vui lòng nhập đầy đủ Tên sân và Địa chỉ sân.';
    els.createError.classList.remove('hidden');
    (!venueName ? els.cVenueName : els.cVenueAddr).focus();
    return;
  }
  if (`${venueName} — ${venueAddr}`.length > 300) {
    els.createError.textContent = 'Tên sân và địa chỉ gộp lại tối đa 300 ký tự.';
    els.createError.classList.remove('hidden');
    return;
  }

  const payload = {
    sport: els.cSport.value,
    skill_level: els.cSkill.value,
    title: els.cTitle.value.trim(),
    area: els.cArea.value,
    venue_name: venueName,
    location: venueAddr,
    location_lat: Number.isFinite(lat) ? lat : null,
    location_lng: Number.isFinite(lng) ? lng : null,
    venue_source: venueSource,
    maps_url: mapsUrl,
    start_time: toIsoWithVnOffset(els.cStartTime.value),
    max_players: Number(els.cMaxPlayers.value),
    fee: els.cFee.value === '' ? 0 : Number(els.cFee.value),
    note: els.cNote.value.trim(),
    host_name: els.cHostName.value.trim(),
    host_contact: hostPhone,
    host_skill_level: els.cHostSkill.value,
    host_note: els.cHostNote.value.trim(),
    client_edited_after_maps_pick: Boolean(state.clientEditedAfterMapsPick && mapsUrl),
    confirm_address_warning: false,
  };

  if (!payload.title || !payload.area || !payload.start_time || !payload.host_name) {
    els.createError.textContent = 'Vui lòng điền đầy đủ tất cả các trường có dấu *.';
    els.createError.classList.remove('hidden');
    return;
  }
  if (!VN_PHONE_REGEX.test(hostPhone)) {
    els.createError.textContent = 'SĐT trưởng nhóm không hợp lệ.';
    els.createError.classList.remove('hidden');
    els.cHostContact.focus();
    return;
  }
  if (mapsUrl && !isSafeMapsUrl(mapsUrl)) {
    els.createError.textContent = 'Link Google Maps không hợp lệ.';
    els.createError.classList.remove('hidden');
    return;
  }
  if (!Number.isInteger(payload.max_players) || payload.max_players < 2 || payload.max_players > 100) {
    els.createError.textContent = 'Số người tối đa phải từ 2 đến 100.';
    els.createError.classList.remove('hidden');
    return;
  }
  if (!Number.isInteger(payload.fee) || payload.fee < 0) {
    els.createError.textContent = 'Phí tham gia phải là số nguyên >= 0.';
    els.createError.classList.remove('hidden');
    els.cFee.focus();
    return;
  }
  if (payload.fee > 10000000) {
    els.createError.textContent = 'Phí / người tối đa là 10.000.000đ.';
    els.createError.classList.remove('hidden');
    els.cFee.focus();
    return;
  }

  // Nếu người tạo dán link Google Maps nhưng chưa bấm "Lấy từ link", kiểm tra nhanh trước khi tạo (không ghi đè ô nhập)
  els.btnSubmitCreate.disabled = true;
  if (
    mapsUrl &&
    isSafeMapsResolveUrl(mapsUrl) &&
    (!state.resolvedVenueSnapshot || state.resolvedVenueSnapshot.mapsUrl !== mapsUrl)
  ) {
    els.btnSubmitCreate.textContent = 'Đang kiểm tra địa chỉ...';
    try {
      const params = new URLSearchParams({
        url: mapsUrl,
        sport: payload.sport,
        area: payload.area,
      });
      const checkRes = await apiRequest(`/api/venues/resolve-link?${params.toString()}`);
      if (checkRes?.ok) {
        const cLat = checkRes.lat !== null && Number.isFinite(Number(checkRes.lat)) ? Number(checkRes.lat) : null;
        const cLng = cLat !== null && Number.isFinite(Number(checkRes.lng)) ? Number(checkRes.lng) : null;
        state.resolvedVenueSnapshot = {
          name: cleanGoogleMapsAddress(checkRes.name),
          address: cleanGoogleMapsAddress(checkRes.address),
          district: Array.isArray(checkRes.detectedDistricts) && checkRes.detectedDistricts.length === 1
            ? checkRes.detectedDistricts[0]
            : '',
          lat: cLat,
          lng: cLng,
          mapsUrl,
          source: 'google_link',
        };
      }
    } catch {
      // Nếu lỗi mạng khi giải mã trước thì vẫn tiếp tục gửi để Worker tự kiểm tra
    }
  }

  const warning = updateVenueMismatchWarning();
  const sportWarn = updateVenueSportWarning();
  const allReasons = [
    ...(sportWarn.has_warning ? [sportWarn.reason] : []),
    ...(warning.has_warning ? warning.reasons : []),
  ];
  if (allReasons.length > 0) {
    els.btnSubmitCreate.disabled = false;
    els.btnSubmitCreate.textContent = 'Tạo nhóm';
    const title =
      sportWarn.has_warning && warning.has_warning
        ? '⚠ Cảnh báo môn thể thao & địa chỉ chưa khớp'
        : sportWarn.has_warning
          ? '⚠ Cảnh báo môn thể thao chưa khớp'
          : '⚠ Cảnh báo địa chỉ không khớp';
    const proceed = await openWarningConfirmModal({
      title,
      lead: 'Hệ thống phát hiện thông tin nhóm bạn nhập có dấu hiệu chưa khớp. Bạn vẫn có thể tạo nhóm này nếu đã kiểm tra kỹ.',
      reasons: allReasons,
      note: warning.has_warning
        ? 'Nếu tiếp tục, nhóm sẽ hiển thị cảnh báo vàng để người xem và người tham gia tự kiểm tra và xác nhận.'
        : 'Hãy chắc chắn sân này thực tế có tổ chức môn bạn đang chọn.',
      cancelText: 'Quay lại sửa',
      proceedText: 'Vẫn tạo nhóm',
    });
    if (!proceed) return;
    if (warning.has_warning) payload.confirm_address_warning = true;
    els.btnSubmitCreate.disabled = true;
  }

  els.btnSubmitCreate.textContent = 'Đang tạo...';
  try {
    const res = await apiRequest('/matches', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    saveHostToken(res.id, res.host_token);
    if (res.member_token) saveMemberToken(res.id, res.member_token);

    els.createForm.reset();
    els.cStartTime.value = getDefaultDateTimeLocal();
    resetVenueFields();
    els.cHostPhoneHint.textContent = '';
    els.cHostPhoneHint.className = 'field-hint';
    closeModal(els.createModal);

    showToast(
      res.address_warning?.has_warning
        ? 'Đã tạo nhóm (kèm cảnh báo vàng vì địa chỉ chưa khớp).'
        : 'Đã tạo nhóm thành công!'
    );
    await loadMatches({ silent: true });
    await openMatchDetail(res.id);
  } catch (err) {
    els.createError.textContent = err.message;
    els.createError.classList.remove('hidden');
  } finally {
    els.btnSubmitCreate.disabled = false;
    els.btnSubmitCreate.textContent = 'Tạo nhóm';
  }
}

async function handleJoinSubmit(event, matchId) {
  event.preventDefault();
  const errEl = document.getElementById('joinError');
  const submitBtn = document.getElementById('btnSubmitJoin');
  errEl.classList.add('hidden');

  const phone = normalizeVnPhone(document.getElementById('jContact').value);
  const confirmBox = document.getElementById('jConfirmAddrWarning');
  const matchWarn = state.currentDetail?.match?.address_warning;
  const hasWarn = Boolean(matchWarn?.has_warning);

  const payload = {
    name: document.getElementById('jName').value.trim(),
    contact: phone,
    skill_level: document.getElementById('jSkill').value,
    note: document.getElementById('jNote').value.trim(),
    confirm_address_warning: hasWarn ? Boolean(confirmBox?.checked) : false,
  };

  if (!payload.name) {
    errEl.textContent = 'Vui lòng nhập tên của bạn.';
    errEl.classList.remove('hidden');
    return;
  }
  if (!VN_PHONE_REGEX.test(phone)) {
    errEl.textContent = 'SĐT không hợp lệ.';
    errEl.classList.remove('hidden');
    return;
  }

  if (hasWarn && !payload.confirm_address_warning) {
    const confirmed = await openWarningConfirmModal({
      title: '⚠ Xác nhận tham gia nhóm',
      lead: 'Địa chỉ của nhóm này đang bị cảnh báo vàng vì chưa khớp. Bạn có xác nhận vẫn muốn tham gia không?',
      reasons: matchWarn.reasons || ['Địa chỉ sân có dấu hiệu không khớp.'],
      note: 'Hãy kiểm tra lại link Google Maps hoặc liên hệ trưởng nhóm trước khi tới sân.',
      cancelText: 'Quay lại kiểm tra',
      proceedText: 'Xác nhận vẫn tham gia',
    });
    if (!confirmed) return;
    if (confirmBox) confirmBox.checked = true;
    payload.confirm_address_warning = true;
  }

  const sendJoin = async () => {
    const res = await apiRequest(`/matches/${matchId}/join`, {
      method: 'POST',
      headers: getAuthHeaders(matchId),
      body: JSON.stringify(payload),
    });
    if (res.member_token) {
      saveMemberToken(matchId, res.member_token);
    }
    showToast('Đã tham gia nhóm thành công!');
    await openMatchDetail(matchId);
    await loadMatches({ silent: true });
  };

 while (true) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Đang gửi...';
    try {
      await sendJoin();
      return;
    } catch (err) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Xác nhận tham gia';

      if (
        err.status === 409 &&
        err.code === 'ADDRESS_WARNING_CONFIRM_REQUIRED' &&
        !payload.confirm_address_warning
      ) {
        const serverWarn = err.data?.address_warning;
        const confirmed = await openWarningConfirmModal({
          title: '⚠️ Xác nhận tham gia nhóm',
          lead: 'Địa chỉ của nhóm này đang có cảnh báo không khớp. Bạn có xác nhận vẫn muốn tham gia không?',
          reasons: serverWarn?.reasons || ['Địa chỉ sân chưa khớp.'],
          note: 'Hãy kiểm tra lại link Google Maps hoặc liên hệ trưởng nhóm trước khi tới sân.',
          cancelText: 'Quay lại kiểm tra',
          proceedText: 'Xác nhận vẫn tham gia',
        });
        if (!confirmed) return;
        payload.confirm_address_warning = true;
        if (confirmBox) confirmBox.checked = true;
        continue;
      }

      if (
        err.status === 409 &&
        err.code === 'MULTI_MATCH_CONFIRM_REQUIRED' &&
        !payload.confirm_multi_join
      ) {
        const activeMatches = Array.isArray(err.data?.active_matches)
          ? err.data.active_matches
          : [];
        const activeCount =
          Number(err.data?.active_match_count) || activeMatches.length || 1;
        const reasons = [
          ...activeMatches.map((m) => {
            const statusText = m.status === 'full' ? 'Đã đủ' : 'Đang mở';
            const timeText = m.start_time
              ? ` · ${String(m.start_time).replace('T', ' ').slice(0, 16)}`
              : '';
            return `${m.title || `Nhóm #${m.id}`} (${statusText}${timeText})`;
          }),
          ...(activeCount > activeMatches.length
            ? [`...và ${activeCount - activeMatches.length} nhóm khác.`]
            : []),
          'Nếu vắng mặt mà không rời nhóm trước và bị người khác báo cáo, bạn có thể bị trừ điểm uy tín.',
        ];
        const confirmed = await openWarningConfirmModal({
          title: '⚠️ Cảnh báo tham gia nhiều nhóm',
          lead: `Bạn đã tham gia ${activeCount} nhóm khác chưa kết thúc. Nếu tham gia thêm nhóm này, bạn có chắc chắn mình sẽ có mặt đầy đủ không?`,
          reasons,
          note: 'Hệ thống điểm uy tín sẽ sớm áp dụng để hạn chế tình trạng giữ chỗ ảo / phá nhóm.',
          cancelText: 'Quay lại',
          proceedText: 'Tôi chắc chắn tham gia',
        });
        if (!confirmed) return;
        payload.confirm_multi_join = true;
        continue;
      }

      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
      return;
    }
  }
}

function showHostError(msg) {
  const el = document.getElementById('hostError');
  if (el) {
    el.textContent = msg;
    el.classList.remove('hidden');
  } else {
    showToast(msg);
  }
}

// --- Event Listeners ---
els.btnOpenCreate.addEventListener('click', () => {
  els.createError.classList.add('hidden');
  if (!els.cStartTime.value) els.cStartTime.value = getDefaultDateTimeLocal();
  updateSearchMapsShortcut();
  updateVenueMismatchWarning();
  updateVenueSportWarning();
  loadLocalVenues();
  prefillCreateHostFields();
  openModal(els.createModal);
});
els.btnCloseCreate.addEventListener('click', () => closeModal(els.createModal));
els.btnCancelCreate.addEventListener('click', () => closeModal(els.createModal));
els.btnCloseDetail.addEventListener('click', () => closeModal(els.detailModal));
els.btnCloseConfirm.addEventListener('click', () => resolveConfirmModal(false));
els.btnConfirmCancel.addEventListener('click', () => resolveConfirmModal(false));
els.btnConfirmProceed.addEventListener('click', () => resolveConfirmModal(true));
document.querySelectorAll('.modal-backdrop').forEach((bd) => {
  bd.addEventListener('click', () => {
    const target = document.getElementById(bd.dataset.close);
    if (target) closeModal(target);
  });
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.contact-dropdown')) {
    closeAllContactMenus();
  }
  if (!e.target.closest('.autocomplete-wrap')) {
    hideAllVenueSuggestions();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const openContact = document.querySelector('.contact-menu:not(.hidden)');
  if (openContact) {
    closeAllContactMenus();
    return;
  }
  if (
    !els.venueNameSuggestions.classList.contains('hidden') ||
    !els.venueAddrSuggestions.classList.contains('hidden')
  ) {
    hideAllVenueSuggestions();
    return;
  }
  if (!els.confirmModal.classList.contains('hidden')) {
    resolveConfirmModal(false);
    return;
  }
  [els.detailModal, els.createModal].forEach((m) => {
    if (!m.classList.contains('hidden')) closeModal(m);
  });
});

els.cHostContact.addEventListener('input', () => {
  updatePhoneHint(els.cHostContact, els.cHostPhoneHint);
});

els.cSport.addEventListener('change', () => {
  hideAllVenueSuggestions();
  updateVenueSportWarning();
  refreshGeoStatusAfterFix();
});

els.cArea.addEventListener('change', () => {
  updateSearchMapsShortcut();
  updateVenueMismatchWarning();
});

els.cMapsUrl.addEventListener('input', () => {
  const curUrl = els.cMapsUrl.value.trim();
  if (!curUrl || (state.resolvedVenueSnapshot && state.resolvedVenueSnapshot.mapsUrl !== curUrl)) {
    state.resolvedVenueSnapshot = null;
    state.clientEditedAfterMapsPick = false;
  }
  updateVenueMismatchWarning();
});

els.venueMismatchWarning.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-warn-fix]');
  if (!btn) return;
  const fix = btn.dataset.warnFix;
  if (fix === 'set-area' && btn.dataset.area) {
    els.cArea.value = btn.dataset.area;
    updateSearchMapsShortcut();
    updateVenueMismatchWarning();
    updateVenueSportWarning();
    refreshGeoStatusAfterFix();
    showToast(`Đã đổi khu vực sang ${btn.dataset.area}.`);
  } else if (fix === 'restore-snap' && state.resolvedVenueSnapshot) {
    const snap = state.resolvedVenueSnapshot;
    if (snap.name) els.cVenueName.value = snap.name;
    if (snap.address) els.cVenueAddr.value = snap.address;
    if (Number.isFinite(snap.lat) && Number.isFinite(snap.lng)) {
      els.cLat.value = String(snap.lat);
      els.cLng.value = String(snap.lng);
    }
    els.cVenueSource.value = snap.source || 'google_link';
    state.clientEditedAfterMapsPick = false;
    updateSearchMapsShortcut();
    updateVenueMismatchWarning();
    updateVenueSportWarning();
    refreshGeoStatusAfterFix();
    showToast('Đã khôi phục thông tin theo link Google Maps.');
  } else if (fix === 'clear-maps-url') {
    els.cMapsUrl.value = '';
    els.mapsResolveStatus.className = 'field-hint';
    els.mapsResolveStatus.textContent = '';
    state.resolvedVenueSnapshot = null;
    state.clientEditedAfterMapsPick = false;
    updateVenueMismatchWarning();
    updateVenueSportWarning();
    refreshGeoStatusAfterFix();
    showToast('Đã xóa link Google Maps cũ.');
  }
});

if (els.venueSportWarning) {
  els.venueSportWarning.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sport-fix]');
    if (!btn) return;
    const fixSport = btn.dataset.sportFix;
    if (!fixSport) return;
    els.cSport.value = fixSport;
    hideAllVenueSuggestions();
    updateVenueSportWarning();
    updateVenueMismatchWarning();
    refreshGeoStatusAfterFix();
    showToast(`Đã đổi môn sang ${SPORT_LABELS[fixSport] || fixSport}.`);
  });
}

els.cVenueName.addEventListener('input', () => {
  const curUrl = els.cMapsUrl.value.trim();
  if (curUrl && state.resolvedVenueSnapshot && state.resolvedVenueSnapshot.mapsUrl === curUrl) {
    state.clientEditedAfterMapsPick = true;
  }
  clearVenueCoords();
  updateVenueSportWarning();
  updateSearchMapsShortcut();
  updateVenueMismatchWarning();
  const q = els.cVenueName.value.trim();
  clearTimeout(state.venueTimer);
  if (q.length < 2) {
    els.venueNameSuggestions.classList.add('hidden');
    return;
  }
  state.venueTimer = setTimeout(() => fetchVenueSuggestions(q, 'name'), 320);
});

els.cVenueAddr.addEventListener('input', () => {
  const curUrl = els.cMapsUrl.value.trim();
  if (curUrl && state.resolvedVenueSnapshot && state.resolvedVenueSnapshot.mapsUrl === curUrl) {
    state.clientEditedAfterMapsPick = true;
  }
  clearVenueCoords();
  updateSearchMapsShortcut();
  updateVenueMismatchWarning();
  const q = els.cVenueAddr.value.trim();
  clearTimeout(state.addrTimer);
  if (q.length < 2) {
    els.venueAddrSuggestions.classList.add('hidden');
    return;
  }
  state.addrTimer = setTimeout(() => fetchVenueSuggestions(q, 'address'), 320);
});

[els.venueNameSuggestions, els.venueAddrSuggestions].forEach((menuEl) => {
  menuEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.autocomplete-item');
    if (!btn) return;
    const item = menuEl._items?.[Number(btn.dataset.idx)];
    if (item) selectVenueSuggestion(item);
  });
});

els.btnResolveMaps.addEventListener('click', handleResolveMapsLink);

els.createForm.addEventListener('submit', handleCreateSubmit);
els.btnRefresh.addEventListener('click', () => loadMatches());

els.btnResetFilters.addEventListener('click', () => {
  els.filterSport.value = '';
  els.filterArea.value = '';
  els.filterSkill.value = '';
  els.filterTime.value = '';
  els.filterStatus.value = '';
  els.filterOnlyAvailable.checked = false;
  loadMatches();
});

[els.filterSport, els.filterArea, els.filterSkill, els.filterStatus].forEach((el) => {
  el.addEventListener('change', () => loadMatches());
});
[els.filterTime, els.filterOnlyAvailable].forEach((el) => {
  el.addEventListener('change', () => renderMatches());
});

els.matchList.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  if (btn.dataset.action === 'view') {
    openMatchDetail(id);
  } else if (btn.dataset.action === 'copy-link') {
    copyText(getMatchShareUrl(id), 'Đã sao chép link nhóm!');
  }
});

els.detailContent.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn || !state.currentDetail) return;
  const { match } = state.currentDetail;
  const action = btn.dataset.action;

  if (action === 'toggle-contact') {
    const menu = btn.parentElement.querySelector('.contact-menu');
    const willOpen = menu.classList.contains('hidden');
    closeAllContactMenus();
    if (willOpen) menu.classList.remove('hidden');
  } else if (action === 'copy-phone') {
    copyText(btn.dataset.phone, 'Đã sao chép số điện thoại!');
    closeAllContactMenus();
  } else if (action === 'detail-copy-link') {
    copyText(getMatchShareUrl(match.id), 'Đã sao chép link nhóm!');
  } else if (action === 'detail-copy-invite') {
    copyText(buildShareMessage(match), 'Đã sao chép lời mời nhóm!');
  } else if (action === 'run-draft') {
    runSnakeDraft();
  } else if (action === 'copy-draft' && state.lastDraftText) {
    copyText(state.lastDraftText, 'Đã sao chép đội hình!');
  } else if (action === 'update-status') {
    const status = document.getElementById('hostStatusSelect').value;
    try {
      await apiRequest(`/matches/${match.id}/status`, {
        method: 'PATCH',
        headers: getAuthHeaders(match.id),
        body: JSON.stringify({ status }),
      });
      showToast('Đã cập nhật trạng thái nhóm!');
      await openMatchDetail(match.id);
      await loadMatches({ silent: true });
    } catch (err) {
      showHostError(err.message);
    }
} else if (action === 'leave-match') {
    const confirmed = await openWarningConfirmModal({
      title: 'Xác nhận rời đội',
      lead: `Bạn có chắc chắn muốn rời khỏi nhóm "${match.title}" không?`,
      reasons: [
        'Slot của bạn sẽ được mở lại cho người khác đăng ký.',
        'Bạn sẽ không còn xem được phòng chat và SĐT liên hệ trong nhóm.',
      ],
      note: 'Bạn vẫn có thể tham gia lại nếu nhóm đang mở và còn slot.',
      cancelText: 'Ở lại',
      proceedText: 'Xác nhận rời đội',
    });
    if (!confirmed) return;

    btn.disabled = true;
    const oldText = btn.textContent;
    btn.textContent = 'Đang rời...';
    try {
      await apiRequest(`/matches/${match.id}/leave`, {
        method: 'POST',
        headers: getAuthHeaders(match.id),
      });
      stopChatPolling();
      saveMemberToken(match.id, '');
      showToast('Bạn đã rời khỏi đội.');
      await openMatchDetail(match.id);
      await loadMatches({ silent: true });
    } catch (err) {
      btn.disabled = false;
      btn.textContent = oldText;
      showToast(err.message || 'Không thể rời đội lúc này.');
    }
  } else if (action === 'delete-participant') {
    
    const pid = Number(btn.dataset.pid);
    if (!window.confirm('Xóa thành viên này khỏi nhóm?')) return;
    try {
      await apiRequest(`/matches/${match.id}/participants/${pid}`, {
        method: 'DELETE',
        headers: getAuthHeaders(match.id),
      });
      showToast('Đã xóa thành viên.');
      await openMatchDetail(match.id);
      await loadMatches({ silent: true });
    } catch (err) {
      showHostError(err.message);
    }
  } else if (action === 'delete-match') {
    if (!window.confirm('Xóa vĩnh viễn nhóm này cùng toàn bộ thành viên và tin nhắn chat?')) return;
    try {
      await apiRequest(`/matches/${match.id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(match.id),
      });
      saveHostToken(match.id, '');
      saveMemberToken(match.id, '');
      closeModal(els.detailModal);
      showToast('Đã xóa nhóm.');
      await loadMatches({ silent: true });
    } catch (err) {
      showHostError(err.message);
    }
  }
});

// Khởi động
(function init() {
  applySavedDarkMode();
  renderHeaderAuthBadge();

  if (els.btnToggleDark) {
    els.btnToggleDark.addEventListener('click', toggleDarkMode);
  }

  // Đồng bộ trực tiếp khi đổi Dark Mode hoặc đăng nhập/đăng xuất từ tab index.html
  window.addEventListener('storage', (e) => {
    if (e.key === DARK_MODE_KEY || e.key === null) {
      applySavedDarkMode();
    }
    if (e.key === AUTH_SESSION_KEY || e.key === null) {
      renderHeaderAuthBadge();
    }
  });

  // Đồng bộ khi quay lại bằng nút Back/Forward (bfcache)
  window.addEventListener('pageshow', () => {
    applySavedDarkMode();
    renderHeaderAuthBadge();
  });

  populateSportSelects();
  populateDistrictSelects();
  els.cStartTime.value = getDefaultDateTimeLocal();
  updateSearchMapsShortcut();
  loadMatches();
  const initialMatchId = new URLSearchParams(window.location.search).get('match');
  if (initialMatchId && /^\d+$/.test(initialMatchId)) {
    openMatchDetail(Number(initialMatchId), { updateUrl: false });
  }
})();
