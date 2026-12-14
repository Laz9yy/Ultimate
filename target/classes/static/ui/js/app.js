/* ============ 常量 ============ */
const CATEGORIES = {
  1: '综合', 2: '面食', 3: '快餐', 4: '炸鸡汉堡', 5: '奶茶饮品', 6: '烧烤炸串',
  7: '粥粉面点', 8: '水果捞甜品', 9: '麻辣烫冒菜', 10: '轻食沙拉', 11: '卤味熟食', 12: '饺子馄饨'
};
const STATUS = { 1: '待支付', 2: '已支付', 3: '已出餐', 4: '已完成' };
const ROLE = { BUYER: 1, MERCHANT: 2, RIDER: 3 };
const DELIVERY_TYPE = { 0: '到店自提', 1: '外卖配送' };
const RIDER_STATUS = { 0: '待接单', 1: '已接单', 2: '配送中', 3: '已送达' };
const DELIVERY_FEE = 2.5;
const RIDER_REWARD = 2.5;
const MAX_ACTIVE_ORDERS = 6;
const ROWS = 10;
const CATEGORY_OPTIONS = Object.entries(CATEGORIES)
  .map(([v, t]) => `<option value="${v}">${t}</option>`)
  .join('');

/* ============ 基础工具 ============ */
function $(sel, root = document) { return root.querySelector(sel); }
function $$(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

function fmtMoney(v) {
  const n = Number(v || 0);
  return '¥' + n.toFixed(2);
}

function fmtTime(v) {
  if (!v) return '-';
  const s = String(v).replace('T', ' ');
  return s.length > 16 ? s.slice(0, 16) : s;
}

/* 预约取餐时间段：从现在起 30 分钟一档，共 12 档 */
function pickupSlotOptions() {
  const base = new Date(Date.now() + 30 * 60 * 1000);
  base.setMinutes(base.getMinutes() <= 30 ? 30 : 60, 0, 0);
  const today = new Date().toDateString();
  const slots = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(base.getTime() + i * 30 * 60 * 1000);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const day = d.toDateString() === today ? '今天' : '明天';
    slots.push(`<option value="${ymd}T${hh}:${mm}">${day} ${hh}:${mm}</option>`);
  }
  return slots.join('');
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function previewFile(file, imgEl) {
  if (!file || !imgEl) return;
  if (window.URL && URL.createObjectURL) {
    imgEl.src = URL.createObjectURL(file);
  } else if (window.FileReader) {
    const reader = new FileReader();
    reader.onload = e => { imgEl.src = e.target.result; };
    reader.readAsDataURL(file);
  }
}

function toast(text, type = 'info') {
  const root = $('#toast-root');
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = text;
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  }, 2400);
}

function openModal(html) {
  $('#modal-root').innerHTML =
    `<div class="modal-mask" id="modalMask"><div class="modal-card">${html}</div></div>`;
}
function closeModal() { $('#modal-root').innerHTML = ''; }
document.addEventListener('DOMContentLoaded', () => {
  $('#modal-root').addEventListener('click', e => {
    if (e.target && e.target.id === 'modalMask') closeModal();
  });
});

/* 应用内确认框。
   不用浏览器原生 confirm：它会在内嵌浏览器/微信里被静默拦截，
   或者在用户勾选过“阻止此页面创建更多对话框”后永远返回 false，
   表现就是“点了按钮没反应”。 */
function askConfirm(text, okText = '确认', cancelText = '取消') {
  return new Promise(resolve => {
    openModal(`
      <div class="modal-head"><b>请确认</b><button class="close-x" id="askClose">×</button></div>
      <div class="modal-body">
        <div class="ask-text">${esc(text)}</div>
        <div class="modal-foot">
          <button class="btn ghost" id="askNo">${esc(cancelText)}</button>
          <button class="btn primary" id="askYes">${esc(okText)}</button>
        </div>
      </div>`);
    const done = v => { closeModal(); resolve(v); };
    $('#askClose').onclick = () => done(false);
    $('#askNo').onclick = () => done(false);
    $('#askYes').onclick = () => done(true);
    const mask = $('#modalMask');
    if (mask) mask.addEventListener('click', e => { if (e.target === mask) done(false); });
  });
}

/* ============ 顶栏 / 导航 ============ */
function setTopbar(title, opts = {}) {
  $('#topbarTitle').textContent = title || '校园点餐';
  $('#backBtn').classList.toggle('hidden', !opts.back);
  $('#backBtn').onclick = opts.back ? (() => history.back()) : null;
  $('#logoutBtn').classList.toggle('hidden', !Session.get().token);
  renderAvatar();
}

function renderAvatar() {
  const el = $('#userAvatar');
  if (!el) return;
  const s = Session.get();
  if (!s.token) {
    el.classList.add('hidden');
    el.innerHTML = '';
    return;
  }
  el.classList.remove('hidden');
  el.innerHTML = avatarHtml(s.image, s.name || s.username);
}

function avatarHtml(image, name) {
  if (image) {
    return `<img class="avatar-img" src="${esc(image)}" alt="头像">`;
  }
  const first = (name || '我').charAt(0);
  return `<span class="avatar-fallback">${esc(first)}</span>`;
}

async function loadProfile() {
  const userId = Session.get().userId;
  if (!userId) return;
  try {
    const r = await api('/userInfo', { query: { userId } });
    if (ok(r) && r.data) {
      const s = Session.get();
      s.username = r.data.username || s.username;
      s.name = r.data.name || s.name;
      s.image = r.data.image || s.image;
      Session.set(s);
    }
  } catch (e) {
    // 获取失败时保持首字回退，不打断页面
  }
  renderAvatar();
}

function homeFor(role) {
  const r = Number(role);
  if (r === ROLE.MERCHANT) return '#/merchant';
  if (r === ROLE.RIDER) return '#/rider';
  return '#/home';
}

function roleOf() {
  return Number(Session.get().roleId || 0);
}

function renderNav() {
  const session = Session.get();
  const nav = $('#navbar');
  if (!session.token) {
    nav.classList.add('hidden');
    nav.innerHTML = '';
    return;
  }
  nav.classList.remove('hidden');
  const role = Number(session.roleId);
  const items = role === ROLE.MERCHANT
    ? [['#/merchant', '概览'], ['#/merchant-dishes', '菜品'], ['#/merchant-orders', '订单'], ['#/merchant-report', '报表'], ['#/merchant-shop', '店铺'], ['#/merchant-reviews', '评价'], ['#/wallet', '钱包']]
    : role === ROLE.RIDER
      ? [['#/rider-hall', '大厅'], ['#/rider-deliveries', '配送'], ['#/rider-me', '我的']]
      : [['#/home', '首页'], ['#/profile', '我的']];
  nav.innerHTML = items.map(([h, t]) => `<a class="nav-item" href="${h}">${t}</a>`).join('');
  const current = location.hash.split('?')[0];
  $$('.nav-item', nav).forEach(a => a.classList.toggle('active', a.getAttribute('href') === current));
}

/* ============ 路由 ============ */
let renderSeq = 0;
let activeSeq = 0;
function stale(seq) { return seq !== activeSeq; }

