/* =====================================================================
   TEAMUP - Core Application Logic (Step 1: Modular Frontend)
   Data files: ./data/venues.json & ./data/products.json
   Ready for Step 2: Set TEAMUP_CONFIG.API_BASE_URL to your Cloudflare Worker URL
   ===================================================================== */

const TEAMUP_CONFIG = {
  SITE_URL: 'https://huy20774.github.io/TeamUp/',
  API_BASE_URL: 'https://team-up-api.huy20774.workers.dev',
  HOST_TOKENS_KEY: 'teamup_host_tokens',
  MEMBER_TOKENS_KEY: 'teamup_member_tokens',
  VERSION: '2.0-worker',
};

const VN_PHONE_REGEX = /^0(3[2-9]|5[25689]|7[06-9]|8[1-9]|9[0-46-9])\d{7}$/;

const SKILL_LABELS = {
  all: 'Mọi trình độ',
  beginner: 'Mới chơi',
  intermediate: 'Trung bình',
  advanced: 'Khá / Giỏi',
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

// Ánh xạ trình độ cũ (nếu form hồ sơ còn label tiếng Việt) sang mã Worker
const LEGACY_SKILL_TO_CODE = {
  'Mọi trình độ': 'all',
  'Mới chơi / Giao lưu': 'beginner',
  'Trung bình / Phong trào': 'intermediate',
  'Khá / Cạnh tranh': 'advanced',
};

const DEFAULT_DEMO_MATCHES = [
  {
    id: 'demo-1',
    isDemo: true,
    title: 'Giao lưu bóng đá 7v7 tối thứ 6 - Tuyển thêm 3 bạn',
    sport: 'Bóng đá',
    venue: 'Sân thể thao Lam Sơn (320/1 Trần Bình Trọng)',
    district: 'Quận 5',
    time: '2027-01-08T19:00',
    level: 'Trung bình / Phong trào',
    maxPlayers: 14,
    pricePerPerson: 55000,
    hostName: 'Minh Khoa',
    hostId: 'demo-host-1',
    hostPhone: '0909 222 958',
    hostTrust: 98,
    note: 'Đã đặt sẵn sân 2. Có sẵn bóng và áo bib chia đội, đến sớm 10 phút khởi động.',
    status: 'open',
    participants: [
      { id: 'demo-host-1', name: 'Minh Khoa', level: 'Trung bình / Phong trào' },
      { id: 'demo-p-1', name: 'Hoàng Nam', level: 'Trung bình / Phong trào' },
      { id: 'demo-p-2', name: 'Đức Anh', level: 'Khá / Cạnh tranh' },
      { id: 'demo-p-3', name: 'Tuấn Kiệt', level: 'Trung bình / Phong trào' },
    ],
    chat: [
      { author: 'Minh Khoa', text: 'Nhóm mình chơi vui vẻ không va chạm mạnh nhé mọi người!', time: '10:15' },
    ],
    createdAt: '2027-01-01T08:00:00Z',
  },
  {
    id: 'demo-2',
    isDemo: true,
    title: 'Cầu lông đánh đôi buổi sáng cuối tuần (sân thảm)',
    sport: 'Cầu lông',
    venue: 'Cầu lông Thiên Thạch (1436 Phạm Thế Hiển)',
    district: 'Quận 8',
    time: '2027-01-09T07:30',
    level: 'Mới chơi / Giao lưu',
    maxPlayers: 8,
    pricePerPerson: 45000,
    hostName: 'Thanh Thảo',
    hostId: 'demo-host-2',
    hostPhone: '0903 603 289',
    hostTrust: 100,
    note: 'Chia tiền cầu + tiền sân đều theo số người có mặt. Bạn nào chưa có vợt báo trước để mượn.',
    status: 'open',
    participants: [
      { id: 'demo-host-2', name: 'Thanh Thảo', level: 'Mới chơi / Giao lưu' },
      { id: 'demo-p-4', name: 'Lan Hương', level: 'Mới chơi / Giao lưu' },
      { id: 'demo-p-5', name: 'Gia Bảo', level: 'Trung bình / Phong trào' },
    ],
    chat: [
      { author: 'Thanh Thảo', text: 'Có sẵn 2 ống cầu Hải Yến rồi nha.', time: '09:30' },
    ],
    createdAt: '2027-01-01T08:20:00Z',
  },
  {
    id: 'demo-3',
    isDemo: true,
    title: 'Pickleball giao lưu chiều Chủ nhật - View thoáng mát',
    sport: 'Pickleball',
    venue: 'Landmark 81 Pickleball (166/26 Nguyễn Hữu Cảnh)',
    district: 'Bình Thạnh',
    time: '2027-01-10T16:30',
    level: 'Mới chơi / Giao lưu',
    maxPlayers: 6,
    pricePerPerson: 75000,
    hostName: 'Nhật Minh',
    hostId: 'demo-host-3',
    hostPhone: '0866 683 339',
    hostTrust: 96,
    note: 'Ưu tiên các bạn mới tập luật tính điểm cơ bản, có 2 vợt dự phòng.',
    status: 'open',
    participants: [
      { id: 'demo-host-3', name: 'Nhật Minh', level: 'Trung bình / Phong trào' },
      { id: 'demo-p-6', name: 'Phương Linh', level: 'Mới chơi / Giao lưu' },
    ],
    chat: [],
    createdAt: '2027-01-01T08:40:00Z',
  },
  {
    id: 'demo-4',
    isDemo: true,
    title: 'Bóng rổ 3x3 ngoài trời - Cân bằng trình độ',
    sport: 'Bóng rổ',
    venue: 'Rian Sports (185B Nguyễn Oanh)',
    district: 'Gò Vấp',
    time: '2027-01-11T18:00',
    level: 'Khá / Cạnh tranh',
    maxPlayers: 9,
    pricePerPerson: 40000,
    hostName: 'Quốc Khánh',
    hostId: 'demo-host-4',
    hostPhone: '0941 851 185',
    hostTrust: 95,
    note: 'Thuê nửa sân chuẩn, chơi xoay vòng 11 điểm. Mang giày bám sàn tốt.',
    status: 'open',
    participants: [
      { id: 'demo-host-4', name: 'Quốc Khánh', level: 'Khá / Cạnh tranh' },
      { id: 'demo-p-7', name: 'Thành Đạt', level: 'Khá / Cạnh tranh' },
    ],
    chat: [],
    createdAt: '2027-01-01T09:00:00Z',
  },
];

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

/* ==================== APPLICATION STATE (Declared strictly before use) ==================== */
let venues = [];
let products = [];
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
let activeShopSport = 'ALL';
let activeShopSub = 'ALL';
let activeDetailMatchId = null;
let activeReviewMatchId = null;
let activeReviewRating = 5;
let activeTournamentId = null;
let activeProductId = null;
let activeProductColor = '';
let activeProductSize = '';
let activeProductQty = 1;
let pendingOtpCode = null;
let otpVerifiedForPhone = '';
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
    // Bỏ qua nếu bộ nhớ trình duyệt đầy
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatVND(amount) {
  const n = Number(amount) || 0;
  return n.toLocaleString('vi-VN') + '₫';
}

function formatDateTime(iso) {
  if (!iso) return 'Chưa rõ giờ';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getSportMeta(sportKey) {
  const key = String(sportKey || '').trim();
  return (
    SPORTS_META.find((s) => s.code === key || s.name === key) ||
    (key === 'Tennis' ? SPORTS_META.find((s) => s.code === 'tennis') : null) ||
    SPORTS_META[0]
  );
}

function sportLabel(key) {
  return getSportMeta(key)?.name || String(key || '');
}

function skillLabel(key) {
  return SKILL_LABELS[key] || key || 'Mọi trình độ';
}

function toSkillCode(value) {
  if (SKILL_LABELS[value]) return value;
  return LEGACY_SKILL_TO_CODE[value] || 'intermediate';
}

function normalizeVnPhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('84') && digits.length === 11) digits = '0' + digits.slice(2);
  return digits;
}

