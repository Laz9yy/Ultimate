/* 会话存储：登录后保存 token / userId / roleId */
const Session = {
  KEY: 'dlc_session',
  get() {
    try { return JSON.parse(localStorage.getItem(this.KEY)) || {}; }
    catch (e) { return {}; }
  },
  set(s) { localStorage.setItem(this.KEY, JSON.stringify(s)); },
  clear() { localStorage.removeItem(this.KEY); }
};

/* 管理员模式会话：单独存在 sessionStorage，和普通用户登录态完全隔离。
   关闭标签页即失效，也不会被买家/骑手端的登录逻辑读写。 */
const AdminSession = {
  KEY: 'dlc_admin_session',
  get() {
    try { return JSON.parse(sessionStorage.getItem(this.KEY)) || {}; }
    catch (e) { return {}; }
  },
  set(s) { sessionStorage.setItem(this.KEY, JSON.stringify(s)); },
  clear() { sessionStorage.removeItem(this.KEY); }
};

/* 统一请求封装：
   - 后端鉴权请求头名为 token，不是 Authorization
   - 管理员模式用独立的 adminToken 请求头
   - 统一响应结构为 { code, message, data }
   - 401 时按模式清理对应会话 */
async function api(path, opts = {}) {
  const { method = 'GET', query, body, formData, needAuth = true, admin = false } = opts;

  const url = new URL(path, location.origin);
  if (query) {
    Object.entries(query).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') {
        url.searchParams.set(k, v);
      }
    });
  }

  const headers = {};
  if (admin) {
    const adminToken = AdminSession.get().token;
    if (adminToken) headers['adminToken'] = adminToken;
  } else {
    const token = Session.get().token;
    if (token && needAuth) headers['token'] = token;
  }

  let payload;
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const res = await fetch(url.toString(), { method, headers, body: payload });

  if (res.status === 401) {
    if (admin) {
      AdminSession.clear();
      if (location.hash.indexOf('#/admin') === 0 && location.hash !== '#/admin-login') {
        location.hash = '#/admin-login';
      }
      throw new Error('管理会话已过期，请重新登录');
    }
    Session.clear();
    localStorage.removeItem('dlc_cart');
    location.hash = '#/login';
    throw new Error('登录已过期，请重新登录');
  }

  let data;
  try {
    data = await res.json();
  } catch (e) {
    throw new Error('服务响应异常');
  }
  return data;
}

/* 管理员模式请求：自动带 adminToken */
function adminApi(path, opts = {}) {
  return api(path, { ...opts, admin: true });
}

function ok(data) {
  return !!data && (data.code === '200' || data.code === 200);
}

function msg(data) {
  return data && data.message;
}

function fileForm(file) {
  const fd = new FormData();
  fd.append('file', file);
  return fd;
}
