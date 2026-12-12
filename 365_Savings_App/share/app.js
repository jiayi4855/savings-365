const savedTheme = localStorage.getItem('share_theme') || 'dark';
if (savedTheme === 'light') {
  document.documentElement.setAttribute('data-theme', 'light');
}

// ===== State =====
const state = {
  deposits: [],        // [{ amount, pool, date, timestamp }]
  earnedBadges: [],
  startDate: '',
  scriptUrl: '',
  sheetUrl: '',
  mode: 'classic',     // Default to classic for public
  customAmount: 100,   // Default custom amount
  currentTab: 'home',
  pendingAmount: null,
  pendingPool: null,
};

// ===== Configuration =====
const MODES = {
  'classic': {
    name: '正常 365 (1~365)',
    generate: (state) => Array.from({length: 365}, (_, i) => ({ amount: i + 1, pool: 'normal' })),
    total: (state) => 66795
  },
  'double_365': {
    name: '雙倍 365 (全部x2)',
    generate: (state) => Array.from({length: 365}, (_, i) => ({ amount: (i + 1) * 2, pool: 'double' })),
    total: (state) => 133590
  },
  'half_double': {
    name: '混合加壓版 (1~180雙倍)',
    generate: (state) => {
      const d = Array.from({length: 180}, (_, i) => ({ amount: (i + 1) * 2, pool: 'double' }));
      const n = Array.from({length: 185}, (_, i) => ({ amount: i + 181, pool: 'normal' }));
      return [...d, ...n];
    },
    total: (state) => 83085
  },
  'custom_fixed': {
    name: '定期定額 (自訂金額)',
    generate: (state) => Array.from({length: 365}, () => ({ amount: state.customAmount, pool: 'normal' })),
    total: (state) => 365 * state.customAmount
  }
};

const BADGES = [
  { id: 'first_blood', name: '首存達成', icon: '🌱', check: (total, count) => count >= 1 },
  { id: '10k', name: '破萬富翁', icon: '💸', check: (total, count) => total >= 10000 },
  { id: '50_days', name: '存滿50天', icon: '🔥', check: (total, count) => count >= 50 },
  { id: '50k', name: '五萬里程', icon: '💎', check: (total, count) => total >= 50000 },
  { id: '100_days', name: '百日戰士', icon: '👑', check: (total, count) => count >= 100 },
  { id: 'all_clear', name: '365制霸', icon: '🚀', check: (total, count) => count >= 365 }
];

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
  loadFromStorage();
  updateThemeButton();
  bindModalEvents();
  renderAll();
});

// 綁定彈窗背景點擊關閉與 Enter 送出
function bindModalEvents() {
  const confirmModal = document.getElementById('confirmModal');
  if (confirmModal) {
    confirmModal.addEventListener('click', (e) => {
      if (e.target === confirmModal) closeModal();
    });
  }
  const inputModal = document.getElementById('inputModal');
  if (inputModal) {
    inputModal.addEventListener('click', (e) => {
      if (e.target === inputModal) closeInputModal();
    });
  }
  const inputField = document.getElementById('inputModalField');
  if (inputField) {
    inputField.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        confirmInputModal();
      }
    });
  }
}

// 同步設定頁面的表單欄位顯示
function syncSettingsUI() {
  const dateInput = document.getElementById('startDateInput');
  const modeInput = document.getElementById('modeSelect');
  const customAmountInput = document.getElementById('customAmountInput');

  if (dateInput) dateInput.value = state.startDate;
  if (modeInput) modeInput.value = state.mode;
  if (customAmountInput) customAmountInput.value = state.customAmount;

  toggleCustomAmountInput();
  updateUrlDisplays();
}