function toIsoWithVnOffset(localValue) {
  if (!localValue) return '';
  const base = localValue.length === 16 ? `${localValue}:00` : localValue;
  return `${base}+07:00`;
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
  toastTimer = setTimeout(() => box.classList.add('hidden'), 3200);
}

/* ==================== INITIALIZATION ==================== */
function hydrateLocalState() {
  accounts = safeReadJson(STORAGE_KEYS.ACCOUNTS, []);
  session = safeReadJson(STORAGE_KEYS.SESSION, null);
  matchReviews = safeReadJson(STORAGE_KEYS.REVIEWS, {});
  matchReports = safeReadJson(STORAGE_KEYS.REPORTS, {});
  tournamentRegs = safeReadJson(STORAGE_KEYS.TOURNAMENT_REGS, []);
  cart = safeReadJson(STORAGE_KEYS.CART, []);
  orders = safeReadJson(STORAGE_KEYS.ORDERS, []);

  const savedMatches = safeReadJson(STORAGE_KEYS.MATCHES, null);
  if (Array.isArray(savedMatches) && savedMatches.length > 0) {
    matches = savedMatches;
  } else {
    matches = JSON.parse(JSON.stringify(DEFAULT_DEMO_MATCHES));
    safeWriteJson(STORAGE_KEYS.MATCHES, matches);
  }
}

async function loadStaticData() {
  try {
    const [venuesRes, productsRes] = await Promise.all([
      fetch('./data/venues.json', { cache: 'no-store' }),
      fetch('./data/products.json', { cache: 'no-store' }),
    ]);
    if (!venuesRes.ok || !productsRes.ok) {
      throw new Error('HTTP ' + venuesRes.status + '/' + productsRes.status);
    }
    venues = await venuesRes.json();
    products = await productsRes.json();
  } catch (err) {
    console.error('Lỗi tải JSON dữ liệu:', err);
    const banner = document.getElementById('dataLoadBanner');
    if (banner) banner.classList.remove('hidden');
  }
}

function populateSelectOptions() {
  const dashSport = document.getElementById('dashSportFilter');
  const venueSport = document.getElementById('venueSportFilter');
  const venueArea = document.getElementById('venueAreaFilter');
  const hostSport = document.getElementById('hostSport');
  const venueDatalist = document.getElementById('venueDatalist');

  const sportOptions = SPORTS_META.map(
    (s) => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)}</option>`
  ).join('');

  if (dashSport) dashSport.innerHTML = `<option value="ALL">Tất cả môn thể thao</option>${sportOptions}`;
  if (venueSport) venueSport.innerHTML = `<option value="ALL">Tất cả bộ môn</option>${sportOptions}`;
  if (hostSport) hostSport.innerHTML = sportOptions;

  const uniqueAreas = [...new Set(venues.map((v) => v.area || v.district).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'vi')
  );
  if (venueArea) {
    venueArea.innerHTML = `<option value="ALL">Tất cả khu vực</option>` +
      uniqueAreas.map((a) => `<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`).join('');
  }

  if (venueDatalist) {
    venueDatalist.innerHTML = venues
      .map((v) => `<option value="${escapeHtml(v.name)} (${escapeHtml(v.district)})"></option>`)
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

async function initApp() {
  applySavedDarkMode();
  hydrateLocalState();
  await loadStaticData();
  populateSelectOptions();
  updateBackendStatusBadge();
  renderHeaderAuth();
  updateCartBadges();
  renderHome();
  renderDashboard();
  renderVenues();
  renderTournaments();
  renderShopControls();
  renderShop();
  renderProfile();

  // Tự động mở chi tiết buổi chơi nếu URL có ?match=<id> (khi share link Zalo/Messenger)
  const params = new URLSearchParams(window.location.search);
  const sharedMatchId = params.get('match');
  if (sharedMatchId && matches.some((m) => m.id === sharedMatchId)) {
    switchTab('dashboard');
    openMatchDetailModal(sharedMatchId);
  }
}

function updateBackendStatusBadge() {
  const el = document.getElementById('backendStatusText');
  if (!el) return;
  if (TEAMUP_CONFIG.API_BASE_URL) {
    el.textContent = 'Đã kết nối Cloudflare Worker API';
  } else {
    el.textContent = 'Bản Bước 1 (lưu tạm localStorage — sẵn sàng nối Worker)';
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
  if (tabName === 'venues') renderVenues();
  if (tabName === 'shop') renderShop();
}

function jumpToSportMatches(sportName) {
  switchTab('dashboard');
  const sel = document.getElementById('dashSportFilter');
  if (sel) sel.value = sportName;
  renderDashboard();
}

/* ==================== HEADER AUTH ==================== */
function renderHeaderAuth() {
  const area = document.getElementById('headerAuthArea');
  if (!area) return;

  if (session) {
    const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(session.fullName)}&background=161B64&color=fff&bold=true`;
    area.innerHTML = `
      <button type="button" onclick="switchTab('profile')" class="flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition">
        <img src="${avatarUrl}" alt="${escapeHtml(session.fullName)}" class="w-7 h-7 rounded-full object-cover" />
        <span class="hidden sm:inline text-xs font-bold text-slate-800 dark:text-white max-w-[110px] truncate">${escapeHtml(session.fullName)}</span>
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

/* ==================== AUTH MODAL (NO DUPLICATES, NO RAW CCCD) ==================== */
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

function sendRegisterOtp() {
  const phone = (document.getElementById('regPhone')?.value || '').trim();
  const status = document.getElementById('regOtpStatus');
  if (!/^0\d{9}$/.test(phone)) {
    showToast('Vui lòng nhập SĐT hợp lệ (10 số bắt đầu bằng 0).', 'error');
    return;
  }
  pendingOtpCode = String(Math.floor(100000 + Math.random() * 900000));
  otpVerifiedForPhone = '';
  if (status) {
    status.textContent = `Mã OTP demo của bạn: ${pendingOtpCode} (chỉ dùng kiểm thử tại trình duyệt).`;
    status.className = 'text-[11px] font-bold text-brandNavy dark:text-indigo-300';
  }
  showToast(`Mã OTP thử nghiệm: ${pendingOtpCode}`, 'info');
}

function verifyRegisterOtp() {
  const phone = (document.getElementById('regPhone')?.value || '').trim();
  const entered = (document.getElementById('regOtpInput')?.value || '').trim();
  const status = document.getElementById('regOtpStatus');

  if (!pendingOtpCode) {
    showToast('Hãy bấm "Lấy mã thử" trước.', 'error');
    return;
  }
  if (entered !== pendingOtpCode) {
    if (status) {
      status.textContent = 'Mã OTP chưa đúng. Vui lòng kiểm tra lại.';
      status.className = 'text-[11px] font-bold text-rose-600 dark:text-rose-400';
    }
    showToast('Mã OTP chưa chính xác.', 'error');
    return;
  }
  otpVerifiedForPhone = phone;
  if (status) {
    status.textContent = 'Đã xác minh SĐT (mô phỏng Demo).';
    status.className = 'text-[11px] font-bold text-emerald-600 dark:text-emerald-400';
  }
  showToast('Xác minh OTP thành công!');
}

function handleRegisterAccount(event) {
  event.preventDefault();
  const fullName = (document.getElementById('regFullName')?.value || '').trim();
  const email = (document.getElementById('regEmail')?.value || '').trim().toLowerCase();
  const phone = (document.getElementById('regPhone')?.value || '').trim();
  const sport = document.getElementById('regSport')?.value || 'Bóng đá';
  const level = document.getElementById('regLevel')?.value || 'Trung bình / Phong trào';
  const password = document.getElementById('regPassword')?.value || '';

  if (password.length < 6) {
    showToast('Mật khẩu cần tối thiểu 6 ký tự.', 'error');
    return;
  }
  if (accounts.some((a) => a.email === email || a.phone === phone)) {
    showToast('Email hoặc số điện thoại này đã được đăng ký.', 'error');
    return;
  }

  const newAccount = {
    id: 'u-' + Date.now(),
    fullName,
    email,
    phone,
    passwordDemo: btoa(unescape(encodeURIComponent(password))), // CHỈ dùng cho bản demo localStorage, Bước 2 dùng Worker hash
    sport,
    level,
    phoneVerified: otpVerifiedForPhone === phone,
    trustScore: 100,
    joinedAt: new Date().toISOString(),
  };

  accounts.push(newAccount);
  safeWriteJson(STORAGE_KEYS.ACCOUNTS, accounts);
  session = {
    id: newAccount.id,
    fullName: newAccount.fullName,
    email: newAccount.email,
    phone: newAccount.phone,
    sport: newAccount.sport,
    level: newAccount.level,
    phoneVerified: newAccount.phoneVerified,
    trustScore: newAccount.trustScore,
  };
  safeWriteJson(STORAGE_KEYS.SESSION, session);
  pendingOtpCode = null;
  otpVerifiedForPhone = '';

  closeAuthModal();
  renderHeaderAuth();
  renderProfile();
  showToast(`Chào mừng ${fullName} gia nhập TEAMUP!`);
}

function handleLoginAccount(event) {
  event.preventDefault();
  const identifier = (document.getElementById('loginIdentifier')?.value || '').trim().toLowerCase();
  const password = document.getElementById('loginPassword')?.value || '';
  const encoded = btoa(unescape(encodeURIComponent(password)));

  const matched = accounts.find(
    (a) => (a.email === identifier || a.phone === identifier) && a.passwordDemo === encoded
  );
  if (!matched) {
    showToast('Sai tài khoản hoặc mật khẩu. Hãy thử đăng ký tài khoản mới.', 'error');
    return;
  }

  session = {
    id: matched.id,
    fullName: matched.fullName,
    email: matched.email,
    phone: matched.phone,
    sport: matched.sport,
    level: matched.level,
    phoneVerified: matched.phoneVerified,
    trustScore: matched.trustScore || 100,
  };
  safeWriteJson(STORAGE_KEYS.SESSION, session);
  closeAuthModal();
  renderHeaderAuth();
  renderProfile();
  showToast(`Đăng nhập thành công: ${session.fullName}`);
}

function logoutAccount() {
  session = null;
  localStorage.removeItem(STORAGE_KEYS.SESSION);
  renderHeaderAuth();
  renderProfile();
  showToast('Đã đăng xuất tài khoản.', 'info');
}

/* ==================== TAB 1: HOME ==================== */
function renderHome() {
  const openCount = matches.filter((m) => m.status === 'open').length;
  const elOpen = document.getElementById('heroActiveMatches');
  const elVenue = document.getElementById('heroVenueCount');
  const elProd = document.getElementById('heroProductCount');
  if (elOpen) elOpen.textContent = String(openCount);
  if (elVenue) elVenue.textContent = String(venues.length);
  if (elProd) elProd.textContent = String(products.length);

  const stepsGrid = document.getElementById('sixStepsGrid');
  if (stepsGrid) {
    stepsGrid.innerHTML = SIX_STEPS.map((st) => `
      <button type="button" onclick="switchTab('${st.actionTab}')" class="step-tile text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex gap-4 items-start shadow-sm">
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
      const count = matches.filter((m) => m.sport === sp.name && m.status === 'open').length;
      return `
        <button type="button" onclick="jumpToSportMatches('${escapeHtml(sp.name)}')" class="group rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brandPink/50 p-4 text-left transition shadow-sm hover:-translate-y-1">
          <div class="w-11 h-11 rounded-xl bg-gradient-to-br ${sp.color} text-white flex items-center justify-center shadow mb-3 group-hover:scale-105 transition">
            <i class="fa-solid ${sp.icon} text-lg"></i>
          </div>
          <div class="font-extrabold text-sm text-slate-900 dark:text-white">${escapeHtml(sp.name)}</div>
          <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">${escapeHtml(sp.tag)}</div>
          <div class="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-brandNavy dark:text-rose-300">
            ${count} buổi mở <i class="fa-solid fa-chevron-right text-[9px]"></i>
          </div>
        </button>
      `;
    }).join('');
  }
}

