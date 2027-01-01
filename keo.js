const API_BASE = 'https://team-up-api.huy20774.workers.dev';
const HOST_TOKENS_KEY = 'teamup_host_tokens';
const MEMBER_TOKENS_KEY = 'teamup_member_tokens';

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

const SPORT_LABELS = {
  football: 'Bóng đá',
  badminton: 'Cầu lông',
  swimming: 'Bơi lội',
};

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

// Lọc 2 lớp chỉ nhận sân thể thao
const ALLOWED_LEISURE_VALUES = new Set([
  'pitch',
  'sports_centre',
  'stadium',
  'sports_hall',
  'swimming_pool',
  'fitness_centre',
  'track',
  'ice_rink',
  'tennis_court',
]);

const BLOCKED_OSM_VALUES = new Set([
  'hospital',
  'clinic',
  'doctors',
  'pharmacy',
  'dentist',
  'school',
  'university',
  'college',
  'kindergarten',
  'restaurant',
  'cafe',
  'bar',
  'pub',
  'fast_food',
  'bank',
  'atm',
  'hotel',
  'motel',
  'fuel',
  'parking',
  'supermarket',
  'marketplace',
  'place_of_worship',
]);

const SPORTS_NAME_REGEX = /(sân|cầu lông|bóng đá|futsal|tennis|pickleball|bóng rổ|bóng chuyền|hồ bơi|bể bơi|nhà thi đấu|tdtt|badminton|football|soccer|stadium|arena|sports?|fitness|gym|swimming|pool|club|clb)/i;

