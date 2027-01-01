const API_BASE = 'https://team-up-api.huy20774.workers.dev';
const HOST_TOKENS_KEY = 'teamup_host_tokens';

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

const state = {
  matches: [],
  currentDetail: null,
  lastDraftText: '',
  createdInfo: null,
  areaTimer: null,
  toastTimer: null,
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
  cMaxPlayers: document.getElementById('cMaxPlayers'),
  cFee: document.getElementById('cFee'),
  cNote: document.getElementById('cNote'),
  detailModal: document.getElementById('detailModal'),
  detailModalTitle: document.getElementById('detailModalTitle'),
  detailContent: document.getElementById('detailContent'),
  btnCloseDetail: document.getElementById('btnCloseDetail'),
  hostSuccessModal: document.getElementById('hostSuccessModal'),
  btnCloseHostSuccess: document.getElementById('btnCloseHostSuccess'),
  hostTokenDisplay: document.getElementById('hostTokenDisplay'),
  btnCopyCreatedToken: document.getElementById('btnCopyCreatedToken'),
  btnCopyCreatedLink: document.getElementById('btnCopyCreatedLink'),
  btnOpenCreatedMatch: document.getElementById('btnOpenCreatedMatch'),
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

function formatWait(seconds) {
  const s = Math.max(1, Number(seconds) || 0);
  if (s >= 60) {
    const mins = Math.ceil(s / 60);
    return `${mins} phút`;
  }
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

function getMatchShareUrl(matchId) {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('match', String(matchId));
  return url.toString();
}

function buildShareMessage(match) {
  return [
    `[TeamUP] ${match.title}`,
    `Môn: ${sportLabel(match.sport)} | Trình độ: ${skillLabel(match.skill_level)}`,
    `Thời gian: ${formatDateTime(match.start_time)}`,
    `Địa điểm: ${match.location} (${match.area})`,
    `Phí: ${formatMoney(match.fee)} | Còn ${match.slots_left}/${match.max_players} chỗ`,
    `Vào kèo & liên hệ: ${getMatchShareUrl(match.id)}`,
  ].join('\n');
}

function getHostTokens() {
  try {
    const raw = localStorage.getItem(HOST_TOKENS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function getHostToken(matchId) {
  const tokens = getHostTokens();
  return tokens[String(matchId)] || '';
}

function saveHostToken(matchId, token) {
  try {
    const tokens = getHostTokens();
    if (token) {
      tokens[String(matchId)] = token;
    } else {
      delete tokens[String(matchId)];
    }
    localStorage.setItem(HOST_TOKENS_KEY, JSON.stringify(tokens));
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove('hidden');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    els.toast.classList.add('hidden');
  }, 3000);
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

function updateBodyScroll() {
  const anyOpen = [els.createModal, els.detailModal, els.hostSuccessModal].some(
    (m) => !m.classList.contains('hidden')
  );
  document.body.classList.toggle('modal-open', anyOpen);
}

function openModal(modal) {
  modal.classList.remove('hidden');
  updateBodyScroll();
}

function closeModal(modal) {
  modal.classList.add('hidden');
  updateBodyScroll();
  if (modal === els.detailModal) {
    state.currentDetail = null;
    state.lastDraftText = '';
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
  const res = await fetch(`${API_BASE}${path}`, {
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

function parseContact(raw) {
  const trimmed = String(raw || '').trim();
  if (/^[+\d\s().-]+$/.test(trimmed)) {
    let digits = trimmed.replace(/\D/g, '');
    if (digits.startsWith('84') && digits.length === 11) {
      digits = `0${digits.slice(2)}`;
    }
    if (/^0\d{8,10}$/.test(digits)) {
      return {
        type: 'phone',
        display: digits,
        zalo: `https://zalo.me/${digits}`,
        tel: `tel:${digits}`,
        sms: `sms:${digits}`,
      };
    }
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return { type: 'url', display: trimmed, url: parsed.href };
    }
  } catch {
    // Không phải URL
  }
  return { type: 'text', display: trimmed };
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
  els.matchStats.textContent = `Hiển thị ${list.length} kèo`;

  if (list.length === 0) {
    els.matchList.innerHTML = `
      <div class="empty-state">
        Chưa tìm thấy kèo phù hợp với bộ lọc hiện tại.<br/>
        Hãy thử nới bộ lọc hoặc bấm <strong>+ Tạo kèo</strong> để rủ đồng đội mới.
      </div>
    `;
    return;
  }

  els.matchList.innerHTML = list
    .map((m) => {
      const pct = m.max_players > 0 ? Math.min(100, Math.round((m.player_count / m.max_players) * 100)) : 0;
      const isHost = Boolean(getHostToken(m.id));
      return `
        <article class="match-card">
          <div class="card-top">
            <div>
              <span class="badge badge-sport">${escapeHtml(sportLabel(m.sport))}</span>
              <span class="badge badge-skill">${escapeHtml(skillLabel(m.skill_level))}</span>
            </div>
            <span class="badge badge-${escapeHtml(m.status)}">${escapeHtml(statusLabel(m.status))}</span>
          </div>

          <h3 class="card-title">${escapeHtml(m.title)} ${isHost ? '<span class="badge badge-sport">Chủ kèo</span>' : ''}</h3>

          <div class="card-meta">
            <div><strong>Giờ:</strong> ${escapeHtml(formatDateTime(m.start_time))}</div>
            <div><strong>Khu vực:</strong> ${escapeHtml(m.area)}</div>
            <div><strong>Địa điểm:</strong> ${escapeHtml(m.location)}</div>
            <div><strong>Phí:</strong> ${escapeHtml(formatMoney(m.fee))}</div>
          </div>

          <div class="slot-bar-wrap">
            <div class="slot-bar"><div class="slot-fill" style="width:${pct}%"></div></div>
            <span class="slot-label">${m.player_count}/${m.max_players} (còn ${m.slots_left})</span>
          </div>

          <div class="card-actions">
            <button type="button" class="btn btn-primary btn-sm" data-action="view" data-id="${m.id}">
              ${m.status === 'open' && m.slots_left > 0 ? 'Xem & Tham gia' : 'Xem chi tiết'}
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="copy-link" data-id="${m.id}">
              Copy link
            </button>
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
  if (els.filterArea.value.trim()) params.set('area', els.filterArea.value.trim());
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

function renderParticipantItem(p, hasHostToken) {
  const info = parseContact(p.contact);
  let contactButtons = '';
  if (info.type === 'phone') {
    contactButtons = `
      <a class="btn btn-zalo btn-sm" href="${escapeHtml(info.zalo)}" target="_blank" rel="noopener noreferrer">Zalo</a>
      <a class="btn btn-call btn-sm" href="${escapeHtml(info.tel)}">Gọi</a>
      <a class="btn btn-sms btn-sm" href="${escapeHtml(info.sms)}">SMS</a>
    `;
  } else if (info.type === 'url') {
    contactButtons = `
      <a class="btn btn-zalo btn-sm" href="${escapeHtml(info.url)}" target="_blank" rel="noopener noreferrer">Mở Zalo</a>
    `;
  } else {
    contactButtons = `
      <button type="button" class="btn btn-sms btn-sm" data-action="copy-contact" data-contact="${escapeHtml(info.display)}">Copy liên hệ</button>
    `;
  }

  const removeBtn = hasHostToken
    ? `<button type="button" class="btn btn-danger btn-sm" data-action="delete-participant" data-pid="${p.id}">Xóa</button>`
    : '';

  return `
    <div class="participant-item">
      <div class="participant-main">
        <div class="participant-name">
          <span>${escapeHtml(p.name)}</span>
          <span class="badge badge-skill">${escapeHtml(skillLabel(p.skill_level))}</span>
        </div>
        ${p.note ? `<div class="participant-note">${escapeHtml(p.note)}</div>` : ''}
      </div>
      <div class="participant-actions">
        ${contactButtons}
        ${removeBtn}
      </div>
    </div>
  `;
}

function renderDetailModal(detail) {
  const { match, participants } = detail;
  const hostToken = getHostToken(match.id);
  const hasHostToken = Boolean(hostToken);
  const canJoin = match.status === 'open' && match.slots_left > 0;

  els.detailModalTitle.textContent = match.title;

  const participantHtml = participants.length
    ? participants.map((p) => renderParticipantItem(p, hasHostToken)).join('')
    : '<p class="stats-text">Chưa có ai tham gia. Hãy là người đầu tiên!</p>';

  const draftOptions =
    match.sport === 'badminton'
      ? `
        <option value="pairs">Cặp đôi (2 người / cặp)</option>
        <option value="2">2 đội</option>
        <option value="3">3 đội</option>
        <option value="4">4 đội</option>
      `
      : `
        <option value="2">2 đội</option>
        <option value="3">3 đội</option>
        <option value="4">4 đội</option>
      `;

  const hostSectionHtml = hasHostToken
    ? `
      <div class="detail-section host-panel">
        <h3>Quản lý chủ kèo</h3>
        <div class="team-controls">
          <select id="hostStatusSelect">
            <option value="open" ${match.status === 'open' ? 'selected' : ''}>Đang mở</option>
            <option value="full" ${match.status === 'full' ? 'selected' : ''}>Đã đủ</option>
            <option value="done" ${match.status === 'done' ? 'selected' : ''}>Đã hoàn thành</option>
            <option value="cancelled" ${match.status === 'cancelled' ? 'selected' : ''}>Đã hủy</option>
          </select>
          <button type="button" class="btn btn-secondary btn-sm" data-action="update-status">Cập nhật trạng thái</button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="copy-host-token">Copy mã chủ kèo</button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="forget-host-token">Bỏ lưu mã</button>
          <button type="button" class="btn btn-danger btn-sm" data-action="delete-match">Xóa kèo</button>
        </div>
        <div id="hostError" class="form-error hidden"></div>
      </div>
    `
    : `
      <div class="detail-section">
        <details class="host-details">
          <summary>Tôi là chủ kèo (nhập mã quản lý)</summary>
          <div class="team-controls" style="margin-top: 8px;">
            <input type="text" id="manualHostToken" placeholder="Dán host_token..." style="flex:1; padding:7px 10px; border:1px solid var(--border); border-radius:8px;" />
            <button type="button" class="btn btn-secondary btn-sm" data-action="apply-host-token">Mở quyền chủ kèo</button>
          </div>
        </details>
      </div>
    `;

  const joinFormHtml = canJoin
    ? `
      <div class="detail-section">
        <h3>Tham gia kèo này</h3>
        <form id="joinForm" class="form-stack" novalidate>
          <div class="form-row-2">
            <label class="field">
              <span>Tên / Nickname *</span>
              <input type="text" id="jName" required maxlength="80" placeholder="VD: Minh Huy" />
            </label>
            <label class="field">
              <span>SĐT / Link Zalo *</span>
              <input type="text" id="jContact" required maxlength="120" placeholder="VD: 0912345678" />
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
              <span>Ghi chú (không bắt buộc)</span>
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
        <div class="banner">Kèo hiện tại đang ở trạng thái <strong>${escapeHtml(statusLabel(match.status))}</strong> (${match.player_count}/${match.max_players} người) nên không nhận thêm slot.</div>
      </div>
    `;

  const draftSectionHtml =
    participants.length >= 2
      ? `
        <div class="detail-section">
          <h3>Chia đội cân trình nhanh</h3>
          <div class="team-controls">
            <select id="draftMode">${draftOptions}</select>
            <button type="button" class="btn btn-secondary btn-sm" data-action="run-draft">Chia đội ngẫu nhiên</button>
            <button type="button" class="btn btn-ghost btn-sm hidden" id="btnCopyDraft" data-action="copy-draft">Copy đội hình</button>
          </div>
          <div id="draftResult" class="teams-grid"></div>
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
      <div><strong>Địa điểm:</strong> ${escapeHtml(match.location)}</div>
      <div><strong>Phí:</strong> ${escapeHtml(formatMoney(match.fee))}</div>
      <div><strong>Slot:</strong> ${match.player_count}/${match.max_players} (còn ${match.slots_left})</div>
    </div>

    ${match.note ? `<div class="detail-note"><strong>Ghi chú:</strong> ${escapeHtml(match.note)}</div>` : ''}

    <div class="btn-row">
      <button type="button" class="btn btn-secondary btn-sm" data-action="detail-copy-link">Copy link kèo</button>
      <button type="button" class="btn btn-ghost btn-sm" data-action="detail-copy-invite">Copy tin rủ kèo (Zalo/Messenger)</button>
    </div>

    ${joinFormHtml}

    <div class="detail-section">
      <h3>Danh sách người tham gia (${participants.length})</h3>
      <div class="participant-list">${participantHtml}</div>
    </div>

    ${draftSectionHtml}
    ${hostSectionHtml}
  `;

  const joinForm = document.getElementById('joinForm');
  if (joinForm) {
    joinForm.addEventListener('submit', (e) => handleJoinSubmit(e, match.id));
  }
}

async function openMatchDetail(matchId, { updateUrl = true } = {}) {
  els.detailModalTitle.textContent = 'Đang tải kèo...';
  els.detailContent.innerHTML = '<p class="stats-text">Đang tải chi tiết kèo...</p>';
  openModal(els.detailModal);

  if (updateUrl) {
    const url = new URL(window.location.href);
    url.searchParams.set('match', String(matchId));
    window.history.replaceState({}, '', url.pathname + url.search + url.hash);
  }

  try {
    const data = await apiRequest(`/matches/${matchId}`);
    state.currentDetail = data;
    state.lastDraftText = '';
    renderDetailModal(data);
  } catch (err) {
    els.detailModalTitle.textContent = 'Không thể mở kèo';
    els.detailContent.innerHTML = `<div class="form-error">${escapeHtml(err.message)}</div>`;
  }
}

function runSnakeDraft() {
  if (!state.currentDetail) return;
  const { match, participants } = state.currentDetail;
  const mode = document.getElementById('draftMode').value;
  const isPairs = mode === 'pairs';
  const groupCount = isPairs
    ? Math.max(1, Math.ceil(participants.length / 2))
    : Math.min(Number(mode) || 2, participants.length);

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
  const resultEl = document.getElementById('draftResult');
  resultEl.innerHTML = teams
    .map((members, i) => {
      const score = members.reduce((sum, m) => sum + m.weight, 0);
      const items = members
        .map((m) => `<li>${escapeHtml(m.name)} (${escapeHtml(skillLabel(m.skill_level))})</li>`)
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
      const names = members.map((m) => `${m.name} (${skillLabel(m.skill_level)})`).join(', ');
      return `${labelPrefix} ${i + 1}: ${names}`;
    }),
  ].join('\n');

  document.getElementById('btnCopyDraft').classList.remove('hidden');
}

async function handleCreateSubmit(event) {
  event.preventDefault();
  els.createError.classList.add('hidden');

  const payload = {
    sport: els.cSport.value,
    skill_level: els.cSkill.value,
    title: els.cTitle.value.trim(),
    area: els.cArea.value.trim(),
    location: els.cLocation.value.trim(),
    start_time: toIsoWithVnOffset(els.cStartTime.value),
    max_players: Number(els.cMaxPlayers.value),
    fee: els.cFee.value === '' ? 0 : Number(els.cFee.value),
    note: els.cNote.value.trim(),
  };

  if (!payload.title || !payload.area || !payload.location || !payload.start_time) {
    els.createError.textContent = 'Vui lòng điền đầy đủ các trường có dấu *.';
    els.createError.classList.remove('hidden');
    return;
  }
  if (!Number.isInteger(payload.max_players) || payload.max_players < 1 || payload.max_players > 100) {
    els.createError.textContent = 'Số người tối đa phải là số nguyên từ 1 đến 100.';
    els.createError.classList.remove('hidden');
    return;
  }
  if (!Number.isInteger(payload.fee) || payload.fee < 0 || payload.fee > 10000000) {
    els.createError.textContent = 'Phí tham gia phải là số nguyên >= 0.';
    els.createError.classList.remove('hidden');
    return;
  }

  els.btnSubmitCreate.disabled = true;
  els.btnSubmitCreate.textContent = 'Đang đăng...';
  try {
    const res = await apiRequest('/matches', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    saveHostToken(res.id, res.host_token);
    state.createdInfo = { id: res.id, hostToken: res.host_token };

    els.createForm.reset();
    els.cStartTime.value = getDefaultDateTimeLocal();
    closeModal(els.createModal);

    els.hostTokenDisplay.textContent = res.host_token;
    openModal(els.hostSuccessModal);
    await loadMatches({ silent: true });
  } catch (err) {
    els.createError.textContent = err.message;
    els.createError.classList.remove('hidden');
  } finally {
    els.btnSubmitCreate.disabled = false;
    els.btnSubmitCreate.textContent = 'Đăng kèo';
  }
}

async function handleJoinSubmit(event, matchId) {
  event.preventDefault();
  const errEl = document.getElementById('joinError');
  const submitBtn = document.getElementById('btnSubmitJoin');
  errEl.classList.add('hidden');

  const payload = {
    name: document.getElementById('jName').value.trim(),
    contact: document.getElementById('jContact').value.trim(),
    skill_level: document.getElementById('jSkill').value,
    note: document.getElementById('jNote').value.trim(),
  };

  if (!payload.name || payload.contact.length < 6) {
    errEl.textContent = 'Vui lòng nhập tên và SĐT/Zalo hợp lệ (tối thiểu 6 ký tự).';
    errEl.classList.remove('hidden');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Đang gửi...';
  try {
    await apiRequest(`/matches/${matchId}/join`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    showToast('Đã tham gia kèo thành công!');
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

// Event listeners
els.btnOpenCreate.addEventListener('click', () => {
  els.createError.classList.add('hidden');
  if (!els.cStartTime.value) els.cStartTime.value = getDefaultDateTimeLocal();
  openModal(els.createModal);
});
els.btnCloseCreate.addEventListener('click', () => closeModal(els.createModal));
els.btnCancelCreate.addEventListener('click', () => closeModal(els.createModal));
els.btnCloseDetail.addEventListener('click', () => closeModal(els.detailModal));
els.btnCloseHostSuccess.addEventListener('click', () => closeModal(els.hostSuccessModal));

document.querySelectorAll('.modal-backdrop').forEach((bd) => {
  bd.addEventListener('click', () => {
    const target = document.getElementById(bd.dataset.close);
    if (target) closeModal(target);
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  [els.hostSuccessModal, els.detailModal, els.createModal].forEach((m) => {
    if (!m.classList.contains('hidden')) closeModal(m);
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

[els.filterSport, els.filterSkill, els.filterStatus].forEach((el) => {
  el.addEventListener('change', () => loadMatches());
});
[els.filterTime, els.filterOnlyAvailable].forEach((el) => {
  el.addEventListener('change', () => renderMatches());
});
els.filterArea.addEventListener('input', () => {
  clearTimeout(state.areaTimer);
  state.areaTimer = setTimeout(() => loadMatches(), 280);
});

els.matchList.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  if (btn.dataset.action === 'view') {
    openMatchDetail(id);
  } else if (btn.dataset.action === 'copy-link') {
    copyText(getMatchShareUrl(id), 'Đã copy link kèo để gửi Zalo/Messenger!');
  }
});

els.detailContent.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn || !state.currentDetail) return;
  const { match } = state.currentDetail;
  const action = btn.dataset.action;

  if (action === 'detail-copy-link') {
    copyText(getMatchShareUrl(match.id), 'Đã copy link kèo!');
  } else if (action === 'detail-copy-invite') {
    copyText(buildShareMessage(match), 'Đã copy tin nhắn rủ kèo!');
  } else if (action === 'copy-contact') {
    copyText(btn.dataset.contact, 'Đã copy thông tin liên hệ!');
  } else if (action === 'run-draft') {
    runSnakeDraft();
  } else if (action === 'copy-draft' && state.lastDraftText) {
    copyText(state.lastDraftText, 'Đã copy đội hình để dán vào nhóm Zalo!');
  } else if (action === 'copy-host-token') {
    copyText(getHostToken(match.id), 'Đã copy mã chủ kèo!');
  } else if (action === 'forget-host-token') {
    saveHostToken(match.id, '');
    renderDetailModal(state.currentDetail);
    renderMatches();
    showToast('Đã bỏ lưu mã chủ kèo trên trình duyệt này.');
  } else if (action === 'apply-host-token') {
    const token = (document.getElementById('manualHostToken')?.value || '').trim();
    if (!token) {
      showToast('Vui lòng dán mã chủ kèo trước.');
      return;
    }
    saveHostToken(match.id, token);
    renderDetailModal(state.currentDetail);
    renderMatches();
    showToast('Đã kích hoạt giao diện chủ kèo.');
  } else if (action === 'update-status') {
    const status = document.getElementById('hostStatusSelect').value;
    try {
      await apiRequest(`/matches/${match.id}/status`, {
        method: 'PATCH',
        headers: { 'X-Host-Token': getHostToken(match.id) },
        body: JSON.stringify({ status }),
      });
      showToast('Đã cập nhật trạng thái kèo!');
      await openMatchDetail(match.id);
      await loadMatches({ silent: true });
    } catch (err) {
      showHostError(err.message);
    }
  } else if (action === 'delete-participant') {
    const pid = Number(btn.dataset.pid);
    if (!window.confirm('Xóa người tham gia này khỏi kèo?')) return;
    try {
      await apiRequest(`/matches/${match.id}/participants/${pid}`, {
        method: 'DELETE',
        headers: { 'X-Host-Token': getHostToken(match.id) },
      });
      showToast('Đã xóa dòng tham gia.');
      await openMatchDetail(match.id);
      await loadMatches({ silent: true });
    } catch (err) {
      showHostError(err.message);
    }
  } else if (action === 'delete-match') {
    if (!window.confirm('Xóa vĩnh viễn kèo này cùng toàn bộ người tham gia?')) return;
    try {
      await apiRequest(`/matches/${match.id}`, {
        method: 'DELETE',
        headers: { 'X-Host-Token': getHostToken(match.id) },
      });
      saveHostToken(match.id, '');
      closeModal(els.detailModal);
      showToast('Đã xóa kèo.');
      await loadMatches({ silent: true });
    } catch (err) {
      showHostError(err.message);
    }
  }
});

els.btnCopyCreatedToken.addEventListener('click', () => {
  if (state.createdInfo) copyText(state.createdInfo.hostToken, 'Đã copy mã chủ kèo!');
});
els.btnCopyCreatedLink.addEventListener('click', () => {
  if (state.createdInfo) copyText(getMatchShareUrl(state.createdInfo.id), 'Đã copy link kèo!');
});
els.btnOpenCreatedMatch.addEventListener('click', () => {
  if (!state.createdInfo) return;
  const id = state.createdInfo.id;
  closeModal(els.hostSuccessModal);
  openMatchDetail(id);
});

// Khởi động
(function init() {
  els.cStartTime.value = getDefaultDateTimeLocal();
  loadMatches();
  const initialMatchId = new URLSearchParams(window.location.search).get('match');
  if (initialMatchId && /^\d+$/.test(initialMatchId)) {
    openMatchDetail(Number(initialMatchId), { updateUrl: false });
  }
})();