/* ==================== TAB 2: DASHBOARD (LỊCH CHƠI) ==================== */
function renderDashboard() {
  const grid = document.getElementById('dashboardMatchesGrid');
  const countText = document.getElementById('dashCountText');
  if (!grid) return;

  const q = (document.getElementById('dashSearchInput')?.value || '').trim().toLowerCase();
  const sport = document.getElementById('dashSportFilter')?.value || 'ALL';
  const level = document.getElementById('dashLevelFilter')?.value || 'ALL';
  const type = document.getElementById('dashTypeFilter')?.value || 'OPEN';

  const filtered = matches.filter((m) => {
    if (sport !== 'ALL' && m.sport !== sport) return false;
    if (level !== 'ALL' && m.level !== level) return false;
    if (type === 'OPEN' && m.status !== 'open') return false;
    if (type === 'REAL' && (m.isDemo || m.status !== 'open')) return false;
    if (type === 'DEMO' && (!m.isDemo || m.status !== 'open')) return false;
    if (type === 'COMPLETED' && m.status !== 'completed') return false;
    if (q) {
      const hay = `${m.title} ${m.venue} ${m.district} ${m.sport} ${m.hostName}`.toLowerCase();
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
        <p class="text-xs text-slate-500 dark:text-slate-400">Thử đổi bộ môn hoặc tự tạo lịch chơi mới để mời đồng đội quanh bạn.</p>
        <button type="button" onclick="resetDashboardFilters()" class="px-4 py-2 rounded-xl bg-brandNavy text-white text-xs font-bold">Đặt lại bộ lọc</button>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered.map((m) => {
    const sp = getSportMeta(m.sport);
    const joined = (m.participants || []).length;
    const isFull = joined >= m.maxPlayers;
    const isReportedHidden = (matchReports[m.id] || []).length >= 3;
    const badgeType = m.status === 'completed'
      ? '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">Đã xong</span>'
      : m.isDemo
        ? '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950 text-brandNavy dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800">Phòng mẫu</span>'
        : '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">Buổi chơi thật</span>';

    const pct = Math.min(100, Math.round((joined / m.maxPlayers) * 100));

    return `
      <article class="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4 shadow-sm hover:shadow-lg hover:border-brandNavy/25 dark:hover:border-brandPink/40 transition">
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-extrabold text-white bg-gradient-to-r ${sp.color}">
              <i class="fa-solid ${sp.icon}"></i> ${escapeHtml(m.sport)}
            </span>
            ${badgeType}
          </div>

          ${isReportedHidden ? '<div class="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-[11px] font-bold text-rose-700 dark:text-rose-300"><i class="fa-solid fa-triangle-exclamation mr-1"></i> Tin đang được rà soát (nhận ≥ 3 báo cáo)</div>' : ''}

          <h3 class="font-extrabold text-slate-900 dark:text-white leading-snug line-clamp-2">${escapeHtml(m.title)}</h3>

          <div class="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
            <div class="flex items-start gap-2">
              <i class="fa-solid fa-location-dot text-brandPink mt-0.5 w-3.5 text-center"></i>
              <span class="line-clamp-2">${escapeHtml(m.venue)}</span>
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

          <!-- Slot Progress -->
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
            <button type="button" onclick="shareMatchLink('${escapeHtml(m.id)}')" class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-200 flex items-center justify-center" title="Copy link mời bạn bè (Zalo/Messenger)">
              <i class="fa-solid fa-share-nodes text-xs"></i>
            </button>
            <button type="button" onclick="openMatchDetailModal('${escapeHtml(m.id)}')" class="px-4 py-2 rounded-xl bg-brandNavy hover:bg-brandNavyDark text-white text-xs font-extrabold transition">
              Xem &amp; Tham gia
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

/* ==================== CREATE HOST / SESSION ==================== */
function openCreateHostModal(prefillVenue = '', prefillSport = '', prefillDistrict = '') {
  if (!session) {
    showToast('Vui lòng đăng nhập hoặc tạo tài khoản trước khi đăng buổi chơi.', 'info');
    openAuthModal('login');
    return;
  }
  const modal = document.getElementById('createHostModal');
  if (!modal) return;

  const phoneInput = document.getElementById('hostPhone');
  const venueInput = document.getElementById('hostVenue');
  const sportInput = document.getElementById('hostSport');
  const distInput = document.getElementById('hostDistrict');
  const timeInput = document.getElementById('hostTime');

  if (phoneInput && !phoneInput.value) phoneInput.value = session.phone || '';
  if (venueInput && prefillVenue) venueInput.value = prefillVenue;
  if (sportInput && prefillSport) sportInput.value = prefillSport;
  if (distInput && prefillDistrict) distInput.value = prefillDistrict;
  if (timeInput && !timeInput.value) {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    tomorrow.setHours(19, 0, 0, 0);
    const pad = (n) => String(n).padStart(2, '0');
    timeInput.value = `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(tomorrow.getDate())}T19:00`;
  }

  modal.classList.remove('hidden');
}

function closeCreateHostModal() {
  const modal = document.getElementById('createHostModal');
  if (modal) modal.classList.add('hidden');
}

function handleCreateHost(event) {
  event.preventDefault();
  if (!session) {
    openAuthModal('login');
    return;
  }

  const newMatch = {
    id: 'm-' + Date.now(),
    isDemo: false,
    title: (document.getElementById('hostTitle')?.value || '').trim(),
    sport: document.getElementById('hostSport')?.value || 'Bóng đá',
    level: document.getElementById('hostLevel')?.value || 'Trung bình / Phong trào',
    venue: (document.getElementById('hostVenue')?.value || '').trim(),
    district: (document.getElementById('hostDistrict')?.value || '').trim() || 'TP.HCM',
    time: document.getElementById('hostTime')?.value || '',
    maxPlayers: Math.max(2, Number(document.getElementById('hostMaxPlayers')?.value) || 10),
    pricePerPerson: Math.max(0, Number(document.getElementById('hostPrice')?.value) || 0),
    hostName: session.fullName,
    hostId: session.id,
    hostPhone: (document.getElementById('hostPhone')?.value || '').trim(),
    hostTrust: session.trustScore || 100,
    note: (document.getElementById('hostNote')?.value || '').trim(),
    status: 'open',
    participants: [{ id: session.id, name: session.fullName, level: session.level }],
    chat: [],
    createdAt: new Date().toISOString(),
  };

  matches.unshift(newMatch);
  safeWriteJson(STORAGE_KEYS.MATCHES, matches);
  document.getElementById('createHostForm')?.reset();
  closeCreateHostModal();
  renderHome();
  renderDashboard();
  switchTab('dashboard');
  showToast('Đã đăng buổi chơi mới thành công!');
}

/* ==================== MATCH DETAIL, JOIN, CHAT, SHARE, REPORT ==================== */
function openMatchDetailModal(matchId) {
  const m = matches.find((item) => item.id === matchId);
  if (!m) return;
  activeDetailMatchId = matchId;
  renderMatchDetailContent();
  document.getElementById('matchDetailModal')?.classList.remove('hidden');
}

function closeMatchDetailModal() {
  document.getElementById('matchDetailModal')?.classList.add('hidden');
  activeDetailMatchId = null;
}

function renderMatchDetailContent() {
  const container = document.getElementById('matchDetailContent');
  const m = matches.find((item) => item.id === activeDetailMatchId);
  if (!container || !m) return;

  const sp = getSportMeta(m.sport);
  const participants = m.participants || [];
  const isJoined = session && participants.some((p) => p.id === session.id);
  const isHost = session && m.hostId === session.id;
  const isFull = participants.length >= m.maxPlayers;
  const reportsCount = (matchReports[m.id] || []).length;
  const reviews = matchReviews[m.id] || [];

  container.innerHTML = `
    <div class="bg-gradient-to-r ${sp.color} text-white px-6 py-5 flex items-start justify-between gap-4 shrink-0">
      <div class="space-y-1.5">
        <div class="flex flex-wrap items-center gap-2">
          <span class="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-bold"><i class="fa-solid ${sp.icon} mr-1"></i>${escapeHtml(m.sport)}</span>
          <span class="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-bold">${m.isDemo ? 'Phòng mẫu' : 'Buổi chơi thật'}</span>
          ${m.status === 'completed' ? '<span class="px-2.5 py-0.5 rounded-full bg-slate-900/50 text-[11px] font-bold">Đã hoàn thành</span>' : ''}
        </div>
        <h3 class="text-lg sm:text-xl font-black leading-snug">${escapeHtml(m.title)}</h3>
      </div>
      <button type="button" onclick="closeMatchDetailModal()" class="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0" aria-label="Đóng">
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>

    <div class="p-6 overflow-y-auto space-y-5 flex-1">
      <div class="grid sm:grid-cols-2 gap-3 text-xs sm:text-sm">
        <div class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3.5 space-y-2 border border-slate-200 dark:border-slate-700">
          <div class="flex items-start gap-2"><i class="fa-solid fa-location-dot text-brandPink mt-1"></i><div><div class="font-bold text-slate-900 dark:text-white">${escapeHtml(m.venue)}</div><div class="text-xs text-slate-500">${escapeHtml(m.district || 'TP.HCM')}</div></div></div>
          <div class="flex items-center gap-2"><i class="fa-regular fa-clock text-brandNavy dark:text-indigo-300"></i><span class="font-semibold">${escapeHtml(formatDateTime(m.time))}</span></div>
          <div class="flex items-center gap-2"><i class="fa-solid fa-signal text-amber-500"></i><span>${escapeHtml(m.level)}</span></div>
        </div>
        <div class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3.5 space-y-2 border border-slate-200 dark:border-slate-700">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs text-slate-500 dark:text-slate-400">Người tổ chức</span>
            <span class="font-bold text-slate-900 dark:text-white">${escapeHtml(m.hostName)}</span>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs text-slate-500 dark:text-slate-400">Điểm uy tín</span>
            <span class="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold"><i class="fa-solid fa-shield-halved mr-1"></i>${m.hostTrust || 100}/100</span>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs text-slate-500 dark:text-slate-400">Liên hệ SĐT</span>
            <a href="tel:${escapeHtml((m.hostPhone || '').replace(/\s+/g, ''))}" class="font-bold text-brandNavy dark:text-rose-300 hover:underline">${escapeHtml(m.hostPhone || 'Đang cập nhật')}</a>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs text-slate-500 dark:text-slate-400">Phí chia sân</span>
            <span class="font-black text-brandPink">${m.pricePerPerson > 0 ? formatVND(m.pricePerPerson) + '/người' : 'Miễn phí'}</span>
          </div>
        </div>
      </div>

      ${m.note ? `<div class="rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 px-4 py-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200"><i class="fa-solid fa-circle-info text-brandNavy dark:text-indigo-300 mr-1.5"></i>${escapeHtml(m.note)}</div>` : ''}

      <!-- Action buttons -->
      <div class="flex flex-wrap items-center gap-2.5">
        ${m.status === 'open' ? (
          isHost
            ? `<button type="button" onclick="completeMatch('${escapeHtml(m.id)}')" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold">Đánh dấu hoàn thành</button>
               <button type="button" onclick="deleteMatch('${escapeHtml(m.id)}')" class="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-bold border border-rose-200 dark:border-rose-800">Xóa buổi chơi</button>`
            : isJoined
              ? `<button type="button" onclick="leaveMatch('${escapeHtml(m.id)}')" class="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-extrabold">Rút suất chơi</button>`
              : `<button type="button" ${isFull ? 'disabled' : ''} onclick="joinMatch('${escapeHtml(m.id)}')" class="px-5 py-2.5 rounded-xl ${isFull ? 'bg-slate-300 text-slate-500 cursor-not-allowed' : 'bg-brandPink hover:bg-brandPinkSoft text-white shadow'} text-xs sm:text-sm font-extrabold">${isFull ? 'Đã đủ người' : 'Đăng ký tham gia'}</button>`
        ) : `<button type="button" onclick="openReviewModal('${escapeHtml(m.id)}')" class="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-extrabold"><i class="fa-solid fa-star mr-1"></i>Đánh giá buổi chơi</button>`}

        <button type="button" onclick="shareMatchLink('${escapeHtml(m.id)}')" class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-bold">
          <i class="fa-solid fa-share-nodes mr-1"></i> Copy link mời
        </button>

        <button type="button" onclick="reportMatch('${escapeHtml(m.id)}')" class="ml-auto px-3 py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition">
          <i class="fa-regular fa-flag mr-1"></i> Báo cáo${reportsCount > 0 ? ` (${reportsCount})` : ''}
        </button>
      </div>

      <!-- Participants -->
      <div class="space-y-2">
        <div class="text-xs font-bold uppercase tracking-wider text-slate-400">Danh sách đã đăng ký (${participants.length}/${m.maxPlayers})</div>
        <div class="flex flex-wrap gap-2">
          ${participants.map((p) => `
            <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100">
              <i class="fa-solid fa-user-check text-emerald-500 text-[10px]"></i>
              ${escapeHtml(p.name)}${p.id === m.hostId ? ' <span class="text-[10px] text-brandPink font-extrabold">(Host)</span>' : ''}
            </span>
          `).join('')}
        </div>
      </div>

      <!-- Chat box -->
      <div class="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div class="text-xs font-bold uppercase tracking-wider text-slate-400">Trao đổi trong phòng</div>
        <div class="max-h-40 overflow-y-auto space-y-2 pr-1">
          ${(m.chat && m.chat.length > 0)
            ? m.chat.map((c) => `
              <div class="rounded-2xl bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-bold text-brandNavy dark:text-indigo-300">${escapeHtml(c.author)}</span>
                  <span class="text-[10px] text-slate-400">${escapeHtml(c.time)}</span>
                </div>
                <div class="text-slate-700 dark:text-slate-200 mt-0.5">${escapeHtml(c.text)}</div>
              </div>
            `).join('')
            : '<div class="text-xs text-slate-400 italic">Chưa có tin nhắn. Hãy nhắn để trao đổi thêm giờ tập hoặc dụng cụ!</div>'
          }
        </div>
        <form onsubmit="sendMatchChat(event, '${escapeHtml(m.id)}')" class="flex gap-2">
          <input id="matchChatInput" type="text" required placeholder="Nhập tin nhắn..." class="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brandNavy/30" />
          <button type="submit" class="px-4 py-2 rounded-xl bg-brandNavy text-white text-xs font-extrabold">Gửi</button>
        </form>
      </div>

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

function joinMatch(matchId) {
  if (!session) {
    showToast('Vui lòng đăng nhập để đăng ký suất chơi.', 'info');
    openAuthModal('login');
    return;
  }
  const m = matches.find((item) => item.id === matchId);
  if (!m) return;
  if ((m.participants || []).some((p) => p.id === session.id)) return;
  if ((m.participants || []).length >= m.maxPlayers) {
    showToast('Buổi chơi này đã đủ số lượng người.', 'error');
    return;
  }

  m.participants.push({ id: session.id, name: session.fullName, level: session.level });
  safeWriteJson(STORAGE_KEYS.MATCHES, matches);
  renderMatchDetailContent();
  renderDashboard();
  showToast('Đăng ký suất chơi thành công! Hãy đến đúng giờ nhé.');

  // Gợi ý nhẹ dụng cụ cùng môn (tối đa 1 lần / 24h)
  maybeShowPostJoinDeal(m.sport);
}

function leaveMatch(matchId) {
  if (!session) return;
  const m = matches.find((item) => item.id === matchId);
  if (!m) return;
  m.participants = (m.participants || []).filter((p) => p.id !== session.id);
  safeWriteJson(STORAGE_KEYS.MATCHES, matches);
  renderMatchDetailContent();
  renderDashboard();
  showToast('Đã rút suất chơi khỏi buổi này.', 'info');
}

function completeMatch(matchId) {
  const m = matches.find((item) => item.id === matchId);
  if (!m) return;
  m.status = 'completed';
  safeWriteJson(STORAGE_KEYS.MATCHES, matches);
  renderMatchDetailContent();
  renderHome();
  renderDashboard();
  showToast('Đã chuyển sang trạng thái Hoàn thành.');
}

function deleteMatch(matchId) {
  if (!confirm('Bạn chắc chắn muốn xóa buổi chơi này?')) return;
  matches = matches.filter((item) => item.id !== matchId);
  safeWriteJson(STORAGE_KEYS.MATCHES, matches);
  closeMatchDetailModal();
  renderHome();
  renderDashboard();
  showToast('Đã xóa buổi chơi.', 'info');
}

function sendMatchChat(event, matchId) {
  event.preventDefault();
  if (!session) {
    showToast('Đăng nhập để trò chuyện trong phòng.', 'info');
    openAuthModal('login');
    return;
  }
  const input = document.getElementById('matchChatInput');
  const text = (input?.value || '').trim();
  if (!text) return;
  const m = matches.find((item) => item.id === matchId);
  if (!m) return;
  if (!Array.isArray(m.chat)) m.chat = [];
  const now = new Date();
  const timeStr = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  m.chat.push({ author: session.fullName, text, time: timeStr });
  safeWriteJson(STORAGE_KEYS.MATCHES, matches);
  renderMatchDetailContent();
}

function shareMatchLink(matchId) {
  const m = matches.find((item) => item.id === matchId);
  if (!m) return;
  const shareUrl = `${TEAMUP_CONFIG.SITE_URL}?match=${encodeURIComponent(m.id)}`;
  const summary = `TEAMUP | ${m.title}\n• Sân: ${m.venue}\n• Giờ: ${formatDateTime(m.time)}\n• Chi phí: ${m.pricePerPerson > 0 ? formatVND(m.pricePerPerson) + '/người' : 'Miễn phí'}\nĐăng ký ngay: ${shareUrl}`;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(summary).then(() => {
      showToast('Đã copy thông tin & link mời để dán vào Zalo/Messenger!');
    }).catch(() => {
      prompt('Copy link buổi chơi:', shareUrl);
    });
  } else {
    prompt('Copy link buổi chơi:', shareUrl);
  }
}

function reportMatch(matchId) {
  const reporter = session ? session.id : 'guest';
  if (!Array.isArray(matchReports[matchId])) matchReports[matchId] = [];
  if (matchReports[matchId].includes(reporter)) {
    showToast('Bạn đã gửi báo cáo cho tin đăng này rồi.', 'info');
    return;
  }
  matchReports[matchId].push(reporter);
  safeWriteJson(STORAGE_KEYS.REPORTS, matchReports);
  renderMatchDetailContent();
  renderDashboard();
  if (matchReports[matchId].length >= 3) {
    showToast('Tin đã nhận ≥ 3 báo cáo và được gắn nhãn chờ rà soát.', 'info');
  } else {
    showToast('Đã ghi nhận báo cáo để kiểm tra (bản demo).', 'info');
  }
}

/* ==================== REVIEWS ==================== */
function openReviewModal(matchId) {
  if (!session) {
    openAuthModal('login');
    return;
  }
  const m = matches.find((item) => item.id === matchId);
  if (!m) return;
  activeReviewMatchId = matchId;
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
  if (!Array.isArray(matchReviews[activeReviewMatchId])) matchReviews[activeReviewMatchId] = [];
  matchReviews[activeReviewMatchId].push({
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
  if (activeDetailMatchId === activeReviewMatchId) renderMatchDetailContent();
  showToast('Cảm ơn bạn đã gửi đánh giá!');
}

/* ==================== TAB 3: VENUES & RADAR MAP ==================== */
function toggleVenueRadar() {
  showVenueRadar = !showVenueRadar;
  const sec = document.getElementById('venueRadarSection');
  const txt = document.getElementById('toggleRadarBtnText');
  if (sec) sec.classList.toggle('hidden', !showVenueRadar);
  if (txt) txt.textContent = showVenueRadar ? 'Ẩn bản đồ radar' : 'Hiện bản đồ radar';
}

function renderRadarMapMarkup(list) {
  const mapEl = document.getElementById('venueRadarMap');
  const summaryEl = document.getElementById('radarSelectedSummary');
  if (!mapEl) return;

  if (!list || list.length === 0) {
    mapEl.innerHTML = `<div class="h-full flex items-center justify-center text-xs font-semibold text-slate-400">Không có sân nào khớp bộ lọc để hiển thị trên radar.</div>`;
    if (summaryEl) summaryEl.textContent = '0 điểm trên radar';
    return;
  }

  const pinsHtml = list.map((v, idx) => {
    const active = selectedVenueId === v.id;
    return `
      <button
        type="button"
        class="radar-pin ${active ? 'is-active' : ''}"
        style="left:${Number(v.x) || 50}%; top:${Number(v.y) || 50}%;"
        title="${escapeHtml(v.name)} (${escapeHtml(v.sport)})"
        onclick="selectRadarVenue(${v.id})"
      >${idx + 1}</button>
    `;
  }).join('');

  mapEl.innerHTML = `<div class="radar-center-dot" title="Vị trí tham chiếu trung tâm"></div>${pinsHtml}`;

  if (summaryEl) {
    const chosen = list.find((v) => v.id === selectedVenueId);
    if (chosen) {
      summaryEl.innerHTML = `<span class="text-brandPink font-extrabold">${escapeHtml(chosen.name)}</span> • ${escapeHtml(chosen.sport)} • ${escapeHtml(chosen.distance)} • ${escapeHtml(chosen.price)}`;
    } else {
      summaryEl.textContent = `Đang hiển thị ${list.length} sân trên bản đồ radar — chạm số để xem nhanh`;
    }
  }
}

function selectRadarVenue(id) {
  selectedVenueId = id;
  renderVenues();
  const card = document.getElementById('venue-card-' + id);
  if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function renderVenues() {
  const grid = document.getElementById('venuesGrid');
  const countText = document.getElementById('venuesCountText');
  if (!grid) return;

  const q = (document.getElementById('venueSearchInput')?.value || '').trim().toLowerCase();
  const sport = document.getElementById('venueSportFilter')?.value || 'ALL';
  const area = document.getElementById('venueAreaFilter')?.value || 'ALL';
  const sort = document.getElementById('venueSortSelect')?.value || 'distance';

  const list = venues.filter((v) => {
    if (sport !== 'ALL' && v.sport !== sport) return false;
    if (area !== 'ALL' && (v.area || v.district) !== area) return false;
    if (q) {
      const hay = `${v.name} ${v.district} ${v.area || ''} ${v.sport} ${v.perks}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (sort === 'distance') list.sort((a, b) => (a.distanceKm || 99) - (b.distanceKm || 99));
  if (sort === 'rating') list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'vi'));

  if (countText) countText.textContent = `${list.length} sân`;
  renderRadarMapMarkup(list);

  if (list.length === 0) {
    grid.innerHTML = `<div class="col-span-full rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">Không tìm thấy sân phù hợp bộ lọc.</div>`;
    return;
  }

  grid.innerHTML = list.map((v, idx) => {
    const sp = getSportMeta(v.sport);
    const isHighlighted = selectedVenueId === v.id;
    return `
      <article id="venue-card-${v.id}" class="rounded-3xl bg-white dark:bg-slate-900 border ${isHighlighted ? 'border-brandPink ring-2 ring-brandPink/30' : 'border-slate-200 dark:border-slate-800'} overflow-hidden shadow-sm hover:shadow-lg transition flex flex-col">
        <div class="relative h-40 overflow-hidden bg-slate-200 dark:bg-slate-800">
          <img src="${escapeHtml(v.image)}" alt="${escapeHtml(v.name)}" loading="lazy" class="w-full h-full object-cover" />
          <div class="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent"></div>
          <span class="absolute top-3 left-3 w-7 h-7 rounded-full bg-white text-brandNavy text-xs font-black flex items-center justify-center shadow">${idx + 1}</span>
          <span class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-slate-950/65 backdrop-blur text-white text-[11px] font-bold">
            <i class="fa-solid ${sp.icon} mr-1"></i>${escapeHtml(v.sport)}
          </span>
          <div class="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs font-bold">
            <span><i class="fa-solid fa-star text-amber-400 mr-1"></i>${v.rating}</span>
            <span><i class="fa-solid fa-route mr-1"></i>${escapeHtml(v.distance)}</span>
          </div>
        </div>
        <div class="p-4 flex-1 flex flex-col justify-between gap-3">
          <div class="space-y-1.5">
            <h3 class="font-extrabold text-slate-900 dark:text-white leading-snug">${escapeHtml(v.name)}</h3>
            <p class="text-xs text-slate-500 dark:text-slate-400"><i class="fa-solid fa-location-dot text-brandPink mr-1"></i>${escapeHtml(v.district)}</p>
            <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHtml(v.perks)}</p>
          </div>
          <div class="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="font-black text-brandNavy dark:text-rose-300">${escapeHtml(v.price)}</span>
              <a href="tel:${escapeHtml((v.phone || '').replace(/\s+/g, ''))}" class="font-bold text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"><i class="fa-solid fa-phone mr-1"></i>${escapeHtml(v.phone)}</a>
            </div>
            <button type="button" onclick="openCreateHostFromVenue(${v.id})" class="w-full py-2 rounded-xl bg-slate-100 hover:bg-brandNavy hover:text-white dark:bg-slate-800 dark:hover:bg-brandPink text-xs font-extrabold text-slate-800 dark:text-slate-100 transition">
              Lập lịch chơi tại sân này
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function openCreateHostFromVenue(venueId) {
  const v = venues.find((item) => item.id === venueId);
  if (!v) return;
  openCreateHostModal(`${v.name} (${v.district})`, v.sport, v.area || v.district);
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
            <span class="px-2.5 py-1 rounded-xl text-[11px] font-extrabold text-white bg-gradient-to-r ${sp.color}"><i class="fa-solid ${sp.icon} mr-1"></i>${escapeHtml(tm.sport)}</span>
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
            ? `<span class="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold border border-emerald-200 dark:border-emerald-800"><i class="fa-solid fa-check mr-1"></i>Đã đăng ký</span>`
            : `<button type="button" onclick="openTournamentModal('${escapeHtml(tm.id)}')" class="px-4 py-2.5 rounded-xl bg-brandPink hover:bg-brandPinkSoft text-white text-xs font-extrabold shadow transition">Đăng ký đội ngay</button>`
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
  if (session && phone && !phone.value) phone.value = session.phone;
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
  const phone = (document.getElementById('tmPhone')?.value || '').trim();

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
  showToast(`Đã ghi nhận đăng ký đội "${teamName}" (bản demo)!`);
}

/* ==================== TAB 5: REDESIGNED STORE ==================== */
function renderShopControls() {
  const sportWrap = document.getElementById('shopSportChips');
  const subWrap = document.getElementById('shopSubChips');

  if (sportWrap) {
    const allSports = ['ALL', ...SPORTS_META.map((s) => s.name)];
    sportWrap.innerHTML = allSports.map((spName) => {
      const active = activeShopSport === spName;
      const meta = spName === 'ALL' ? null : getSportMeta(spName);
      return `
        <button type="button" onclick="selectShopSport('${escapeHtml(spName)}')" class="shop-chip ${active ? 'is-active' : ''}">
          ${meta ? `<i class="fa-solid ${meta.icon} text-xs"></i>` : `<i class="fa-solid fa-layer-group text-xs"></i>`}
          ${spName === 'ALL' ? 'Tất cả' : escapeHtml(spName)}
        </button>
      `;
    }).join('');
  }

  if (subWrap) {
    const source = activeShopSport === 'ALL' ? products : products.filter((p) => p.sport === activeShopSport);
    const subs = ['ALL', ...new Set(source.map((p) => p.subCategory).filter(Boolean))];
    if (!subs.includes(activeShopSub)) activeShopSub = 'ALL';
    subWrap.innerHTML = subs.map((sub) => {
      const active = activeShopSub === sub;
      return `
        <button type="button" onclick="selectShopSub('${escapeHtml(sub)}')" class="shop-sub-chip ${active ? 'is-active' : ''}">
          ${sub === 'ALL' ? 'Tất cả danh mục' : escapeHtml(sub)}
        </button>
      `;
    }).join('');
  }
}

function selectShopSport(sportName) {
  activeShopSport = sportName;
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

  const q = (document.getElementById('shopSearchInput')?.value || '').trim().toLowerCase();
  const sort = document.getElementById('shopSortSelect')?.value || 'featured';

  const list = products.filter((p) => {
    if (isDealExpired(p)) return false;
    if (activeShopSport !== 'ALL' && p.sport !== activeShopSport) return false;
    if (activeShopSub !== 'ALL' && p.subCategory !== activeShopSub) return false;
    if (q) {
      const hay = `${p.name} ${p.brand} ${p.sport} ${p.subCategory} ${p.spec}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (sort === 'featured') list.sort((a, b) => Number(!!b.featuredDeal) - Number(!!a.featuredDeal));
  if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
  if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'vi'));

  if (countEl) countEl.textContent = `${list.length} sản phẩm`;

  if (list.length === 0) {
    grid.innerHTML = `<div class="col-span-full rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">Không tìm thấy sản phẩm phù hợp. Hãy thử đổi từ khóa hoặc danh mục.</div>`;
    return;
  }

  grid.innerHTML = list.map((p) => {
    const hasAff = Boolean(p.affiliateUrl && p.affiliateUrl.trim());
    const badgeText = p.dealLabel || (hasAff ? 'Ưu đãi đối tác' : '');
    return `
      <article class="shop-card rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
        <button type="button" onclick="openProductDetailModal(${p.id})" class="relative h-44 bg-slate-100 dark:bg-slate-800 overflow-hidden text-left w-full">
          <img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.name)}" loading="lazy" class="w-full h-full object-cover hover:scale-105 transition duration-300" />
          <div class="absolute top-3 left-3 flex flex-wrap gap-1.5">
            <span class="px-2.5 py-0.5 rounded-full bg-white/95 dark:bg-slate-900/90 text-brandNavy dark:text-white text-[10px] font-extrabold shadow-sm">${escapeHtml(p.brand)}</span>
            ${badgeText ? `<span class="px-2.5 py-0.5 rounded-full bg-brandPink text-white text-[10px] font-extrabold shadow-sm">${escapeHtml(badgeText)}</span>` : ''}
          </div>
          <span class="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-full bg-slate-950/65 text-white text-[10px] font-bold">${escapeHtml(p.subCategory)}</span>
        </button>

        <div class="p-4 flex-1 flex flex-col justify-between gap-3">
          <div class="space-y-1.5">
            <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wide">${escapeHtml(p.sport)}</div>
            <h3 onclick="openProductDetailModal(${p.id})" class="font-extrabold text-sm text-slate-900 dark:text-white leading-snug line-clamp-2 cursor-pointer hover:text-brandNavy dark:hover:text-rose-300 transition">${escapeHtml(p.name)}</h3>
            <p class="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">${escapeHtml(p.spec)}</p>
          </div>

          <div class="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div class="flex items-end justify-between gap-2">
              <div class="text-base font-black text-brandNavy dark:text-rose-300">${formatVND(p.price)}</div>
              <div class="text-[10px] font-semibold text-slate-400">${(p.colors || []).length} màu • ${(p.sizes || []).length} cỡ</div>
            </div>
            <div class="grid grid-cols-5 gap-2">
              <button type="button" onclick="openProductDetailModal(${p.id})" class="col-span-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition">
                Chi tiết
              </button>
              ${hasAff
                ? `<a href="${escapeHtml(p.affiliateUrl)}" target="_blank" rel="noopener noreferrer sponsored" class="col-span-3 py-2 rounded-xl bg-brandPink hover:bg-brandPinkSoft text-white text-xs font-extrabold text-center transition flex items-center justify-center gap-1">Xem ưu đãi <i class="fa-solid fa-arrow-up-right-from-square text-[10px]"></i></a>`
                : `<button type="button" onclick="quickAddToCart(${p.id})" class="col-span-3 py-2 rounded-xl bg-brandNavy hover:bg-brandNavyDark dark:bg-brandPink dark:hover:bg-brandPinkSoft text-white text-xs font-extrabold transition flex items-center justify-center gap-1.5"><i class="fa-solid fa-plus text-[10px]"></i> Thêm giỏ</button>`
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
  const p = products.find((item) => item.id === productId);
  if (!p) return;
  activeProductId = productId;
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
  const p = products.find((item) => item.id === activeProductId);
  if (!box || !p) return;

  const hasAff = Boolean(p.affiliateUrl && p.affiliateUrl.trim());
  box.innerHTML = `
    <div class="relative h-56 sm:h-64 bg-slate-100 dark:bg-slate-800 shrink-0">
      <img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.name)}" class="w-full h-full object-cover" />
      <button type="button" onclick="closeProductDetailModal()" class="absolute top-4 right-4 w-9 h-9 rounded-xl bg-slate-900/60 hover:bg-slate-900/80 text-white flex items-center justify-center backdrop-blur" aria-label="Đóng">
        <i class="fa-solid fa-xmark"></i>
      </button>
      <div class="absolute bottom-4 left-4 flex gap-2">
        <span class="px-3 py-1 rounded-full bg-white/95 text-brandNavy text-xs font-extrabold shadow">${escapeHtml(p.brand)}</span>
        <span class="px-3 py-1 rounded-full bg-brandPink text-white text-xs font-extrabold shadow">${escapeHtml(p.sport)} • ${escapeHtml(p.subCategory)}</span>
      </div>
    </div>

    <div class="p-6 overflow-y-auto space-y-4 flex-1">
      <div>
        <h3 class="text-xl font-black text-slate-900 dark:text-white leading-snug">${escapeHtml(p.name)}</h3>
        <div class="text-2xl font-black text-brandNavy dark:text-rose-300 mt-1">${formatVND(p.price)}</div>
      </div>

      <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHtml(p.description)}</p>

      <div class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5 text-xs space-y-1.5">
        <div><span class="font-bold text-slate-500">Chất liệu:</span> <span class="font-semibold text-slate-800 dark:text-slate-100">${escapeHtml(p.material)}</span></div>
        <div><span class="font-bold text-slate-500">Đặc điểm:</span> <span class="font-semibold text-slate-800 dark:text-slate-100">${escapeHtml(p.spec)}</span></div>
        ${p.partnerName ? `<div><span class="font-bold text-slate-500">Nhà phân phối tham khảo:</span> <span class="font-semibold text-brandNavy dark:text-indigo-300">${escapeHtml(p.partnerName)}</span></div>` : ''}
      </div>

      <div class="space-y-2">
        <div class="text-xs font-bold text-slate-500">Màu sắc</div>
        <div class="flex flex-wrap gap-2">
          ${(p.colors || []).map((c) => `
            <button type="button" onclick="selectProductVariant('color', '${escapeHtml(c)}')" class="px-3 py-1.5 rounded-xl text-xs font-bold border ${activeProductColor === c ? 'bg-brandNavy text-white border-brandNavy dark:bg-brandPink dark:border-brandPink' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'}">
              ${escapeHtml(c)}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="space-y-2">
        <div class="text-xs font-bold text-slate-500">Kích cỡ / Phiên bản</div>
        <div class="flex flex-wrap gap-2">
          ${(p.sizes || []).map((s) => `
            <button type="button" onclick="selectProductVariant('size', '${escapeHtml(s)}')" class="px-3 py-1.5 rounded-xl text-xs font-bold border ${activeProductSize === s ? 'bg-brandNavy text-white border-brandNavy dark:bg-brandPink dark:border-brandPink' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'}">
              ${escapeHtml(s)}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
        ${hasAff
          ? `<a href="${escapeHtml(p.affiliateUrl)}" target="_blank" rel="noopener noreferrer sponsored" class="flex-1 py-3 rounded-2xl bg-brandPink hover:bg-brandPinkSoft text-white text-sm font-extrabold text-center shadow transition">Mở trang ưu đãi đối tác <i class="fa-solid fa-arrow-up-right-from-square ml-1 text-xs"></i></a>`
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
  const p = products.find((item) => item.id === productId);
  if (!p) return;
  addToCartItem(p, (p.colors && p.colors[0]) || 'Mặc định', (p.sizes && p.sizes[0]) || 'Tiêu chuẩn', 1);
}

function addActiveProductToCart() {
  const p = products.find((item) => item.id === activeProductId);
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
      price: product.price,
      img: product.img,
      brand: product.brand,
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

  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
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
      <img src="${escapeHtml(item.img)}" alt="${escapeHtml(item.name)}" class="w-16 h-16 rounded-xl object-cover shrink-0" />
      <div class="min-w-0 flex-1 space-y-1">
        <div class="text-xs font-extrabold text-slate-900 dark:text-white line-clamp-2">${escapeHtml(item.name)}</div>
        <div class="text-[11px] text-slate-500">${escapeHtml(item.color)} • ${escapeHtml(item.size)}</div>
        <div class="flex items-center justify-between gap-2 pt-1">
          <span class="text-xs font-black text-brandNavy dark:text-rose-300">${formatVND(item.price * item.qty)}</span>
          <div class="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs">
            <button type="button" onclick="updateCartItemQty('${escapeHtml(item.key)}', -1)" class="w-6 h-6 font-black">-</button>
            <span class="w-6 text-center font-bold">${item.qty}</span>
            <button type="button" onclick="updateCartItemQty('${escapeHtml(item.key)}', 1)" class="w-6 h-6 font-black">+</button>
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
    if (ph && !ph.value) ph.value = session.phone;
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
    phone: (document.getElementById('checkoutPhone')?.value || '').trim(),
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
  const dismissKey = STORAGE_KEYS.DEAL_DISMISS_PREFIX + sportName;
  const lastDismiss = Number(localStorage.getItem(dismissKey) || 0);
  if (Date.now() - lastDismiss < 24 * 60 * 60 * 1000) return;

  const candidate = products.find((p) => p.sport === sportName && !isDealExpired(p) && p.featuredDeal)
    || products.find((p) => p.sport === sportName && !isDealExpired(p));
  if (!candidate) return;

  currentDealProduct = candidate;
  const toastEl = document.getElementById('dealToast');
  if (!toastEl) return;

  const imgEl = document.getElementById('dealToastImg');
  const titleEl = document.getElementById('dealToastTitle');
  const priceEl = document.getElementById('dealToastPrice');
  const badgeEl = document.getElementById('dealToastBadge');
  const btnEl = document.getElementById('dealToastBtn');

  if (imgEl) imgEl.src = candidate.img;
  if (titleEl) titleEl.textContent = candidate.name;
  if (priceEl) priceEl.textContent = formatVND(candidate.price);
  if (badgeEl) badgeEl.textContent = candidate.dealLabel || `Gợi ý đồ ${sportName}`;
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
    localStorage.setItem(STORAGE_KEYS.DEAL_DISMISS_PREFIX + currentDealProduct.sport, String(Date.now()));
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
          Theo dõi buổi chơi đã tham gia, lịch đã tổ chức, điểm uy tín và đơn hàng tham khảo ngay trên thiết bị của bạn.
        </p>
        <div class="flex justify-center gap-3 pt-1">
          <button type="button" onclick="openAuthModal('login')" class="px-5 py-2.5 rounded-2xl bg-brandNavy text-white text-sm font-extrabold">Đăng nhập</button>
          <button type="button" onclick="openAuthModal('register')" class="px-5 py-2.5 rounded-2xl bg-brandPink text-white text-sm font-extrabold">Đăng ký mới</button>
        </div>
      </div>
    `;
    return;
  }

  const created = matches.filter((m) => m.hostId === session.id);
  const joined = matches.filter((m) => (m.participants || []).some((p) => p.id === session.id));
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
            <span class="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold border border-emerald-200 dark:border-emerald-800">
              <i class="fa-solid fa-shield-halved"></i> Uy tín ${session.trustScore || 100}/100
            </span>
          </div>
        </div>

        <div class="space-y-2 text-xs border-t border-slate-100 dark:border-slate-800 pt-4">
          <div class="flex justify-between"><span class="text-slate-500">Số điện thoại</span><span class="font-bold">${escapeHtml(session.phone)} ${session.phoneVerified ? '<i class="fa-solid fa-circle-check text-emerald-500 ml-0.5"></i>' : ''}</span></div>
          <div class="flex justify-between"><span class="text-slate-500">Môn sở trường</span><span class="font-bold">${escapeHtml(session.sport)}</span></div>
          <div class="flex justify-between"><span class="text-slate-500">Trình độ</span><span class="font-bold">${escapeHtml(session.level)}</span></div>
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
          <button type="button" onclick="resetDemoData()" class="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200">
            <i class="fa-solid fa-rotate-left mr-1"></i> Đặt lại dữ liệu phòng mẫu
          </button>
          <button type="button" onclick="logoutAccount()" class="w-full py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-xs font-bold text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            <i class="fa-solid fa-right-from-bracket mr-1"></i> Đăng xuất
          </button>
        </div>
      </aside>

      <div class="lg:col-span-2 space-y-5">
        <!-- Joined Matches -->
        <div class="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-sm">
          <h3 class="font-black text-slate-900 dark:text-white flex items-center gap-2"><i class="fa-solid fa-calendar-check text-brandPink"></i> Lịch chơi của bạn (${joined.length})</h3>
          ${joined.length === 0
            ? '<p class="text-xs text-slate-400">Bạn chưa đăng ký buổi chơi nào.</p>'
            : `<div class="space-y-2">${joined.map((m) => `
              <button type="button" onclick="openMatchDetailModal('${escapeHtml(m.id)}')" class="w-full text-left rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/70 p-3.5 flex items-center justify-between gap-3 transition">
                <div class="min-w-0">
                  <div class="font-bold text-sm truncate">${escapeHtml(m.title)}</div>
                  <div class="text-xs text-slate-500 mt-0.5">${escapeHtml(m.sport)} • ${escapeHtml(formatDateTime(m.time))}</div>
                </div>
                <span class="text-xs font-bold text-brandNavy dark:text-rose-300 shrink-0">${m.status === 'completed' ? 'Đã xong' : 'Chi tiết →'}</span>
              </button>
            `).join('')}</div>`
          }
        </div>

        <!-- Tournament Regs -->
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

        <!-- Orders -->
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
  if (!confirm('Khôi phục lại 4 phòng mẫu mặc định? Các buổi chơi mới tạo ở bản local sẽ bị đặt lại.')) return;
  matches = JSON.parse(JSON.stringify(DEFAULT_DEMO_MATCHES));
  matchReports = {};
  safeWriteJson(STORAGE_KEYS.MATCHES, matches);
  safeWriteJson(STORAGE_KEYS.REPORTS, matchReports);
  renderHome();
  renderDashboard();
  renderProfile();
  showToast('Đã khôi phục dữ liệu mẫu mặc định.');
}

// Start app when DOM is ready
document.addEventListener('DOMContentLoaded', initApp);