const state = {
  matches: [],
  currentDetail: null,
  lastDraftText: '',
  toastTimer: null,
  geoTimer: null,
  geoController: null,
  chatTimer: null,
  chatLastId: 0,
  chatLoading: false,
  chatViewerPid: null,
  activeMatchId: null,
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
  cLocation: document.getElementById('cLocation'),
  cSearchMapsLink: document.getElementById('cSearchMapsLink'),
  locationSuggestions: document.getElementById('locationSuggestions'),
  locationGeoStatus: document.getElementById('locationGeoStatus'),
  cVenueName: document.getElementById('cVenueName'),
  cVenueAddr: document.getElementById('cVenueAddr'),
  cLat: document.getElementById('cLat'),
  cLng: document.getElementById('cLng'),
  cMapsUrl: document.getElementById('cMapsUrl'),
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
  toast: document.getElementById('toast'),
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
  const venueName = String(match.venue_name || '').trim();
  const location = String(match.location || '').trim();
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

// --- Google Maps & Photon Autocomplete (lọc 2 lớp sân thể thao) ---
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
  const parts = [els.cLocation.value.trim(), els.cArea.value.trim(), 'TP. Hồ Chí Minh'].filter(Boolean);
  els.cSearchMapsLink.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.join(', '))}`;
}

function clearSelectedLocation() {
  els.cVenueName.value = '';
  els.cVenueAddr.value = '';
  els.cLat.value = '';
  els.cLng.value = '';
  els.locationGeoStatus.innerHTML = '';
  els.locationGeoStatus.className = 'field-hint';
}

function hideLocationSuggestions() {
  els.locationSuggestions.classList.add('hidden');
  els.locationSuggestions.innerHTML = '';
}

function isSportsVenueFeature(feature) {
  const p = feature?.properties || {};
  const osmKey = String(p.osm_key || '').toLowerCase();
  const osmValue = String(p.osm_value || '').toLowerCase();
  const name = String(p.name || '').trim();

  if (osmKey === 'highway' || BLOCKED_OSM_VALUES.has(osmValue)) {
    return false;
  }
  if (osmKey === 'sport') return true;
  if (osmKey === 'leisure' && ALLOWED_LEISURE_VALUES.has(osmValue)) return true;
  if (name && SPORTS_NAME_REGEX.test(name)) return true;
  return false;
}

function formatPhotonFeature(feature) {
  const p = feature.properties || {};
  const name = p.name || [p.housenumber, p.street].filter(Boolean).join(' ') || 'Sân thể thao';
  const addrParts = [
    p.housenumber && p.street ? `${p.housenumber} ${p.street}` : p.street,
    p.suburb || p.district,
    p.city || p.county || p.state,
  ].filter((x, idx, arr) => x && x !== name && arr.indexOf(x) === idx);
  const address = addrParts.join(', ');
  return {
    name,
    address,
    lng: feature.geometry?.coordinates?.[0],
    lat: feature.geometry?.coordinates?.[1],
    rawText: `${name} ${address}`,
  };
}

function autoPickDistrictFromText(text) {
  if (els.cArea.value) return;
  const lower = text.toLowerCase();
  const found = HCMC_DISTRICTS.find((d) => {
    const clean = d.replace(/^TP\.\s*/i, '').toLowerCase();
    return lower.includes(clean);
  });
  if (found) els.cArea.value = found;
}

async function fetchLocationSuggestions(query) {
  if (els.geoController) els.geoController.abort();
  els.geoController = new AbortController();

  const area = els.cArea.value.trim();
  const searchQuery =
    area && !query.toLowerCase().includes(area.replace(/^TP\.\s*/i, '').toLowerCase())
      ? `${query} ${area}`
      : query;

  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(searchQuery)}&lat=10.7769&lon=106.7009&limit=15`;
    const res = await fetch(url, { signal: els.geoController.signal });
    if (!res.ok) throw new Error('geo');
    const data = await res.json();
    const features = Array.isArray(data.features) ? data.features : [];
    const sorted = features
      .filter((f) => Number.isFinite(f.geometry?.coordinates?.[0]) && Number.isFinite(f.geometry?.coordinates?.[1]))
      .filter(isSportsVenueFeature)
      .sort((a, b) => {
        const aVn = a.properties?.countrycode === 'VN' ? 0 : 1;
        const bVn = b.properties?.countrycode === 'VN' ? 0 : 1;
        return aVn - bVn;
      })
      .slice(0, 6);

    if (!sorted.length) {
      els.locationSuggestions.innerHTML =
        '<div class="autocomplete-empty">Không tìm thấy sân thể thao phù hợp. Hãy thử gõ thêm từ khóa như "sân cầu lông", "sân bóng đá", "hồ bơi"...</div>';
      els.locationSuggestions.classList.remove('hidden');
      return;
    }

    const items = sorted.map(formatPhotonFeature);
    els.locationSuggestions.innerHTML = items
      .map(
        (item, idx) => `
          <button type="button" class="autocomplete-item" role="option" data-idx="${idx}">
            <span class="ac-name">${escapeHtml(item.name)}</span>
            <span class="ac-addr">${escapeHtml(item.address || 'TP. Hồ Chí Minh')}</span>
          </button>
        `
      )
      .join('');
    els.locationSuggestions._items = items;
    els.locationSuggestions.classList.remove('hidden');
  } catch (err) {
    if (err.name === 'AbortError') return;
    hideLocationSuggestions();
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

function getAuthHeaders(matchId) {
  const headers = {};
  const hostToken = getHostToken(matchId);
  const memberToken = getMemberToken(matchId);
  if (hostToken) headers['X-Host-Token'] = hostToken;
  if (memberToken) headers['X-Member-Token'] = memberToken;
  return headers;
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
  const anyOpen = [els.createModal, els.detailModal].some(
    (m) => !m.classList.contains('hidden')
  );
  document.body.classList.toggle('modal-open', anyOpen);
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
  modal.classList.add('hidden');
  updateBodyScroll();
  if (modal === els.createModal) {
    hideLocationSuggestions();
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
    throw err;
  }
  return data;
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
      return `
        <article class="match-card">
          <div class="card-top">
            <div>
              <span class="badge badge-sport">${escapeHtml(sportLabel(m.sport))}</span>
              <span class="badge badge-skill">${escapeHtml(skillLabel(m.skill_level))}</span>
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
function renderParticipantItem(p, isViewerHost, isViewerParticipant) {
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

  return `
    <div class="participant-item">
      <div class="participant-main">
        <div class="participant-name">
          <span>${escapeHtml(p.name)}</span>
          ${p.is_host ? '<span class="badge badge-host">Trưởng nhóm</span>' : ''}
          ${p.is_self ? '<span class="badge badge-sport">Bạn</span>' : ''}
          <span class="badge badge-skill">${escapeHtml(skillLabel(p.skill_level))}</span>
        </div>
        ${p.note ? `<div class="participant-note">${escapeHtml(p.note)}</div>` : ''}
      </div>
      <div class="participant-actions">
        ${contactHtml}
        ${removeBtn}
      </div>
    </div>
  `;
}

function buildDraftOptions(match, count) {
  const opts = [];
  if (match.sport === 'badminton') {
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

  els.detailModalTitle.textContent = match.title;

  const participantHtml = participants.length
    ? participants.map((p) => renderParticipantItem(p, isViewerHost, isParticipant)).join('')
    : '<p class="stats-text">Chưa có thành viên tham gia.</p>';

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
                <input type="text" id="jName" required maxlength="80" placeholder="VD: Nguyễn Văn A" />
              </label>
              <label class="field">
                <span>Số điện thoại *</span>
                <input type="tel" id="jContact" inputmode="numeric" maxlength="15" autocomplete="tel" required placeholder="VD: 0912345678" />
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
            <div id="joinError" class="form-error hidden"></div>
            <div>
              <button type="submit" class="btn btn-primary" id="btnSubmitJoin">Xác nhận tham gia</button>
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
  const isMine = Number(msg.participant_id) === Number(state.chatViewerPid);
  const div = document.createElement('div');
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
  const venueName = els.cVenueName.value.trim();
  const venueAddr = els.cVenueAddr.value.trim();
  const lat = els.cLat.value ? Number(els.cLat.value) : null;
  const lng = els.cLng.value ? Number(els.cLng.value) : null;

  if (!venueName || lat === null || lng === null) {
    els.createError.textContent = 'Vui lòng chọn một sân thể thao từ danh sách gợi ý.';
    els.createError.classList.remove('hidden');
    els.cLocation.focus();
    return;
  }

  const payload = {
    sport: els.cSport.value,
    skill_level: els.cSkill.value,
    title: els.cTitle.value.trim(),
    area: els.cArea.value,
    venue_name: venueName,
    location: venueAddr || venueName,
    location_lat: lat,
    location_lng: lng,
    maps_url: mapsUrl,
    start_time: toIsoWithVnOffset(els.cStartTime.value),
    max_players: Number(els.cMaxPlayers.value),
    fee: els.cFee.value === '' ? 0 : Number(els.cFee.value),
    note: els.cNote.value.trim(),
    host_name: els.cHostName.value.trim(),
    host_contact: hostPhone,
    host_skill_level: els.cHostSkill.value,
    host_note: els.cHostNote.value.trim(),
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
  if (!Number.isInteger(payload.fee) || payload.fee < 0 || payload.fee > 10000000) {
    els.createError.textContent = 'Phí tham gia phải là số nguyên >= 0.';
    els.createError.classList.remove('hidden');
    return;
  }

  els.btnSubmitCreate.disabled = true;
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
    clearSelectedLocation();
    hideLocationSuggestions();
    els.cHostPhoneHint.textContent = '';
    els.cHostPhoneHint.className = 'field-hint';
    closeModal(els.createModal);

    showToast('Đã tạo nhóm thành công!');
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
  const payload = {
    name: document.getElementById('jName').value.trim(),
    contact: phone,
    skill_level: document.getElementById('jSkill').value,
    note: document.getElementById('jNote').value.trim(),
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

  submitBtn.disabled = true;
  submitBtn.textContent = 'Đang gửi...';
  try {
    const res = await apiRequest(`/matches/${matchId}/join`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.member_token) {
      saveMemberToken(matchId, res.member_token);
    }
    showToast('Đã tham gia nhóm thành công!');
    await openMatchDetail(matchId);
    await loadMatches({ silent: true });
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove('hidden');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Xác nhận tham gia';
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
  openModal(els.createModal);
});
els.btnCloseCreate.addEventListener('click', () => closeModal(els.createModal));
els.btnCancelCreate.addEventListener('click', () => closeModal(els.createModal));
els.btnCloseDetail.addEventListener('click', () => closeModal(els.detailModal));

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
    hideLocationSuggestions();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const openContact = document.querySelector('.contact-menu:not(.hidden)');
  if (openContact) {
    closeAllContactMenus();
    return;
  }
  if (!els.locationSuggestions.classList.contains('hidden')) {
    hideLocationSuggestions();
    return;
  }
  [els.detailModal, els.createModal].forEach((m) => {
    if (!m.classList.contains('hidden')) closeModal(m);
  });
});

els.cHostContact.addEventListener('input', () => {
  updatePhoneHint(els.cHostContact, els.cHostPhoneHint);
});

els.cArea.addEventListener('change', updateSearchMapsShortcut);
els.cLocation.addEventListener('input', () => {
  clearSelectedLocation();
  updateSearchMapsShortcut();
  const q = els.cLocation.value.trim();
  clearTimeout(state.geoTimer);
  if (q.length < 3) {
    hideLocationSuggestions();
    return;
  }
  state.geoTimer = setTimeout(() => fetchLocationSuggestions(q), 350);
});

els.locationSuggestions.addEventListener('click', (e) => {
  const btn = e.target.closest('.autocomplete-item');
  if (!btn) return;
  const item = els.locationSuggestions._items?.[Number(btn.dataset.idx)];
  if (!item) return;

  els.cLocation.value = item.name;
  els.cVenueName.value = item.name;
  els.cVenueAddr.value = item.address || els.cArea.value || 'TP. Hồ Chí Minh';
  els.cLat.value = String(item.lat);
  els.cLng.value = String(item.lng);
  autoPickDistrictFromText(item.rawText);
  updateSearchMapsShortcut();
  hideLocationSuggestions();

  const mapsDir = `https://www.google.com/maps/dir/?api=1&destination=${item.lat},${item.lng}`;
  els.locationGeoStatus.className = 'field-hint ok';
  els.locationGeoStatus.innerHTML =
    `✓ ${escapeHtml(item.address || 'Đã gắn tọa độ')} · <a href="${escapeHtml(mapsDir)}" target="_blank" rel="noopener noreferrer" class="mini-link">Xem Google Maps ↗</a> ` +
    '<button type="button" class="hint-link-btn" id="btnClearGeo">Đổi sân</button>';
  document.getElementById('btnClearGeo')?.addEventListener('click', () => {
    clearSelectedLocation();
    els.cLocation.value = '';
    els.cLocation.focus();
  });
});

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
  populateDistrictSelects();
  els.cStartTime.value = getDefaultDateTimeLocal();
  updateSearchMapsShortcut();
  loadMatches();
  const initialMatchId = new URLSearchParams(window.location.search).get('match');
  if (initialMatchId && /^\d+$/.test(initialMatchId)) {
    openMatchDetail(Number(initialMatchId), { updateUrl: false });
  }
})();