// ===== Storage =====
function loadFromStorage() {
  try {
    const parsedDeposits = JSON.parse(localStorage.getItem('share_deposits') || '[]');
    state.deposits = Array.isArray(parsedDeposits) ? parsedDeposits : [];
    state.startDate = localStorage.getItem('share_startDate') || '';
    state.sheetUrl = localStorage.getItem('share_sheetUrl') || '';
    const parsedBadges = JSON.parse(localStorage.getItem('share_earnedBadges') || '[]');
    state.earnedBadges = Array.isArray(parsedBadges) ? parsedBadges : [];
    const savedMode = localStorage.getItem('share_mode') || 'classic';
    state.mode = MODES[savedMode] ? savedMode : 'classic';
    const savedCustom = parseInt(localStorage.getItem('share_customAmount'), 10);
    state.customAmount = savedCustom > 0 ? savedCustom : 100;
    state.scriptUrl = localStorage.getItem('share_scriptUrl') || '';
  } catch (e) {
    state.deposits = [];
    state.earnedBadges = [];
  }
  syncSettingsUI();
}

function saveToStorage() {
  localStorage.setItem('share_deposits', JSON.stringify(state.deposits));
  localStorage.setItem('share_startDate', state.startDate);
  localStorage.setItem('share_sheetUrl', state.sheetUrl);
  localStorage.setItem('share_scriptUrl', state.scriptUrl);
  localStorage.setItem('share_mode', state.mode);
  localStorage.setItem('share_customAmount', state.customAmount);
  localStorage.setItem('share_earnedBadges', JSON.stringify(state.earnedBadges));
}

// ===== Helpers =====