async function route() {
  activeSeq = ++renderSeq;
  const seq = activeSeq;
  stopRecordsRefresh();

  const raw = (location.hash || '#/login').replace(/^#\/?/, '');
  const [rawPath, qs] = raw.split('?');
  const path = '/' + (rawPath || 'login');
  const params = new URLSearchParams(qs || '');
  const app = $('#app');

  // ===== 管理员模式（食堂负责人）：独立入口、独立会话，走单独的渲染分支 =====
  if (path === '/admin-login' || path === '/admin' || path === '/admin-records') {
    if (path === '/admin-login') {
      if (AdminSession.get().token) { location.hash = '#/admin'; return; }
      renderAdminNav(true);
      renderAdminLogin(app);
      return;
    }
    if (!AdminSession.get().token) { location.hash = '#/admin-login'; return; }
    renderAdminNav(false);
    try {
      if (path === '/admin') await renderAdminDispatch(app, seq);
      else await renderAdminRecords(app, seq);
    } catch (err) {
      if (!stale(seq)) toast(err.message || '出错了', 'error');
    }
    return;
  }

  const session = Session.get();
  const authed = !!session.token;
  const role = Number(session.roleId);
  const publicPages = ['/login', '/register'];

  if (!authed && !publicPages.includes(path)) {
    location.hash = '#/login';
    return;
  }

  const merchantPages = ['/merchant', '/merchant-dishes', '/merchant-orders', '/merchant-order', '/merchant-shop', '/merchant-setup', '/merchant-reviews', '/merchant-report'];
  const buyerPages = ['/home', '/shop', '/checkout', '/orders', '/order', '/profile', '/favorites', '/search'];
  const riderPages = ['/rider', '/rider-hall', '/rider-deliveries', '/rider-me'];

  if (authed) {
    const allowed = role === ROLE.MERCHANT ? merchantPages
      : role === ROLE.RIDER ? riderPages
        : buyerPages;
    if (!allowed.includes(path)) {
      location.hash = homeFor(role);
      return;
    }
  }

  renderNav();

  try {
    switch (path) {
      case '/login': renderLogin(app); break;
      case '/register': renderRegister(app); break;
      case '/merchant-setup': renderMerchantSetup(app); break;
      case '/home': await renderHome(app, params, seq); break;
      case '/shop': await renderShop(app, params, seq); break;
      case '/checkout': renderCheckout(app); break;
      case '/orders': location.hash = '#/profile'; break;
      case '/profile': await renderProfile(app, params, seq); break;
      case '/favorites': await renderFavorites(app, seq); break;
      case '/search': await renderSearch(app, params, seq); break;
      case '/order': await renderOrderDetail(app, params, seq); break;
      case '/wallet': if (role === ROLE.MERCHANT) await renderWallet(app, seq); else location.hash = homeFor(role); break;
      case '/merchant': await renderMerchantHome(app, seq); break;
      case '/merchant-dishes': await renderMerchantDishes(app, params, seq); break;
      case '/merchant-orders': await renderMerchantOrders(app, params, seq); break;
      case '/merchant-order': await renderMerchantOrderDetail(app, params, seq); break;
      case '/merchant-shop': await renderMerchantShop(app, seq); break;
      case '/merchant-reviews': await renderMerchantReviews(app, seq); break;
      case '/merchant-report': await renderMerchantReport(app, seq); break;
      case '/rider': await renderRiderHome(app, seq); break;
      case '/rider-hall': await renderRiderHall(app, seq); break;
      case '/rider-deliveries': await renderRiderDeliveries(app, seq); break;
      case '/rider-me': await renderRiderMe(app, seq); break;
      default:
        location.hash = authed ? homeFor(role) : '#/login';
    }
  } catch (err) {
    if (!stale(seq)) toast(err.message || '出错了', 'error');
  }
}

/* ============ 登录 / 注册 ============ */
function renderLogin(app) {
  setTopbar('登录');
  app.innerHTML = `
    <div class="auth-wrap">
      <div class="brand">🍱 校园点餐</div>
      <div class="card">
        <label>用户名<input id="loginUsername" placeholder="请输入用户名"></label>
        <label>密码<input id="loginPassword" type="password" placeholder="请输入密码"></label>
        <button class="btn primary block" id="loginBtn">登录</button>
        <div class="muted center" style="margin-top:12px">还没有账号？<a href="#/register">去注册</a></div>
        <div class="muted center small" style="margin-top:10px"><a href="#/admin-login">食堂负责人入口 ›</a></div>
      </div>
    </div>`;

  $('#loginBtn').onclick = async () => {
    const username = $('#loginUsername').value.trim();
    const password = $('#loginPassword').value;
    if (!username || !password) return toast('请输入用户名和密码', 'error');
    const res = await api('/login', { method: 'POST', body: { username, password }, needAuth: false });
    if (ok(res) && res.data) {
      Session.set({ token: res.data.token, userId: res.data.userId, roleId: res.data.roleId, username, image: null });
      toast('登录成功');
      location.hash = homeFor(res.data.roleId);
      loadProfile();
    } else {
      toast(msg(res) || '账号或密码错误', 'error');
    }
  };
}

function renderRegister(app) {
  setTopbar('注册', { back: true });
  let regAvatarFile = null;
  app.innerHTML = `
    <div class="card">
      <div class="section-title">注册账号</div>
      <div class="role-picker">
        <button class="role-btn active" data-role="1">🙋 买家</button>
        <button class="role-btn" data-role="2">🏪 商家</button>
        <button class="role-btn" data-role="3">🛵 骑手</button>
      </div>
      <label>用户名<input id="regUsername" placeholder="请输入用户名"></label>
      <label>密码<input id="regPassword" type="password" placeholder="请输入密码"></label>
      <label>确认密码<input id="regPassword2" type="password" placeholder="请再次输入密码"></label>
      <div class="upload-row">
        <button class="btn ghost" id="regAvatarBtn">上传头像（可选）</button>
        <span id="regAvatarName" class="muted"></span>
        <input type="file" id="regAvatarFile" accept="image/*" hidden>
      </div>
      <div class="preview-box hidden" id="regAvatarPreview"><img class="preview-img" id="regAvatarImg" alt="头像预览"></div>
      <button class="btn primary block" id="regBtn">注册</button>
      <div class="muted center" style="margin-top:12px">已有账号？<a href="#/login">去登录</a></div>
    </div>`;

  let role = 1;
  $$('.role-btn').forEach(b => {
    b.onclick = () => {
      role = Number(b.dataset.role);
      $$('.role-btn').forEach(x => x.classList.toggle('active', x === b));
    };
  });
  $('#regAvatarBtn').onclick = () => $('#regAvatarFile').click();
  $('#regAvatarFile').onchange = e => {
    regAvatarFile = e.target.files[0];
    $('#regAvatarName').textContent = regAvatarFile ? regAvatarFile.name : '';
    const pv = $('#regAvatarPreview');
    if (regAvatarFile) {
      pv.classList.remove('hidden');
      previewFile(regAvatarFile, $('#regAvatarImg'));
    } else {
      pv.classList.add('hidden');
    }
  };

  $('#regBtn').onclick = async () => {
    const username = $('#regUsername').value.trim();
    const password = $('#regPassword').value;
    const password2 = $('#regPassword2').value;
    if (!username || !password) return toast('请输入用户名和密码', 'error');
    if (password !== password2) return toast('两次输入的密码不一致', 'error');

    try {
      let image = null;
      if (regAvatarFile) {
        const r = await api('/register/upload', { method: 'POST', formData: fileForm(regAvatarFile), needAuth: false });
        if (!ok(r)) return toast(msg(r) || '头像上传失败', 'error');
        image = r.data;
      }
      const r = await api('/register', {
        method: 'POST', needAuth: false,
        body: { username, password, image, roleId: role }
      });
      if (!ok(r)) return toast(msg(r) || '注册失败', 'error');

      const login = await api('/login', { method: 'POST', body: { username, password }, needAuth: false });
      if (ok(login) && login.data) {
        Session.set({ token: login.data.token, userId: login.data.userId, roleId: login.data.roleId, username, image });
        toast('注册成功');
        location.hash = role === ROLE.MERCHANT ? '#/merchant-setup' : homeFor(role);
        loadProfile();
      } else {
        toast('注册成功，请登录');
        location.hash = '#/login';
      }
    } catch (e) {
      toast(e.message, 'error');
    }
  };
}

function renderMerchantSetup(app) {
  setTopbar('完善店铺信息', { back: true });
  let bgFile = null;
  app.innerHTML = `
    <div class="card">
      <div class="section-title">完善店铺信息</div>
      <label>店铺名称<input id="msName" placeholder="必填"></label>
      <label>店铺品类<select id="msRole">${CATEGORY_OPTIONS}</select></label>
      <label>店铺地址<input id="msPosition" placeholder="必填"></label>
      <label>联系电话<input id="msPhone" placeholder="必填"></label>
      <div class="upload-row">
        <button class="btn ghost" id="msBgBtn">上传背景图（可选）</button>
        <span id="msBgName" class="muted"></span>
        <input type="file" id="msBgFile" accept="image/*" hidden>
      </div>
      <button class="btn primary block" id="msBtn">保存</button>
    </div>`;

  $('#msBgBtn').onclick = () => $('#msBgFile').click();
  $('#msBgFile').onchange = e => {
    bgFile = e.target.files[0];
    $('#msBgName').textContent = bgFile ? bgFile.name : '';
  };
  $('#msBtn').onclick = async () => {
    const merchantName = $('#msName').value.trim();
    const position = $('#msPosition').value.trim();
    const phoneNumber = $('#msPhone').value.trim();
    if (!merchantName || !position || !phoneNumber) return toast('店铺名称、地址、电话为必填', 'error');

    try {
      let backgroundImage = null;
      if (bgFile) {
        const r = await api('/register/upload', { method: 'POST', formData: fileForm(bgFile), needAuth: false });
        if (!ok(r)) return toast(msg(r) || '背景图上传失败', 'error');
        backgroundImage = r.data;
      }
      const body = {
        merchantId: Session.get().userId,
        merchantName,
        position,
        phoneNumber,
        merchantRole: Number($('#msRole').value)
      };
      if (backgroundImage) body.backgroundImage = backgroundImage;
      const r = await api('/register/insertMerchantExpand', { method: 'POST', body, needAuth: false });
      if (ok(r)) {
        toast('店铺信息保存成功');
        location.hash = '#/merchant';
      } else {
        toast(msg(r) || '保存失败', 'error');
      }
    } catch (e) {
      toast(e.message, 'error');
    }
  };
}

/* ============ 分页 ============ */
function renderPager(page, total, rows, base, params) {
  const el = $('#pager');
  if (!el) return;
  const pages = Math.max(1, Math.ceil(total / rows));
  if (pages <= 1) { el.innerHTML = ''; return; }
  const q = new URLSearchParams(params.toString());
  const mk = p => { q.set('page', p); return base + '?' + q.toString(); };
  el.innerHTML = `
    <a class="pg-btn ${page <= 1 ? 'disabled' : ''}" href="${page <= 1 ? '#' : mk(page - 1)}">‹</a>
    <span class="pg-info">${page} / ${pages}</span>
    <a class="pg-btn ${page >= pages ? 'disabled' : ''}" href="${page >= pages ? '#' : mk(page + 1)}">›</a>`;
}

/* ============ 买家：商家列表 ============ */
async function renderHome(app, params, seq) {
  setTopbar('发现好店');
  const page = Number(params.get('page') || 1);
  const name = params.get('merchantName') || '';
  const role = params.get('merchantRole') || '';
  app.innerHTML = `
    <div class="search-row">
      <input id="dishSearch" placeholder="搜菜品：减脂、清淡早餐…">
      <button class="btn primary" id="dishSearchBtn">搜菜</button>
    </div>
    <div id="hotDishes"></div>
    <div class="search-row">
      <input id="homeSearch" placeholder="搜索店铺名称" value="${esc(name)}">
      <select id="homeCate"><option value="">全部品类</option>${CATEGORY_OPTIONS}</select>
      <button class="btn primary" id="homeSearchBtn">搜索</button>
    </div>
    <div id="merchantList" class="list">加载中…</div>
    <div id="pager" class="pager"></div>`;
  if (role) $('#homeCate').value = role;

  $('#dishSearchBtn').onclick = () => {
    const kw = $('#dishSearch').value.trim();
    if (!kw) return toast('输入想吃的菜试试，比如“清淡早餐”', 'error');
    location.hash = '#/search?kw=' + encodeURIComponent(kw);
  };
  $('#dishSearch').onkeydown = e => { if (e.key === 'Enter') $('#dishSearchBtn').click(); };

  const doSearch = () => {
    const n = $('#homeSearch').value.trim();
    const c = $('#homeCate').value;
    location.hash = `#/home?merchantName=${encodeURIComponent(n)}&merchantRole=${c}&page=1`;
  };
  $('#homeSearchBtn').onclick = doSearch;
  $('#homeSearch').onkeydown = e => { if (e.key === 'Enter') doSearch(); };
  $('#homeCate').onchange = doSearch;

  const query = { page, rows: ROWS };
  if (name) query.merchantName = name;
  if (role) query.merchantRole = role;
  const [res, hotRes] = await Promise.all([
    api('/mainUserPage', { query }),
    api('/mainUserPage/hotDishes', { query: { limit: 6 } })
  ]);
  if (stale(seq)) return;

  const hot = ok(hotRes) ? (hotRes.data || []) : [];
  if (hot.length) {
    $('#hotDishes').innerHTML = `
      <div class="hot-title">🔥 热销推荐</div>
      <div class="hot-list">
        ${hot.map(d => `
          <a class="hot-card" href="#/shop?merchantId=${d.merchantId}&name=${encodeURIComponent(d.merchantName || '')}">
            <div class="hot-name">${esc(d.dishName)}</div>
            <div class="hot-meta">${fmtMoney(d.price)} · 已售 ${d.qty}</div>
          </a>`).join('')}
      </div>`;
  }

  const listEl = $('#merchantList');
  if (!ok(res)) { listEl.innerHTML = '<div class="empty">加载失败</div>'; return; }
  const { total, rows: list } = res.data;
  listEl.innerHTML = list.length
    ? list.map(m => `
      <a class="card merchant-card" href="#/shop?merchantId=${m.merchantId}&name=${encodeURIComponent(m.merchantName || '')}">
        <div class="thumb">${m.backgroundImage ? `<img src="${esc(m.backgroundImage)}">` : `<span>${esc((m.merchantName || '店')[0])}</span>`}</div>
        <div class="merchant-info">
          <div class="row-between"><b>${esc(m.merchantName)}</b><span class="tag">${CATEGORIES[m.merchantRole] || '综合'}</span></div>
          <div class="muted small">${esc(m.position || '地址未知')}</div>
          <div class="muted small">累计完成 ${m.orderSum || 0} 单</div>
        </div>
      </a>`).join('')
    : '<div class="empty">暂无商家</div>';
  renderPager(page, total, ROWS, '#/home', params);
}

async function renderSearch(app, params, seq) {
  setTopbar('搜菜品', { back: true });
  const kw = params.get('kw') || '';
  app.innerHTML = `
    <div class="search-row">
      <input id="dishKw" value="${esc(kw)}" placeholder="搜菜品：减脂、清淡早餐…">
      <button class="btn primary" id="dishKwBtn">搜索</button>
    </div>
    <div id="searchResult" class="list">加载中…</div>`;
  const doSearch = () => {
    const v = $('#dishKw').value.trim();
    location.hash = '#/search?kw=' + encodeURIComponent(v);
  };
  $('#dishKwBtn').onclick = doSearch;
  $('#dishKw').onkeydown = e => { if (e.key === 'Enter') doSearch(); };
  if (!kw) {
    $('#searchResult').innerHTML = '<div class="empty">输入关键词，比如“清淡早餐”“减脂少油”</div>';
    return;
  }
  const res = await api('/mainUserPage/searchDishes', { query: { keyword: kw, page: 1, rows: 20 } });
  if (stale(seq)) return;
  const list = ok(res) ? ((res.data && res.data.rows) || []) : [];
  $('#searchResult').innerHTML = list.length
    ? list.map(d => `
      <a class="card dish-card" href="#/shop?merchantId=${d.merchantId}&name=${encodeURIComponent(d.merchantName || '')}">
        <div class="thumb">${d.image ? `<img src="${esc(d.image)}">` : `<span>${esc((d.dishName || '菜')[0])}</span>`}</div>
        <div class="dish-info">
          <b>${esc(d.dishName)}</b>
          <div class="price">${fmtMoney(d.price)}</div>
          <div class="muted small">${esc(d.merchantName || '')}${d.tags ? ' · ' + esc(d.tags) : ''}</div>
        </div>
        <span class="tag">${Number(d.stock) > 0 ? '有货' : '售罄'}</span>
      </a>`).join('')
    : '<div class="empty">没有找到相关菜品，换个说法试试</div>';
}

/* ============ 买家：店铺点菜 + 购物车 ============ */
let currentShopName = '';

function getCart() {
  try { return JSON.parse(localStorage.getItem('dlc_cart')) || null; }
  catch (e) { return null; }
}
function saveCart(c) { localStorage.setItem('dlc_cart', JSON.stringify(c)); }
function clearCart() { localStorage.removeItem('dlc_cart'); }

/* 记住上次填过的收货地址，下次下单自动带出来 */
function lastAddress() {
  try { return localStorage.getItem('dlc_last_address') || ''; } catch (e) { return ''; }
}
function saveAddress(addr) {
  try { localStorage.setItem('dlc_last_address', addr); } catch (e) { /* 隐私模式下忽略 */ }
}

function cartCount(c) {
  c = c || getCart();
  if (!c) return 0;
  return Object.values(c.items).reduce((s, i) => s + i.qty, 0);
}
function cartTotal(c) {
  c = c || getCart();
  if (!c) return 0;
  return Object.values(c.items).reduce((s, i) => s + Number(i.price) * i.qty, 0);
}

async function addToCart(dish) {
  let c = getCart();
  const mid = Number(dish.merchantId);
  if (c && Number(c.merchantId) !== mid) {
    if (!await askConfirm('购物车里有其他店铺的菜品，切换店铺会清空购物车，继续吗？', '清空并继续')) return;
    c = null;
  }
  if (!c) c = { merchantId: mid, merchantName: currentShopName || '', items: {} };
  const key = String(dish.dishId);
  if (c.items[key]) c.items[key].qty += 1;
  else {
    c.items[key] = {
      dishId: dish.dishId,
      dishName: dish.dishName,
      price: Number(dish.price),
      image: dish.image,
      qty: 1
    };
  }
  saveCart(c);
  toast('已加入购物车');
}

function changeQty(dishId, delta) {
  const c = getCart();
  if (!c) return;
  const item = c.items[String(dishId)];
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) delete c.items[String(dishId)];
  saveCart(c);
}

