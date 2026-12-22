/* DIIT · CSE 26th Batch · Section B Hub — Main App (Clean, Modular, Offline-First) */
(() => {
  'use strict';

  const STORAGE_KEY = 'diit_cse26b_v4_state';
  const CACHE_KEY = 'diit_cse26b_v4_cloud_cache';
  const THRESHOLD_NUM = 7; // Exact 70% = 7/10
  const THRESHOLD_DEN = 10;

  const COURSES = [
    { id: 'spl',     short: 'SPL',      name: 'Structured Programming Language', type: 'theory', credits: 3.0, color: '#38bdf8' },
    { id: 'spl_lab', short: 'SPL Lab',  name: 'Structured Programming Lab',      type: 'lab',    credits: 1.5, color: '#06b6d4' },
    { id: 'eec',     short: 'EEC',      name: 'Electrical & Electronic Circuit', type: 'theory', credits: 3.0, color: '#818cf8' },
    { id: 'eec_lab', short: 'EEC Lab',  name: 'Electrical & Electronic Lab',     type: 'lab',    credits: 1.5, color: '#a78bfa' },
    { id: 'phy',     short: 'Physics',  name: 'Physics',                         type: 'theory', credits: 3.0, color: '#34d399' },
    { id: 'calc',    short: 'Calculus', name: 'Calculus',                        type: 'theory', credits: 3.0, color: '#fbbf24' },
    { id: 'eng',     short: 'English',  name: 'English',                         type: 'theory', credits: 3.0, color: '#f472b6' },
  ];

  const COURSE_MAP = Object.fromEntries(COURSES.map((c) => [c.id, c]));
  const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Default skeleton matching confirmed SUN–WED rooms & break; editable by Admin/CR
  const DEFAULT_ROUTINE = {
    0: [
      { courseId: 'phy',  start: '12:00', end: '13:00', room: '706', isLab: false },
      { courseId: 'calc', start: '13:00', end: '14:00', room: '706', isLab: false },
      { courseId: 'eec',  start: '14:30', end: '15:30', room: '706', isLab: false },
    ],
    1: [
      { courseId: 'spl_lab', start: '12:00', end: '14:00', room: '713', isLab: true },
      { courseId: 'eec_lab', start: '14:30', end: '16:30', room: '713', isLab: true },
    ],
    2: [
      { courseId: 'spl', start: '12:00', end: '13:00', room: '706', isLab: false },
      { courseId: 'eng', start: '13:00', end: '14:00', room: '706', isLab: false },
      { courseId: 'phy', start: '14:30', end: '15:30', room: '706', isLab: false },
    ],
    3: [
      { courseId: 'spl_lab', start: '12:00', end: '14:00', room: '714', isLab: true },
      { courseId: 'calc',    start: '14:30', end: '15:30', room: '714', isLab: false },
    ],
    4: [], 5: [], 6: []
  };

  const BD_SCALE = [
    { min: 80, grade: 'A+', gp: 4.00 },
    { min: 75, grade: 'A',  gp: 3.75 },
    { min: 70, grade: 'A-', gp: 3.50 },
    { min: 65, grade: 'B+', gp: 3.25 },
    { min: 60, grade: 'B',  gp: 3.00 },
    { min: 55, grade: 'B-', gp: 2.75 },
    { min: 50, grade: 'C+', gp: 2.50 },
    { min: 45, grade: 'C',  gp: 2.25 },
    { min: 40, grade: 'D',  gp: 2.00 },
    { min: 0,  grade: 'F',  gp: 0.00 },
  ];

  const ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>',
    board: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="6" height="16" rx="1.5"/><rect x="15" y="4" width="6" height="10" rx="1.5"/><path d="M12 4v16"/></svg>',
    attendance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    hub: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    tools: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  };

  const NAV_ITEMS = [
    { id: 'home',       label: 'Home',   title: 'Home' },
    { id: 'board',      label: 'Board',  title: 'Personal Board' },
    { id: 'attendance', label: 'Attend', title: 'Attendance (70%)' },
    { id: 'hub',        label: 'Hub',    title: 'Class Hub' },
    { id: 'tools',      label: 'Tools',  title: 'Tools & Account' },
  ];

  // Safe localStorage wrapper with in-memory fallback
  const memStore = {};
  const safeStorage = {
    get(k) {
      try { return localStorage.getItem(k); } catch { return memStore[k] ?? null; }
    },
    set(k, v) {
      try { localStorage.setItem(k, v); } catch { memStore[k] = v; }
    },
    remove(k) {
      try { localStorage.removeItem(k); } catch { delete memStore[k]; }
    }
  };

  function blankState() {
    return {
      schemaVersion: 4,
      updatedAt: 0,
      modeChosen: null, // null | 'offline' | 'cloud'
      profile: { name: '', studentId: '' },
      tasks: [],        // Zero dummy data
      attLogs: {},      // { "YYYY-MM-DD": { courseId: "P"|"A"|"O" } }
      attBaseline: {},  // { courseId: { present, total, approx } }
      personalLinks: [],
      grades: {},       // { courseId: { credits, marks } }
      targetCalc: {
        weights: { att: 10, quiz: 10, mid: 20, assign: 10, final: 50 },
        scores: { att: '', quiz: '', mid: '', assign: '' },
        targetPct: 80
      },
      scratchpad: '',
      lastSeenNoticeAt: 0
    };
  }

  function loadState() {
    try {
      const raw = safeStorage.get(STORAGE_KEY);
      if (!raw) return blankState();
      const parsed = JSON.parse(raw);
      return { ...blankState(), ...parsed };
    } catch {
      return blankState();
    }
  }

  function loadCloudCache() {
    try {
      const raw = safeStorage.get(CACHE_KEY);
      if (!raw) return defaultCloud();
      return { ...defaultCloud(), ...JSON.parse(raw) };
    } catch {
      return defaultCloud();
    }
  }

  function defaultCloud() {
    return {
      roles: { adminUid: '', crEmails: [] },
      meta: { attBaseline: {} },
      routine: null, // { days: {...}, verified: true }
      faculty: null, // { entries: { courseId: { name, desig, email, room } } }
      notices: [],
      resources: [],
      overrides: [],
      polls: []
    };
  }

  // Runtime state
  let state = loadState();
  let cloud = loadCloudCache();
  let activeTab = 'home';
  let hubSubTab = 'notices'; // notices | routine | materials
  let routineView = 'day';   // day | week
  let routineDay = Math.min(new Date().getDay(), 3);
  let boardFilterCat = 'all';
  let boardFilterCourse = 'all';
  let boardMobileCol = 'todo';
  let boardViewMode = 'board'; // board | list
  let selectedAttDate = getLocalDateStr(new Date());
  let matFilterCourse = 'all';
  let toolsCalcTab = 'sgpa'; // sgpa | target
  let authMode = 'signin';
  let fb = null;
  let currentUser = null;
  let syncStatus = 'local'; // local | synced | syncing | offline | error
  let saveTimer = null;
  let initialUserDocHandled = false;
  let deferredPrompt = null;

  // Pomodoro runtime
  let pomo = { mode: 'focus', durations: { focus: 1500, short: 300, long: 900 }, left: 1500, running: false, timer: null };

  // Utilities
  function escHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, (ch) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));
  }

  function safeUrl(u) {
    const t = String(u || '').trim();
    if (!t) return '';
    try {
      const parsed = new URL(t.startsWith('http') ? t : 'https://' + t);
      return (parsed.protocol === 'https:' || parsed.protocol === 'http:') ? parsed.href : '';
    } catch {
      return '';
    }
  }

  function getLocalDateStr(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function parseLocalDate(str) {
    if (!str || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function fmtTime12(hhmm) {
    if (!hhmm || !hhmm.includes(':')) return hhmm || '';
    const [h, m] = hhmm.split(':').map(Number);
    const ap = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, '0')} ${ap}`;
  }

  function toMinutes(hhmm) {
    const [h, m] = (hhmm || '00:00').split(':').map(Number);
    return h * 60 + m;
  }

  function fmtDateShort(str) {
    const d = parseLocalDate(str);
    if (!d) return str || '';
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  }

  function daysFromToday(dateStr) {
    const target = parseLocalDate(dateStr);
    if (!target) return null;
    const today = new Date();
    const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return Math.round((target - t0) / 86400000);
  }

  function genId() {
    return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function getRoutineDays() {
    return (cloud.routine && cloud.routine.days) ? cloud.routine.days : DEFAULT_ROUTINE;
  }

  function isRoutineVerified() {
    return Boolean(cloud.routine && cloud.routine.verified);
  }

  function getFacultyEntry(courseId) {
    return (cloud.faculty && cloud.faculty.entries && cloud.faculty.entries[courseId]) || { name: '', desig: '', email: '', room: '' };
  }

  // Roles
  function isAdmin() {
    if (!currentUser) return false;
    return Boolean(cloud.roles?.adminUid && cloud.roles.adminUid === currentUser.uid);
  }

  function isCR() {
    if (!currentUser || !currentUser.email || !currentUser.emailVerified) return false;
    const list = cloud.roles?.crEmails || [];
    return list.includes(currentUser.email.toLowerCase());
  }

  function isStaff() {
    return isAdmin() || isCR();
  }

  function getUnreadNoticesCount() {
    if (!currentUser) return 0;
    return (cloud.notices || []).filter((n) => (n.createdAtMs || 0) > (state.lastSeenNoticeAt || 0)).length;
  }

  // Exact integer 70% attendance math
  function calcCourseAtt(courseId) {
    const base = state.attBaseline?.[courseId] || { present: 0, total: 0, approx: false };
    let trackedP = 0, trackedT = 0;
    Object.values(state.attLogs || {}).forEach((dayObj) => {
      const st = dayObj?.[courseId];
      if (st === 'P') { trackedP++; trackedT++; }
      else if (st === 'A') { trackedT++; }
    });
    const P = (Number(base.present) || 0) + trackedP;
    const T = (Number(base.total) || 0) + trackedT;
    if (T === 0) {
      return { P: 0, T: 0, trackedP, trackedT, base, pct: null, status: 'empty', canMiss: 0, needNext: 0 };
    }
    const pct = (P / T) * 100;
    const lhs = P * THRESHOLD_DEN;
    const rhs = T * THRESHOLD_NUM;
    if (lhs >= rhs) {
      const canMiss = Math.floor((lhs - rhs) / THRESHOLD_NUM);
      return { P, T, trackedP, trackedT, base, pct, status: pct >= 75 ? 'safe' : 'warn', canMiss, needNext: 0 };
    }
    const needNext = Math.ceil((rhs - lhs) / (THRESHOLD_DEN - THRESHOLD_NUM));
    return { P, T, trackedP, trackedT, base, pct, status: 'danger', canMiss: 0, needNext };
  }

  function calcOverallAtt() {
    let P = 0, T = 0;
    COURSES.forEach((c) => {
      const st = calcCourseAtt(c.id);
      P += st.P; T += st.T;
    });
    if (T === 0) return { P: 0, T: 0, pct: null, status: 'empty' };
    const pct = (P / T) * 100;
    const status = (P * THRESHOLD_DEN >= T * THRESHOLD_NUM) ? (pct >= 75 ? 'safe' : 'warn') : 'danger';
    return { P, T, pct, status };
  }

  function getScheduleForDate(dateStr) {
    const d = parseLocalDate(dateStr) || new Date();
    const dayIdx = d.getDay();
    const routineDays = getRoutineDays();
    const baseSlots = (routineDays[dayIdx] || []).map((s) => ({ ...s, override: null }));
    const todaysOverrides = (cloud.overrides || []).filter((o) => o.date === dateStr);

    todaysOverrides.forEach((ov) => {
      if (ov.kind === 'cancel') {
        baseSlots.forEach((s) => {
          if (s.courseId === ov.courseId || ov.courseId === 'all') {
            s.override = { kind: 'cancel', note: ov.note || 'Cancelled' };
          }
        });
      } else if (ov.kind === 'makeup') {
        baseSlots.push({
          courseId: ov.courseId,
          start: ov.start || '12:00',
          end: ov.end || '13:00',
          room: ov.room || 'TBA',
          isLab: Boolean(ov.isLab),
          override: { kind: 'makeup', note: ov.note || 'Makeup class' }
        });
      }
    });

    baseSlots.sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
    return baseSlots;
  }

  function hasPersonalData(obj) {
    if (!obj) return false;
    return (
      (obj.tasks && obj.tasks.length > 0) ||
      (obj.attLogs && Object.keys(obj.attLogs).length > 0) ||
      (obj.attBaseline && Object.keys(obj.attBaseline).length > 0) ||
      (obj.personalLinks && obj.personalLinks.length > 0) ||
      Boolean(obj.scratchpad && obj.scratchpad.trim())
    );
  }

  // Persistence & Cloud Sync
  function saveCloudCache() {
    safeStorage.set(CACHE_KEY, JSON.stringify(cloud));
  }

  function saveState(skipCloud = false) {
    state.updatedAt = Date.now();
    safeStorage.set(STORAGE_KEY, JSON.stringify(state));
    if (!skipCloud && currentUser && fb) {
      queueCloudSave();
    }
  }

  function queueCloudSave() {
    syncStatus = 'syncing';
    updateTopBar();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flushCloudSave, 1400);
  }

  async function flushCloudSave() {
    if (!currentUser || !fb) return;
    if (!navigator.onLine) {
      syncStatus = 'offline';
      updateTopBar();
      return;
    }
    try {
      const payload = {
        schemaVersion: 4,
        updatedAt: state.updatedAt,
        profile: state.profile || { name: '', studentId: '' },
        tasks: state.tasks || [],
        attLogs: state.attLogs || {},
        attBaseline: state.attBaseline || {},
        personalLinks: state.personalLinks || [],
        grades: state.grades || {},
        targetCalc: state.targetCalc || blankState().targetCalc,
        scratchpad: state.scratchpad || '',
        lastSeenNoticeAt: state.lastSeenNoticeAt || 0
      };
      await fb.saveUserDoc(currentUser.uid, payload);
      syncStatus = 'synced';
    } catch (err) {
      console.warn('Cloud save error:', err);
      syncStatus = navigator.onLine ? 'error' : 'offline';
    }
    updateTopBar();
  }

  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
      flushCloudSave();
    }
  });
  window.addEventListener('online', () => {
    if (currentUser) queueCloudSave();
    else { syncStatus = 'local'; updateTopBar(); }
  });
  window.addEventListener('offline', () => {
    syncStatus = 'offline';
    updateTopBar();
  });

  // Toasts & Modals
  function toast(msg, actionLabel, onAction) {
    const stack = document.getElementById('toastStack');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span>${escHtml(msg)}</span>`;
    if (actionLabel && typeof onAction === 'function') {
      const b = document.createElement('button');
      b.className = 'btn btn-sm btn-ghost';
      b.textContent = actionLabel;
      b.onclick = () => { onAction(); el.remove(); };
      el.appendChild(b);
    }
    stack.appendChild(el);
    setTimeout(() => el.remove(), actionLabel ? 5500 : 3200);
  }

  function openModal(title, html, onMount) {
    document.getElementById('modalTitle').textContent = title;
    const body = document.getElementById('modalBody');
    body.innerHTML = html;
    document.getElementById('modalOverlay').classList.remove('hidden');
    if (typeof onMount === 'function') onMount(body);
  }

  function closeModal() {
    document.getElementById('modalOverlay').classList.add('hidden');
    document.getElementById('modalBody').innerHTML = '';
  }

  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target.id === 'modalOverlay') closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  // Navigation & Chrome
  function buildNav() {
    const unread = getUnreadNoticesCount();
    const bnav = document.getElementById('bottomNav');
    bnav.innerHTML = NAV_ITEMS.map((item) => `
      <button type="button" class="bnav-btn ${activeTab === item.id ? 'active' : ''}" data-tab="${item.id}">
        ${ICONS[item.id]}
        <span>${item.label}</span>
        ${item.id === 'hub' && unread > 0 ? '<span class="nav-dot"></span>' : ''}
      </button>
    `).join('');

    const snav = document.getElementById('sideNav');
    snav.innerHTML = NAV_ITEMS.map((item) => `
      <button type="button" class="snav-btn ${activeTab === item.id ? 'active' : ''}" data-tab="${item.id}">
        ${ICONS[item.id]}
        <span>${item.title}</span>
        ${item.id === 'hub' && unread > 0 ? '<span class="snav-dot"></span>' : ''}
      </button>
    `).join('');

    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
  }

  function switchTab(tab) {
    activeTab = tab;
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    document.getElementById(`view-${tab}`).classList.add('active');
    const navMeta = NAV_ITEMS.find((n) => n.id === tab);
    document.getElementById('pageTitle').textContent = navMeta ? navMeta.title : 'Home';
    if (tab === 'hub' && hubSubTab === 'notices') markNoticesSeen();
    buildNav();
    renderActiveView();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function markNoticesSeen() {
    const latest = (cloud.notices || []).reduce((mx, n) => Math.max(mx, n.createdAtMs || 0), 0);
    if (latest > (state.lastSeenNoticeAt || 0)) {
      state.lastSeenNoticeAt = latest;
      saveState();
      buildNav();
    }
  }

  function updateTopBar() {
    const statusMap = {
      synced:  { label: 'Synced',  sub: currentUser?.email || 'Cloud active', cls: 'synced' },
      syncing: { label: 'Syncing', sub: 'Saving changes…', cls: 'syncing' },
      offline: { label: 'Offline', sub: 'Saved locally',   cls: 'offline' },
      error:   { label: 'Sync Err',sub: 'Check rules/net', cls: 'error' },
      local:   { label: 'Local',   sub: 'Tap to sign in',  cls: 'offline' }
    };
    const info = statusMap[syncStatus] || statusMap.local;
    document.getElementById('topSyncLabel').textContent = info.label;
    document.getElementById('topSyncDot').className = 'dot ' + info.cls;
    document.getElementById('sideSyncDot').className = 'dot ' + info.cls;
    document.getElementById('sideSyncTitle').textContent = currentUser ? info.label : 'Local Mode';
    document.getElementById('sideSyncSub').textContent = info.sub;

    const initial = (state.profile?.name || currentUser?.displayName || currentUser?.email || '?').trim().charAt(0).toUpperCase();
    document.getElementById('avatarInitial').textContent = initial || '?';

    const rBadge = document.getElementById('roleBadge');
    if (isAdmin()) { rBadge.textContent = 'Admin'; rBadge.classList.remove('hidden'); }
    else if (isCR()) { rBadge.textContent = 'CR'; rBadge.classList.remove('hidden'); }
    else { rBadge.classList.add('hidden'); }

    const verifyBanner = document.getElementById('verifyBanner');
    if (currentUser && !currentUser.emailVerified) verifyBanner.classList.remove('hidden');
    else verifyBanner.classList.add('hidden');
  }

  // Render Router
  function renderActiveView() {
    if (activeTab === 'home') renderHome();
    else if (activeTab === 'board') renderBoard();
    else if (activeTab === 'attendance') renderAttendance();
    else if (activeTab === 'hub') renderHub();
    else if (activeTab === 'tools') renderTools();
  }

  // ========================== HOME VIEW ==========================
  function getLiveBannerInfo() {
    const now = new Date();
    const todayStr = getLocalDateStr(now);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const slots = getScheduleForDate(todayStr).filter((s) => !s.override || s.override.kind !== 'cancel');

    if (slots.length === 0) {
      for (let i = 1; i <= 7; i++) {
        const d = new Date(now); d.setDate(now.getDate() + i);
        const ds = getLocalDateStr(d);
        const nextSlots = getScheduleForDate(ds).filter((s) => !s.override || s.override.kind !== 'cancel');
        if (nextSlots.length > 0) {
          const s0 = nextSlots[0];
          const c = COURSE_MAP[s0.courseId] || { short: s0.courseId, name: s0.courseId };
          return {
            tag: 'No Classes Today',
            tagCls: 'neutral',
            title: `Next: ${c.short}`,
            sub: `${DAY_NAMES[d.getDay()]} · ${fmtTime12(s0.start)} – ${fmtTime12(s0.end)} · Room ${s0.room}`,
            isLab: Boolean(s0.isLab)
          };
        }
      }
      return { tag: 'Weekend', tagCls: 'neutral', title: 'No classes scheduled', sub: 'Enjoy your time off', isLab: false };
    }

    if (nowMin >= 14 * 60 && nowMin < 14 * 60 + 30) {
      const next = slots.find((s) => toMinutes(s.start) >= nowMin);
      return {
        tag: 'Break Time',
        tagCls: 'warn',
        title: '02:00 PM – 02:30 PM Break',
        sub: next ? `Next: ${(COURSE_MAP[next.courseId]?.short || next.courseId)} at ${fmtTime12(next.start)} · Room ${next.room}` : 'Last break before heading home',
        isLab: Boolean(next?.isLab)
      };
    }

    const ongoing = slots.find((s) => nowMin >= toMinutes(s.start) && nowMin < toMinutes(s.end));
    if (ongoing) {
      const c = COURSE_MAP[ongoing.courseId] || { short: ongoing.courseId, name: ongoing.courseId };
      return {
        tag: ongoing.isLab ? `LAB NOW · Room ${ongoing.room}` : 'Live Now',
        tagCls: ongoing.isLab ? 'warn' : 'safe',
        live: true,
        title: c.name,
        sub: `${fmtTime12(ongoing.start)} – ${fmtTime12(ongoing.end)} · Room ${ongoing.room}${ongoing.override?.kind === 'makeup' ? ' · Makeup' : ''}`,
        isLab: Boolean(ongoing.isLab)
      };
    }

    const upcoming = slots.find((s) => toMinutes(s.start) > nowMin);
    if (upcoming) {
      const c = COURSE_MAP[upcoming.courseId] || { short: upcoming.courseId, name: upcoming.courseId };
      const diff = toMinutes(upcoming.start) - nowMin;
      const countdown = diff >= 60 ? `in ${Math.floor(diff / 60)}h ${diff % 60}m` : `in ${diff}m`;
      return {
        tag: upcoming.isLab ? `LAB ${countdown} · Room ${upcoming.room}` : `Next Class ${countdown}`,
        tagCls: upcoming.isLab ? 'warn' : 'accent',
        title: c.name,
        sub: `${fmtTime12(upcoming.start)} – ${fmtTime12(upcoming.end)} · Room ${upcoming.room}${upcoming.override?.kind === 'makeup' ? ' · Makeup' : ''}`,
        isLab: Boolean(upcoming.isLab)
      };
    }

    return { tag: 'Done for Today', tagCls: 'safe', title: 'All classes finished', sub: `${DAY_NAMES[now.getDay()]} · ${slots.length} slot(s) completed`, isLab: false };
  }

  function renderHome() {
    const el = document.getElementById('view-home');
    const todayStr = getLocalDateStr(new Date());
    const banner = getLiveBannerInfo();
    const overall = calcOverallAtt();
    const pendingTasks = (state.tasks || []).filter((t) => t.status !== 'done');
    const radar = pendingTasks
      .filter((t) => { const d = daysFromToday(t.due); return d !== null && d >= -1 && d <= 7; })
      .sort((a, b) => (a.due || '').localeCompare(b.due || ''))
      .slice(0, 5);
    const todaySlots = getScheduleForDate(todayStr);
    const activeSlots = todaySlots.filter((s) => !s.override || s.override.kind !== 'cancel');
    const todayLog = state.attLogs?.[todayStr] || {};
    const topNotices = [...(cloud.notices || [])]
      .sort((a, b) => (Number(b.pinned) - Number(a.pinned)) || ((b.createdAtMs || 0) - (a.createdAtMs || 0)))
      .slice(0, 2);
    const unread = getUnreadNoticesCount();

    el.innerHTML = `
      <div class="hero-banner ${banner.isLab ? 'lab-alert' : ''}">
        <div class="hero-top">
          <span class="badge ${banner.tagCls}">${banner.live ? '<span class="pulse-dot"></span>' : ''}${escHtml(banner.tag)}</span>
          <span class="tiny muted">${DAY_NAMES[new Date().getDay()]} · ${fmtDateShort(todayStr)}</span>
        </div>
        <h2 class="hero-title">${escHtml(banner.title)}</h2>
        <div class="hero-meta">${escHtml(banner.sub)}</div>
      </div>

      <div class="stats-strip">
        <div class="stat-tile">
          <span class="stat-label">Attendance</span>
          <span class="stat-val" style="color:${overall.status === 'safe' ? 'var(--safe)' : overall.status === 'warn' ? 'var(--warn)' : overall.status === 'danger' ? 'var(--danger)' : 'var(--muted)'}">
            ${overall.pct === null ? '—' : overall.pct.toFixed(1) + '%'}
          </span>
          <span class="tiny muted">70% target</span>
        </div>
        <div class="stat-tile">
          <span class="stat-label">Pending</span>
          <span class="stat-val">${pendingTasks.length}</span>
          <span class="tiny muted">on board</span>
        </div>
        <div class="stat-tile">
          <span class="stat-label">Notices</span>
          <span class="stat-val" style="color:${unread > 0 ? 'var(--accent)' : 'var(--text)'}">${unread > 0 ? unread + ' new' : (cloud.notices || []).length}</span>
          <span class="tiny muted">${currentUser ? 'live feed' : 'sign in'}</span>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <h3>Today's 1-Tap Attendance</h3>
            ${activeSlots.length > 0 ? `<button id="homePresentAll" class="btn btn-sm btn-safe" type="button">Present All</button>` : ''}
          </div>
          ${todaySlots.length === 0
            ? `<div class="empty-state"><span>No scheduled classes today.</span><button class="btn btn-sm btn-ghost" data-goto="attendance" type="button">Log past date</button></div>`
            : `<div class="stack-sm">
                ${todaySlots.map((s) => {
                  const c = COURSE_MAP[s.courseId] || { short: s.courseId, color: '#38bdf8' };
                  const cur = todayLog[s.courseId] || '';
                  const isCancelled = s.override?.kind === 'cancel';
                  return `
                    <div class="att-row">
                      <div class="att-info">
                        <div class="att-title">
                          <span class="c-dot" style="background:${c.color}"></span>
                          <span>${escHtml(c.short)}</span>
                          ${s.isLab ? `<span class="badge warn">Room ${escHtml(s.room)} LAB</span>` : `<span class="tiny muted">Rm ${escHtml(s.room)}</span>`}
                          ${isCancelled ? '<span class="badge danger">Cancelled</span>' : ''}
                          ${s.override?.kind === 'makeup' ? '<span class="badge accent">Makeup</span>' : ''}
                        </div>
                        <div class="tiny muted">${fmtTime12(s.start)} – ${fmtTime12(s.end)}</div>
                      </div>
                      <div class="att-btns">
                        <button type="button" class="att-btn p ${cur === 'P' ? 'on' : ''}" data-att-date="${todayStr}" data-att-course="${s.courseId}" data-att-val="P">P</button>
                        <button type="button" class="att-btn a ${cur === 'A' ? 'on' : ''}" data-att-date="${todayStr}" data-att-course="${s.courseId}" data-att-val="A">A</button>
                        <button type="button" class="att-btn o ${cur === 'O' ? 'on' : ''}" data-att-date="${todayStr}" data-att-course="${s.courseId}" data-att-val="O">Off</button>
                      </div>
                    </div>`;
                }).join('')}
              </div>`
          }
        </div>

        <div class="card">
          <div class="card-head">
            <h3>7-Day Radar</h3>
            <button class="btn btn-sm btn-primary" id="homeAddTask" type="button">+ Task</button>
          </div>
          ${radar.length === 0
            ? `<div class="empty-state"><span>No upcoming deadlines in the next 7 days.</span><span class="tiny">Your board starts blank — add assignments, lab reports, or exams.</span></div>`
            : `<div class="stack-sm">
                ${radar.map((t) => {
                  const c = COURSE_MAP[t.courseId] || { short: t.courseId || 'General', color: '#94a3b8' };
                  const diff = daysFromToday(t.due);
                  const dueLbl = diff < 0 ? 'Overdue' : diff === 0 ? 'Today' : `In ${diff}d`;
                  const dueCls = diff <= 0 ? 'danger' : diff <= 2 ? 'warn' : 'neutral';
                  return `
                    <div class="att-row">
                      <div class="att-info">
                        <div class="att-title"><span class="c-dot" style="background:${c.color}"></span>${escHtml(t.title)}</div>
                        <div class="tiny muted">${escHtml(c.short)} · ${escHtml(t.category)}</div>
                      </div>
                      <span class="badge ${dueCls}">${dueLbl}</span>
                    </div>`;
                }).join('')}
              </div>`
          }
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <h3>Latest Class Notices</h3>
          <button class="btn btn-sm btn-ghost" data-goto-hub="notices" type="button">View Hub →</button>
        </div>
        ${!currentUser
          ? `<div class="empty-state"><span>Sign in with Google or Email to receive live notices from Admin &amp; CR.</span><button class="btn btn-sm btn-primary" id="homeSignInBtn" type="button">Sign In</button></div>`
          : topNotices.length === 0
            ? `<div class="empty-state"><span>No class notices posted yet.</span></div>`
            : `<div class="stack-sm">
                ${topNotices.map((n) => renderNoticeCard(n, true)).join('')}
              </div>`
        }
      </div>
    `;

    el.querySelector('#homeAddTask')?.addEventListener('click', () => openTaskModal());
    el.querySelector('#homeSignInBtn')?.addEventListener('click', () => showAuthGate());
    el.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.goto)));
    el.querySelectorAll('[data-goto-hub]').forEach((b) => b.addEventListener('click', () => { hubSubTab = b.dataset.gotoHub; switchTab('hub'); }));
    el.querySelector('#homePresentAll')?.addEventListener('click', () => markPresentAll(todayStr));
    bindAttButtons(el);
    bindNoticeActions(el);
  }

  function markPresentAll(dateStr) {
    const slots = getScheduleForDate(dateStr).filter((s) => !s.override || s.override.kind !== 'cancel');
    if (slots.length === 0) return;
    const prevSnapshot = JSON.stringify(state.attLogs[dateStr] || {});
    state.attLogs[dateStr] = state.attLogs[dateStr] || {};
    slots.forEach((s) => { state.attLogs[dateStr][s.courseId] = 'P'; });
    saveState();
    renderActiveView();
    toast(`Marked ${slots.length} class(es) Present`, 'Undo', () => {
      const restored = JSON.parse(prevSnapshot);
      if (Object.keys(restored).length === 0) delete state.attLogs[dateStr];
      else state.attLogs[dateStr] = restored;
      saveState();
      renderActiveView();
    });
  }

  function bindAttButtons(root) {
    root.querySelectorAll('[data-att-course]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ds = btn.dataset.attDate;
        const cid = btn.dataset.attCourse;
        const val = btn.dataset.attVal;
        const prev = state.attLogs[ds]?.[cid] || null;
        state.attLogs[ds] = state.attLogs[ds] || {};
        if (prev === val) {
          delete state.attLogs[ds][cid];
          if (Object.keys(state.attLogs[ds]).length === 0) delete state.attLogs[ds];
        } else {
          state.attLogs[ds][cid] = val;
        }
        saveState();
        renderActiveView();
        const label = prev === val ? 'Cleared entry' : `${COURSE_MAP[cid]?.short || cid}: ${val === 'P' ? 'Present' : val === 'A' ? 'Absent' : 'Off'}`;
        toast(label, 'Undo', () => {
          if (prev) {
            state.attLogs[ds] = state.attLogs[ds] || {};
            state.attLogs[ds][cid] = prev;
          } else if (state.attLogs[ds]) {
            delete state.attLogs[ds][cid];
            if (Object.keys(state.attLogs[ds]).length === 0) delete state.attLogs[ds];
          }
          saveState();
          renderActiveView();
        });
      });
    });
  }

  // ========================== BOARD VIEW ==========================
  function renderBoard() {
    const el = document.getElementById('view-board');
    const filtered = (state.tasks || []).filter((t) => {
      if (boardFilterCat !== 'all' && t.category !== boardFilterCat) return false;
      if (boardFilterCourse !== 'all' && t.courseId !== boardFilterCourse) return false;
      return true;
    }).sort((a, b) => (a.due || '9999-99-99').localeCompare(b.due || '9999-99-99'));

    const cols = [
      { id: 'todo',  label: 'To Do',       items: filtered.filter((t) => t.status === 'todo') },
      { id: 'doing', label: 'In Progress', items: filtered.filter((t) => t.status === 'doing') },
      { id: 'done',  label: 'Done',        items: filtered.filter((t) => t.status === 'done') },
    ];
    const isDesktop = window.innerWidth >= 900;

    el.innerHTML = `
      <div class="row-between">
        <div class="chip-row">
          ${['all', 'Assignment', 'Lab Report', 'Exam', 'Other'].map((cat) =>
            `<button type="button" class="chip ${boardFilterCat === cat ? 'active' : ''}" data-bcat="${cat}">${cat === 'all' ? 'All' : cat}</button>`
          ).join('')}
        </div>
        <button id="btnAddTask" class="btn btn-sm btn-primary" type="button">+ Add Task</button>
      </div>

      <div class="row-between" style="flex-wrap:wrap">
        <select id="boardCourseSel" class="select" style="max-width:190px">
          <option value="all">All Courses</option>
          ${COURSES.map((c) => `<option value="${c.id}" ${boardFilterCourse === c.id ? 'selected' : ''}>${c.short}</option>`).join('')}
        </select>
        <div class="seg-bar" style="padding:3px">
          <button type="button" class="seg-btn ${boardViewMode === 'board' ? 'active' : ''}" data-bmode="board">Board</button>
          <button type="button" class="seg-btn ${boardViewMode === 'list' ? 'active' : ''}" data-bmode="list">List</button>
        </div>
      </div>

      ${(state.tasks || []).length === 0
        ? `<div class="card"><div class="empty-state"><h3>Your board is completely blank</h3><span class="tiny">No dummy items loaded. Add your assignments, lab reports, or exam dates anytime, or click "Add to My Board" on a CR notice.</span><button class="btn btn-primary" id="btnFirstTask" type="button">+ Add First Task</button></div></div>`
        : boardViewMode === 'list'
          ? `<div class="card"><div class="stack-sm">${filtered.map((t) => renderTaskCard(t)).join('') || '<div class="empty-state">No matching tasks.</div>'}</div></div>`
          : `${!isDesktop ? `<div class="seg-bar">${cols.map((c) => `<button type="button" class="seg-btn ${boardMobileCol === c.id ? 'active' : ''}" data-mcol="${c.id}">${c.label} (${c.items.length})</button>`).join('')}</div>` : ''}
             <div class="kanban">
               ${cols.filter((c) => isDesktop || c.id === boardMobileCol).map((c) => `
                 <div class="k-col" data-drop="${c.id}">
                   <div class="k-head"><span>${c.label}</span><span class="badge neutral">${c.items.length}</span></div>
                   ${c.items.length === 0 ? '<div class="tiny muted center" style="padding:18px 0">Empty</div>' : c.items.map((t) => renderTaskCard(t)).join('')}
                 </div>
               `).join('')}
             </div>`
      }
    `;

    el.querySelector('#btnAddTask')?.addEventListener('click', () => openTaskModal());
    el.querySelector('#btnFirstTask')?.addEventListener('click', () => openTaskModal());
    el.querySelector('#boardCourseSel')?.addEventListener('change', (e) => { boardFilterCourse = e.target.value; renderBoard(); });
    el.querySelectorAll('[data-bcat]').forEach((b) => b.addEventListener('click', () => { boardFilterCat = b.dataset.bcat; renderBoard(); }));
    el.querySelectorAll('[data-bmode]').forEach((b) => b.addEventListener('click', () => { boardViewMode = b.dataset.bmode; renderBoard(); }));
    el.querySelectorAll('[data-mcol]').forEach((b) => b.addEventListener('click', () => { boardMobileCol = b.dataset.mcol; renderBoard(); }));

    el.querySelectorAll('[data-edit-task]').forEach((b) => b.addEventListener('click', () => {
      const t = state.tasks.find((x) => x.id === b.dataset.editTask);
      if (t) openTaskModal(t);
    }));
    el.querySelectorAll('[data-del-task]').forEach((b) => b.addEventListener('click', () => {
      state.tasks = state.tasks.filter((x) => x.id !== b.dataset.delTask);
      saveState(); renderBoard(); toast('Task deleted');
    }));
    el.querySelectorAll('[data-move-task]').forEach((sel) => sel.addEventListener('change', () => {
      const t = state.tasks.find((x) => x.id === sel.dataset.moveTask);
      if (t) { t.status = sel.value; saveState(); renderBoard(); }
    }));

    el.querySelectorAll('[data-drag-task]').forEach((card) => {
      card.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', card.dataset.dragTask));
    });
    el.querySelectorAll('[data-drop]').forEach((col) => {
      col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('drag-over'); });
      col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
      col.addEventListener('drop', (e) => {
        e.preventDefault(); col.classList.remove('drag-over');
        const id = e.dataTransfer.getData('text/plain');
        const t = state.tasks.find((x) => x.id === id);
        if (t && t.status !== col.dataset.drop) { t.status = col.dataset.drop; saveState(); renderBoard(); }
      });
    });
  }

  function renderTaskCard(t) {
    const c = COURSE_MAP[t.courseId] || { short: t.courseId || 'General', color: '#94a3b8' };
    const diff = t.due ? daysFromToday(t.due) : null;
    const dueTxt = !t.due ? '' : diff < 0 ? `${Math.abs(diff)}d late` : diff === 0 ? 'Today' : `In ${diff}d`;
    const dueCls = diff === null ? 'neutral' : diff < 0 ? 'danger' : diff <= 2 ? 'warn' : 'neutral';
    return `
      <div class="task-card ${t.status === 'done' ? 'done' : ''}" draggable="true" data-drag-task="${escHtml(t.id)}">
        <div class="row-between" style="align-items:flex-start">
          <div class="task-title">${escHtml(t.title)}</div>
          <div class="row" style="gap:2px">
            <button type="button" class="icon-btn" style="width:26px;height:26px" data-edit-task="${escHtml(t.id)}" title="Edit">✎</button>
            <button type="button" class="icon-btn" style="width:26px;height:26px;color:var(--danger)" data-del-task="${escHtml(t.id)}" title="Delete">×</button>
          </div>
        </div>
        ${t.note ? `<div class="tiny muted">${escHtml(t.note)}</div>` : ''}
        <div class="task-meta">
          <span class="badge neutral"><span class="c-dot" style="background:${c.color}"></span>${escHtml(c.short)}</span>
          <span class="badge accent">${escHtml(t.category || 'Other')}</span>
          ${t.due ? `<span class="badge ${dueCls}">${fmtDateShort(t.due)} · ${dueTxt}</span>` : ''}
        </div>
        <select class="select" style="padding:5px 8px;font-size:12px" data-move-task="${escHtml(t.id)}">
          <option value="todo" ${t.status === 'todo' ? 'selected' : ''}>To Do</option>
          <option value="doing" ${t.status === 'doing' ? 'selected' : ''}>In Progress</option>
          <option value="done" ${t.status === 'done' ? 'selected' : ''}>Done</option>
        </select>
      </div>
    `;
  }

  function openTaskModal(existing = null, prefill = null) {
    const t = existing || prefill || { title: '', courseId: 'spl', category: 'Assignment', status: 'todo', due: '', note: '' };
    openModal(existing ? 'Edit Task' : 'New Task', `
      <form id="taskForm" class="stack-sm">
        <div class="field"><label>Title</label><input id="tfTitle" class="input" required value="${escHtml(t.title)}" placeholder="e.g. SPL Lab Report 04" /></div>
        <div class="grid-2">
          <div class="field"><label>Course</label>
            <select id="tfCourse" class="select">
              ${COURSES.map((c) => `<option value="${c.id}" ${t.courseId === c.id ? 'selected' : ''}>${c.short}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Category</label>
            <select id="tfCat" class="select">
              ${['Assignment', 'Lab Report', 'Exam', 'Other'].map((cat) => `<option ${t.category === cat ? 'selected' : ''}>${cat}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="grid-2">
          <div class="field"><label>Due Date</label><input id="tfDue" class="input" type="date" value="${escHtml(t.due || '')}" /></div>
          <div class="field"><label>Status</label>
            <select id="tfStatus" class="select">
              <option value="todo" ${t.status === 'todo' ? 'selected' : ''}>To Do</option>
              <option value="doing" ${t.status === 'doing' ? 'selected' : ''}>In Progress</option>
              <option value="done" ${t.status === 'done' ? 'selected' : ''}>Done</option>
            </select>
          </div>
        </div>
        <div class="field"><label>Notes (optional)</label><textarea id="tfNote" class="textarea" placeholder="Instructions, room, submission info...">${escHtml(t.note || '')}</textarea></div>
        <button class="btn btn-primary w-full" type="submit">${existing ? 'Save Changes' : 'Add to Board'}</button>
      </form>
    `, (body) => {
      body.querySelector('#taskForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const item = {
          id: existing ? existing.id : genId(),
          title: body.querySelector('#tfTitle').value.trim(),
          courseId: body.querySelector('#tfCourse').value,
          category: body.querySelector('#tfCat').value,
          due: body.querySelector('#tfDue').value,
          status: body.querySelector('#tfStatus').value,
          note: body.querySelector('#tfNote').value.trim(),
          createdAt: existing ? existing.createdAt : Date.now()
        };
        if (!item.title) return;
        if (existing) state.tasks = state.tasks.map((x) => x.id === existing.id ? item : x);
        else state.tasks.unshift(item);
        saveState(); closeModal(); renderActiveView();
        toast(existing ? 'Task updated' : 'Added to your board');
      });
    });
  }

  // ========================== ATTENDANCE VIEW (70%) ==========================
  function renderAttendance() {
    const el = document.getElementById('view-attendance');
    const overall = calcOverallAtt();
    const dateSlots = getScheduleForDate(selectedAttDate);
    const activeSlots = dateSlots.filter((s) => !s.override || s.override.kind !== 'cancel');
    const dayLog = state.attLogs?.[selectedAttDate] || {};
    const crBaseline = cloud.meta?.attBaseline || {};
    const hasCrBaseline = Object.values(crBaseline).some((v) => Number(v) > 0);
    const recentDates = Object.keys(state.attLogs || {}).sort().reverse().slice(0, 10);

    el.innerHTML = `
      <div class="card">
        <div class="row-between" style="flex-wrap:wrap">
          <div>
            <div class="tiny muted">Overall Attendance · 70% Guardrail</div>
            <div style="font-size:28px;font-weight:700;font-family:var(--mono);color:${overall.status === 'safe' ? 'var(--safe)' : overall.status === 'warn' ? 'var(--warn)' : overall.status === 'danger' ? 'var(--danger)' : 'var(--text)'}">
              ${overall.pct === null ? '0 / 0' : overall.pct.toFixed(1) + '%'}
            </div>
            <div class="tiny muted">${overall.P} attended out of ${overall.T} classes (includes previous balance)</div>
          </div>
          <div class="row-wrap">
            ${hasCrBaseline ? `<button id="btnApplyCrBaseline" class="btn btn-sm btn-ghost" type="button">Quick Setup (CR Baseline)</button>` : ''}
            ${isStaff() ? `<button id="btnEditCrBaseline" class="btn btn-sm btn-primary" type="button">Set Class Baseline</button>` : ''}
          </div>
        </div>
        <div class="meter-wrap">
          <div class="meter-fill ${overall.status}" style="width:${Math.min(100, overall.pct || 0)}%"></div>
          <div class="meter-marker" title="70% minimum"></div>
        </div>
        <div class="tiny muted" style="text-align:right">White line = 70% minimum</div>
      </div>

      <div class="card">
        <div class="card-head" style="flex-wrap:wrap">
          <h3>Daily Check-in</h3>
          <div class="row">
            <input id="attDatePicker" class="input" type="date" style="width:auto;padding:5px 9px;font-size:12.5px" value="${selectedAttDate}" />
            ${activeSlots.length > 0 ? `<button id="attPresentAll" class="btn btn-sm btn-safe" type="button">Present All</button>` : ''}
          </div>
        </div>
        ${dateSlots.length === 0
          ? `<div class="empty-state"><span>No scheduled classes on ${fmtDateShort(selectedAttDate)}. You can still log any extra class directly below:</span>
             <div class="row-wrap" style="justify-content:center">${COURSES.map((c) => `<button class="chip" type="button" data-att-date="${selectedAttDate}" data-att-course="${c.id}" data-att-val="P">+ ${c.short} (P)</button>`).join('')}</div></div>`
          : `<div class="stack-sm">
              ${dateSlots.map((s) => {
                const c = COURSE_MAP[s.courseId] || { short: s.courseId, color: '#38bdf8' };
                const cur = dayLog[s.courseId] || '';
                return `
                  <div class="att-row">
                    <div class="att-info">
                      <div class="att-title">
                        <span class="c-dot" style="background:${c.color}"></span>
                        <span>${escHtml(c.short)}</span>
                        ${s.isLab ? `<span class="badge warn">LAB · Rm ${escHtml(s.room)}</span>` : `<span class="tiny muted">Rm ${escHtml(s.room)}</span>`}
                        ${s.override?.kind === 'cancel' ? '<span class="badge danger">Cancelled</span>' : ''}
                      </div>
                      <div class="tiny muted">${fmtTime12(s.start)} – ${fmtTime12(s.end)}</div>
                    </div>
                    <div class="att-btns">
                      <button type="button" class="att-btn p ${cur === 'P' ? 'on' : ''}" data-att-date="${selectedAttDate}" data-att-course="${s.courseId}" data-att-val="P">P</button>
                      <button type="button" class="att-btn a ${cur === 'A' ? 'on' : ''}" data-att-date="${selectedAttDate}" data-att-course="${s.courseId}" data-att-val="A">A</button>
                      <button type="button" class="att-btn o ${cur === 'O' ? 'on' : ''}" data-att-date="${selectedAttDate}" data-att-course="${s.courseId}" data-att-val="O">Off</button>
                    </div>
                  </div>`;
              }).join('')}
            </div>`
        }
      </div>

      <div class="grid-2">
        ${COURSES.map((c) => {
          const st = calcCourseAtt(c.id);
          const statusBadge = st.status === 'empty'
            ? '<span class="badge neutral">No data</span>'
            : st.status === 'danger'
              ? `<span class="badge danger">Attend next ${st.needNext}</span>`
              : `<span class="badge ${st.status}">Can miss ${st.canMiss}</span>`;
          return `
            <div class="card">
              <div class="row-between">
                <div class="row">
                  <span class="c-dot" style="background:${c.color}"></span>
                  <strong>${escHtml(c.short)}</strong>
                  ${st.base.approx ? '<span class="badge warn">Approx.</span>' : ''}
                </div>
                ${statusBadge}
              </div>
              <div class="tiny muted" style="margin-top:2px">${escHtml(c.name)}</div>
              <div class="meter-wrap">
                <div class="meter-fill ${st.status}" style="width:${Math.min(100, st.pct || 0)}%"></div>
                <div class="meter-marker"></div>
              </div>
              <div class="row-between">
                <span class="mono" style="font-weight:600">${st.pct === null ? '—' : st.pct.toFixed(1) + '%'} <span class="tiny muted" style="font-weight:400">(${st.P}/${st.T})</span></span>
                <button class="btn btn-sm btn-ghost" type="button" data-prev-att="${c.id}">Set Previous</button>
              </div>
              ${st.base.total > 0 ? `<div class="tiny muted" style="margin-top:4px">Previous: ${st.base.present}/${st.base.total} · Tracked: ${st.trackedP}/${st.trackedT}</div>` : ''}
            </div>`;
        }).join('')}
      </div>

      ${recentDates.length > 0 ? `
        <div class="card">
          <div class="card-head"><h3>Recent Attendance Log</h3><span class="tiny muted">Tap a date to edit</span></div>
          <div class="stack-sm">
            ${recentDates.map((ds) => {
              const entries = Object.entries(state.attLogs[ds]).map(([cid, v]) => `${COURSE_MAP[cid]?.short || cid}: ${v}`).join(' · ');
              return `<div class="att-row"><div class="att-info"><strong>${fmtDateShort(ds)}</strong> <span class="tiny muted">${escHtml(ds)}</span><div class="tiny muted">${escHtml(entries)}</div></div>
              <button class="btn btn-sm btn-ghost" type="button" data-jump-date="${ds}">Edit</button></div>`;
            }).join('')}
          </div>
        </div>` : ''
      }
    `;

    el.querySelector('#attDatePicker')?.addEventListener('change', (e) => { selectedAttDate = e.target.value || getLocalDateStr(); renderAttendance(); });
    el.querySelector('#attPresentAll')?.addEventListener('click', () => markPresentAll(selectedAttDate));
    el.querySelector('#btnEditCrBaseline')?.addEventListener('click', () => openCrBaselineModal());
    el.querySelector('#btnApplyCrBaseline')?.addEventListener('click', () => openQuickBaselineSetup());
    el.querySelectorAll('[data-prev-att]').forEach((b) => b.addEventListener('click', () => openPrevAttModal(b.dataset.prevAtt)));
    el.querySelectorAll('[data-jump-date]').forEach((b) => b.addEventListener('click', () => { selectedAttDate = b.dataset.jumpDate; renderAttendance(); window.scrollTo({ top: 0, behavior: 'smooth' }); }));
    bindAttButtons(el);
  }

  function openPrevAttModal(courseId) {
    const c = COURSE_MAP[courseId];
    const cur = state.attBaseline?.[courseId] || { present: 0, total: 0, approx: false };
    const crTotal = Number(cloud.meta?.attBaseline?.[courseId]) || 0;
    const prefillTotal = cur.total > 0 ? cur.total : (crTotal > 0 ? crTotal : '');

    openModal(`Set Previous — ${c.short}`, `
      <p class="tiny muted" style="margin:0">Add the classes held <strong>before</strong> you started tracking here. Daily logs will add on top automatically.</p>
      <div class="seg-mini">
        <button type="button" class="seg-btn active" id="pmModeCount">Exact Counts</button>
        <button type="button" class="seg-btn" id="pmModePct">From Percentage</button>
      </div>
      <form id="prevAttForm" class="stack-sm">
        <div id="pmCountFields" class="grid-2">
          <div class="field"><label>Classes Attended</label><input id="pmPresent" class="input" type="number" min="0" value="${cur.present}" /></div>
          <div class="field"><label>Total Classes Held ${crTotal > 0 ? `(CR: ${crTotal})` : ''}</label><input id="pmTotal" class="input" type="number" min="0" value="${prefillTotal}" /></div>
        </div>
        <div id="pmPctFields" class="stack-sm hidden">
          <div class="grid-2">
            <div class="field"><label>Your Current %</label><input id="pmPct" class="input" type="number" min="0" max="100" step="0.1" placeholder="e.g. 60" /></div>
            <div class="field"><label>Total Classes Held ${crTotal > 0 ? `(CR: ${crTotal})` : ''}</label><input id="pmPctTotal" class="input" type="number" min="1" value="${prefillTotal}" placeholder="e.g. 20" /></div>
          </div>
          <label class="row tiny muted"><input id="pmApprox" type="checkbox" ${cur.approx ? 'checked' : ''} /> Mark as approximate (if total classes is estimated)</label>
          <div id="pmPreview" class="callout">Enter % and total classes to preview.</div>
        </div>
        <div class="row">
          <button class="btn btn-primary" style="flex:1" type="submit">Save Balance</button>
          <button class="btn btn-danger" type="button" id="pmClear">Clear</button>
        </div>
      </form>
    `, (body) => {
      let mode = 'count';
      const cBtn = body.querySelector('#pmModeCount');
      const pBtn = body.querySelector('#pmModePct');
      const cBox = body.querySelector('#pmCountFields');
      const pBox = body.querySelector('#pmPctFields');
      const preview = body.querySelector('#pmPreview');

      const updatePrev = () => {
        const pct = parseFloat(body.querySelector('#pmPct').value);
        const tot = parseInt(body.querySelector('#pmPctTotal').value, 10);
        if (!isNaN(pct) && !isNaN(tot) && tot > 0) {
          const calcP = Math.max(0, Math.min(tot, Math.round((pct / 100) * tot)));
          preview.textContent = `Saves as ${calcP} attended / ${tot} held (${((calcP / tot) * 100).toFixed(1)}%)`;
        } else {
          preview.textContent = 'Enter % and total classes to preview.';
        }
      };
      cBtn.onclick = () => { mode = 'count'; cBtn.classList.add('active'); pBtn.classList.remove('active'); cBox.classList.remove('hidden'); pBox.classList.add('hidden'); };
      pBtn.onclick = () => { mode = 'pct'; pBtn.classList.add('active'); cBtn.classList.remove('active'); pBox.classList.remove('hidden'); cBox.classList.add('hidden'); updatePrev(); };
      body.querySelector('#pmPct').addEventListener('input', updatePrev);
      body.querySelector('#pmPctTotal').addEventListener('input', updatePrev);
      body.querySelector('#pmClear').onclick = () => {
        delete state.attBaseline[courseId]; saveState(); closeModal(); renderAttendance(); toast('Previous balance cleared');
      };
      body.querySelector('#prevAttForm').onsubmit = (e) => {
        e.preventDefault();
        if (mode === 'count') {
          const p = Math.max(0, parseInt(body.querySelector('#pmPresent').value, 10) || 0);
          const t = Math.max(p, parseInt(body.querySelector('#pmTotal').value, 10) || 0);
          state.attBaseline[courseId] = { present: p, total: t, approx: false };
        } else {
          const pct = parseFloat(body.querySelector('#pmPct').value);
          const t = parseInt(body.querySelector('#pmPctTotal').value, 10);
          if (isNaN(pct) || isNaN(t) || t <= 0) return toast('Enter valid % and total classes');
          const p = Math.max(0, Math.min(t, Math.round((pct / 100) * t)));
          state.attBaseline[courseId] = { present: p, total: t, approx: body.querySelector('#pmApprox').checked };
        }
        saveState(); closeModal(); renderAttendance(); toast(`${c.short} baseline saved`);
      };
    });
  }

  function openCrBaselineModal() {
    const cur = cloud.meta?.attBaseline || {};
    openModal('Set Total Classes Held (CR/Admin)', `
      <p class="tiny muted" style="margin:0">Set how many total classes have occurred so far for Section B. Students can then enter just their missed count or %.</p>
      <form id="crBaseForm" class="stack-sm">
        ${COURSES.map((c) => `
          <div class="row-between">
            <label style="font-weight:600">${c.short}</label>
            <input class="input" style="width:110px" type="number" min="0" data-crb="${c.id}" value="${cur[c.id] || 0}" />
          </div>`).join('')}
        <button class="btn btn-primary w-full" type="submit">Publish Baseline to Class</button>
      </form>
    `, (body) => {
      body.querySelector('#crBaseForm').onsubmit = async (e) => {
        e.preventDefault();
        const out = {};
        body.querySelectorAll('[data-crb]').forEach((inp) => { out[inp.dataset.crb] = Math.max(0, parseInt(inp.value, 10) || 0); });
        try {
          await fb.saveMetaBaseline(out, state.profile?.name || currentUser?.displayName || 'CR');
          closeModal(); toast('Class baseline updated for all students!');
        } catch (err) { toast(fb.mapError(err)); }
      };
    });
  }

  function openQuickBaselineSetup() {
    const crB = cloud.meta?.attBaseline || {};
    openModal('Quick Setup from CR Baseline', `
      <p class="tiny muted" style="margin:0">Enter how many classes you <strong>missed</strong> (absent) out of the total held so far.</p>
      <form id="qBaseForm" class="stack-sm">
        ${COURSES.filter((c) => Number(crB[c.id]) > 0).map((c) => `
          <div class="row-between">
            <div><strong>${c.short}</strong> <span class="tiny muted">/ ${crB[c.id]} held</span></div>
            <input class="input" style="width:110px" type="number" min="0" max="${crB[c.id]}" data-qb="${c.id}" placeholder="Missed" />
          </div>`).join('')}
        <button class="btn btn-primary w-full" type="submit">Apply to My Attendance</button>
      </form>
    `, (body) => {
      body.querySelector('#qBaseForm').onsubmit = (e) => {
        e.preventDefault();
        body.querySelectorAll('[data-qb]').forEach((inp) => {
          const cid = inp.dataset.qb;
          const tot = Number(crB[cid]) || 0;
          if (inp.value === '' || tot <= 0) return;
          const missed = Math.max(0, Math.min(tot, parseInt(inp.value, 10) || 0));
          state.attBaseline[cid] = { present: tot - missed, total: tot, approx: false };
        });
        saveState(); closeModal(); renderAttendance(); toast('All course baselines updated!');
      };
    });
  }

  // ========================== CLASS HUB VIEW ==========================
  function renderHub() {
    const el = document.getElementById('view-hub');
    el.innerHTML = `
      <div class="seg-bar">
        <button type="button" class="seg-btn ${hubSubTab === 'notices' ? 'active' : ''}" data-hubtab="notices">Notices &amp; Polls</button>
        <button type="button" class="seg-btn ${hubSubTab === 'routine' ? 'active' : ''}" data-hubtab="routine">Routine &amp; Faculty</button>
        <button type="button" class="seg-btn ${hubSubTab === 'materials' ? 'active' : ''}" data-hubtab="materials">Materials</button>
      </div>

      ${isStaff() ? `
        <div class="staff-bar">
          <span class="badge accent">${isAdmin() ? 'Admin' : 'CR'} Controls</span>
          <button class="btn btn-sm btn-primary" id="stPostNotice" type="button">+ Notice</button>
          <button class="btn btn-sm btn-ghost" id="stPostPoll" type="button">+ Poll</button>
          <button class="btn btn-sm btn-ghost" id="stPostMat" type="button">+ Material</button>
          <button class="btn btn-sm btn-ghost" id="stPostOverride" type="button">Class Update</button>
          <button class="btn btn-sm btn-ghost" id="stSetBaseline" type="button">Classes Held</button>
        </div>` : ''
      }

      <div id="hubContent" class="stack-md"></div>
    `;

    el.querySelectorAll('[data-hubtab]').forEach((b) => b.addEventListener('click', () => {
      hubSubTab = b.dataset.hubtab;
      if (hubSubTab === 'notices') markNoticesSeen();
      renderHub();
    }));

    el.querySelector('#stPostNotice')?.addEventListener('click', () => openNoticeModal());
    el.querySelector('#stPostPoll')?.addEventListener('click', () => openPollModal());
    el.querySelector('#stPostMat')?.addEventListener('click', () => openResourceModal());
    el.querySelector('#stPostOverride')?.addEventListener('click', () => openOverrideModal());
    el.querySelector('#stSetBaseline')?.addEventListener('click', () => openCrBaselineModal());

    const content = el.querySelector('#hubContent');
    if (hubSubTab === 'notices') renderHubNotices(content);
    else if (hubSubTab === 'routine') renderHubRoutine(content);
    else renderHubMaterials(content);
  }

  function renderNoticeCard(n, compact = false) {
    const typeCls = n.type === 'Urgent' ? 'danger' : n.type === 'Exam' ? 'warn' : n.type === 'Lab' ? 'accent' : 'neutral';
    const c = COURSE_MAP[n.courseId];
    const link = safeUrl(n.link);
    return `
      <div class="notice-item ${n.pinned ? 'pinned' : ''}">
        <div class="row-between" style="flex-wrap:wrap">
          <div class="row-wrap">
            ${n.pinned ? '<span class="badge accent">Pinned</span>' : ''}
            <span class="badge ${typeCls}">${escHtml(n.type || 'Notice')}</span>
            ${c ? `<span class="badge neutral"><span class="c-dot" style="background:${c.color}"></span>${escHtml(c.short)}</span>` : ''}
            ${n.due ? `<span class="badge warn">Due ${fmtDateShort(n.due)}</span>` : ''}
          </div>
          ${!compact && isStaff() ? `
            <div class="row" style="gap:2px">
              <button class="icon-btn" style="width:28px;height:28px" data-edit-notice="${escHtml(n.id)}" title="Edit">✎</button>
              <button class="icon-btn" style="width:28px;height:28px;color:var(--danger)" data-del-notice="${escHtml(n.id)}" title="Delete">×</button>
            </div>` : ''
          }
        </div>
        <h4 class="notice-title">${escHtml(n.title)}</h4>
        ${n.body ? `<p class="notice-body">${escHtml(n.body)}</p>` : ''}
        <div class="row-between" style="flex-wrap:wrap">
          <span class="tiny muted">${escHtml(n.author || 'CR')} · ${n.createdAtMs ? new Date(n.createdAtMs).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''}</span>
          <div class="row-wrap">
            ${link ? `<a class="btn btn-sm btn-ghost" href="${escHtml(link)}" target="_blank" rel="noopener noreferrer">Open Link ↗</a>` : ''}
            <button class="btn btn-sm btn-ghost" type="button" data-notice-to-board="${escHtml(n.id)}">+ My Board</button>
          </div>
        </div>
      </div>
    `;
  }

  function bindNoticeActions(root) {
    root.querySelectorAll('[data-notice-to-board]').forEach((b) => b.addEventListener('click', () => {
      const n = (cloud.notices || []).find((x) => x.id === b.dataset.noticeToBoard);
      if (!n) return;
      const cat = n.type === 'Exam' ? 'Exam' : n.type === 'Lab' ? 'Lab Report' : 'Assignment';
      openTaskModal(null, { title: n.title, courseId: n.courseId || 'spl', category: cat, due: n.due || '', status: 'todo', note: n.body || '' });
    }));
    root.querySelectorAll('[data-edit-notice]').forEach((b) => b.addEventListener('click', () => {
      const n = (cloud.notices || []).find((x) => x.id === b.dataset.editNotice);
      if (n) openNoticeModal(n);
    }));
    root.querySelectorAll('[data-del-notice]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Delete this notice for everyone?')) return;
      try { await fb.deleteNotice(b.dataset.delNotice); toast('Notice deleted'); } catch (err) { toast(fb.mapError(err)); }
    }));
  }

  function renderHubNotices(container) {
    if (!currentUser) {
      container.innerHTML = `<div class="card"><div class="empty-state"><h3>Sign in for live Class Hub</h3><span class="tiny">Notices, polls, and class updates sync from your Admin &amp; CR when signed in.</span><button class="btn btn-primary" id="hubSignIn" type="button">Sign In with Google / Email</button></div></div>`;
      container.querySelector('#hubSignIn').onclick = () => showAuthGate();
      return;
    }

    const notices = [...(cloud.notices || [])].sort((a, b) => (Number(b.pinned) - Number(a.pinned)) || ((b.createdAtMs || 0) - (a.createdAtMs || 0)));
    const polls = cloud.polls || [];

    container.innerHTML = `
      ${polls.length > 0 ? `
        <div class="card">
          <div class="card-head"><h3>Quick Polls</h3></div>
          <div class="stack-md">
            ${polls.map((p) => {
              const votes = p.votes || {};
              const myVote = currentUser ? votes[currentUser.uid] : undefined;
              const total = Object.keys(votes).length;
              return `
                <div class="notice-item">
                  <div class="row-between">
                    <strong style="font-size:14px">${escHtml(p.question)}</strong>
                    <span class="badge ${p.closed ? 'neutral' : 'safe'}">${p.closed ? 'Closed' : `${total} vote${total === 1 ? '' : 's'}`}</span>
                  </div>
                  <div class="stack-sm">
                    ${(p.options || []).map((opt, idx) => {
                      const cnt = Object.values(votes).filter((v) => v === idx).length;
                      const pct = total > 0 ? Math.round((cnt / total) * 100) : 0;
                      return `
                        <button type="button" class="poll-opt ${myVote === idx ? 'voted' : ''}" data-poll="${escHtml(p.id)}" data-opt="${idx}" ${p.closed ? 'disabled' : ''}>
                          <div class="poll-bar" style="width:${pct}%"></div>
                          <span>${myVote === idx ? '✓ ' : ''}${escHtml(opt)}</span>
                          <span class="mono tiny">${cnt} (${pct}%)</span>
                        </button>`;
                    }).join('')}
                  </div>
                  ${isStaff() ? `
                    <div class="row-wrap">
                      <button class="btn btn-sm btn-ghost" data-poll-toggle="${escHtml(p.id)}" data-closed="${p.closed ? '1' : '0'}" type="button">${p.closed ? 'Reopen' : 'Close Poll'}</button>
                      <button class="btn btn-sm btn-danger" data-poll-del="${escHtml(p.id)}" type="button">Delete</button>
                    </div>` : ''
                  }
                </div>`;
            }).join('')}
          </div>
        </div>` : ''
      }

      <div class="card">
        <div class="card-head"><h3>Notice Board</h3><span class="tiny muted">${notices.length} notice(s)</span></div>
        ${notices.length === 0
          ? `<div class="empty-state"><span>No notices posted yet.</span></div>`
          : `<div class="stack-sm">${notices.map((n) => renderNoticeCard(n)).join('')}</div>`
        }
      </div>
    `;

    bindNoticeActions(container);
    container.querySelectorAll('[data-poll]').forEach((b) => b.addEventListener('click', async () => {
      try { await fb.votePoll(b.dataset.poll, currentUser.uid, parseInt(b.dataset.opt, 10)); toast('Vote saved'); }
      catch (err) { toast(fb.mapError(err)); }
    }));
    container.querySelectorAll('[data-poll-toggle]').forEach((b) => b.addEventListener('click', async () => {
      try { await fb.togglePollClosed(b.dataset.pollToggle, b.dataset.closed !== '1'); }
      catch (err) { toast(fb.mapError(err)); }
    }));
    container.querySelectorAll('[data-poll-del]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Delete this poll?')) return;
      try { await fb.deletePoll(b.dataset.pollDel); toast('Poll deleted'); }
      catch (err) { toast(fb.mapError(err)); }
    }));
  }

  function renderHubRoutine(container) {
    const days = getRoutineDays();
    const verified = isRoutineVerified();
    const upcomingOv = (cloud.overrides || []).filter((o) => o.date >= getLocalDateStr(new Date())).sort((a, b) => a.date.localeCompare(b.date));

    container.innerHTML = `
      ${upcomingOv.length > 0 ? `
        <div class="card">
          <div class="card-head"><h3>Class Updates (Cancel / Makeup)</h3></div>
          <div class="stack-sm">
            ${upcomingOv.map((o) => {
              const c = COURSE_MAP[o.courseId]?.short || (o.courseId === 'all' ? 'All Classes' : o.courseId);
              return `
                <div class="att-row">
                  <div class="att-info">
                    <div class="att-title">
                      <span class="badge ${o.kind === 'cancel' ? 'danger' : 'accent'}">${o.kind === 'cancel' ? 'Cancelled' : 'Makeup'}</span>
                      <strong>${fmtDateShort(o.date)} · ${escHtml(c)}</strong>
                    </div>
                    <div class="tiny muted">${o.kind === 'makeup' ? `${fmtTime12(o.start)}–${fmtTime12(o.end)} · Rm ${escHtml(o.room)} · ` : ''}${escHtml(o.note || '')}</div>
                  </div>
                  ${isStaff() ? `<button class="icon-btn" style="color:var(--danger)" data-del-ov="${escHtml(o.id)}">×</button>` : ''}
                </div>`;
            }).join('')}
          </div>
        </div>` : ''
      }

      <div class="card">
        <div class="card-head" style="flex-wrap:wrap">
          <div>
            <h3>Section B Routine (Sun–Wed)</h3>
            <div class="tiny ${verified ? 'muted' : ''}" style="${verified ? '' : 'color:var(--warn)'}">
              ${verified ? 'Verified by Admin/CR' : 'Default slots · Admin/CR can edit exact times'}
            </div>
          </div>
          <div class="row-wrap">
            ${isStaff() ? `<button class="btn btn-sm btn-ghost" id="btnEditRoutine" type="button">Edit Routine</button>` : ''}
            <button class="btn btn-sm btn-primary" id="btnExportIcs" type="button">Export .ics</button>
          </div>
        </div>

        <div class="row-between" style="margin-bottom:10px;flex-wrap:wrap">
          <div class="chip-row">
            ${[0, 1, 2, 3].map((d) => `<button type="button" class="chip ${routineDay === d && routineView === 'day' ? 'active' : ''}" data-rday="${d}">${DAY_SHORT[d]}</button>`).join('')}
          </div>
          <div class="seg-bar" style="padding:3px">
            <button type="button" class="seg-btn ${routineView === 'day' ? 'active' : ''}" data-rview="day">Day</button>
            <button type="button" class="seg-btn ${routineView === 'week' ? 'active' : ''}" data-rview="week">Week</button>
          </div>
        </div>

        ${routineView === 'day'
          ? renderDaySlots(days[routineDay] || [])
          : `<div class="grid-2">${[0, 1, 2, 3].map((d) => `<div><div class="tiny muted" style="font-weight:700;margin-bottom:6px;text-transform:uppercase">${DAY_NAMES[d]}</div>${renderDaySlots(days[d] || [])}</div>`).join('')}</div>`
        }
      </div>

      <div class="card">
        <div class="card-head"><h3>Faculty Directory</h3><span class="tiny muted">Synced to Cover Page</span></div>
        <div class="grid-2">
          ${COURSES.map((c) => {
            const f = getFacultyEntry(c.id);
            return `
              <div class="att-row">
                <div class="att-info">
                  <div class="att-title"><span class="c-dot" style="background:${c.color}"></span><strong>${escHtml(c.short)}</strong></div>
                  ${f.name ? `<div style="font-size:13px">${escHtml(f.name)}</div><div class="tiny muted">${escHtml([f.desig, f.room ? 'Rm ' + f.room : '', f.email].filter(Boolean).join(' · '))}</div>` : `<div class="tiny muted">Not added yet</div>`}
                </div>
                ${isStaff() ? `<button class="btn btn-sm btn-ghost" data-edit-fac="${c.id}" type="button">Edit</button>` : ''}
              </div>`;
          }).join('')}
        </div>
      </div>
    `;

    container.querySelectorAll('[data-rday]').forEach((b) => b.addEventListener('click', () => { routineDay = parseInt(b.dataset.rday, 10); routineView = 'day'; renderHubRoutine(container); }));
    container.querySelectorAll('[data-rview]').forEach((b) => b.addEventListener('click', () => { routineView = b.dataset.rview; renderHubRoutine(container); }));
    container.querySelector('#btnExportIcs')?.addEventListener('click', exportRoutineICS);
    container.querySelector('#btnEditRoutine')?.addEventListener('click', () => openRoutineEditor());
    container.querySelectorAll('[data-edit-fac]').forEach((b) => b.addEventListener('click', () => openFacultyModal(b.dataset.editFac)));
    container.querySelectorAll('[data-del-ov]').forEach((b) => b.addEventListener('click', async () => {
      try { await fb.deleteOverride(b.dataset.delOv); toast('Update removed'); } catch (err) { toast(fb.mapError(err)); }
    }));
  }

  function renderDaySlots(slots) {
    if (!slots || slots.length === 0) return '<div class="empty-state tiny">No classes</div>';
    const sorted = [...slots].sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
    let html = '<div class="stack-sm">';
    let breakInserted = false;
    sorted.forEach((s) => {
      if (!breakInserted && toMinutes(s.start) >= 14 * 60 + 30) {
        html += '<div class="routine-break">02:00 PM – 02:30 PM · Break</div>';
        breakInserted = true;
      }
      const c = COURSE_MAP[s.courseId] || { short: s.courseId, name: s.courseId, color: '#38bdf8' };
      html += `
        <div class="routine-slot ${s.isLab ? 'lab' : ''}">
          <div>
            <div class="att-title">
              <span class="c-dot" style="background:${c.color}"></span>
              <strong>${escHtml(c.short)}</strong>
              ${s.isLab ? `<span class="badge warn">LAB · Rm ${escHtml(s.room)}</span>` : `<span class="badge neutral">Room ${escHtml(s.room)}</span>`}
            </div>
            <div class="tiny muted">${escHtml(c.name)}</div>
          </div>
          <div class="mono tiny" style="text-align:right;white-space:nowrap">${fmtTime12(s.start)}<br>${fmtTime12(s.end)}</div>
        </div>`;
    });
    return html + '</div>';
  }

  function renderHubMaterials(container) {
    const shared = (cloud.resources || []).filter((r) => matFilterCourse === 'all' || r.courseId === matFilterCourse);
    const personal = (state.personalLinks || []).filter((r) => matFilterCourse === 'all' || r.courseId === matFilterCourse);

    container.innerHTML = `
      <div class="chip-row">
        <button type="button" class="chip ${matFilterCourse === 'all' ? 'active' : ''}" data-mcourse="all">All</button>
        ${COURSES.map((c) => `<button type="button" class="chip ${matFilterCourse === c.id ? 'active' : ''}" data-mcourse="${c.id}">${c.short}</button>`).join('')}
      </div>

      <div class="card">
        <div class="card-head"><h3>Class Study Materials (Drive / Links)</h3></div>
        ${!currentUser
          ? `<div class="empty-state"><span>Sign in to view links shared by your CR &amp; Admin.</span></div>`
          : shared.length === 0
            ? `<div class="empty-state"><span>No shared materials yet.</span></div>`
            : `<div class="stack-sm">${shared.map((r) => renderLinkRow(r, isStaff(), true)).join('')}</div>`
        }
      </div>

      <div class="card">
        <div class="card-head">
          <h3>My Personal Links</h3>
          <button class="btn btn-sm btn-primary" id="btnAddPersonalLink" type="button">+ Link</button>
        </div>
        ${personal.length === 0
          ? `<div class="empty-state"><span>Save your own YouTube playlists, PDFs, or Drive links here.</span></div>`
          : `<div class="stack-sm">${personal.map((r) => renderLinkRow(r, true, false)).join('')}</div>`
        }
      </div>
    `;

    container.querySelectorAll('[data-mcourse]').forEach((b) => b.addEventListener('click', () => { matFilterCourse = b.dataset.mcourse; renderHubMaterials(container); }));
    container.querySelector('#btnAddPersonalLink')?.addEventListener('click', () => openResourceModal(false));
    container.querySelectorAll('[data-del-res]').forEach((b) => b.addEventListener('click', async () => {
      const id = b.dataset.delRes;
      if (b.dataset.shared === '1') {
        try { await fb.deleteResource(id); toast('Material removed'); } catch (err) { toast(fb.mapError(err)); }
      } else {
        state.personalLinks = state.personalLinks.filter((x) => x.id !== id);
        saveState(); renderHubMaterials(container); toast('Link removed');
      }
    }));
  }

  function renderLinkRow(r, canDel, isShared) {
    const c = COURSE_MAP[r.courseId] || { short: r.courseId || 'General', color: '#94a3b8' };
    const url = safeUrl(r.url);
    return `
      <div class="att-row">
        <div class="att-info">
          <div class="att-title"><span class="c-dot" style="background:${c.color}"></span><strong>${escHtml(r.title)}</strong> <span class="badge neutral">${escHtml(c.short)}</span></div>
          ${r.note ? `<div class="tiny muted">${escHtml(r.note)}</div>` : ''}
        </div>
        <div class="row">
          ${url ? `<a class="btn btn-sm btn-ghost" href="${escHtml(url)}" target="_blank" rel="noopener noreferrer">Open ↗</a>` : ''}
          ${canDel ? `<button class="icon-btn" style="color:var(--danger)" data-del-res="${escHtml(r.id)}" data-shared="${isShared ? '1' : '0'}">×</button>` : ''}
        </div>
      </div>
    `;
  }

  // ========================== STAFF MODALS ==========================
  function openNoticeModal(existing = null) {
    const n = existing || { title: '', body: '', type: 'Notice', courseId: '', due: '', link: '', pinned: false };
    openModal(existing ? 'Edit Notice' : 'Post Class Notice', `
      <form id="noticeForm" class="stack-sm">
        <div class="field"><label>Title</label><input id="nfTitle" class="input" required value="${escHtml(n.title)}" placeholder="e.g. SPL Lab Report 3 Deadline" /></div>
        <div class="grid-2">
          <div class="field"><label>Type</label>
            <select id="nfType" class="select">${['Notice', 'Exam', 'Lab', 'Urgent'].map((t) => `<option ${n.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
          </div>
          <div class="field"><label>Course (optional)</label>
            <select id="nfCourse" class="select"><option value="">General</option>${COURSES.map((c) => `<option value="${c.id}" ${n.courseId === c.id ? 'selected' : ''}>${c.short}</option>`).join('')}</select>
          </div>
        </div>
        <div class="field"><label>Deadline (optional)</label><input id="nfDue" class="input" type="date" value="${escHtml(n.due || '')}" /></div>
        <div class="field"><label>Message</label><textarea id="nfBody" class="textarea" placeholder="Details for Section B...">${escHtml(n.body || '')}</textarea></div>
        <div class="field"><label>Google Drive / Link (optional)</label><input id="nfLink" class="input" type="url" value="${escHtml(n.link || '')}" placeholder="https://..." /></div>
        <label class="row tiny"><input id="nfPin" type="checkbox" ${n.pinned ? 'checked' : ''} /> Pin to top</label>
        <button class="btn btn-primary w-full" type="submit">${existing ? 'Save Notice' : 'Publish to Class'}</button>
      </form>
    `, (body) => {
      body.querySelector('#noticeForm').onsubmit = async (e) => {
        e.preventDefault();
        const data = {
          title: body.querySelector('#nfTitle').value.trim(),
          type: body.querySelector('#nfType').value,
          courseId: body.querySelector('#nfCourse').value,
          due: body.querySelector('#nfDue').value,
          body: body.querySelector('#nfBody').value.trim(),
          link: safeUrl(body.querySelector('#nfLink').value),
          pinned: body.querySelector('#nfPin').checked,
          author: state.profile?.name || currentUser?.displayName || (isAdmin() ? 'Admin' : 'CR')
        };
        try {
          if (existing) await fb.updateNotice(existing.id, data);
          else await fb.addNotice(data);
          closeModal(); toast(existing ? 'Notice updated' : 'Notice published!');
        } catch (err) { toast(fb.mapError(err)); }
      };
    });
  }

  function openPollModal() {
    openModal('Create Quick Poll', `
      <form id="pollForm" class="stack-sm">
        <div class="field"><label>Question</label><input id="pfQ" class="input" required placeholder="e.g. Shift Tuesday makeup class?" /></div>
        <div class="field"><label>Options (one per line, 2–6 options)</label><textarea id="pfOpts" class="textarea" required placeholder="Yes, morning&#10;No, keep regular&#10;Wednesday instead"></textarea></div>
        <button class="btn btn-primary w-full" type="submit">Publish Poll</button>
      </form>
    `, (body) => {
      body.querySelector('#pollForm').onsubmit = async (e) => {
        e.preventDefault();
        const q = body.querySelector('#pfQ').value.trim();
        const opts = body.querySelector('#pfOpts').value.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 6);
        if (!q || opts.length < 2) return toast('Enter a question and at least 2 options');
        try {
          await fb.addPoll(q, opts, state.profile?.name || currentUser?.displayName || 'CR', currentUser.uid);
          closeModal(); toast('Poll published!');
        } catch (err) { toast(fb.mapError(err)); }
      };
    });
  }

  function openResourceModal(shared = true) {
    openModal(shared ? 'Add Class Material' : 'Add Personal Link', `
      <form id="resForm" class="stack-sm">
        <div class="field"><label>Title</label><input id="rfTitle" class="input" required placeholder="e.g. SPL Lecture Slides Folder" /></div>
        <div class="field"><label>Course</label><select id="rfCourse" class="select">${COURSES.map((c) => `<option value="${c.id}">${c.short}</option>`).join('')}</select></div>
        <div class="field"><label>URL (Google Drive / YouTube / PDF)</label><input id="rfUrl" class="input" type="url" required placeholder="https://..." /></div>
        <div class="field"><label>Note (optional)</label><input id="rfNote" class="input" placeholder="e.g. Midterm chapters 1–4" /></div>
        <button class="btn btn-primary w-full" type="submit">${shared ? 'Share with Class' : 'Save Link'}</button>
      </form>
    `, (body) => {
      body.querySelector('#resForm').onsubmit = async (e) => {
        e.preventDefault();
        const url = safeUrl(body.querySelector('#rfUrl').value);
        if (!url) return toast('Please enter a valid http/https URL');
        const item = {
          title: body.querySelector('#rfTitle').value.trim(),
          courseId: body.querySelector('#rfCourse').value,
          url,
          note: body.querySelector('#rfNote').value.trim()
        };
        if (shared) {
          try { await fb.addResource(item); closeModal(); toast('Shared with class!'); }
          catch (err) { toast(fb.mapError(err)); }
        } else {
          state.personalLinks.unshift({ id: genId(), ...item });
          saveState(); closeModal(); renderActiveView(); toast('Link saved!');
        }
      };
    });
  }

  function openOverrideModal() {
    openModal('Class Cancel / Makeup Update', `
      <form id="ovForm" class="stack-sm">
        <div class="grid-2">
          <div class="field"><label>Date</label><input id="ovDate" class="input" type="date" value="${getLocalDateStr()}" required /></div>
          <div class="field"><label>Type</label>
            <select id="ovKind" class="select"><option value="cancel">Cancel Class</option><option value="makeup">Add Makeup Class</option></select>
          </div>
        </div>
        <div class="field"><label>Course</label>
          <select id="ovCourse" class="select">
            <option value="all">All Classes (cancel only)</option>
            ${COURSES.map((c) => `<option value="${c.id}">${c.short}</option>`).join('')}
          </select>
        </div>
        <div id="ovMakeupBox" class="stack-sm hidden">
          <div class="grid-3">
            <div class="field"><label>Start</label><input id="ovStart" class="input" type="time" value="12:00" /></div>
            <div class="field"><label>End</label><input id="ovEnd" class="input" type="time" value="13:00" /></div>
            <div class="field"><label>Room</label><input id="ovRoom" class="input" value="706" /></div>
          </div>
          <label class="row tiny"><input id="ovLab" type="checkbox" /> Is Lab Session</label>
        </div>
        <div class="field"><label>Reason / Note</label><input id="ovNote" class="input" placeholder="e.g. Teacher on leave / Rescheduled" /></div>
        <button class="btn btn-primary w-full" type="submit">Publish Update</button>
      </form>
    `, (body) => {
      const kindSel = body.querySelector('#ovKind');
      const box = body.querySelector('#ovMakeupBox');
      kindSel.onchange = () => box.classList.toggle('hidden', kindSel.value !== 'makeup');
      body.querySelector('#ovForm').onsubmit = async (e) => {
        e.preventDefault();
        const kind = kindSel.value;
        const courseId = body.querySelector('#ovCourse').value;
        if (kind === 'makeup' && courseId === 'all') return toast('Pick a specific course for a makeup class');
        const data = {
          date: body.querySelector('#ovDate').value,
          kind, courseId,
          note: body.querySelector('#ovNote').value.trim()
        };
        if (kind === 'makeup') {
          data.start = body.querySelector('#ovStart').value;
          data.end = body.querySelector('#ovEnd').value;
          data.room = body.querySelector('#ovRoom').value.trim() || 'TBA';
          data.isLab = body.querySelector('#ovLab').checked;
        }
        try { await fb.addOverride(data); closeModal(); toast('Class update live for everyone!'); }
        catch (err) { toast(fb.mapError(err)); }
      };
    });
  }

  function openRoutineEditor() {
    const draft = JSON.parse(JSON.stringify(getRoutineDays()));
    let editDay = routineDay;

    const renderEditor = (body) => {
      const slots = draft[editDay] || [];
      body.innerHTML = `
        <div class="chip-row">${[0, 1, 2, 3].map((d) => `<button type="button" class="chip ${editDay === d ? 'active' : ''}" data-edday="${d}">${DAY_SHORT[d]}</button>`).join('')}</div>
        <div class="stack-sm">
          ${slots.map((s, i) => `
            <div class="att-row" style="align-items:flex-end">
              <div class="field" style="flex:1;min-width:110px"><label>Course</label>
                <select class="select" data-es="${i}" data-ef="courseId">${COURSES.map((c) => `<option value="${c.id}" ${s.courseId === c.id ? 'selected' : ''}>${c.short}</option>`).join('')}</select>
              </div>
              <div class="field" style="width:96px"><label>Start</label><input class="input" type="time" data-es="${i}" data-ef="start" value="${s.start}" /></div>
              <div class="field" style="width:96px"><label>End</label><input class="input" type="time" data-es="${i}" data-ef="end" value="${s.end}" /></div>
              <div class="field" style="width:68px"><label>Room</label><input class="input" data-es="${i}" data-ef="room" value="${escHtml(s.room)}" /></div>
              <label class="row tiny" style="padding-bottom:8px"><input type="checkbox" data-es="${i}" data-ef="isLab" ${s.isLab ? 'checked' : ''} /> Lab</label>
              <button class="icon-btn" style="color:var(--danger)" data-edel="${i}" type="button">×</button>
            </div>`).join('')}
        </div>
        <button class="btn btn-sm btn-ghost w-full" id="btnAddSlot" type="button">+ Add Slot to ${DAY_NAMES[editDay]}</button>
        <button class="btn btn-primary w-full" id="btnSaveRoutine" type="button">Save &amp; Sync to Class</button>
      `;
      body.querySelectorAll('[data-edday]').forEach((b) => b.onclick = () => { editDay = parseInt(b.dataset.edday, 10); renderEditor(body); });
      body.querySelectorAll('[data-es]').forEach((inp) => {
        inp.onchange = () => {
          const idx = parseInt(inp.dataset.es, 10);
          const f = inp.dataset.ef;
          draft[editDay][idx][f] = f === 'isLab' ? inp.checked : inp.value;
        };
      });
      body.querySelectorAll('[data-edel]').forEach((b) => b.onclick = () => { draft[editDay].splice(parseInt(b.dataset.edel, 10), 1); renderEditor(body); });
      body.querySelector('#btnAddSlot').onclick = () => {
        draft[editDay] = draft[editDay] || [];
        draft[editDay].push({ courseId: 'spl', start: '12:00', end: '13:00', room: editDay === 1 ? '713' : editDay === 3 ? '714' : '706', isLab: false });
        renderEditor(body);
      };
      body.querySelector('#btnSaveRoutine').onclick = async () => {
        try {
          await fb.saveSharedRoutine(draft, state.profile?.name || currentUser?.displayName || 'CR');
          closeModal(); toast('Section B routine synced to all students!');
        } catch (err) { toast(fb.mapError(err)); }
      };
    };
    openModal('Edit Shared Routine', '', renderEditor);
  }

  function openFacultyModal(courseId) {
    const c = COURSE_MAP[courseId];
    const f = getFacultyEntry(courseId);
    openModal(`Faculty — ${c.short}`, `
      <form id="facForm" class="stack-sm">
        <div class="field"><label>Teacher Name</label><input id="ffName" class="input" value="${escHtml(f.name)}" placeholder="Full name" /></div>
        <div class="field"><label>Designation</label><input id="ffDesig" class="input" value="${escHtml(f.desig)}" placeholder="e.g. Lecturer / Assistant Professor" /></div>
        <div class="grid-2">
          <div class="field"><label>Room / Desk</label><input id="ffRoom" class="input" value="${escHtml(f.room)}" /></div>
          <div class="field"><label>Email (optional)</label><input id="ffEmail" class="input" type="email" value="${escHtml(f.email)}" /></div>
        </div>
        <button class="btn btn-primary w-full" type="submit">Save for Class</button>
      </form>
    `, (body) => {
      body.querySelector('#facForm').onsubmit = async (e) => {
        e.preventDefault();
        const entries = { ...(cloud.faculty?.entries || {}) };
        entries[courseId] = {
          name: body.querySelector('#ffName').value.trim(),
          desig: body.querySelector('#ffDesig').value.trim(),
          room: body.querySelector('#ffRoom').value.trim(),
          email: body.querySelector('#ffEmail').value.trim()
        };
        try {
          await fb.saveSharedFaculty(entries, state.profile?.name || currentUser?.displayName || 'CR');
          closeModal(); toast(`${c.short} faculty updated!`);
        } catch (err) { toast(fb.mapError(err)); }
      };
    });
  }

  // .ics Calendar Export
  function exportRoutineICS() {
    const days = getRoutineDays();
    const icsDay = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
    const pad2 = (n) => String(n).padStart(2, '0');
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//DIIT CSE 26B Hub//EN',
      'CALSCALE:GREGORIAN',
      'X-WR-CALNAME:DIIT CSE 26B Routine',
      'X-WR-TIMEZONE:Asia/Dhaka'
    ];
    const now = new Date();
    [0, 1, 2, 3].forEach((dayIdx) => {
      const slots = days[dayIdx] || [];
      const d = new Date(now);
      const diff = (dayIdx - d.getDay() + 7) % 7;
      d.setDate(d.getDate() + diff);
      const ymd = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
      slots.forEach((s, i) => {
        const c = COURSE_MAP[s.courseId] || { short: s.courseId, name: s.courseId };
        const st = s.start.replace(':', '') + '00';
        const en = s.end.replace(':', '') + '00';
        lines.push(
          'BEGIN:VEVENT',
          `UID:diit26b-${dayIdx}-${i}-${s.courseId}@cse26b`,
          `DTSTART:${ymd}T${st}`,
          `DTEND:${ymd}T${en}`,
          `RRULE:FREQ=WEEKLY;BYDAY=${icsDay[dayIdx]};COUNT=18`,
          `SUMMARY:${c.short}${s.isLab ? ' (LAB)' : ''}`,
          `LOCATION:DIIT Room ${s.room}`,
          `DESCRIPTION:${c.name} — CSE 26th Batch, Section B`,
          'BEGIN:VALARM',
          'TRIGGER:-PT15M',
          'ACTION:DISPLAY',
          `DESCRIPTION:${c.short} starts in 15 minutes (Room ${s.room})`,
          'END:VALARM',
          'END:VEVENT'
        );
      });
    });
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'DIIT-CSE26B-Routine.ics';
    a.click();
    toast('Downloaded DIIT-CSE26B-Routine.ics');
  }

  // ========================== TOOLS VIEW ==========================
  function renderTools() {
    const el = document.getElementById('view-tools');
    el.innerHTML = `
      <div class="grid-2">
        <button class="tool-tile" id="toolCover" type="button">
          <div><strong>Lab Cover Page Generator</strong><div class="tiny muted">Printable white A4 DIIT cover page</div></div>
          <span class="badge accent">PDF / Print</span>
        </button>
        <button class="tool-tile" id="toolCalc" type="button">
          <div><strong>SGPA &amp; Target Marks</strong><div class="tiny muted">BD 4.00 scale + Final exam target</div></div>
          <span class="badge neutral">Calculator</span>
        </button>
        <button class="tool-tile" id="toolPomo" type="button">
          <div><strong>Pomodoro Focus Timer</strong><div class="tiny muted">25 / 5 / 15 min timer with chime</div></div>
          <span class="badge neutral">Focus</span>
        </button>
        <button class="tool-tile" id="toolBackup" type="button">
          <div><strong>Backup &amp; Restore</strong><div class="tiny muted">Export / Import JSON or clear data</div></div>
          <span class="badge neutral">Data</span>
        </button>
      </div>

      <div class="card">
        <div class="card-head"><h3>Scratchpad</h3><span class="tiny muted">Auto-saved</span></div>
        <textarea id="scratchInput" class="textarea" style="min-height:110px" placeholder="Quick rough notes, formulas, reminders...">${escHtml(state.scratchpad || '')}</textarea>
      </div>

      <div class="card">
        <div class="card-head"><h3>Account &amp; Profile</h3></div>
        <div class="stack-sm">
          <div class="att-row">
            <div class="att-info">
              <strong>${currentUser ? escHtml(currentUser.displayName || currentUser.email) : 'Offline / Local Mode'}</strong>
              <div class="tiny muted">${currentUser ? escHtml(currentUser.email || '') : 'Data is saved only in this browser.'}</div>
            </div>
            ${currentUser
              ? `<button id="btnSignOut" class="btn btn-sm btn-danger" type="button">Sign Out</button>`
              : `<button id="btnSignInTools" class="btn btn-sm btn-primary" type="button">Sign In</button>`
            }
          </div>
          <div class="att-row">
            <div class="att-info">
              <strong>My Student Profile (for Cover Page)</strong>
              <div class="tiny muted">${state.profile?.name ? `${escHtml(state.profile.name)} · ID: ${escHtml(state.profile.studentId || '—')}` : 'Not set yet'}</div>
            </div>
            <button id="btnEditProfile" class="btn btn-sm btn-ghost" type="button">Edit</button>
          </div>
          <div class="att-row">
            <div class="att-info">
              <strong>Install App (Home Screen)</strong>
              <div class="tiny muted">Opens fullscreen like a native app &amp; works offline</div>
            </div>
            <button id="btnInstallTools" class="btn btn-sm btn-ghost" type="button">Install</button>
          </div>
          ${currentUser && isAdmin() ? `
            <div class="att-row" style="border-color:rgba(129,140,248,0.45)">
              <div class="att-info"><strong>Admin Panel · Manage CRs</strong><div class="tiny muted">${(cloud.roles?.crEmails || []).length} CR email(s) assigned</div></div>
              <button id="btnManageCRs" class="btn btn-sm btn-primary" type="button">Manage CRs</button>
            </div>` : ''
          }
          ${currentUser && !cloud.roles?.adminUid ? `
            <div class="att-row">
              <div class="att-info"><strong>First-Time Admin Setup</strong><div class="tiny muted">Only the admin email in Firestore rules can claim this</div></div>
              <button id="btnClaimAdmin" class="btn btn-sm btn-ghost" type="button">Claim Admin</button>
            </div>` : ''
          }
        </div>
      </div>

      <!-- About / Creator Section (English Only, Strictly Name, ID, Batch & Section) -->
      <div class="about-card">
        <div class="tiny muted" style="text-transform:uppercase;letter-spacing:0.08em">About · Creator</div>
        <div class="about-name">Junayed Fardin</div>
        <div class="about-id">Student ID: 260056</div>
        <div class="tiny muted">CSE 26th Batch · Section B</div>
        <div class="tiny muted">Daffodil Institute of IT (DIIT)</div>
      </div>
    `;

    el.querySelector('#toolCover').onclick = () => openCoverModal();
    el.querySelector('#toolCalc').onclick = () => openCalcModal();
    el.querySelector('#toolPomo').onclick = () => openPomoModal();
    el.querySelector('#toolBackup').onclick = () => openBackupModal();
    el.querySelector('#btnEditProfile').onclick = () => openProfileModal();
    el.querySelector('#btnInstallTools').onclick = () => triggerInstall();
    el.querySelector('#btnSignInTools')?.addEventListener('click', () => showAuthGate());
    el.querySelector('#btnSignOut')?.addEventListener('click', handleSignOut);
    el.querySelector('#btnManageCRs')?.addEventListener('click', () => openCrManagerModal());
    el.querySelector('#btnClaimAdmin')?.addEventListener('click', async () => {
      try {
        await fb.claimAdmin(currentUser.uid, cloud.roles?.crEmails || []);
        toast('Admin panel unlocked!');
      } catch (err) {
        toast('Only the designated admin email in Firestore rules can claim admin.');
      }
    });

    let scratchTimer = null;
    el.querySelector('#scratchInput').addEventListener('input', (e) => {
      state.scratchpad = e.target.value;
      clearTimeout(scratchTimer);
      scratchTimer = setTimeout(() => saveState(), 500);
    });
  }

  function openProfileModal() {
    openModal('My Student Profile', `
      <p class="tiny muted" style="margin:0">Used to auto-fill your printable Lab Report Cover Page. Does not change the app creator section.</p>
      <form id="profForm" class="stack-sm">
        <div class="field"><label>Your Full Name</label><input id="prName" class="input" value="${escHtml(state.profile?.name || '')}" placeholder="e.g. Your Name" /></div>
        <div class="field"><label>Your Student ID / Roll</label><input id="prId" class="input" value="${escHtml(state.profile?.studentId || '')}" placeholder="e.g. 2600XX" /></div>
        <button class="btn btn-primary w-full" type="submit">Save Profile</button>
      </form>
    `, (body) => {
      body.querySelector('#profForm').onsubmit = (e) => {
        e.preventDefault();
        state.profile = { name: body.querySelector('#prName').value.trim(), studentId: body.querySelector('#prId').value.trim() };
        saveState(); closeModal(); updateTopBar(); renderActiveView(); toast('Profile saved');
      };
    });
  }

  function openCrManagerModal() {
    const list = cloud.roles?.crEmails || [];
    openModal('Manage CR Accounts (Admin Only)', `
      <p class="tiny muted" style="margin:0">Enter lowercase Google emails of your 2 CRs (one per line). They immediately get Notice, Poll, Routine, Material, and Class Baseline access when signed in.</p>
      <form id="crMgrForm" class="stack-sm">
        <textarea id="crEmailsInput" class="textarea" placeholder="cr1@gmail.com&#10;cr2@gmail.com">${escHtml(list.join('\n'))}</textarea>
        <button class="btn btn-primary w-full" type="submit">Save CR List</button>
      </form>
    `, (body) => {
      body.querySelector('#crMgrForm').onsubmit = async (e) => {
        e.preventDefault();
        const emails = body.querySelector('#crEmailsInput').value.split('\n').map((s) => s.trim().toLowerCase()).filter(Boolean);
        try {
          await fb.saveCrEmails(currentUser.uid, emails);
          closeModal(); toast(`Saved ${emails.length} CR email(s)`);
        } catch (err) { toast(fb.mapError(err)); }
      };
    });
  }

  function openCoverModal() {
    const defaultCourse = 'spl_lab';
    const fac = getFacultyEntry(defaultCourse);
    openModal('Lab Report Cover Page (A4)', `
      <form id="coverForm" class="stack-sm">
        <div class="grid-2">
          <div class="field"><label>Document Type</label>
            <select id="cvType" class="select"><option>LAB REPORT</option><option>ASSIGNMENT</option><option>PROJECT REPORT</option></select>
          </div>
          <div class="field"><label>Number</label><input id="cvNum" class="input" value="01" placeholder="e.g. 01" /></div>
        </div>
        <div class="field"><label>Course</label>
          <select id="cvCourse" class="select">${COURSES.map((c) => `<option value="${c.id}" ${c.id === defaultCourse ? 'selected' : ''}>${c.name} (${c.short})</option>`).join('')}</select>
        </div>
        <div class="field"><label>Report / Assignment Title</label><input id="cvTitle" class="input" placeholder="e.g. Implementation of Loops in C" required /></div>
        <div class="grid-2">
          <div class="field"><label>Your Name</label><input id="cvSName" class="input" value="${escHtml(state.profile?.name || '')}" required /></div>
          <div class="field"><label>Student ID</label><input id="cvSId" class="input" value="${escHtml(state.profile?.studentId || '')}" required /></div>
        </div>
        <div class="grid-2">
          <div class="field"><label>Teacher Name</label><input id="cvTName" class="input" value="${escHtml(fac.name || '')}" placeholder="Faculty name" /></div>
          <div class="field"><label>Designation</label><input id="cvTDesig" class="input" value="${escHtml(fac.desig || 'Lecturer')}" /></div>
        </div>
        <div class="field"><label>Submission Date</label><input id="cvDate" class="input" type="date" value="${getLocalDateStr()}" /></div>
        <button class="btn btn-primary w-full" type="submit">Print / Save as PDF</button>
      </form>
    `, (body) => {
      body.querySelector('#cvCourse').onchange = (e) => {
        const f = getFacultyEntry(e.target.value);
        if (f.name) body.querySelector('#cvTName').value = f.name;
        if (f.desig) body.querySelector('#cvTDesig').value = f.desig;
      };
      body.querySelector('#coverForm').onsubmit = (e) => {
        e.preventDefault();
        const cid = body.querySelector('#cvCourse').value;
        const c = COURSE_MAP[cid];
        const dateVal = body.querySelector('#cvDate').value || '';
        const printArea = document.getElementById('printCoverArea');
        printArea.innerHTML = `
          <div class="a4-frame"><div class="a4-inner">
            <div>
              <h1 class="a4-uni">Daffodil Institute of IT (DIIT)</h1>
              <p class="a4-dept">Department of Computer Science &amp; Engineering</p>
              <div class="a4-badge">${escHtml(body.querySelector('#cvType').value)} #${escHtml(body.querySelector('#cvNum').value)}</div>
            </div>
            <div>
              <div class="a4-sub"><strong>Course:</strong> ${escHtml(c.name)}</div>
              <div class="a4-title">${escHtml(body.querySelector('#cvTitle').value)}</div>
            </div>
            <div>
              <div class="a4-boxes">
                <div class="a4-box">
                  <h4>Submitted By</h4>
                  <div><strong>Name:</strong> ${escHtml(body.querySelector('#cvSName').value)}</div>
                  <div><strong>ID:</strong> ${escHtml(body.querySelector('#cvSId').value)}</div>
                  <div><strong>Batch:</strong> 26th · <strong>Section:</strong> B</div>
                  <div><strong>Program:</strong> B.Sc. in CSE (1st Sem)</div>
                </div>
                <div class="a4-box">
                  <h4>Submitted To</h4>
                  <div><strong>${escHtml(body.querySelector('#cvTName').value || 'Course Teacher')}</strong></div>
                  <div>${escHtml(body.querySelector('#cvTDesig').value)}</div>
                  <div>Department of CSE</div>
                  <div>Daffodil Institute of IT (DIIT)</div>
                </div>
              </div>
              <div class="a4-date"><strong>Date of Submission:</strong> ${fmtDateShort(dateVal)} ${dateVal.slice(0, 4)}</div>
            </div>
          </div></div>`;
        closeModal();
        setTimeout(() => window.print(), 180);
      };
    });
  }

  function marksToGrade(m) {
    const val = parseFloat(m);
    if (isNaN(val)) return null;
    return BD_SCALE.find((g) => val >= g.min) || BD_SCALE[BD_SCALE.length - 1];
  }

  function openCalcModal() {
    const render = (body) => {
      body.innerHTML = `
        <div class="seg-mini">
          <button type="button" class="seg-btn ${toolsCalcTab === 'sgpa' ? 'active' : ''}" id="cTabSgpa">SGPA (BD 4.00)</button>
          <button type="button" class="seg-btn ${toolsCalcTab === 'target' ? 'active' : ''}" id="cTabTarget">Target Final</button>
        </div>
        <div id="calcBody" class="stack-sm"></div>
      `;
      body.querySelector('#cTabSgpa').onclick = () => { toolsCalcTab = 'sgpa'; render(body); };
      body.querySelector('#cTabTarget').onclick = () => { toolsCalcTab = 'target'; render(body); };
      const box = body.querySelector('#calcBody');

      if (toolsCalcTab === 'sgpa') {
        const calcRes = () => {
          let pts = 0, creds = 0;
          COURSES.forEach((c) => {
            const g = state.grades?.[c.id] || { credits: c.credits, marks: '' };
            const cr = parseFloat(g.credits);
            const row = marksToGrade(g.marks);
            if (row && !isNaN(cr) && cr > 0) { pts += row.gp * cr; creds += cr; }
          });
          return creds > 0 ? { sgpa: (pts / creds).toFixed(2), creds } : { sgpa: '—', creds: 0 };
        };
        const r = calcRes();
        box.innerHTML = `
          <div class="callout safe row-between"><span>Estimated SGPA</span><strong id="sgpaOut" class="mono" style="font-size:18px">${r.sgpa}</strong></div>
          <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Course</th><th>Credits</th><th>Marks (0–100)</th><th>Grade</th></tr></thead><tbody>
            ${COURSES.map((c) => {
              const g = state.grades?.[c.id] || { credits: c.credits, marks: '' };
              const gr = marksToGrade(g.marks);
              return `<tr><td><strong>${c.short}</strong></td>
                <td><input class="input" style="width:68px;padding:5px" type="number" step="0.5" min="0" data-gcr="${c.id}" value="${g.credits}" /></td>
                <td><input class="input" style="width:76px;padding:5px" type="number" min="0" max="100" data-gmk="${c.id}" value="${escHtml(g.marks)}" placeholder="—" /></td>
                <td class="mono" id="gr_${c.id}">${gr ? `${gr.grade} (${gr.gp.toFixed(2)})` : '—'}</td></tr>`;
            }).join('')}
          </tbody></table></div>
          <p class="tiny muted" style="margin:0">Uses standard Bangladesh 4.00 scale (80+ A+ 4.00, 75 A 3.75, 70 A- 3.50, down to 40 D 2.00).</p>
        `;
        box.querySelectorAll('[data-gcr],[data-gmk]').forEach((inp) => inp.addEventListener('input', () => {
          const cid = inp.dataset.gcr || inp.dataset.gmk;
          state.grades[cid] = state.grades[cid] || { credits: COURSE_MAP[cid].credits, marks: '' };
          if (inp.dataset.gcr) state.grades[cid].credits = inp.value;
          else state.grades[cid].marks = inp.value;
          const gr = marksToGrade(state.grades[cid].marks);
          box.querySelector(`#gr_${cid}`).textContent = gr ? `${gr.grade} (${gr.gp.toFixed(2)})` : '—';
          box.querySelector('#sgpaOut').textContent = calcRes().sgpa;
          saveState();
        }));
      } else {
        const tc = state.targetCalc || blankState().targetCalc;
        const w = tc.weights, s = tc.scores;
        const updateTarget = () => {
          const wTot = ['att', 'quiz', 'mid', 'assign', 'final'].reduce((a, k) => a + (parseFloat(w[k]) || 0), 0);
          const earned = ['att', 'quiz', 'mid', 'assign'].reduce((a, k) => a + (parseFloat(s[k]) || 0), 0);
          const wFinal = parseFloat(w.final) || 0;
          const tgt = ((parseFloat(tc.targetPct) || 80) / 100) * wTot;
          const need = tgt - earned;
          const out = box.querySelector('#tgtOut');
          if (wFinal <= 0) { out.className = 'callout warn'; out.textContent = 'Set Final weight above 0.'; return; }
          if (need <= 0) { out.className = 'callout safe'; out.textContent = `Target secured! Earned ${earned.toFixed(1)} / ${wTot} (target ${tgt.toFixed(1)}).`; }
          else if (need > wFinal) { out.className = 'callout danger'; out.textContent = `Not reachable: need ${need.toFixed(1)} / ${wFinal} on Final (earned ${earned.toFixed(1)}).`; }
          else { out.className = 'callout safe'; out.textContent = `Need ${need.toFixed(1)} / ${wFinal} on Final (${((need / wFinal) * 100).toFixed(1)}%) to hit ${tc.targetPct}%.`; }
        };
        box.innerHTML = `
          <div id="tgtOut" class="callout">Enter marks earned so far.</div>
          <div class="field"><label>Target Grade / %</label>
            <select id="tPctSel" class="select">${BD_SCALE.filter((x) => x.min >= 40).map((x) => `<option value="${x.min}" ${Number(tc.targetPct) === x.min ? 'selected' : ''}>${x.grade} (${x.min}% · ${x.gp.toFixed(2)})</option>`).join('')}</select>
          </div>
          <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Component</th><th>Max Weight</th><th>Your Marks</th></tr></thead><tbody>
            ${[['att', 'Attendance'], ['quiz', 'Quiz / CT'], ['mid', 'Midterm'], ['assign', 'Assignment / Lab']].map(([k, lbl]) => `
              <tr><td>${lbl}</td>
              <td><input class="input" style="width:70px;padding:5px" type="number" data-tw="${k}" value="${w[k]}" /></td>
              <td><input class="input" style="width:80px;padding:5px" type="number" step="0.5" data-ts="${k}" value="${escHtml(s[k])}" placeholder="0" /></td></tr>
            `).join('')}
            <tr><td><strong>Final Exam</strong></td><td><input class="input" style="width:70px;padding:5px" type="number" data-tw="final" value="${w.final}" /></td><td class="tiny muted">Calculated</td></tr>
          </tbody></table></div>
        `;
        updateTarget();
        box.querySelector('#tPctSel').onchange = (e) => { tc.targetPct = Number(e.target.value); updateTarget(); saveState(); };
        box.querySelectorAll('[data-tw]').forEach((i) => i.oninput = () => { w[i.dataset.tw] = parseFloat(i.value) || 0; updateTarget(); saveState(); });
        box.querySelectorAll('[data-ts]').forEach((i) => i.oninput = () => { s[i.dataset.ts] = i.value; updateTarget(); saveState(); });
      }
    };
    openModal('SGPA & Target Marks Calculator', '', render);
  }

  function playChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.frequency.value = freq; osc.type = 'sine';
        gain.gain.setValueAtTime(0.08, ctx.currentTime + i * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.14 + 0.35);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.14); osc.stop(ctx.currentTime + i * 0.14 + 0.4);
      });
    } catch {}
  }

  function openPomoModal() {
    const circ = 2 * Math.PI * 74;
    const render = (body) => {
      const total = pomo.durations[pomo.mode];
      const offset = circ * (1 - pomo.left / total);
      const mm = String(Math.floor(pomo.left / 60)).padStart(2, '0');
      const ss = String(pomo.left % 60).padStart(2, '0');
      body.innerHTML = `
        <div class="seg-bar">
          ${[['focus', 'Focus 25m'], ['short', 'Short 5m'], ['long', 'Long 15m']].map(([m, l]) =>
            `<button type="button" class="seg-btn ${pomo.mode === m ? 'active' : ''}" data-pm="${m}">${l}</button>`
          ).join('')}
        </div>
        <div class="pomo-wrap">
          <div class="pomo-ring">
            <svg viewBox="0 0 170 170">
              <circle cx="85" cy="85" r="74" fill="none" stroke="rgba(148,163,184,0.16)" stroke-width="9"/>
              <circle id="pomoArc" cx="85" cy="85" r="74" fill="none" stroke="var(--accent)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${offset}"/>
            </svg>
            <div class="pomo-time" id="pomoTime">${mm}:${ss}</div>
          </div>
          <div class="row">
            <button id="pomoToggle" class="btn btn-primary" type="button">${pomo.running ? 'Pause' : 'Start'}</button>
            <button id="pomoReset" class="btn btn-ghost" type="button">Reset</button>
          </div>
        </div>
      `;
      body.querySelectorAll('[data-pm]').forEach((b) => b.onclick = () => {
        clearInterval(pomo.timer); pomo.running = false; pomo.mode = b.dataset.pm; pomo.left = pomo.durations[pomo.mode]; render(body);
      });
      body.querySelector('#pomoReset').onclick = () => {
        clearInterval(pomo.timer); pomo.running = false; pomo.left = pomo.durations[pomo.mode]; render(body);
      };
      body.querySelector('#pomoToggle').onclick = () => {
        if (pomo.running) { clearInterval(pomo.timer); pomo.running = false; render(body); return; }
        pomo.running = true;
        pomo.timer = setInterval(() => {
          pomo.left--;
          if (pomo.left <= 0) {
            clearInterval(pomo.timer); pomo.running = false; pomo.left = pomo.durations[pomo.mode];
            playChime(); toast('Timer finished!');
          }
          const tEl = document.getElementById('pomoTime'), aEl = document.getElementById('pomoArc');
          if (tEl && aEl) {
            tEl.textContent = `${String(Math.floor(pomo.left / 60)).padStart(2, '0')}:${String(pomo.left % 60).padStart(2, '0')}`;
            aEl.setAttribute('stroke-dashoffset', String(circ * (1 - pomo.left / pomo.durations[pomo.mode])));
          }
        }, 1000);
        render(body);
      };
    };
    openModal('Pomodoro Focus Timer', '', render);
  }

  function openBackupModal() {
    openModal('Backup & Restore', `
      <p class="tiny muted" style="margin:0">Download a JSON backup of your personal tasks, attendance logs, baselines, links, grades, and notes.</p>
      <div class="grid-2">
        <button id="bkExport" class="btn btn-primary" type="button">Export JSON</button>
        <button id="bkCopy" class="btn btn-ghost" type="button">Copy JSON</button>
      </div>
      <div class="field"><label>Restore from JSON file</label><input id="bkFile" class="input" type="file" accept=".json,application/json" /></div>
      <div class="divider"><span>danger zone</span></div>
      <button id="bkReset" class="btn btn-danger w-full" type="button">Clear All My Data</button>
    `, (body) => {
      body.querySelector('#bkExport').onclick = () => {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = `cse26b-backup-${getLocalDateStr()}.json`; a.click();
        toast('Backup downloaded');
      };
      body.querySelector('#bkCopy').onclick = async () => {
        try { await navigator.clipboard.writeText(JSON.stringify(state)); toast('Copied JSON to clipboard'); }
        catch { toast('Copy blocked — use Export JSON instead'); }
      };
      body.querySelector('#bkFile').onchange = (e) => {
        const f = e.target.files[0]; if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          try {
            const parsed = JSON.parse(r.result);
            state = { ...blankState(), ...parsed, modeChosen: state.modeChosen };
            saveState(); closeModal(); renderActiveView(); toast('Backup restored!');
          } catch { toast('Invalid JSON backup file'); }
        };
        r.readAsText(f);
      };
      body.querySelector('#bkReset').onclick = () => {
        if (!confirm('Clear all your personal tasks, attendance logs, grades, and notes?')) return;
        const mode = state.modeChosen;
        state = blankState(); state.modeChosen = mode;
        saveState(); closeModal(); renderActiveView(); toast('Personal data cleared');
      };
    });
  }

  // ========================== AUTH & FIREBASE SYNC ==========================
  function showAuthGate() {
    document.getElementById('authError').classList.add('hidden');
    document.getElementById('authInfo').classList.add('hidden');
    const inApp = /FBAN|FBAV|Instagram|WhatsApp|Messenger|Line\//i.test(navigator.userAgent || '');
    document.getElementById('inAppWarning').classList.toggle('hidden', !inApp);
    document.getElementById('authGate').classList.remove('hidden');
  }

  function hideAuthGate() {
    document.getElementById('authGate').classList.add('hidden');
  }

  function showAuthMsg(id, msg) {
    const el = document.getElementById(id);
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  async function handleSignOut() {
    if (!fb) return;
    clearTimeout(saveTimer);
    if (navigator.onLine) await flushCloudSave();
    await fb.signOutUser();
    currentUser = null;
    initialUserDocHandled = false;
    syncStatus = 'local';
    state.modeChosen = 'offline';
    saveState(true);
    updateTopBar(); buildNav(); renderActiveView();
    toast('Signed out (now in Local Mode)');
  }

  function mergeStates(localSt, cloudSt) {
    const taskMap = new Map();
    [...(cloudSt.tasks || []), ...(localSt.tasks || [])].forEach((t) => taskMap.set(t.id, t));
    const attLogs = { ...(cloudSt.attLogs || {}) };
    Object.entries(localSt.attLogs || {}).forEach(([d, obj]) => { attLogs[d] = { ...(attLogs[d] || {}), ...obj }; });
    const linkMap = new Map();
    [...(cloudSt.personalLinks || []), ...(localSt.personalLinks || [])].forEach((l) => linkMap.set(l.id, l));
    return {
      ...blankState(), ...cloudSt, ...localSt,
      modeChosen: 'cloud',
      profile: { name: localSt.profile?.name || cloudSt.profile?.name || '', studentId: localSt.profile?.studentId || cloudSt.profile?.studentId || '' },
      tasks: [...taskMap.values()],
      attLogs,
      attBaseline: { ...(cloudSt.attBaseline || {}), ...(localSt.attBaseline || {}) },
      personalLinks: [...linkMap.values()],
      grades: { ...(cloudSt.grades || {}), ...(localSt.grades || {}) },
      scratchpad: [cloudSt.scratchpad, localSt.scratchpad].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join('\n\n'),
      lastSeenNoticeAt: Math.max(cloudSt.lastSeenNoticeAt || 0, localSt.lastSeenNoticeAt || 0),
      updatedAt: Date.now()
    };
  }

  function attachFirebase(api) {
    fb = api;
    api.onAuthChange(async (user) => {
      if (!user) {
        currentUser = null;
        initialUserDocHandled = false;
        api.clearSubscriptions();
        syncStatus = navigator.onLine ? 'local' : 'offline';
        updateTopBar(); buildNav();
        if (!state.modeChosen) showAuthGate();
        return;
      }

      currentUser = user;
      state.modeChosen = 'cloud';
      if (!state.profile?.name && user.displayName) {
        state.profile = { name: user.displayName, studentId: state.profile?.studentId || '' };
      }
      hideAuthGate();
      syncStatus = 'syncing';
      updateTopBar();

      api.subscribeAll(user.uid, {
        onUserDoc(cloudData, exists) {
          if (!initialUserDocHandled) {
            initialUserDocHandled = true;
            if (!exists) {
              syncStatus = 'synced';
              saveState(false);
            } else if (hasPersonalData(state) && (state.updatedAt || 0) > (cloudData.updatedAt || 0) && (cloudData.updatedAt || 0) > 0 && hasPersonalData(cloudData)) {
              openModal('Sync Local & Cloud Data', `
                <p class="tiny muted" style="margin:0">You have data saved both locally on this device and in your cloud account. How would you like to sync?</p>
                <div class="stack-sm">
                  <button class="btn btn-primary w-full" id="mgMerge" type="button">Merge Both (Recommended)</button>
                  <button class="btn btn-ghost w-full" id="mgCloud" type="button">Use Cloud Data Only</button>
                  <button class="btn btn-danger w-full" id="mgLocal" type="button">Replace Cloud with Local</button>
                </div>
              `, (b) => {
                b.querySelector('#mgMerge').onclick = () => { state = mergeStates(state, cloudData); saveState(); closeModal(); renderActiveView(); toast('Merged local & cloud data'); };
                b.querySelector('#mgCloud').onclick = () => { state = { ...blankState(), ...cloudData, modeChosen: 'cloud' }; saveState(true); closeModal(); renderActiveView(); toast('Loaded cloud data'); };
                b.querySelector('#mgLocal').onclick = () => { saveState(); closeModal(); renderActiveView(); toast('Uploaded local data to cloud'); };
              });
            } else if ((cloudData.updatedAt || 0) >= (state.updatedAt || 0) || !hasPersonalData(state)) {
              state = { ...blankState(), ...cloudData, modeChosen: 'cloud' };
              saveState(true);
            } else if (hasPersonalData(state) && (state.updatedAt || 0) > (cloudData.updatedAt || 0)) {
              // Cloud doc exists but is blank; push local data up automatically
              saveState(false);
            }
            syncStatus = 'synced';
          } else if (exists && (cloudData.updatedAt || 0) > (state.updatedAt || 0)) {
            state = { ...blankState(), ...cloudData, modeChosen: 'cloud' };
            saveState(true);
            syncStatus = 'synced';
          }
          updateTopBar(); buildNav(); renderActiveView();
        },
        onRoles(roles) { cloud.roles = roles; saveCloudCache(); updateTopBar(); renderActiveView(); },
        onMeta(meta) { cloud.meta = meta; saveCloudCache(); if (activeTab === 'attendance') renderAttendance(); },
        onRoutine(r) { cloud.routine = r; saveCloudCache(); if (['home', 'attendance', 'hub'].includes(activeTab)) renderActiveView(); },
        onFaculty(f) { cloud.faculty = f; saveCloudCache(); if (activeTab === 'hub') renderActiveView(); },
        onNotices(items) { cloud.notices = items; saveCloudCache(); buildNav(); if (['home', 'hub'].includes(activeTab)) renderActiveView(); },
        onResources(items) { cloud.resources = items; saveCloudCache(); if (activeTab === 'hub') renderActiveView(); },
        onOverrides(items) { cloud.overrides = items; saveCloudCache(); if (['home', 'attendance', 'hub'].includes(activeTab)) renderActiveView(); },
        onPolls(items) { cloud.polls = items; saveCloudCache(); if (activeTab === 'hub') renderActiveView(); },
        onError(label, err) {
          if (label === 'user' && err?.code === 'permission-denied') {
            syncStatus = 'error'; updateTopBar();
            toast('Firestore rules blocked read. Publish firestore.rules in Firebase Console.');
          }
        }
      });
    });
  }

  // Auth Gate Listeners
  document.querySelectorAll('[data-auth-mode]').forEach((btn) => btn.addEventListener('click', () => {
    authMode = btn.dataset.authMode;
    document.querySelectorAll('[data-auth-mode]').forEach((b) => b.classList.toggle('active', b.dataset.authMode === authMode));
    document.getElementById('btnEmailSubmit').textContent = authMode === 'signin' ? 'Sign In with Email' : 'Create Account';
  }));

  document.getElementById('btnGoogleLogin').addEventListener('click', async () => {
    document.getElementById('authError').classList.add('hidden');
    if (!fb) return showAuthMsg('authError', 'Firebase is still loading or blocked offline. Use Offline Mode below.');
    try { await fb.signInGoogle(); }
    catch (err) { showAuthMsg('authError', fb.mapError(err)); }
  });

  document.getElementById('emailAuthForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    document.getElementById('authError').classList.add('hidden');
    document.getElementById('authInfo').classList.add('hidden');
    if (!fb) return showAuthMsg('authError', 'Firebase unavailable offline. Use Offline Mode below.');
    const email = document.getElementById('authEmail').value;
    const pass = document.getElementById('authPass').value;
    try {
      if (authMode === 'signin') await fb.signInEmail(email, pass);
      else {
        await fb.signUpEmail(email, pass);
        showAuthMsg('authInfo', 'Account created! Check your inbox for the verification link.');
      }
    } catch (err) { showAuthMsg('authError', fb.mapError(err)); }
  });

  document.getElementById('btnForgotPass').addEventListener('click', async () => {
    document.getElementById('authError').classList.add('hidden');
    const email = document.getElementById('authEmail').value.trim();
    if (!email) return showAuthMsg('authError', 'Enter your email above first, then click Forgot password.');
    if (!fb) return showAuthMsg('authError', 'Connect to the internet first.');
    try { await fb.resetPassword(email); showAuthMsg('authInfo', 'Password reset link sent to your email.'); }
    catch (err) { showAuthMsg('authError', fb.mapError(err)); }
  });

  document.getElementById('btnContinueOffline').addEventListener('click', () => {
    state.modeChosen = 'offline';
    saveState(true);
    hideAuthGate();
    syncStatus = 'local';
    updateTopBar(); renderActiveView();
  });

  document.getElementById('btnResendVerify').addEventListener('click', async () => {
    try { await fb.resendVerification(); toast('Verification email sent!'); }
    catch (err) { toast(fb.mapError(err)); }
  });

  // Topbar / Sidebar Quick Actions
  ['syncPill', 'sideSyncBtn', 'btnProfileTop'].forEach((id) => {
    document.getElementById(id).addEventListener('click', () => {
      if (!currentUser) showAuthGate();
      else switchTab('tools');
    });
  });

  // PWA Install Prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    document.getElementById('btnInstallTop').classList.remove('hidden');
  });
  document.getElementById('btnInstallTop').addEventListener('click', triggerInstall);

  async function triggerInstall() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        deferredPrompt = null;
        document.getElementById('btnInstallTop').classList.add('hidden');
      }
      return;
    }
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    openModal('Install CSE 26B App', isIOS
      ? `<p class="tiny muted" style="margin:0">On iPhone / iPad Safari:</p><ol style="margin:0;padding-left:18px;font-size:13px"><li>Tap the <strong>Share</strong> icon (square with arrow up) at the bottom.</li><li>Scroll and tap <strong>Add to Home Screen</strong>.</li><li>Tap <strong>Add</strong> — it will open fullscreen like a real app!</li></ol>`
      : `<p class="tiny muted" style="margin:0">Open your browser menu (<strong>⋮</strong>) and tap <strong>Install app</strong> or <strong>Add to Home Screen</strong>.</p>`
    );
  }

  // Register Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Boot
  buildNav();
  updateTopBar();
  renderActiveView();
  if (!state.modeChosen) showAuthGate();

  // Live class clock refresh every 30s
  setInterval(() => {
    if (activeTab === 'home') renderHome();
  }, 30000);

  // Resize re-render for Board desktop/mobile switch
  let lastWide = window.innerWidth >= 900;
  window.addEventListener('resize', () => {
    const wide = window.innerWidth >= 900;
    if (wide !== lastWide) { lastWide = wide; if (activeTab === 'board') renderBoard(); }
  });

  // Connect Firebase bridge (no race condition)
  window.onFirebaseReady = attachFirebase;
  if (window.FB) attachFirebase(window.FB);
})();
