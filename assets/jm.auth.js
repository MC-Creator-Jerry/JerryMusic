/* ============================================================
   音乐电台 / assets/jm.auth.js
   小蓝页 SSO 前端：登录按钮 / 头像菜单（挂 #hdrRight）+ SSO 提示
   暴露 window.JM
   ============================================================ */
(function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function t(k) {
    return (window.__t && window.__t(k)) || k;
  }

  function api(url, opts) {
    return fetch(url, opts || {}).then(function (r) { return r.json(); });
  }

  var JM = {
    _cached: undefined,

    async load(force) {
      if (!force && this._cached !== undefined) return this._cached;
      try {
        var d = await api('/api/me');
        this._cached = (d && d.ok && d.user) || null;
      } catch (e) {
        this._cached = null;
      }
      return this._cached;
    },

    initial(u) {
      var s = String((u && (u.name || u.login)) || '听').trim();
      return s ? s.slice(0, 1).toUpperCase() : '听';
    },

    loginUrl() {
      var next = location.pathname + location.search;
      return '/api/sso/start?next=' + encodeURIComponent(next);
    },

    async logout() {
      try { await api('/api/logout', { method: 'POST' }); } catch (e) {}
      this._cached = null;
      location.reload();
    },

    async mount(slotId) {
      var slot = document.getElementById(slotId || 'hdrRight');
      if (!slot) return;
      var u = await this.load(true);
      var wrap = document.createElement('div');
      wrap.className = 'user-wrap';

      if (!u) {
        wrap.innerHTML =
          '<a class="login-btn" href="' + esc(this.loginUrl()) + '">' + esc(t('login.btn')) + '</a>' + '<button type="button" class="pwd-login-btn" style="margin-left:8px;cursor:pointer;background:none;border:0;color:inherit;text-decoration:underline;font:inherit">密码登录</button>';
        slot.appendChild(wrap);
        return;
      }

      var av = u.avatar_url
        ? '<img src="' + esc(u.avatar_url) + '" alt="" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'fb\',textContent:\'' + esc(this.initial(u)) + '\'}))">'
        : '<span class="fb">' + esc(this.initial(u)) + '</span>';

      wrap.innerHTML =
        '<button class="avatar-btn" id="jmAvatarBtn" aria-haspopup="true" aria-expanded="false">' +
        av +
        '<span class="nm">' + esc(u.name || u.login || '听友') + '</span>' +
        '</button>' +
        '<div class="menu hide" id="jmUserMenu" role="menu">' +
        '<div class="hd"><div class="n">' + esc(u.name || u.login || '听友') +
        (u.isAdmin ? '<span class="badge">站长</span>' : '') +
        '</div><div class="l">' + esc(u.login ? '@' + u.login : '小蓝页账户') + '</div></div>' +
        '<div class="sep"></div>' +
        '<a role="menuitem" href="creator.html">创作者中心</a>' +
        '<div class="sep"></div>' +
        '<button role="menuitem" id="jmLogoutBtn">' + esc(t('login.logout')) + '</button>' +
        '</div>';

      slot.appendChild(wrap);

      var btn = wrap.querySelector('#jmAvatarBtn');
      var menu = wrap.querySelector('#jmUserMenu');
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var hidden = menu.classList.toggle('hide');
        btn.setAttribute('aria-expanded', hidden ? 'false' : 'true');
      });
      document.addEventListener('click', function () {
        menu.classList.add('hide');
        btn.setAttribute('aria-expanded', 'false');
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          menu.classList.add('hide');
          btn.setAttribute('aria-expanded', 'false');
        }
      });
      wrap.querySelector('#jmLogoutBtn').addEventListener('click', function (e) {
        e.stopPropagation();
        JM.logout();
      });
    },
  };

  window.JM = JM;

  // SSO 回调带回的错误码 → 顶部提示条
  function showSsoNotice() {
    var code = new URLSearchParams(location.search).get('sso');
    if (!code) return;
    var map = {
      bad_params: '登录参数不完整，请重试。',
      bad_state: '登录校验失败（可能是链接过期），请重试。',
      not_ready: '站点尚未就绪，请稍后重试。',
      not_configured: '站点未配置登录密钥，请联系站长。',
      token_failed: '身份校验未通过，请重新登录。',
      ok: '',
    };
    var msg = map[code] !== undefined ? map[code] : '登录未完成。';
    if (!msg) return;

    var bar = document.createElement('div');
    bar.className = 'notice err';
    bar.style.maxWidth = '1180px';
    bar.style.margin = '14px auto -6px';
    bar.style.width = 'calc(100% - 40px)';
    bar.textContent = msg;
    var main = document.querySelector('main');
    if (main && main.parentNode) main.parentNode.insertBefore(bar, main);
    else document.body.appendChild(bar);
    setTimeout(function () { bar.remove(); }, 6000);
  }

  document.addEventListener('DOMContentLoaded', function () {
    JM.mount('hdrRight');
    showSsoNotice();
  });
})();

/* 密码登录入口（沿用小蓝页账号密码） */
(function () {
  function openPwdMask() {
    if (document.getElementById('pwdLoginMask')) return;
    var mask = document.createElement('div');
    mask.id = 'pwdLoginMask';
    mask.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center';
    mask.innerHTML =
      '<div style="background:var(--card,#fff);color:var(--text,#222);padding:24px;border-radius:14px;width:min(360px,92vw);box-shadow:0 12px 40px rgba(0,0,0,.25)">' +
      '<h3 style="margin:0 0 12px;font-size:1.1rem">密码登录</h3>' +
      '<label style="display:block;margin:8px 0 4px">账号 / 邮箱</label>' +
      '<input id="pwdAccount" style="width:100%;box-sizing:border-box;padding:9px;border:1px solid #bbb;border-radius:8px" autocomplete="username">' +
      '<label style="display:block;margin:12px 0 4px">密码</label>' +
      '<input id="pwdPass" type="password" style="width:100%;box-sizing:border-box;padding:9px;border:1px solid #bbb;border-radius:8px" autocomplete="current-password">' +
      '<div id="pwdMsg" style="min-height:20px;margin-top:10px;font-size:.85rem;color:#c33"></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px">' +
      '<button id="pwdCancel" style="padding:8px 14px;cursor:pointer">取消</button>' +
      '<button id="pwdGo" style="padding:8px 14px;background:var(--accent,#4f6ef7);color:#fff;border:0;border-radius:8px;cursor:pointer">登录</button>' +
      '</div></div>';
    document.body.appendChild(mask);
    mask.addEventListener('click', function (e) { if (e.target === mask) mask.remove(); });
    document.getElementById('pwdCancel').onclick = function () { mask.remove(); };
    document.getElementById('pwdGo').onclick = function () {
      var login = document.getElementById('pwdAccount').value.trim();
      var pass = document.getElementById('pwdPass').value;
      var msg = document.getElementById('pwdMsg');
      if (!login || !pass) { msg.textContent = '请输入账号和密码'; return; }
      msg.textContent = '登录中…';
      fetch('/api/login/password', {
        method: 'POST', credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ login: login, password: pass })
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          if (res.ok && res.d && res.d.ok) { location.reload(); }
          else { msg.textContent = (res.d && res.d.error) || '登录失败，请重试'; }
        })
        .catch(function () { msg.textContent = '网络错误，请重试'; });
    };
  }
  document.addEventListener('click', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('pwd-login-btn')) {
      e.preventDefault();
      openPwdMask();
    }
  });
})();