function updateCartBar() {
  const badge = $('#cartCount');
  if (badge) {
    const n = cartCount();
    badge.textContent = n;
    badge.classList.toggle('hidden', n === 0);
  }
  const total = $('#cartTotal');
  if (total) total.textContent = fmtMoney(cartTotal());
}

async function renderShop(app, params, seq) {
  const merchantId = params.get('merchantId');
  const merchantName = params.get('name') || '店铺';
  currentShopName = merchantName;
  setTopbar(merchantName, { back: true });
  const page = Number(params.get('page') || 1);

  app.innerHTML = `
    <div id="shopSummary"></div>
    <div id="dishList" class="list">加载中…</div>
    <div id="pager" class="pager"></div>
    <div class="cart-bar">
      <div class="cart-icon" id="cartIcon">🛒<span class="badge hidden" id="cartCount">0</span></div>
      <div class="cart-total" id="cartTotal">¥0.00</div>
      <button class="btn primary" id="goCheckout">去结算</button>
    </div>`;

  const [res, favRes, reviewRes] = await Promise.all([
    api('/mainMerchantPage', { query: { merchantId, page, rows: ROWS } }),
    api('/favorite/ids', { query: { userId: Session.get().userId } }),
    api('/review/shop', { query: { merchantId, limit: 3 } })
  ]);
  if (stale(seq)) return;
  const favIds = new Set(ok(favRes) ? (favRes.data || []).map(Number) : []);
  const summary = ok(reviewRes) ? reviewRes.data : null;

  const listEl = $('#dishList');
  if (!ok(res)) { listEl.innerHTML = '<div class="empty">加载失败</div>'; return; }
  const { total, rows: list } = res.data;
  listEl.innerHTML = list.length
    ? list.map(d => `
      <div class="card dish-card">
        <div class="thumb">${d.image ? `<img src="${esc(d.image)}">` : `<span>${esc((d.dishName || '菜')[0])}</span>`}</div>
        <div class="dish-info">
          <b>${esc(d.dishName)}</b>
          <div class="price">${fmtMoney(d.price)}</div>
          <div class="muted small">${Number(d.stock) > 0 ? '库存 ' + d.stock : '已售罄'}${d.tags ? ' · ' + esc(d.tags) : ''}</div>
        </div>
        <button class="fav-btn ${favIds.has(Number(d.dishId)) ? 'on' : ''}" data-fav="${d.dishId}" data-mid="${d.merchantId}" title="收藏/取消收藏">${favIds.has(Number(d.dishId)) ? '❤️' : '🤍'}</button>
        <button class="btn primary add-btn" data-dish='${esc(JSON.stringify(d))}' ${Number(d.stock) <= 0 ? 'disabled' : ''}>${Number(d.stock) <= 0 ? '售罄' : '＋'}</button>
      </div>`).join('')
    : '<div class="empty">商家还没有上架菜品</div>';
  renderPager(page, total, ROWS, '#/shop', params);

  if (summary && Number(summary.reviewCount) > 0) {
    $('#shopSummary').innerHTML = `
      <div class="card">
        <div class="row-between"><b>⭐ ${Number(summary.avgRating || 0).toFixed(1)}</b><span class="muted small">${summary.reviewCount} 条评价</span></div>
        ${(summary.reviews || []).slice(0, 2).map(r => `
          <div class="review-line">
            <span class="stars small-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
            <span class="muted small">${esc((r.content || '未填写文字评价').slice(0, 40))}</span>
          </div>`).join('')}
      </div>`;
  }

  $$('.fav-btn').forEach(b => {
    b.onclick = async () => {
      const r = await api('/favorite/toggle', {
        method: 'POST',
        query: { userId: Session.get().userId, dishId: b.dataset.fav, merchantId: b.dataset.mid }
      });
      if (!ok(r)) return toast(msg(r) || '操作失败', 'error');
      b.classList.toggle('on', !!r.data);
      b.textContent = r.data ? '❤️' : '🤍';
      toast(r.data ? '已收藏' : '已取消收藏');
    };
  });

  $$('.add-btn').forEach(b => {
    b.onclick = () => {
      addToCart(JSON.parse(b.dataset.dish));
      updateCartBar();
    };
  });
  $('#cartIcon').onclick = renderCartModal;
  $('#goCheckout').onclick = () => {
    if (cartTotal() <= 0) return toast('购物车是空的', 'error');
    location.hash = '#/checkout';
  };
  updateCartBar();
}

async function renderFavorites(app, seq) {
  setTopbar('我的收藏', { back: true });
  const userId = Session.get().userId;
  app.innerHTML = '<div id="favList" class="list">加载中…</div>';
  const res = await api('/favorite/list', { query: { userId } });
  if (stale(seq)) return;
  const list = ok(res) ? (res.data || []) : [];
  const el = $('#favList');
  if (!list.length) {
    el.innerHTML = '<div class="empty">还没有收藏，去店铺里点 🤍 收藏喜欢的菜吧</div>';
    return;
  }
  el.innerHTML = list.map(d => `
    <div class="card dish-card">
      <div class="thumb">${d.image ? `<img src="${esc(d.image)}">` : `<span>${esc((d.dishName || '菜')[0])}</span>`}</div>
      <div class="dish-info">
        <b>${esc(d.dishName)}</b>
        <div class="price">${fmtMoney(d.price)}</div>
        <div class="muted small">${esc(d.merchantName || '店铺')}</div>
      </div>
      <div class="fav-actions">
        <a class="btn ghost small" href="#/shop?merchantId=${d.merchantId}&name=${encodeURIComponent(d.merchantName || '')}">去点单</a>
        <button class="btn ghost small" data-unfav="${d.dishId}" data-mid="${d.merchantId}">取消</button>
      </div>
    </div>`).join('');
  $$('#favList [data-unfav]').forEach(b => {
    b.onclick = async () => {
      const r = await api('/favorite/toggle', {
        method: 'POST',
        query: { userId, dishId: b.dataset.unfav, merchantId: b.dataset.mid }
      });
      if (!ok(r)) return toast(msg(r) || '操作失败', 'error');
      toast('已取消收藏');
      route();
    };
  });
}

function renderCartModal() {
  const c = getCart();
  const items = c ? Object.values(c.items) : [];
  openModal(`
    <div class="modal-head"><b>购物车</b><button class="close-x" id="cartClose">×</button></div>
    <div class="cart-items">
      ${items.length
        ? items.map(i => `
          <div class="cart-item" data-id="${i.dishId}">
            <div class="thumb">${i.image ? `<img src="${esc(i.image)}">` : `<span>${esc((i.dishName || '菜')[0])}</span>`}</div>
            <div class="ci-info"><b>${esc(i.dishName)}</b><div class="price">${fmtMoney(i.price)}</div></div>
            <div class="stepper">
              <button class="step minus">−</button><span>${i.qty}</span><button class="step plus">＋</button>
            </div>
          </div>`).join('')
        : '<div class="empty">购物车是空的</div>'}
    </div>
    ${items.length ? `
      <div class="modal-foot">
        <button class="btn ghost" id="cartClear">清空</button>
        <button class="btn primary" id="cartCheckout">去结算</button>
      </div>` : ''}`);

  $('#cartClose').onclick = closeModal;
  if (!items.length) return;
  $$('.cart-item').forEach(el => {
    const id = Number(el.dataset.id);
    $('.minus', el).onclick = () => { changeQty(id, -1); renderCartModal(); updateCartBar(); };
    $('.plus', el).onclick = () => { changeQty(id, 1); renderCartModal(); updateCartBar(); };
  });
  $('#cartClear').onclick = async () => {
    if (await askConfirm('确定清空购物车？', '清空', '再想想')) { clearCart(); closeModal(); updateCartBar(); }
  };
  $('#cartCheckout').onclick = () => { closeModal(); location.hash = '#/checkout'; };
}