// 取得本機時區日期字串 (YYYY-MM-DD)，避免凌晨使用 UTC 導致日期少一天
function getLocalDateString(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// 計算今天與開始日期的差距天數（未開始時為負數，開始當天為 0）
function getDaysFromStart() {
  if (!state.startDate) return null;
  const start = new Date(state.startDate + 'T00:00:00');
  if (isNaN(start.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.floor((today - start) / 86400000);
}

function getCurrentDay() {
  const diff = getDaysFromStart();
  if (diff === null || diff < 0) return 0;
  return diff + 1;
}

function getUsedAmounts(pool) {
  return new Set(state.deposits.filter(d => d.pool === pool).map(d => d.amount));
}

function getPoolTotal(pool) {
  return state.deposits.filter(d => d.pool === pool).reduce((sum, d) => sum + d.amount, 0);
}

function getTotalSaved() {
  return state.deposits.reduce((sum, d) => sum + d.amount, 0);
}

function formatNumber(n) {
  return n.toLocaleString('zh-TW');
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function formatDateFull(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}

// ===== Render All =====
function renderAll() {
  renderHome();
  renderGrid();
}

// ===== Home Tab =====
function renderHome() {
  const completed = state.deposits.length;
  const totalSaved = getTotalSaved();
  const currentDay = getCurrentDay();
  const targetAmount = MODES[state.mode].total(state);

  // Progress ring
  const circumference = 2 * Math.PI * 68; // ~427.26
  const progress = completed / 365;
  const offset = circumference * (1 - progress);
  document.getElementById('progressRing').style.strokeDashoffset = offset;
  document.getElementById('completedCount').textContent = completed;

  // Stats
  document.getElementById('totalSaved').textContent = formatNumber(totalSaved);
  document.getElementById('targetAmount').textContent = formatNumber(targetAmount);
  document.getElementById('remainingAmount').textContent = formatNumber(targetAmount - totalSaved);
  document.getElementById('remainingDays').textContent = 365 - completed;

  // Today card
  const todayDayNum = document.getElementById('todayDayNum');
  const todayBadge = document.getElementById('todayBadge');
  const todayDesc = document.getElementById('todayDesc');
  const todayBehind = document.getElementById('todayBehind');
  const daysDiff = getDaysFromStart();

  if (daysDiff === null) {
    todayDayNum.textContent = '-';
    todayBadge.className = 'day-badge normal';
    todayDesc.textContent = '請在設定中設定開始日期';
    todayBehind.style.display = 'none';
  } else if (daysDiff < 0) {
    todayDayNum.textContent = '0';
    todayBadge.className = 'day-badge normal';
    todayDesc.textContent = `距離挑戰開始還有 ${Math.abs(daysDiff)} 天`;
    todayBehind.style.display = 'none';
  } else {
    const cappedDay = Math.min(currentDay, 365);
    todayDayNum.textContent = currentDay;

    // 依不同挑戰模式顯示對應的天數說明與徽章顏色
    if (state.mode === 'half_double') {
      const isDouble = currentDay <= 180;
      todayBadge.className = 'day-badge ' + (isDouble ? 'double' : 'normal');
      todayDesc.textContent = `第 ${currentDay} 天（${isDouble ? '雙倍期' : '正常期'}）`;
    } else if (state.mode === 'double_365') {
      todayBadge.className = 'day-badge double';
      todayDesc.textContent = `第 ${currentDay} 天（雙倍 365）`;
    } else if (state.mode === 'custom_fixed') {
      todayBadge.className = 'day-badge normal';
      todayDesc.textContent = `第 ${currentDay} 天（每日 $${formatNumber(state.customAmount)}）`;
    } else {
      todayBadge.className = 'day-badge normal';
      todayDesc.textContent = `第 ${currentDay} 天（正常 365）`;
    }

    const behind = cappedDay - completed;
    if (completed >= 365) {
      todayBehind.style.display = 'block';
      todayBehind.className = 'ahead';
      todayBehind.textContent = '🏆 恭喜完成 365 天挑戰！';
    } else if (behind > 0) {
      todayBehind.style.display = 'block';
      todayBehind.className = 'behind';
      todayBehind.textContent = `⚠️ 落後 ${behind} 天`;
    } else if (behind < 0) {
      todayBehind.style.display = 'block';
      todayBehind.className = 'ahead';
      todayBehind.textContent = `🎉 超前 ${Math.abs(behind)} 天`;
    } else {
      todayBehind.style.display = 'block';
      todayBehind.className = 'ahead';
      todayBehind.textContent = '✅ 進度完美！';
    }
  }

  checkBadges();
  renderBadges();

  // History list in Home
  const list = document.getElementById('historyList');
  if (completed === 0) {
    list.innerHTML = `<div class="empty-state">
      <div class="icon">📋</div><div>尚無存款紀錄</div>
    </div>`;
    return;
  }
  const sorted = [...state.deposits].sort((a, b) => b.timestamp - a.timestamp);
  let html = '';
  sorted.forEach((d) => {
    const originalIdx = state.deposits.indexOf(d);
    html += `<div class="history-item">
      <div class="h-date">${formatDateFull(d.date)}</div>
      <div class="h-amount">${formatNumber(d.amount)} 元</div>
      <span class="h-badge ${d.pool}">${d.pool === 'double' ? '雙倍' : '正常'}</span>
      <button class="h-delete" onclick="deleteDeposit(${originalIdx})" title="刪除">✕</button>
    </div>`;
  });
  list.innerHTML = html;
}

// ===== Deposit Grid =====
function renderGrid() {
  const ALL_AMOUNTS = MODES[state.mode].generate(state).sort((a, b) => a.amount - b.amount);

  let available = [...ALL_AMOUNTS];
  for (const d of state.deposits) {
    const idx = available.findIndex(a => a.amount === d.amount && a.pool === d.pool);
    if (idx !== -1) available.splice(idx, 1);
  }

  const grid = document.getElementById('amountGrid');

  // Pool info
  document.getElementById('poolProgress').textContent =
    `剩餘 ${available.length} 個金額`;
  const remainingTotal = available.reduce((sum, item) => sum + item.amount, 0);
  document.getElementById('poolSubtotal').textContent =
    `未存總額：${formatNumber(remainingTotal)} 元`;

  // Build grid
  let html = '';
  available.forEach(item => {
    html += `<div class="amount-cell ${item.pool}-cell"
      onclick="selectAmount(${item.amount},'${item.pool}')">
      ${item.amount}
    </div>`;
  });
  grid.innerHTML = html;
}

// ===== Modal =====
function selectAmount(amount, pool) {
  state.pendingAmount = amount;
  state.pendingPool = pool;

  document.getElementById('modalAmount').textContent = formatNumber(amount);
  const tag = document.getElementById('modalTag');
  tag.textContent = pool === 'double' ? '🔥 雙倍區' : '💎 正常區';
  tag.className = 'tag ' + pool;

  document.getElementById('confirmModal').classList.add('show');
}

function closeModal() {
  document.getElementById('confirmModal').classList.remove('show');
  state.pendingAmount = null;
  state.pendingPool = null;
}

function confirmDeposit() {
  const amount = state.pendingAmount;
  const pool = state.pendingPool;
  if (amount === null) return;

  const deposit = {
    amount,
    pool,
    date: getLocalDateString(),
    timestamp: Date.now()
  };

  state.deposits.push(deposit);
  saveToStorage();
  closeModal();
  renderAll();
  playSound('coin');
  showToast(`✅ 已存入 ${formatNumber(amount)} 元！`, 'success');

  // Sync to Google Sheets
  if (state.scriptUrl) {
    syncDeposit(deposit);
  }
}


function deleteDeposit(idx) {
  if (!confirm('確定要刪除這筆紀錄嗎？')) return;
  const removed = state.deposits.splice(idx, 1)[0];
  saveToStorage();
  renderAll();
  showToast('已刪除紀錄', 'error');

  // Sync deletion
  if (state.scriptUrl && removed) {
    syncDelete(removed);
  }
}

// ===== Tab Navigation =====
function switchTab(tab) {
  state.currentTab = tab;
  document.querySelectorAll('.tab-page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + tab).classList.add('active');
  document.querySelector(`.nav-item[data-tab="${tab}"]`).classList.add('active');

  if (tab === 'home') renderHome();
  if (tab === 'deposit') renderGrid();
}

function toggleCustomAmountInput() {
  const mode = document.getElementById('modeSelect').value;
  const container = document.getElementById('customAmountContainer');
  if (container) {
    container.style.display = mode === 'custom_fixed' ? 'block' : 'none';
  }
}

function saveSettings() {
  state.startDate = document.getElementById('startDateInput').value;

  const newMode = document.getElementById('modeSelect').value;
  let newCustomAmount = state.customAmount;
  if (newMode === 'custom_fixed') {
    const parsedAmount = parseInt(document.getElementById('customAmountInput').value, 10);
    if (!parsedAmount || parsedAmount < 1) {
      showToast('⚠️ 每日固定存入金額必須大於 0', 'error');
      return;
    }
    newCustomAmount = parsedAmount;
  }

  if (newMode !== state.mode || (newMode === 'custom_fixed' && newCustomAmount !== state.customAmount)) {
    if (state.deposits.length > 0 && !confirm(`確定要變更存款模式嗎？\n⚠️ 注意：這將會清空你目前所有的存款紀錄！`)) {
      document.getElementById('modeSelect').value = state.mode;
      if (document.getElementById('customAmountInput')) document.getElementById('customAmountInput').value = state.customAmount;
      toggleCustomAmountInput();
      return;
    }
    state.mode = newMode;
    state.customAmount = newCustomAmount;
    state.deposits = [];
    state.earnedBadges = [];
  }

  saveToStorage();
  renderAll();
  showToast('✅ 設定已儲存', 'success');
}

function openSheet() {
  const url = state.sheetUrl;
  if (url) {
    window.open(url, '_blank');
  } else {
    showToast('⚠️ 請先設定試算表連結', 'error');
  }
}

let currentInputCallback = null;

function isValidHttpUrl(str) {
  return /^https?:\/\/.+/i.test(str);
}

function promptSheetUrl() {
  document.getElementById('inputModalTitle').textContent = '設定試算表連結';
  document.getElementById('inputModalDesc').innerHTML = '請輸入你的 Google 試算表連結：<br>(可選，方便從此 App 快速開啟)';
  document.getElementById('inputModalField').value = state.sheetUrl;
  currentInputCallback = (val) => {
    const trimmed = val.trim();
    if (trimmed && !isValidHttpUrl(trimmed)) {
      showToast('⚠️ 請輸入以 https:// 開頭的有效網址', 'error');
      return false;
    }
    state.sheetUrl = trimmed;
    saveToStorage();
    updateUrlDisplays();
    showToast('✅ 試算表連結已更新');
    return true;
  };
  document.getElementById('inputModal').classList.add('show');
  setTimeout(() => document.getElementById('inputModalField').focus(), 100);
}

function promptBackendUrl() {
  document.getElementById('inputModalTitle').textContent = '設定同步後端';
  document.getElementById('inputModalDesc').innerHTML = '請輸入 Google Apps Script 部署網址：<br>(留白代表僅存於手機內)';
  document.getElementById('inputModalField').value = state.scriptUrl;
  currentInputCallback = (val) => {
    const trimmed = val.trim();
    if (trimmed && !isValidHttpUrl(trimmed)) {
      showToast('⚠️ 請輸入以 https:// 開頭的有效網址', 'error');
      return false;
    }
    state.scriptUrl = trimmed;
    saveToStorage();
    updateUrlDisplays();
    showToast('✅ 同步後端已更新');
    return true;
  };
  document.getElementById('inputModal').classList.add('show');
  setTimeout(() => document.getElementById('inputModalField').focus(), 100);
}

function closeInputModal() {
  document.getElementById('inputModal').classList.remove('show');
  currentInputCallback = null;
}

function confirmInputModal() {
  const val = document.getElementById('inputModalField').value;
  if (currentInputCallback) {
    const ok = currentInputCallback(val);
    if (ok === false) return;
  }
  closeInputModal();
}

function updateUrlDisplays() {
  const sheetDisp = document.getElementById('sheetUrlDisplay');
  const backendDisp = document.getElementById('backendUrlDisplay');
  const sheetLinkGroup = document.getElementById('sheetLinkGroup');

  if (sheetDisp) sheetDisp.textContent = state.sheetUrl ? state.sheetUrl : '尚未設定';
  if (backendDisp) backendDisp.textContent = state.scriptUrl ? '✅ 已設定同步後端' : '目前：僅存於手機內';

  // 只有後端設定後才顯示試算表連結區塊
  if (sheetLinkGroup) {
    sheetLinkGroup.style.display = state.scriptUrl ? 'block' : 'none';
  }
}

function exportData() {
  const data = {
    deposits: state.deposits,
    earnedBadges: state.earnedBadges,
    startDate: state.startDate,
    mode: state.mode,
    customAmount: state.customAmount
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `365_savings_backup_${getLocalDateString()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('✅ 備份檔已下載');
}

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (!data || typeof data !== 'object' || !Array.isArray(data.deposits)) {
        throw new Error('缺少有效的存款紀錄');
      }
      state.deposits = data.deposits;
      state.startDate = typeof data.startDate === 'string' ? data.startDate : '';
      state.mode = MODES[data.mode] ? data.mode : 'classic';
      const importedCustom = parseInt(data.customAmount, 10);
      state.customAmount = importedCustom > 0 ? importedCustom : 100;
      state.earnedBadges = Array.isArray(data.earnedBadges) ? data.earnedBadges : [];

      saveToStorage();
      syncSettingsUI();
      renderAll();
      showToast('✅ 資料已成功還原');
    } catch (err) {
      showToast('❌ 檔案格式錯誤', 'error');
    }
    event.target.value = ''; // Reset input
  };
  reader.readAsText(file);
}

function confirmReset() {
  if (!confirm('確定要重置所有資料嗎？此操作無法復原！')) return;
  if (!confirm('再次確認：所有存款紀錄與已解鎖成就將被刪除！')) return;
  state.deposits = [];
  state.earnedBadges = [];
  saveToStorage();
  renderAll();
  showToast('資料已重置', 'error');
}





// ===== Toast =====
function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = 'toast ' + type + ' show';
  setTimeout(() => { toast.classList.remove('show'); }, 2500);
}

// ===== Google Sheets Sync =====
async function syncWithSheets() {
  if (!state.scriptUrl) {
    showToast('⚠️ 請先在設定中輸入 Apps Script URL', 'error');
    return;
  }

  const btn = document.getElementById('syncBtn');
  btn.classList.add('syncing');
  document.getElementById('syncText').textContent = '同步中...';

  try {
    // Fetch all data from sheet
    const res = await fetch(state.scriptUrl + '?action=getAll');
    const data = await res.json();

    if (data.status === 'success' && Array.isArray(data.records)) {
      // 使用計數比對（支援一般模式與定期定額的重複金額）
      const sheetCounts = new Map();
      for (const r of data.records) {
        const key = `${r.amount}-${r.pool}`;
        sheetCounts.set(key, (sheetCounts.get(key) || 0) + 1);
      }

      const localCounts = new Map();
      for (const d of state.deposits) {
        const key = `${d.amount}-${d.pool}`;
        localCounts.set(key, (localCounts.get(key) || 0) + 1);
      }

      // 將本機多出來的紀錄補傳至試算表
      const sheetRemain = new Map(sheetCounts);
      const localOnly = [];
      for (const dep of state.deposits) {
        const key = `${dep.amount}-${dep.pool}`;
        const cnt = sheetRemain.get(key) || 0;
        if (cnt > 0) {
          sheetRemain.set(key, cnt - 1);
        } else {
          localOnly.push(dep);
        }
      }
      for (const dep of localOnly) {
        await syncDeposit(dep);
      }

      // 將試算表多出來的紀錄補拉回本機
      const localRemain = new Map(localCounts);
      for (const rec of data.records) {
        const key = `${rec.amount}-${rec.pool}`;
        const cnt = localRemain.get(key) || 0;
        if (cnt > 0) {
          localRemain.set(key, cnt - 1);
        } else {
          state.deposits.push({
            amount: rec.amount,
            pool: rec.pool,
            date: rec.date,
            timestamp: new Date(rec.date + 'T00:00:00').getTime() || Date.now()
          });
        }
      }

      saveToStorage();
      renderAll();
      showToast('✅ 同步完成！', 'success');
    } else {
      showToast('⚠️ 同步失敗：' + (data.message || '未知錯誤'), 'error');
    }
  } catch (err) {
    showToast('⚠️ 同步失敗：' + err.message, 'error');
  } finally {
    btn.classList.remove('syncing');
    document.getElementById('syncText').textContent = '同步';
  }
}

async function syncDeposit(deposit) {
  if (!state.scriptUrl) return;
  try {
    await fetch(state.scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'deposit',
        amount: deposit.amount,
        pool: deposit.pool,
        date: deposit.date,
        allowDuplicate: state.mode === 'custom_fixed'
      })
    });
  } catch (e) {
    console.warn('Sync deposit failed:', e);
  }
}

async function syncDelete(deposit) {
  if (!state.scriptUrl) return;
  try {
    await fetch(state.scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'delete',
        amount: deposit.amount,
        pool: deposit.pool
      })
    });
  } catch (e) {
    console.warn('Sync delete failed:', e);
  }
}

// ===== Badges & Confetti =====
function checkBadges() {
  const total = getTotalSaved();
  const count = state.deposits.length;
  let newEarned = false;

  BADGES.forEach(b => {
    if (b.check(total, count) && !state.earnedBadges.includes(b.id)) {
      state.earnedBadges.push(b.id);
      newEarned = true;
      setTimeout(() => {
        fireConfetti();
        playSound('badge');
      }, 500);
      showToast(`🏆 恭喜解鎖成就：${b.name}`, 'success');
    }
  });

  if (newEarned) {
    localStorage.setItem('share_earnedBadges', JSON.stringify(state.earnedBadges));
  }
}

function renderBadges() {
  const container = document.getElementById('badgesGrid');
  if (!container) return;
  const total = getTotalSaved();
  const count = state.deposits.length;

  let html = '';
  BADGES.forEach(b => {
    const isEarned = b.check(total, count);
    html += `
      <div class="badge-item ${isEarned ? 'earned' : ''}">
        <div class="badge-icon">${b.icon}</div>
        <div class="badge-name">${b.name}</div>
      </div>
    `;
  });
  container.innerHTML = html;
}

function fireConfetti() {
  if (typeof confetti !== 'function') return;
  const duration = 3000;
  const end = Date.now() + duration;

  (function frame() {
    confetti({
      particleCount: 5, angle: 60, spread: 55, origin: { x: 0 },
      colors: ['#7c6aff', '#4fc3f7', '#f6a623']
    });
    confetti({
      particleCount: 5, angle: 120, spread: 55, origin: { x: 1 },
      colors: ['#7c6aff', '#4fc3f7', '#f6a623']
    });

    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  }());
}

// ===== Theme Toggle =====
function updateThemeButton() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  const btn = document.getElementById('themeToggleBtn');
  if (btn) btn.textContent = current === 'light' ? '🌙' : '🌞';
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  const next = current === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('share_theme', next);
  updateThemeButton();
}

// ===== Audio =====
let audioCtx;
function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playTone(freq, type, duration) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  
  gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function playSound(type) {
  try {
    initAudio();
    if (type === 'coin') {
      playTone(1200, 'sine', 0.1);
      setTimeout(() => playTone(1600, 'sine', 0.2), 100);
    } else if (type === 'badge') {
      playTone(523.25, 'sine', 0.1); // C5
      setTimeout(() => playTone(659.25, 'sine', 0.1), 100); // E5
      setTimeout(() => playTone(783.99, 'sine', 0.3), 200); // G5
    }
  } catch (e) { console.warn("Audio not supported", e); }
}

// ===== Random Picker =====
let isSpinning = false;
function pickRandomAmount() {
  if (isSpinning) return;
  const grid = document.getElementById('amountGrid');
  const cells = grid.querySelectorAll('.amount-cell');
  
  if (cells.length === 0) {
    showToast('🎉 所有金額都存完了！', 'success');
    return;
  }

  isSpinning = true;
  let spins = 0;
  const maxSpins = 15;
  const interval = 80;
  initAudio();
  
  const timer = setInterval(() => {
    cells.forEach(c => c.classList.remove('highlight-random'));
    const randomCell = cells[Math.floor(Math.random() * cells.length)];
    randomCell.classList.add('highlight-random');
    playTone(800, 'sine', 0.05);
    
    spins++;
    if (spins >= maxSpins) {
      clearInterval(timer);
      cells.forEach(c => c.classList.remove('highlight-random'));
      
      const finalCell = cells[Math.floor(Math.random() * cells.length)];
      finalCell.classList.add('highlight-random');
      setTimeout(() => finalCell.classList.remove('highlight-random'), 1500);
      
      playTone(1200, 'triangle', 0.15);
      
      const amount = parseInt(finalCell.textContent, 10);
      const pool = finalCell.classList.contains('double-cell') ? 'double' : 'normal';
      
      setTimeout(() => {
        isSpinning = false;
        selectAmount(amount, pool);
      }, 400);
    }
  }, interval);
}