function renderCheckout(app) {
  setTopbar('确认订单', { back: true });
  const c = getCart();
  const items = c ? Object.values(c.items) : [];
  if (!items.length) {
    app.innerHTML = '<div class="empty">购物车是空的，先去选点好吃的吧</div>';
    return;
  }
  const total = cartTotal(c);
  let deliveryType = 0;
  const renderTotals = () => {
    const fee = deliveryType === 1 ? DELIVERY_FEE : 0;
    $('#feeLine').style.display = deliveryType === 1 ? '' : 'none';
    $('#payTotal').textContent = fmtMoney(total + fee);
  };
  app.innerHTML = `
    <div class="card">
      <div class="section-title">商品清单</div>
      ${items.map(i => `
        <div class="line"><span>${esc(i.dishName)} × ${i.qty}</span><span>${fmtMoney(Number(i.price) * i.qty)}</span></div>`).join('')}
      <div class="line"><b>商品合计</b><b>${fmtMoney(total)}</b></div>
      <div class="line" id="feeLine" style="display:none"><span>配送费（外卖）</span><span>${fmtMoney(DELIVERY_FEE)}</span></div>
      <div class="line total-line"><b>应付</b><b class="price" id="payTotal">${fmtMoney(total)}</b></div>
    </div>
    <div class="card">
      <div class="section-title">配送方式</div>
      <div class="seg" id="deliverySeg">
        <button type="button" class="seg-btn active" data-type="0">🏃 到店自提</button>
        <button type="button" class="seg-btn" data-type="1">🛵 外卖配送 +${fmtMoney(DELIVERY_FEE)}</button>
      </div>
      <label id="addressWrap" class="hidden">收货地址<textarea id="address" rows="2" placeholder="例如：3号宿舍楼512室，放门口鞋柜">${esc(lastAddress())}</textarea></label>
      <label id="pickupWrap">预约取餐时间<select id="pickupTime">${pickupSlotOptions()}</select></label>
      <label>备注<textarea id="remark" rows="2" placeholder="口味、打包等要求（选填）"></textarea></label>
      <div class="muted small" id="deliveryHint">到店自提：商家出餐后到店取餐，不需要填写地址</div>
    </div>
    <button class="btn primary block" id="submitOrder">提交订单</button>`;

  $$('#deliverySeg .seg-btn').forEach(btn => {
    btn.onclick = () => {
      deliveryType = Number(btn.dataset.type);
      $$('#deliverySeg .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
      $('#addressWrap').classList.toggle('hidden', deliveryType !== 1);
      $('#pickupWrap').classList.toggle('hidden', deliveryType !== 0);
      $('#deliveryHint').textContent = deliveryType === 1
        ? `外卖配送：骑手按楼号顺序送达，需支付 ${fmtMoney(DELIVERY_FEE)} 配送费`
        : '到店自提：商家出餐后到店取餐，不需要填写地址';
      renderTotals();
    };
  });
  renderTotals();

  $('#submitOrder').onclick = async () => {
    const userId = Session.get().userId;
    const address = deliveryType === 1 ? $('#address').value.trim() : '';
    const remark = $('#remark').value.trim();
    if (deliveryType === 1 && !address) { toast('外卖配送请填写收货地址', 'error'); $('#address').focus(); return; }
    if (address.length > 255) { toast('收货地址太长，请精简到 255 字以内', 'error'); return; }
    if (remark.length > 100) { toast('备注最多 100 字', 'error'); return; }
    const orderDishes = items.map(i => ({
      dishId: i.dishId,
      dishName: i.dishName,
      dishNum: i.qty,
      dishSumPrice: Number((Number(i.price) * i.qty).toFixed(2)),
      dishImage: i.image
    }));
    const body = {
      userId,
      merchantId: c.merchantId,
      sumPrice: Number(total.toFixed(2)),
      orderDishes,
      remark,
      address,
      deliveryType,
      pickupTime: deliveryType === 0 ? ($('#pickupTime').value || null) : null
    };
    const res = await api('/orderPreview/add', { method: 'POST', body });
    if (ok(res)) {
      const orderId = res.data;
      if (address) saveAddress(address);
      clearCart();
      toast('下单成功，订单号 ' + orderId);
      location.hash = '#/profile?tab=unpaid';
    } else {
      toast(msg(res) || '下单失败', 'error');
    }
  };
}

/* ============ 买家：订单 ============ */
async function renderOrders(app, params, seq) {
  setTopbar('我的订单');
  const page = Number(params.get('page') || 1);
  const name = params.get('merchantName') || '';
  app.innerHTML = `
    <div class="search-row">
      <input id="orderSearch" placeholder="按商家名筛选" value="${esc(name)}">
      <button class="btn primary" id="orderSearchBtn">搜索</button>
    </div>
    <div id="orderList" class="list">加载中…</div>
    <div id="pager" class="pager"></div>`;

  const doSearch = () => {
    const n = $('#orderSearch').value.trim();
    location.hash = `#/orders?merchantName=${encodeURIComponent(n)}&page=1`;
  };
  $('#orderSearchBtn').onclick = doSearch;
  $('#orderSearch').onkeydown = e => { if (e.key === 'Enter') doSearch(); };

  const query = { userId: Session.get().userId, page, rows: ROWS };
  if (name) query.merchantName = name;
  const res = await api('/orderPreview', { query });
  if (stale(seq)) return;

  const listEl = $('#orderList');
  if (!ok(res)) { listEl.innerHTML = '<div class="empty">加载失败</div>'; return; }
  const { total, rows: list } = res.data;
  listEl.innerHTML = list.length
    ? list.map(o => `
      <div class="card order-card">
        <div class="row-between"><span class="muted">订单 #${o.orderId}</span><span class="status st-${o.status}">${STATUS[o.status] || o.status}</span></div>
        <div class="row-between" style="margin-top:6px"><b class="price">${fmtMoney(o.sumPrice)}</b><span class="muted small">${fmtTime(o.createdAt)}</span></div>
        ${o.address ? `<div class="addr-line"><span class="muted small">送至</span> ${esc(o.address)}</div>` : ''}
        <div class="order-actions">
          ${o.status === 1 ? `<button class="btn ghost" data-act="cancel" data-id="${o.orderId}">取消订单</button><button class="btn primary" data-act="pay" data-id="${o.orderId}">去支付</button>` : ''}
          ${o.status === 2 ? `<button class="btn primary" data-act="finish" data-id="${o.orderId}">确认取餐</button>` : ''}
          <button class="btn ghost" data-act="detail" data-id="${o.orderId}">详情</button>
        </div>
      </div>`).join('')
    : '<div class="empty">还没有订单</div>';
  renderPager(page, total, ROWS, '#/orders', params);

  $$('#orderList [data-act]').forEach(b => {
    b.onclick = () => orderAction(b.dataset.act, b.dataset.id);
  });
}

async function orderAction(act, orderId) {
  const userId = Session.get().userId;
  try {
    if (act === 'pay') {
      if (!await askConfirm('确认支付该订单？支付后金额会从钱包扣除。', '确认支付')) return;
      const r = await api('/orderPreview/payOrder', { query: { orderId, userId } });
      toast(ok(r) ? (r.data || '支付成功') : (msg(r) || '支付失败'));
    } else if (act === 'cancel') {
      if (!await askConfirm('确定取消该订单？取消后订单和菜品明细都会删除。', '确认取消', '再想想')) return;
      const r = await api('/orderPreview/delete', { query: { orderId } });
      toast(ok(r) ? (r.data || '已取消') : (msg(r) || '取消失败'));
    } else if (act === 'finish') {
      if (!await askConfirm('确认已经取到餐？确认后订单完成，金额结算给商家。', '确认取餐')) return;
      const r = await api('/orderPreview/finishOrder', { query: { orderId } });
      toast(ok(r) ? (r.data || '订单已完成') : (msg(r) || '操作失败'));
    } else if (act === 'detail') {
      location.hash = `#/order?orderId=${orderId}`;
      return;
    }
    route();
  } catch (e) {
    toast(e.message, 'error');
  }
}

async function renderOrderDetail(app, params, seq) {
  setTopbar('订单详情', { back: true });
  const orderId = params.get('orderId');
  app.innerHTML = '<div class="card">加载中…</div>';
  const [res, infoRes, reviewRes] = await Promise.all([
    api('/orderPreview/' + orderId),
    api('/orderPreview/orderInfo', { query: { orderId } }),
    api('/review/order', { query: { orderId } })
  ]);
  if (stale(seq)) return;

  const list = (ok(res) && Array.isArray(res.data)) ? res.data : [];
  const info = ok(infoRes) ? infoRes.data : null;
  const review = ok(reviewRes) ? reviewRes.data : null;
  const isTakeout = info && Number(info.deliveryType) === 1;
  const total = info ? Number(info.sumPrice) + Number(info.deliveryFee || 0) : 0;
  app.innerHTML = `
    <div class="card">
      <div class="section-title">订单 #${esc(orderId)}</div>
      ${info ? `<div class="row-between" style="margin:6px 0"><span class="status st-${info.status}">${STATUS[info.status] || info.status}</span><b class="price">${fmtMoney(total)}</b></div>` : ''}
      ${info ? `<div class="row-between muted small"><span>配送方式</span><span>${isTakeout ? '🛵 外卖配送' : '🏃 到店自提'}</span></div>` : ''}
      ${info && Number(info.deliveryType) === 0 && info.pickupTime ? `<div class="row-between muted small"><span>预约取餐</span><span>${fmtTime(info.pickupTime)}</span></div>` : ''}
      ${isTakeout ? `<div class="row-between muted small"><span>配送费</span><span>${fmtMoney(info.deliveryFee)}</span></div>` : ''}
      ${isTakeout && info.riderId ? `<div class="row-between muted small"><span>骑手</span><span>${RIDER_STATUS[info.riderStatus] || '已接单'} · 楼号 ${info.buildingNo || '-'}</span></div>` : ''}
      ${isTakeout && info.address ? `<div class="addr-box"><div class="muted small">送达地址</div><div class="addr-text">${esc(info.address)}</div></div>` : ''}
      ${!isTakeout && info && info.pickupCode && (info.status === 2 || info.status === 3) ? `<div class="addr-box"><div class="muted small">到店取餐时出示核销码</div><div class="addr-text" style="letter-spacing:8px">${esc(info.pickupCode)}</div></div>` : ''}
      ${info && info.remark ? `<div class="muted small" style="margin:6px 0">备注：${esc(info.remark)}</div>` : ''}
      ${list.length
        ? list.map(i => `
          <div class="cart-item">
            <div class="thumb">${i.dishImage ? `<img src="${esc(i.dishImage)}">` : '<span>菜</span>'}</div>
            <div class="ci-info"><b>${esc(i.dishName || ('菜品 #' + i.dishId))}</b><div class="price">${fmtMoney(i.dishSumPrice)}</div></div>
            <div class="muted">× ${i.dishNum || 1}</div>
          </div>`).join('')
        : '<div class="empty">暂无菜品明细</div>'}
    </div>
    ${info && info.status === 4 ? `
    <div class="card">
      <div class="section-title">订单评价</div>
      ${review ? `
        <div class="stars">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}</div>
        ${review.content ? `<div style="margin-top:6px">${esc(review.content)}</div>` : '<div class="muted small" style="margin-top:6px">未填写文字评价</div>'}
        ${review.reply
          ? `<div class="reply-box"><b>商家回复：</b>${esc(review.reply)}</div>`
          : '<div class="muted small" style="margin-top:8px">商家还没有回复</div>'}
      ` : `
        <div class="muted small">给这次用餐打个分，帮助商家改进</div>
        <div class="stars rate-stars" id="rateStars">
          ${[1, 2, 3, 4, 5].map(n => `<button type="button" class="star-btn on" data-star="${n}">★</button>`).join('')}
        </div>
        <label>评价内容<textarea id="reviewContent" rows="3" placeholder="口味、分量、配送速度…（选填）"></textarea></label>
        <button class="btn primary block" id="submitReview">提交评价</button>
      `}
    </div>` : ''}`;

  if (info && info.status === 4 && !review && $('#rateStars')) {
    let rating = 5;
    const stars = $$('#rateStars .star-btn');
    const paint = () => stars.forEach(b => b.classList.toggle('on', Number(b.dataset.star) <= rating));
    paint();
    stars.forEach(b => {
      b.onclick = () => { rating = Number(b.dataset.star); paint(); };
    });
    $('#submitReview').onclick = async () => {
      const content = $('#reviewContent').value.trim();
      const r = await api('/review/add', {
        method: 'POST',
        query: { orderId, userId: Session.get().userId, rating, content }
      });
      if (ok(r)) {
        toast(r.data || '评价成功');
        route();
      } else {
        toast(msg(r) || '评价失败', 'error');
      }
    };
  }
}

/* ============ 买家：个人中心（合并钱包与订单） ============ */
async function renderProfile(app, params, seq) {
  setTopbar('个人中心');
  const userId = Session.get().userId;
  const tab = params.get('tab') || 'unpaid';
  const s = Session.get();

  app.innerHTML = `
    <div class="profile-head card">
      <div class="profile-avatar" id="profileAvatar" title="点击更换头像">${avatarHtml(s.image, s.name || s.username)}</div>
      <div class="profile-user">
        <input id="profileName" value="${esc(s.name || s.username || '')}" placeholder="昵称">
        <button class="btn ghost small" id="saveNickBtn" style="align-self:flex-start">保存昵称</button>
      </div>
    </div>
    <a class="card nav-card fav-entry" href="#/favorites">❤️<b>我的收藏</b><span class="muted small">收藏的菜品可以一键再去点单</span></a>
    <div class="split-cols">
      <div class="card balance-mini">
        <div class="muted">余额</div>
        <div class="balance" id="profileBalance">--</div>
        <button class="btn primary small" id="rechargeBtn">充值</button>
      </div>
      <div class="card orders-mini">
        <div class="section-title">订单</div>
        <div class="order-tabs">
          <button class="tab-btn ${tab === 'unpaid' ? 'active' : ''}" data-tab="unpaid">待付款</button>
          <button class="tab-btn ${tab === 'doing' ? 'active' : ''}" data-tab="doing">进行中</button>
          <button class="tab-btn ${tab === 'done' ? 'active' : ''}" data-tab="done">已完成</button>
        </div>
        <div id="profileOrders" class="order-mini-list">加载中…</div>
      </div>
    </div>
    <input type="file" id="profileAvatarFile" accept="image/*" hidden>`;

  const [walletRes, orderRes] = await Promise.all([
    api('/walletCheck', { query: { userId } }),
    api('/orderPreview', { query: { userId, page: 1, rows: 100 } })
  ]);
  if (stale(seq)) return;

  const balance = ok(walletRes) ? walletRes.data : null;
  $('#profileBalance').textContent = balance == null ? '--' : fmtMoney(balance);

  const orders = ok(orderRes) ? (orderRes.data.rows || []) : [];
  const statusMap = { unpaid: [1], doing: [2, 3], done: [4] };
  const filtered = orders.filter(o => statusMap[tab].includes(Number(o.status)));
  renderProfileOrders(filtered);

  $$('.tab-btn').forEach(b => {
    b.onclick = () => { location.hash = '#/profile?tab=' + b.dataset.tab; };
  });

  $('#rechargeBtn').onclick = () => {
    openModal(`
      <div class="modal-head"><b>充值</b><button class="close-x" id="rechargeClose">×</button></div>
      <div class="modal-body">
        <label>充值金额<input id="rechargeAmount" type="number" min="0.01" step="0.01" placeholder="请输入金额"></label>
        <button class="btn primary block" id="rechargeOk">确认充值</button>
      </div>`);
    $('#rechargeClose').onclick = closeModal;
    $('#rechargeOk').onclick = async () => {
      const v = Number($('#rechargeAmount').value);
      if (!v || v <= 0) return toast('请输入正确的金额', 'error');
      const r = await api('/walletAdd', { query: { userId, walletAdd: v } });
      if (ok(r)) {
        toast('充值成功，余额 ' + fmtMoney(r.data));
        closeModal();
        route();
      } else {
        toast(msg(r) || '充值失败', 'error');
      }
    };
  };

  $('#profileAvatar').onclick = () => $('#profileAvatarFile').click();
  $('#profileAvatarFile').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    const up = await api('/upload', { method: 'POST', formData: fileForm(file) });
    if (!ok(up)) return toast(msg(up) || '头像上传失败', 'error');
    const r = await api('/userChange', { method: 'POST', body: { id: userId, image: up.data } });
    if (ok(r)) {
      const ns = Session.get();
      ns.image = up.data;
      Session.set(ns);
      $('#profileAvatar').innerHTML = avatarHtml(ns.image, ns.name || ns.username);
      renderAvatar();
      toast('头像已更新');
    } else {
      toast(msg(r) || '头像更新失败', 'error');
    }
  };

  $('#saveNickBtn').onclick = async () => {
    const name = $('#profileName').value.trim();
    if (!name) return toast('昵称不能为空', 'error');
    const cur = Session.get();
    if (name === (cur.name || cur.username)) return toast('昵称没有变化');
    const r = await api('/userChange', { method: 'POST', body: { id: userId, name } });
    if (ok(r)) {
      const ns = Session.get();
      ns.name = name;
      Session.set(ns);
      $('#profileAvatar').innerHTML = avatarHtml(ns.image, ns.name || ns.username);
      renderAvatar();
      toast('昵称已保存');
    } else {
      toast(msg(r) || '保存失败', 'error');
    }
  };
}

function renderProfileOrders(list) {
  const el = $('#profileOrders');
  if (!el) return;
  if (!list.length) {
    el.innerHTML = '<div class="empty" style="padding:20px 0">暂无相关订单</div>';
    return;
  }
  el.innerHTML = list.map(o => {
    const isTakeout = Number(o.deliveryType) === 1;
    const riderHint = isTakeout && o.riderId
      ? `<div class="muted small" style="margin-top:4px">骑手：${RIDER_STATUS[o.riderStatus] || '已接单'}</div>`
      : (isTakeout ? '<div class="muted small" style="margin-top:4px">外卖订单：等待骑手接单</div>' : '');
    return `
    <div class="order-mini">
      <div class="row-between"><span class="muted small">订单 #${o.orderId}</span><span class="status st-${o.status}">${STATUS[o.status] || o.status}</span></div>
      <div class="row-between" style="margin-top:4px">
        <b class="price">${fmtMoney(Number(o.sumPrice) + Number(o.deliveryFee || 0))}</b>
        <span class="tag">${isTakeout ? '🛵 外卖' : '🏃 自提'}</span>
      </div>
      ${isTakeout && o.address ? `<div class="addr-line"><span class="muted small">送至</span> ${esc(o.address)}</div>` : ''}
      ${riderHint}
      ${!isTakeout && o.pickupTime ? `<div class="muted small" style="margin-top:4px">⏰ 预约取餐 ${fmtTime(o.pickupTime)}</div>` : ''}
      ${!isTakeout && o.pickupCode && (o.status === 2 || o.status === 3) ? `<div class="pickup-code">取餐核销码 <b>${esc(o.pickupCode)}</b></div>` : ''}
      ${o.remark ? `<div class="muted small" style="margin-top:4px">备注：${esc(o.remark)}</div>` : ''}
      <div class="mini-actions">
        ${o.status === 1 ? `<button class="btn ghost" data-act="cancel" data-id="${o.orderId}">取消</button><button class="btn primary" data-act="pay" data-id="${o.orderId}">去支付</button>` : ''}
        ${!isTakeout && (o.status === 2 || o.status === 3) ? `<button class="btn primary" data-act="finish" data-id="${o.orderId}">确认取餐</button>` : ''}
        <button class="btn ghost" data-detail="${o.orderId}">详情</button>
      </div>
    </div>`;
  }).join('');
  $$('#profileOrders [data-act]').forEach(b => {
    b.onclick = () => orderAction(b.dataset.act, b.dataset.id);
  });
  $$('#profileOrders [data-detail]').forEach(b => {
    b.onclick = () => {
      location.hash = '#/order?orderId=' + b.dataset.detail;
    };
  });
}

/* ============ 钱包 / 个人中心 ============ */
async function renderWallet(app, seq) {
  setTopbar('我的钱包');
  const userId = Session.get().userId;
  app.innerHTML = '<div class="card">加载中…</div>';
  const res = await api('/walletCheck', { query: { userId } });
  if (stale(seq)) return;
  const balance = ok(res) ? res.data : null;

  let avatarFile = null;
  app.innerHTML = `
    <div class="card wallet-card"><div class="muted">当前余额</div><div class="balance">${balance == null ? '--' : fmtMoney(balance)}</div></div>
    <div class="card">
      <div class="section-title">充值</div>
      <div class="row"><input id="addAmount" type="number" min="0.01" step="0.01" placeholder="充值金额"><button class="btn primary" id="addBtn">充值</button></div>
    </div>
    <div class="card">
      <div class="section-title">账号设置</div>
      <label>新密码（留空不修改）<input id="newPassword" type="password"></label>
      <div class="upload-row">
        <button class="btn ghost" id="avatarBtn">更换头像</button>
        <span id="avatarName" class="muted"></span>
        <input type="file" id="avatarFile" accept="image/*" hidden>
      </div>
      <div class="preview-box hidden" id="walletAvatarPreview"><img class="preview-img" id="walletAvatarImg" alt="头像预览"></div>
      <button class="btn primary block" id="saveUserBtn">保存修改</button>
    </div>`;

  $('#addBtn').onclick = async () => {
    const v = Number($('#addAmount').value);
    if (!v || v <= 0) return toast('请输入正确的充值金额', 'error');
    const r = await api('/walletAdd', { query: { userId, walletAdd: v } });
    if (ok(r)) {
      toast('充值成功，余额 ' + fmtMoney(r.data));
      route();
    } else {
      toast(msg(r) || '充值失败', 'error');
    }
  };
  $('#avatarBtn').onclick = () => $('#avatarFile').click();
  $('#avatarFile').onchange = e => {
    avatarFile = e.target.files[0];
    $('#avatarName').textContent = avatarFile ? avatarFile.name : '';
    const pv = $('#walletAvatarPreview');
    if (avatarFile) {
      pv.classList.remove('hidden');
      previewFile(avatarFile, $('#walletAvatarImg'));
    } else {
      pv.classList.add('hidden');
    }
  };
  $('#saveUserBtn').onclick = async () => {
    const body = { id: userId };
    const pwd = $('#newPassword').value;
    if (pwd) body.password = pwd;
    if (avatarFile) {
      const r = await api('/upload', { method: 'POST', formData: fileForm(avatarFile) });
      if (ok(r)) body.image = r.data;
      else return toast(msg(r) || '头像上传失败', 'error');
    }
    if (!body.password && !body.image) return toast('没有需要修改的内容', 'error');
    const r = await api('/userChange', { method: 'POST', body });
    if (ok(r)) {
      if (body.image) {
        const s = Session.get();
        s.image = body.image;
        Session.set(s);
      }
      toast('修改成功');
      route();
    } else {
      toast(msg(r) || '修改失败', 'error');
    }
  };
}

/* ============ 商家端 ============ */
async function renderMerchantHome(app, seq) {
  setTopbar('商家中心');
  const userId = Session.get().userId;
  app.innerHTML = '<div class="card">加载中…</div>';
  const [walletRes, shopRes, prepRes] = await Promise.all([
    api('/walletCheck', { query: { userId } }),
    api('/mainMerchantPage/merchantExpandInfo', { query: { merchantId: userId } }),
    api('/mainMerchantPage/prepStats', { query: { merchantId: userId } })
  ]);
  if (stale(seq)) return;
  const balance = ok(walletRes) ? walletRes.data : null;
  const shop = ok(shopRes) ? shopRes.data : null;
  const prep = ok(prepRes) ? (prepRes.data || []) : [];
  const shopName = shop ? shop.merchantName : '我的店铺';
  app.innerHTML = `
    <div class="card">
      ${shop && shop.backgroundImage
        ? `<img class="preview-img wide" style="width:100%;margin-bottom:12px" src="${esc(shop.backgroundImage)}" alt="店铺背景">`
        : `<div class="shop-hero" style="margin-bottom:12px"><span>${esc((shopName || '店')[0])}</span></div>`}
      <div>
        <div class="row-between"><b>${esc(shopName)}</b><span class="tag">${shop ? (CATEGORIES[shop.merchantRole] || '综合') : '未完善'}</span></div>
        ${shop && shop.position ? `<div class="muted small" style="margin-top:4px">${esc(shop.position)}</div>` : ''}
        ${shop ? `<div class="muted small" style="margin-top:2px">累计完成 ${shop.orderSum || 0} 单</div>` : ''}
      </div>
    </div>
    <div class="card wallet-card"><div class="muted">店铺钱包余额</div><div class="balance">${balance == null ? '--' : fmtMoney(balance)}</div></div>
    <div class="card">
      <div class="row-between"><b>今日备餐</b><span class="muted small">待出餐 / 已出餐的订单</span></div>
      ${prep.length
        ? prep.map(p => `<div class="line"><span>${esc(p.dishName)}</span><span><b class="price">${p.totalQty}</b> 份 <span class="muted small">(${p.orderCount} 单)</span></span></div>`).join('')
        : '<div class="muted small" style="margin-top:6px">今天还没有待备餐的订单</div>'}
    </div>
    <div class="grid2">
      <a class="card nav-card" href="#/merchant-dishes">🍜<b>菜品管理</b><span class="muted small">新增、上下架、改价</span></a>
      <a class="card nav-card" href="#/merchant-orders">📋<b>订单管理</b><span class="muted small">查看本店订单</span></a>
      <a class="card nav-card" href="#/merchant-shop">🏪<b>店铺信息</b><span class="muted small">修改店铺资料</span></a>
      <a class="card nav-card" href="#/merchant-reviews">⭐<b>评价管理</b><span class="muted small">查看并回复学生评价</span></a>
      <a class="card nav-card" href="#/merchant-report">📊<b>销售报表</b><span class="muted small">近 7 天销量与热销菜品</span></a>
      <a class="card nav-card" href="#/wallet">💰<b>我的钱包</b><span class="muted small">余额与账号设置</span></a>
    </div>
    <div class="muted small center" style="margin-top:10px">买家确认取餐后，订单金额会自动打入店铺钱包</div>`;
}

async function renderMerchantDishes(app, params, seq) {
  setTopbar('菜品管理', { back: true });
  const page = Number(params.get('page') || 1);
  const merchantId = Session.get().userId;
  app.innerHTML = `
    <div class="row-between pad"><b>我的菜品</b><button class="btn primary" id="addDishBtn">新增菜品</button></div>
    <div id="dishAdminList" class="list">加载中…</div>
    <div id="pager" class="pager"></div>`;

  const res = await api('/mainMerchantPage/allDishesCheck', { query: { merchantId, page, rows: ROWS } });
  if (stale(seq)) return;

  const listEl = $('#dishAdminList');
  if (!ok(res)) { listEl.innerHTML = '<div class="empty">加载失败</div>'; return; }
  const { total, rows: list } = res.data;
  listEl.innerHTML = list.length
    ? list.map(d => `
      <div class="card dish-card admin">
        <div class="thumb">${d.image ? `<img src="${esc(d.image)}">` : `<span>${esc((d.dishName || '菜')[0])}</span>`}</div>
        <div class="dish-info">
          <b>${esc(d.dishName)}</b>
          <div class="price">${fmtMoney(d.price)}</div>
          <div class="muted small">库存 ${d.stock == null ? 0 : d.stock}${d.tags ? ' · ' + esc(d.tags) : ''}</div>
          <span class="tag ${d.status === 1 ? 'on' : 'off'}">${d.status === 1 ? '上架中' : '已下架'}</span>
        </div>
        <div class="admin-actions">
          <button class="btn ghost small" data-act="toggle" data-id="${d.dishId}" data-status="${d.status}">${d.status === 1 ? '下架' : '上架'}</button>
          <button class="btn ghost small" data-act="edit" data-dish='${esc(JSON.stringify(d))}'>编辑</button>
        </div>
      </div>`).join('')
    : '<div class="empty">还没有菜品，点右上角新增</div>';
  renderPager(page, total, ROWS, '#/merchant-dishes', params);

  $('#addDishBtn').onclick = () => renderDishModal(null);
  $$('#dishAdminList [data-act]').forEach(b => {
    b.onclick = () => {
      if (b.dataset.act === 'toggle') toggleDish(b.dataset.id, Number(b.dataset.status));
      else renderDishModal(JSON.parse(b.dataset.dish));
    };
  });
}

async function toggleDish(dishId, status) {
  const next = status === 1 ? 0 : 1;
  const r = await api('/mainMerchantPage/changeDishStatus', { query: { dishId, status: next } });
  if (ok(r)) {
    toast(r.data || '已更新');
    route();
  } else {
    toast(msg(r) || '操作失败', 'error');
  }
}

function renderDishModal(dish) {
  const isEdit = !!dish;
  let file = null;
  openModal(`
    <div class="modal-head"><b>${isEdit ? '编辑菜品' : '新增菜品'}</b><button class="close-x" id="dishModalClose">×</button></div>
    <div class="modal-body">
      <label>菜品名称<input id="dmName" value="${isEdit ? esc(dish.dishName) : ''}"></label>
      <label>标签<input id="dmTags" value="${isEdit ? esc(dish.tags || '') : ''}" placeholder="逗号分隔，如 清淡,早餐,低脂"></label>
      <label>价格<input id="dmPrice" type="number" min="0" step="0.01" value="${isEdit ? Number(dish.price) : ''}"></label>
      <label>库存<input id="dmStock" type="number" min="0" step="1" value="${isEdit ? (dish.stock == null ? 0 : dish.stock) : 100}"></label>
      <div class="upload-row">
        <button class="btn ghost" id="dmImgBtn">${isEdit ? '更换图片' : '上传图片（可选）'}</button>
        <span id="dmImgName" class="muted"></span>
        <input type="file" id="dmImgFile" accept="image/*" hidden>
      </div>
      <button class="btn primary block" id="dmSave">保存</button>
    </div>`);

  $('#dishModalClose').onclick = closeModal;
  $('#dmImgBtn').onclick = () => $('#dmImgFile').click();
  $('#dmImgFile').onchange = e => {
    file = e.target.files[0];
    $('#dmImgName').textContent = file ? file.name : '';
  };
  $('#dmSave').onclick = async () => {
    const dishName = $('#dmName').value.trim();
    const tags = $('#dmTags').value.trim();
    const price = Number($('#dmPrice').value);
    const stock = Number($('#dmStock').value);
    if (!dishName) return toast('请填写菜品名称', 'error');
    if (!(price >= 0)) return toast('请填写正确价格', 'error');
    if (!(stock >= 0)) return toast('请填写正确库存', 'error');
    try {
      let image = isEdit ? dish.image : null;
      if (file) {
        const r = await api('/upload', { method: 'POST', formData: fileForm(file) });
        if (ok(r)) image = r.data;
        else return toast(msg(r) || '图片上传失败', 'error');
      }
      const body = isEdit
        ? { dishId: dish.dishId, dishName, tags, price, image, stock }
        : { dishName, tags, merchantId: Session.get().userId, price, image, stock };
      const path = isEdit ? '/mainMerchantPage/changeDish' : '/mainMerchantPage/addDish';
      const r = await api(path, { method: 'POST', body });
      if (ok(r)) {
        toast(isEdit ? '修改成功' : '新增成功');
        closeModal();
        route();
      } else {
        toast(msg(r) || '保存失败', 'error');
      }
    } catch (e) {
      toast(e.message, 'error');
    }
  };
}

async function renderMerchantOrders(app, params, seq) {
  setTopbar('订单管理', { back: true });
  const page = Number(params.get('page') || 1);
  const merchantId = Session.get().userId;
  app.innerHTML = `
    <div id="moList" class="list">加载中…</div>
    <div id="pager" class="pager"></div>`;

  const res = await api('/mainMerchantPage/allOrdersCheck', { query: { merchantId, page, rows: ROWS } });
  if (stale(seq)) return;

  const listEl = $('#moList');
  if (!ok(res)) { listEl.innerHTML = '<div class="empty">加载失败</div>'; return; }
  const { total, rows: list } = res.data;
  listEl.innerHTML = list.length
    ? list.map(o => {
      const isTakeout = Number(o.deliveryType) === 1;
      const riderLine = isTakeout
        ? `<div class="muted small" style="margin-top:4px">骑手：${o.riderId ? (RIDER_STATUS[o.riderStatus] || '已接单') : '待接单'}${o.dispatchType === 1 ? '（管理员派单）' : (o.dispatchType === 2 ? '（自主抢单）' : '')}</div>`
        : '';
      return `
      <div class="card order-card">
        <div class="row-between"><span class="muted">订单 #${o.orderId}</span><span class="status st-${o.status}">${STATUS[o.status] || o.status}</span></div>
        <div class="row-between" style="margin-top:6px"><b class="price">${fmtMoney(o.sumPrice)}</b><span class="tag">${isTakeout ? '🛵 外卖' : '🏃 自提'}</span></div>
        ${isTakeout && o.address ? `<div class="addr-line"><span class="muted small">送至</span> ${esc(o.address)}</div>` : ''}
        ${riderLine}
        ${!isTakeout && o.pickupTime ? `<div class="muted small" style="margin-top:4px">⏰ 预约取餐 ${fmtTime(o.pickupTime)}</div>` : ''}
      ${!isTakeout && o.pickupCode && (o.status === 2 || o.status === 3) ? `<div class="pickup-code">取餐核销码 <b>${esc(o.pickupCode)}</b></div>` : ''}
        ${o.remark ? `<div class="muted small" style="margin-top:4px">备注：${esc(o.remark)}</div>` : ''}
        <div class="muted small" style="margin-top:4px">${fmtTime(o.createdAt)} · 买家 #${o.userId}</div>
        <div class="order-actions">
          ${o.status === 2 ? `<button class="btn primary" data-ready="${o.orderId}">出餐</button>` : ''}
          ${!isTakeout && (o.status === 2 || o.status === 3) ? `<button class="btn primary" data-verify="${o.orderId}">核销取餐</button>` : ''}
          <button class="btn ghost" data-detail="${o.orderId}">查看菜品</button>
        </div>
      </div>`;
    }).join('')
    : '<div class="empty">还没有订单</div>';
  renderPager(page, total, ROWS, '#/merchant-orders', params);

  $$('#moList [data-detail]').forEach(b => {
    b.onclick = () => {
      location.hash = '#/merchant-order?orderId=' + b.dataset.detail;
    };
  });
  $$('#moList [data-ready]').forEach(b => {
    b.onclick = async () => {
      if (!await askConfirm('确认该订单已经出餐？出餐后买家会看到「已出餐」。', '确认出餐')) return;
      const r = await api('/mainMerchantPage/changeStatus', { query: { orderId: b.dataset.ready, status: 3 } });
      if (ok(r)) {
        toast('已标记出餐');
        route();
      } else {
        toast(msg(r) || '操作失败', 'error');
      }
    };
  });
  $$('#moList [data-verify]').forEach(b => {
    b.onclick = () => {
      const orderId = b.dataset.verify;
      openModal(`
        <div class="modal-head"><b>核销取餐</b><button class="close-x" id="vpClose">×</button></div>
        <div class="modal-body">
          <div class="muted small">请让买家出示订单里的 4 位取餐核销码</div>
          <label>核销码<input id="vpCode" maxlength="4" inputmode="numeric" placeholder="例如 1234"></label>
          <div class="modal-foot">
            <button class="btn ghost" id="vpNo">取消</button>
            <button class="btn primary" id="vpYes">确认核销</button>
          </div>
        </div>`);
      const close = () => closeModal();
      $('#vpClose').onclick = close;
      $('#vpNo').onclick = close;
      $('#vpYes').onclick = async () => {
        const code = $('#vpCode').value.trim();
        if (!/^\d{4}$/.test(code)) return toast('请输入 4 位数字核销码', 'error');
        const r = await api('/mainMerchantPage/verifyPickup', {
          query: { orderId, merchantId: Session.get().userId, code }
        });
        if (ok(r)) {
          toast(r.data || '核销成功');
          closeModal();
          route();
        } else {
          toast(msg(r) || '核销失败', 'error');
        }
      };
    };
  });
}

async function renderMerchantOrderDetail(app, params, seq) {
  setTopbar('订单菜品', { back: true });
  const orderId = params.get('orderId');
  app.innerHTML = '<div class="card">加载中…</div>';
  const [res, infoRes] = await Promise.all([
    api('/mainMerchantPage/orderDishes', { query: { orderId } }),
    api('/orderPreview/orderInfo', { query: { orderId } })
  ]);
  if (stale(seq)) return;

  const list = (ok(res) && Array.isArray(res.data)) ? res.data : [];
  const info = ok(infoRes) ? infoRes.data : null;
  app.innerHTML = `
    <div class="card">
      <div class="section-title">订单 #${esc(orderId)}</div>
      ${info && info.address ? `<div class="addr-box"><div class="muted small">送到这里</div><div class="addr-text">${esc(info.address)}</div></div>` : ''}
      ${info && info.remark ? `<div class="muted small" style="margin:6px 0">备注：${esc(info.remark)}</div>` : ''}
      ${list.length
        ? list.map(i => `
          <div class="cart-item">
            <div class="thumb">${i.dishImage ? `<img src="${esc(i.dishImage)}">` : '<span>菜</span>'}</div>
            <div class="ci-info"><b>${esc(i.dishName || ('菜品 #' + i.dishId))}</b><div class="price">${fmtMoney(i.dishSumPrice)}</div></div>
            <div class="muted">× ${i.dishNum || 1}</div>
          </div>`).join('')
        : '<div class="empty">暂无菜品明细</div>'}
    </div>`;
}

async function renderMerchantReviews(app, seq) {
  setTopbar('评价管理', { back: true });
  const merchantId = Session.get().userId;
  app.innerHTML = '<div id="reviewList" class="list">加载中…</div>';
  const [listRes, sumRes] = await Promise.all([
    api('/review/merchant', { query: { merchantId, limit: 50 } }),
    api('/review/shop', { query: { merchantId, limit: 1 } })
  ]);
  if (stale(seq)) return;
  const list = ok(listRes) ? (listRes.data || []) : [];
  const sum = ok(sumRes) ? sumRes.data : {};
  const el = $('#reviewList');
  el.innerHTML = `
    <div class="card">
      <div class="row-between"><b>⭐ ${Number(sum.avgRating || 0).toFixed(1)}</b><span class="muted small">共 ${sum.reviewCount || 0} 条评价</span></div>
    </div>
    ${list.length ? list.map(r => `
      <div class="card">
        <div class="row-between">
          <span class="stars small-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
          <span class="muted small">${fmtTime(r.createdAt)}</span>
        </div>
        <div class="muted small" style="margin-top:4px">${esc(r.userName || '匿名用户')} · 订单 #${r.orderId}</div>
        <div style="margin-top:6px">${esc(r.content || '未填写文字评价')}</div>
        ${r.reply ? `<div class="reply-box"><b>我的回复：</b>${esc(r.reply)}</div>` : `
          <div class="review-reply">
            <input placeholder="回复这位同学…" data-reply-input="${r.id}">
            <button class="btn primary small" data-reply="${r.id}">回复</button>
          </div>`}
      </div>`).join('') : '<div class="empty">还没有收到评价</div>'}`;
  $$('#reviewList [data-reply]').forEach(b => {
    b.onclick = async () => {
      const id = b.dataset.reply;
      const input = $(`[data-reply-input="${id}"]`);
      const text = input ? input.value.trim() : '';
      if (!text) return toast('请输入回复内容', 'error');
      const r = await api('/review/reply', { method: 'POST', query: { reviewId: id, merchantId, reply: text } });
      if (ok(r)) {
        toast('回复成功');
        route();
      } else {
        toast(msg(r) || '回复失败', 'error');
      }
    };
  });
}

async function renderMerchantReport(app, seq) {
  setTopbar('销售报表', { back: true });
  const merchantId = Session.get().userId;
  app.innerHTML = '<div class="card">加载中…</div>';
  const [dailyRes, dishRes] = await Promise.all([
    api('/mainMerchantPage/salesDaily', { query: { merchantId, days: 7 } }),
    api('/mainMerchantPage/salesDishes', { query: { merchantId, days: 7, limit: 10 } })
  ]);
  if (stale(seq)) return;
  const daily = ok(dailyRes) ? (dailyRes.data || []) : [];
  const dishes = ok(dishRes) ? (dishRes.data || []) : [];
  const totalAmount = daily.reduce((s, d) => s + Number(d.amount || 0), 0);
  const totalOrders = daily.reduce((s, d) => s + Number(d.orderCount || 0), 0);
  const maxAmount = Math.max(1, ...daily.map(d => Number(d.amount || 0)));
  app.innerHTML = `
    <div class="card">
      <div class="row-between"><b>近 7 天销售</b><span class="muted small">只统计已完成订单</span></div>
      <div class="grid2" style="margin-top:10px">
        <div><div class="muted small">销售额</div><b class="price" style="font-size:22px">${fmtMoney(totalAmount)}</b></div>
        <div><div class="muted small">订单数</div><b style="font-size:22px">${totalOrders} 单</b></div>
      </div>
      ${daily.length ? `<div class="bar-chart">${daily.map(d => {
        const h = Math.max(6, Math.round(Number(d.amount || 0) / maxAmount * 120));
        return `<div class="bar-col" title="${d.date} ${fmtMoney(d.amount)}">
          <div class="bar-value">${d.orderCount}单</div>
          <div class="bar-fill" style="height:${h}px"></div>
          <div class="bar-label">${d.date}</div>
        </div>`;
      }).join('')}</div>` : '<div class="empty" style="padding:16px 0">近 7 天还没有已完成订单</div>'}
    </div>
    <div class="card">
      <div class="section-title">热销菜品 TOP10</div>
      ${dishes.length ? dishes.map((d, i) => `
        <div class="line">
          <span><span class="rank-no">${i + 1}</span>${esc(d.dishName)}</span>
          <span class="muted small"><b class="price">${d.qty}</b> 份 · ${fmtMoney(d.amount)}</span>
        </div>`).join('') : '<div class="empty">暂无销量数据</div>'}
    </div>`;
}

async function renderMerchantShop(app, seq) {
  setTopbar('店铺信息', { back: true });
  const merchantId = Session.get().userId;
  app.innerHTML = '<div class="card">加载中…</div>';
  const res = await api('/mainMerchantPage/merchantExpandInfo', { query: { merchantId } });
  if (stale(seq)) return;
  const info = ok(res) ? res.data : null;
  let file = null;
  app.innerHTML = `
    <div class="card">
      ${info ? `
        <div class="section-title">当前店铺信息</div>
        ${info.backgroundImage
          ? `<img class="preview-img wide" src="${esc(info.backgroundImage)}" alt="当前店铺背景">`
          : `<div class="shop-hero"><span>${esc((info.merchantName || '店')[0])}</span></div>`}
        <div class="muted small" style="margin:10px 0 0">店铺名：${esc(info.merchantName || '-')} · ${CATEGORIES[info.merchantRole] || '综合'}</div>
        <div class="muted small">地址：${esc(info.position || '-')}</div>
        <div class="muted small">电话：${esc(info.phoneNumber || '-')}</div>
        <hr class="hr">
      ` : '<div class="muted small" style="margin-bottom:10px">尚未完善店铺信息，请在下方填写</div>'}
      <div class="section-title">修改店铺信息</div>
      <label>店铺名称<input id="shName" value="${esc(info ? (info.merchantName || '') : '')}"></label>
      <label>店铺品类<select id="shRole">${Object.entries(CATEGORIES).map(([v, t]) => `<option value="${v}" ${info && String(info.merchantRole) === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>店铺地址<input id="shPosition" value="${esc(info ? (info.position || '') : '')}"></label>
      <label>联系电话<input id="shPhone" value="${esc(info ? (info.phoneNumber || '') : '')}"></label>
      <div class="upload-row">
        <button class="btn ghost" id="shBgBtn">更换背景图</button>
        <span id="shBgName" class="muted"></span>
        <input type="file" id="shBgFile" accept="image/*" hidden>
      </div>
      <div class="preview-box ${info && info.backgroundImage ? '' : 'hidden'}" id="shBgPreview">
        <img class="preview-img wide" id="shBgImg" ${info && info.backgroundImage ? `src="${esc(info.backgroundImage)}"` : ''} alt="背景图预览">
      </div>
      <button class="btn primary block" id="shSave">保存修改</button>
    </div>`;

  $('#shBgBtn').onclick = () => $('#shBgFile').click();
  $('#shBgFile').onchange = e => {
    file = e.target.files[0];
    $('#shBgName').textContent = file ? file.name : '';
    if (file) {
      $('#shBgPreview').classList.remove('hidden');
      previewFile(file, $('#shBgImg'));
    }
  };
  $('#shSave').onclick = async () => {
    const body = { merchantId };
    const n = $('#shName').value.trim(); if (n) body.merchantName = n;
    const role = $('#shRole').value; if (role) body.merchantRole = Number(role);
    const p = $('#shPosition').value.trim(); if (p) body.position = p;
    const phone = $('#shPhone').value.trim(); if (phone) body.phoneNumber = phone;
    if (file) {
      const r = await api('/upload', { method: 'POST', formData: fileForm(file) });
      if (ok(r)) body.backgroundImage = r.data;
      else return toast(msg(r) || '图片上传失败', 'error');
    }
    if (Object.keys(body).length === 1) return toast('没有需要修改的内容', 'error');
    const r = await api('/mainMerchantPage/changeMerchantExpand', { method: 'POST', body });
    if (ok(r)) {
      toast('保存成功');
      route();
    } else {
      toast(msg(r) || '保存失败', 'error');
    }
  };
}

/* ============ 骑手端 ============ */
async function renderRiderHome(app, seq) {
  setTopbar('骑手中心');
  const riderId = Session.get().userId;
  app.innerHTML = '<div class="card">加载中…</div>';
  const [statRes, activeRes] = await Promise.all([
    api('/rider/stat', { query: { riderId } }),
    api('/rider/orders', { query: { riderId } })
  ]);
  if (stale(seq)) return;
  const stat = ok(statRes) ? statRes.data : {};
  const active = ok(activeRes) ? activeRes.data : [];
  const routeText = active.length
    ? active.map((o, i) => `${i + 1}. ${o.buildingNo ? o.buildingNo + '号楼' : '楼号未知'}`).join(' → ')
    : '暂无在途订单';
  app.innerHTML = `
    <div class="card wallet-card">
      <div class="muted">今日收入</div>
      <div class="balance">${fmtMoney(stat.todayIncome || 0)}</div>
      <div class="muted small">今日完成 ${stat.todayCount || 0} 单 · 钱包余额 ${fmtMoney(stat.wallet || 0)}</div>
    </div>
    <div class="card">
      <div class="row-between"><b>在途配送</b><span class="tag">${active.length}/${MAX_ACTIVE_ORDERS}</span></div>
      <div class="muted small" style="margin-top:8px">按楼号从小到大：${esc(routeText)}</div>
      <div class="muted small" style="margin-top:6px">每完成一单可获得 ${fmtMoney(RIDER_REWARD)} 酬劳</div>
    </div>
    <div class="grid2">
      <a class="card nav-card" href="#/rider-hall">📢<b>订单大厅</b><span class="muted small">自主抢单</span></a>
      <a class="card nav-card" href="#/rider-deliveries">🛵<b>我的配送</b><span class="muted small">路线与送达</span></a>
    </div>`;
}

async function renderRiderHall(app, seq) {
  setTopbar('订单大厅', { back: true });
  const riderId = Session.get().userId;
  app.innerHTML = '<div id="hallList" class="list">加载中…</div>';
  const [hallRes, statRes] = await Promise.all([
    api('/rider/hall'),
    api('/rider/stat', { query: { riderId } })
  ]);
  if (stale(seq)) return;
  const hall = ok(hallRes) ? hallRes.data : [];
  const stat = ok(statRes) ? statRes.data : {};
  const activeCount = Number(stat.activeCount || 0);
  const full = activeCount >= MAX_ACTIVE_ORDERS;
  const el = $('#hallList');
  if (!hall.length) {
    el.innerHTML = '<div class="empty">大厅暂时没有待接订单，等买家下单支付后会出现在这里</div>';
    return;
  }
  el.innerHTML = `
    <div class="muted small pad">当前在途 ${activeCount}/${MAX_ACTIVE_ORDERS} 单${full ? '，接满后请先送达再继续接单' : ''}</div>
    ${hall.map(o => `
      <div class="card order-card">
        <div class="row-between"><span class="muted">订单 #${o.orderId}</span><span class="tag">${o.buildingNo ? o.buildingNo + '号楼' : '楼号未知'}</span></div>
        <div class="addr-line"><span class="muted small">送至</span> ${esc(o.address || '')}</div>
        <div class="row-between" style="margin-top:6px"><b class="price">${fmtMoney(o.sumPrice)}</b><span class="muted small">配送费 ${fmtMoney(o.deliveryFee)}</span></div>
        <div class="muted small" style="margin-top:4px">${fmtTime(o.createdAt)} · 送达后可得 ${fmtMoney(RIDER_REWARD)}</div>
        <div class="order-actions">
          <button class="btn primary" data-take="${o.orderId}" ${full ? 'disabled' : ''}>${full ? '已接满 6 单' : '抢单'}</button>
        </div>
      </div>`).join('')}`;
  $$('#hallList [data-take]').forEach(b => {
    b.onclick = async () => {
      b.disabled = true;
      try {
        const r = await api('/rider/take', { method: 'POST', query: { orderId: b.dataset.take, riderId } });
        if (ok(r)) {
          toast(r.data || '接单成功');
          location.hash = '#/rider-deliveries';
        } else {
          toast(msg(r) || '接单失败', 'error');
          b.disabled = false;
          route();
        }
      } catch (e) {
        toast(e.message, 'error');
        b.disabled = false;
      }
    };
  });
}

async function renderRiderDeliveries(app, seq) {
  setTopbar('我的配送', { back: true });
  const riderId = Session.get().userId;
  app.innerHTML = '<div id="deliveryList" class="list">加载中…</div>';
  const res = await api('/rider/orders', { query: { riderId } });
  if (stale(seq)) return;
  const list = ok(res) ? res.data : [];
  const el = $('#deliveryList');
  if (!list.length) {
    el.innerHTML = '<div class="empty">还没有接单，去订单大厅看看吧</div>';
    return;
  }
  el.innerHTML = `
    <div class="muted small pad">系统按楼号从小到大排好顺序，共 ${list.length} 单（上限 ${MAX_ACTIVE_ORDERS} 单）</div>
    ${list.map((o, i) => `
      <div class="card order-card">
        <div class="row-between">
          <span><span class="route-no">${i + 1}</span><b>${o.buildingNo ? o.buildingNo + '号楼' : '楼号未知'}</b></span>
          <span class="status st-${o.riderStatus === 2 ? 3 : 2}">${RIDER_STATUS[o.riderStatus] || ''}</span>
        </div>
        <div class="addr-line"><span class="muted small">送至</span> ${esc(o.address || '')}</div>
        <div class="row-between muted small" style="margin-top:6px">
          <span>订单 #${o.orderId}</span>
          <span>${o.dispatchType === 1 ? '管理员派单' : '自主抢单'} · ${fmtMoney(o.sumPrice)}</span>
        </div>
        ${o.remark ? `<div class="muted small" style="margin-top:4px">备注：${esc(o.remark)}</div>` : ''}
        <div class="order-actions">
          ${o.riderStatus === 1 ? `<button class="btn primary" data-start="${o.orderId}">开始配送</button>` : ''}
          ${o.riderStatus === 2 ? `<button class="btn primary" data-done="${o.orderId}">确认送达（+${fmtMoney(RIDER_REWARD)}）</button>` : ''}
        </div>
      </div>`).join('')}`;
  $$('#deliveryList [data-start]').forEach(b => {
    b.onclick = async () => {
      const r = await api('/rider/start', { method: 'POST', query: { orderId: b.dataset.start, riderId } });
      if (ok(r)) { toast(r.data || '已开始配送'); route(); }
      else toast(msg(r) || '操作失败', 'error');
    };
  });
  $$('#deliveryList [data-done]').forEach(b => {
    b.onclick = async () => {
      if (!await askConfirm('确认已经送到买家手里？本单完成后你会获得 ' + fmtMoney(RIDER_REWARD) + ' 酬劳。', '确认送达')) return;
      const r = await api('/rider/complete', { method: 'POST', query: { orderId: b.dataset.done, riderId } });
      if (ok(r)) { toast(r.data || '已送达'); route(); }
      else toast(msg(r) || '操作失败', 'error');
    };
  });
}

async function renderRiderMe(app, seq) {
  setTopbar('我的', { back: true });
  const riderId = Session.get().userId;
  app.innerHTML = '<div class="card">加载中…</div>';
  const [statRes, historyRes] = await Promise.all([
    api('/rider/stat', { query: { riderId } }),
    api('/rider/history', { query: { riderId, limit: 20 } })
  ]);
  if (stale(seq)) return;
  const stat = ok(statRes) ? statRes.data : {};
  const history = ok(historyRes) ? historyRes.data : [];
  app.innerHTML = `
    <div class="card">
      <div class="row-between"><b>${esc(Session.get().username || '骑手')}</b><span class="tag">骑手</span></div>
      <div class="grid2" style="margin-top:10px">
        <div><div class="muted small">钱包余额</div><b class="price">${fmtMoney(stat.wallet || 0)}</b></div>
        <div><div class="muted small">今日收入</div><b class="price">${fmtMoney(stat.todayIncome || 0)}</b></div>
      </div>
      <div class="muted small" style="margin-top:8px">在途 ${stat.activeCount || 0} 单 · 今日完成 ${stat.todayCount || 0} 单 · 每单酬劳 ${fmtMoney(RIDER_REWARD)}</div>
    </div>
    <div class="card">
      <div class="section-title">最近完成</div>
      ${history.length ? history.map(o => `
        <div class="line">
          <span>#${o.orderId} · ${o.buildingNo ? o.buildingNo + '号楼' : '楼号未知'}</span>
          <span class="price">+${fmtMoney(RIDER_REWARD)}</span>
        </div>`).join('') : '<div class="empty">还没有完成过订单</div>'}
    </div>`;
}

/* ============ 管理员模式（食堂负责人） ============ */
const DISPATCH_STATUS = {
  0: { text: '发送失败', cls: 'rec-fail' },
  1: { text: '已发送', cls: 'rec-sent' },
  2: { text: '骑手已接收', cls: 'rec-accept' },
  3: { text: '已完成', cls: 'rec-done' }
};
let recordsTimer = null;

function stopRecordsRefresh() {
  if (recordsTimer) {
    clearInterval(recordsTimer);
    recordsTimer = null;
  }
}

function renderAdminNav(isLogin) {
  const nav = $('#navbar');
  const btn = $('#logoutBtn');
  const avatar = $('#userAvatar');
  if (avatar) avatar.classList.add('hidden');
  if (isLogin || !nav) {
    if (nav) { nav.classList.add('hidden'); nav.innerHTML = ''; }
    if (btn) btn.classList.add('hidden');
    return;
  }
  nav.classList.remove('hidden');
  nav.innerHTML = [['#/admin', '发单'], ['#/admin-records', '发送记录']]
    .map(([h, t]) => `<a class="nav-item" href="${h}">${t}</a>`).join('');
  const current = location.hash.split('?')[0];
  $$('.nav-item', nav).forEach(a => a.classList.toggle('active', a.getAttribute('href') === current));
  if (btn) {
    btn.classList.remove('hidden');
    btn.textContent = '退出';
    btn.onclick = adminLogout;
  }
}

function setAdminTopbar(title) {
  $('#topbarTitle').textContent = title;
  $('#backBtn').classList.add('hidden');
  renderAdminNav(false);
}

async function adminLogout() {
  try { await adminApi('/admin/logout', { method: 'POST' }); } catch (e) { /* 会话已过期也不影响退出 */ }
  AdminSession.clear();
  location.hash = '#/admin-login';
}

function renderAdminLogin(app) {
  setTopbar('食堂管理登录');
  $('#logoutBtn').classList.add('hidden');
  $('#userAvatar').classList.add('hidden');
  app.innerHTML = `
    <div class="auth-wrap">
      <div class="brand">🍽 食堂管理</div>
      <div class="card">
        <div class="muted small" style="margin-bottom:12px">负责人专用入口，使用预设管理凭据登录，与买家 / 商家 / 骑手账号完全独立</div>
        <label>管理账号<input id="adminUser" placeholder="请输入管理账号" autocomplete="off"></label>
        <label>管理密码<input id="adminPass" type="password" placeholder="请输入管理密码"></label>
        <button class="btn primary block" id="adminLoginBtn">进入管理模式</button>
        <div class="muted center small" style="margin-top:12px"><a href="#/login">返回普通登录</a></div>
      </div>
    </div>`;
  const submit = async () => {
    const username = $('#adminUser').value.trim();
    const password = $('#adminPass').value;
    if (!username || !password) return toast('请输入管理账号和密码', 'error');
    try {
      const r = await api('/admin/login', { method: 'POST', needAuth: false, body: { username, password } });
      if (ok(r) && r.data) {
        AdminSession.set({ token: r.data.adminToken, username: r.data.username, expireAt: r.data.expireAt });
        toast('登录成功');
        location.hash = '#/admin';
      } else {
        toast(msg(r) || '登录失败', 'error');
      }
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  $('#adminLoginBtn').onclick = submit;
  $('#adminPass').onkeydown = e => { if (e.key === 'Enter') submit(); };
}

/* 发单记录卡片（发单页和记录页共用） */
function dispatchRecordHtml(r) {
  const st = DISPATCH_STATUS[r.status] || { text: '未知', cls: '' };
  return `
    <div class="rec-item">
      <div class="row-between">
        <span class="rec-status ${st.cls}">${st.text}</span>
        <span class="muted small">${fmtTime(r.createdAt)}</span>
      </div>
      <div class="row-between" style="margin-top:4px">
        <b>订单 #${r.orderId}</b>
        <span class="muted small">骑手：${esc(r.riderName || '-')}</span>
      </div>
      ${r.orderContent ? `<div class="muted small" style="margin-top:2px">内容：${esc(r.orderContent)}</div>` : ''}
      ${r.address ? `<div class="muted small">地址：${esc(r.address)}</div>` : ''}
      ${r.status === 0 && r.reason ? `<div class="muted small" style="color:var(--red)">原因：${esc(r.reason)}</div>` : ''}
      ${r.acceptedAt ? `<div class="muted small">接收：${fmtTime(r.acceptedAt)}${r.deliveredAt ? ' · 送达：' + fmtTime(r.deliveredAt) : ''}</div>` : ''}
    </div>`;
}

async function renderAdminDispatch(app, seq) {
  setAdminTopbar('食堂发单');
  app.innerHTML = '<div class="card">加载中…</div>';
  const [ovRes, recRes] = await Promise.all([
    adminApi('/admin/overview'),
    adminApi('/admin/records', { query: { limit: 5 } })
  ]);
  if (stale(seq)) return;
  const data = ok(ovRes) ? ovRes.data : {};
  const pending = data.pendingOrders || [];
  const riders = data.riders || [];
  const records = ok(recRes) ? (recRes.data || []) : [];
  const available = riders.filter(r => Number(r.activeCount) < MAX_ACTIVE_ORDERS);

  app.innerHTML = `
    <div class="card">
      <div class="section-title">待派单（${pending.length}）</div>
      ${riders.length ? '' : '<div class="muted small" style="margin-bottom:8px">还没有骑手账号，请先让骑手在注册页注册「骑手」账号</div>'}
      ${pending.length ? pending.map(o => `
        <div class="pending-row">
          <div class="row-between">
            <b>#${o.orderId} · ${o.buildingNo ? o.buildingNo + '号楼' : '楼号未知'}</b>
            <span class="price">${fmtMoney(Number(o.sumPrice) + Number(o.deliveryFee || 0))}</span>
          </div>
          <div class="addr-line"><span class="muted small">送至</span> ${esc(o.address || '')}</div>
          <div class="muted small" style="margin-top:4px">下单时间 ${fmtTime(o.createdAt)}</div>
          <div class="row-between" style="margin-top:8px;gap:8px">
            <button class="btn ghost small" data-content="${o.orderId}">订单内容</button>
            <select class="rider-select" data-rider="${o.orderId}" ${available.length ? '' : 'disabled'}>
              ${available.length
                ? available.map(r => `<option value="${r.riderId}">${esc(r.name || r.username)}（${r.activeCount}/${MAX_ACTIVE_ORDERS} 单）</option>`).join('')
                : '<option value="">暂无可用骑手</option>'}
            </select>
            <button class="btn primary small" data-send="${o.orderId}" ${available.length ? '' : 'disabled'}>发单</button>
          </div>
        </div>`).join('') : '<div class="empty">没有待派单的订单，等买家下单支付后会出现</div>'}
    </div>
    <div class="card">
      <div class="row-between"><div class="section-title">最近发单</div><a class="muted small" href="#/admin-records">全部记录 ›</a></div>
      ${records.length ? records.map(dispatchRecordHtml).join('') : '<div class="empty">还没有发单记录</div>'}
    </div>`;

  $$('#app [data-content]').forEach(b => {
    b.onclick = async () => {
      const orderId = b.dataset.content;
      const r = await adminApi('/admin/orderDishes', { query: { orderId } });
      const dishes = ok(r) ? (r.data || []) : [];
      openModal(`
        <div class="modal-head"><b>订单 #${esc(orderId)} 内容</b><button class="close-x" id="ocClose">×</button></div>
        <div class="modal-body">
          ${dishes.length ? dishes.map(d => `
            <div class="line"><span>${esc(d.dishName)} × ${d.dishNum}</span><span>${fmtMoney(d.dishSumPrice)}</span></div>`).join('')
            : '<div class="muted small">（无菜品明细）</div>'}
          <div class="modal-foot"><button class="btn primary" id="ocOk">知道了</button></div>
        </div>`);
      $('#ocClose').onclick = closeModal;
      $('#ocOk').onclick = closeModal;
    };
  });

  $$('#app [data-send]').forEach(b => {
    b.onclick = async () => {
      const orderId = Number(b.dataset.send);
      const order = pending.find(o => Number(o.orderId) === orderId);
      const select = $(`#app .rider-select[data-rider="${orderId}"]`);
      const riderId = select ? Number(select.value) : 0;
      const rider = riders.find(r => Number(r.riderId) === riderId);
      if (!order || !rider) return toast('请选择骑手', 'error');
      const dishRes = await adminApi('/admin/orderDishes', { query: { orderId } });
      const dishes = ok(dishRes) ? (dishRes.data || []) : [];
      const confirmed = await openDispatchConfirm(order, rider, dishes);
      if (!confirmed) return;
      try {
        const r = await adminApi('/admin/dispatch', { method: 'POST', query: { orderId, riderId } });
        if (ok(r)) {
          toast(r.data || '发单成功');
        } else {
          toast(msg(r) || '发单失败', 'error');
        }
        route();
      } catch (e) {
        toast(e.message, 'error');
      }
    };
  });
}

/* 发单确认弹窗：展示订单内容、送达地址、接单骑手 */
function openDispatchConfirm(order, rider, dishes) {
  return new Promise(resolve => {
    const rows = (dishes || []).map(d => `
      <div class="line"><span>${esc(d.dishName)} × ${d.dishNum}</span><span>${fmtMoney(d.dishSumPrice)}</span></div>`).join('');
    openModal(`
      <div class="modal-head"><b>确认发单</b><button class="close-x" id="dcClose">×</button></div>
      <div class="modal-body">
        <div class="muted small">订单 #${esc(order.orderId)}</div>
        <div class="addr-box"><div class="muted small">送至</div><div class="addr-text">${esc(order.address || '-')}</div></div>
        <div class="line"><span>订单金额</span><span class="price">${fmtMoney(Number(order.sumPrice) + Number(order.deliveryFee || 0))}</span></div>
        <div class="section-title" style="margin-top:10px">订单内容</div>
        ${rows || '<div class="muted small">（无菜品明细）</div>'}
        <div class="muted small" style="margin-top:10px">接收骑手：<b>${esc(rider.name || rider.username)}</b>（当前 ${rider.activeCount}/${MAX_ACTIVE_ORDERS} 单）</div>
        <div class="modal-foot">
          <button class="btn ghost" id="dcNo">再想想</button>
          <button class="btn primary" id="dcYes">确认发单</button>
        </div>
      </div>`);
    const done = v => { closeModal(); resolve(v); };
    $('#dcClose').onclick = () => done(false);
    $('#dcNo').onclick = () => done(false);
    $('#dcYes').onclick = () => done(true);
  });
}

async function renderAdminRecords(app, seq) {
  setAdminTopbar('发送记录');
  app.innerHTML = `
    <div class="card">
      <div class="row-between">
        <div class="section-title">最近 50 条</div>
        <button class="btn ghost small" id="recRefresh">刷新</button>
      </div>
      <div class="muted small" style="margin-bottom:8px">状态说明：已发送 → 骑手开始配送后变为「骑手已接收」→ 送达后「已完成」；发单失败也会留记录</div>
      <div id="recordList" class="list">加载中…</div>
    </div>`;
  const load = async () => {
    try {
      const r = await adminApi('/admin/records', { query: { limit: 50 } });
      const el = $('#recordList');
      if (!el) return;
      const list = ok(r) ? (r.data || []) : [];
      el.innerHTML = list.length ? list.map(dispatchRecordHtml).join('') : '<div class="empty">还没有发送记录</div>';
    } catch (e) {
      /* 会话过期时 api 会跳登录页 */
    }
  };
  await load();
  $('#recRefresh').onclick = load;
  stopRecordsRefresh();
  recordsTimer = setInterval(() => {
    if (location.hash.indexOf('#/admin-records') !== 0) { stopRecordsRefresh(); return; }
    load();
  }, 15000);
}

/* ============ 启动 ============ */
window.addEventListener('hashchange', route);
document.addEventListener('DOMContentLoaded', () => {
  $('#logoutBtn').onclick = async () => {
    if (await askConfirm('确认退出登录？', '退出登录', '再想想')) {
      Session.clear();
      clearCart();
      location.hash = '#/login';
    }
  };
  $('#userAvatar').onclick = () => {
    const s = Session.get();
    if (!s.token) return;
    const role = Number(s.roleId);
    location.hash = role === ROLE.MERCHANT ? '#/wallet' : role === ROLE.RIDER ? '#/rider-me' : '#/profile';
  };
  route();
});
