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
          '<a class="login-btn" href="' + esc(this.loginUrl()) + '">' + esc(t('login.btn')) + '</a>';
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

/* 统一登录入口：GitHub / 邮箱验证码 / 邮箱+密码（沿用小蓝页账号体系） */
(function () {
  var maskId = 'xlAllLoginMask';
  function ssoUrl() {
    return '/api/sso/start?next=' + encodeURIComponent(location.pathname + location.search);
  }
  function openMask() {
    if (document.getElementById(maskId)) return;
    var mask = document.createElement('div');
    mask.id = maskId;
    mask.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center';
    mask.innerHTML =
      '<div style="background:var(--card,#fff);color:var(--text,#222);padding:24px;border-radius:14px;width:min(380px,92vw);max-height:92vh;overflow:auto;box-shadow:0 12px 40px rgba(0,0,0,.25)">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">' +
      '<h3 style="margin:0;font-size:1.1rem">登录 / 注册</h3>' +
      '<button type="button" data-x-close style="border:0;background:transparent;font-size:1.3rem;cursor:pointer;color:inherit">×</button></div>' +
      '<div style="display:flex;gap:6px;margin-bottom:14px">' +
      '<button type="button" data-x-tab="code" style="flex:1;padding:8px;border:0;border-radius:8px;cursor:pointer;background:var(--accent,#4f6ef7);color:#fff">邮箱验证码</button>' +
      '<button type="button" data-x-tab="pwd" style="flex:1;padding:8px;border:0;border-radius:8px;cursor:pointer;background:var(--panel,#eef2f7);color:inherit">密码登录</button>' +
      '<button type="button" data-x-tab="gh" style="flex:1;padding:8px;border:0;border-radius:8px;cursor:pointer;background:var(--panel,#eef2f7);color:inherit">GitHub</button></div>' +
      '<div style="display:flex;gap:6px;margin:0 0 14px">' +
      '<button type="button" id="xlQrEntry" style="flex:1;padding:9px;border:1px solid var(--card-border,#ddd);border-radius:8px;cursor:pointer;background:var(--panel,#eef2f7);color:inherit;font-weight:700">扫码登录</button>' +
      '<button type="button" id="xlXlEntry" style="flex:1;padding:9px;border:1px solid var(--card-border,#ddd);border-radius:8px;cursor:pointer;background:var(--panel,#eef2f7);color:inherit;font-weight:700">通过小蓝页登录</button>' +
      '</div>' +

      '<div data-x-pane="code">' +
      '<label style="display:block;margin:8px 0 4px">邮箱</label>' +
      '<input id="xlEmail" type="email" placeholder="you@example.com" style="width:100%;box-sizing:border-box;padding:9px;border:1px solid #bbb;border-radius:8px" autocomplete="email">' +
      '<button type="button" id="xlSend" style="margin-top:8px;width:100%;padding:9px;border:0;border-radius:8px;background:var(--panel,#eef2f7);color:inherit;cursor:pointer">发送验证码</button>' +
      '<label style="display:block;margin:12px 0 4px">验证码</label>' +
      '<input id="xlCode" placeholder="6 位验证码" maxlength="6" style="width:100%;box-sizing:border-box;padding:9px;border:1px solid #bbb;border-radius:8px" autocomplete="one-time-code">' +
      '<button type="button" id="xlCodeGo" style="margin-top:12px;width:100%;padding:10px;border:0;border-radius:8px;background:var(--accent,#4f6ef7);color:#fff;cursor:pointer">登录 / 注册</button></div>' +
      '<div data-x-pane="pwd" hidden>' +
      '<label style="display:block;margin:8px 0 4px">账号 / 邮箱</label>' +
      '<input id="xlAccount" style="width:100%;box-sizing:border-box;padding:9px;border:1px solid #bbb;border-radius:8px" autocomplete="username">' +
      '<label style="display:block;margin:12px 0 4px">密码</label>' +
      '<input id="xlPass" type="password" style="width:100%;box-sizing:border-box;padding:9px;border:1px solid #bbb;border-radius:8px" autocomplete="current-password">' +
      '<button type="button" id="xlPwdGo" style="margin-top:12px;width:100%;padding:10px;border:0;border-radius:8px;background:var(--accent,#4f6ef7);color:#fff;cursor:pointer">登录</button></div>' +
      '<div data-x-pane="gh" hidden>' +
      '<p style="font-size:.9rem;line-height:1.6;color:var(--muted,#666)">使用 GitHub 账号授权登录，与小蓝页共用账号体系。</p>' +
      '<button type="button" id="xlGhGo" style="width:100%;padding:10px;border:0;border-radius:8px;background:#24292f;color:#fff;cursor:pointer">使用 GitHub 登录</button></div>' +
      '<div data-x-pane="qr" hidden style="text-align:center;padding:6px 0">' +
      '<img id="xlQrImg" alt="登录二维码" style="width:196px;height:196px;background:#fff;padding:8px;border-radius:12px;box-shadow:0 2px 10px rgba(0,0,0,.12)" />' +
      '<div id="xlQrTip" style="font-size:.82rem;color:var(--muted,#666);margin-top:10px;line-height:1.6">请用手机小蓝页扫码并在手机上确认登录</div>' +
      '</div>' +
      '<div id="xlMsg" style="min-height:20px;margin-top:10px;font-size:.85rem;color:#c33"></div></div>';
    document.body.appendChild(mask);
    // 锁定弹窗高度并垂直居中内容：以邮箱验证码页签为准，留白均匀
    try {
      var st = document.createElement('style');
      st.textContent = '[data-x-pane]:not([hidden]){display:flex!important;flex-direction:column;justify-content:center;}';
      document.head.appendChild(st);
      var codePane = mask.querySelector('[data-x-pane="code"]');
      var lockH = codePane.offsetHeight;
      Array.prototype.forEach.call(mask.querySelectorAll('[data-x-pane]'), function (p) { p.style.minHeight = lockH + 'px'; });
    } catch (e) {}
    function msg(t, ok) { var m = mask.querySelector('#xlMsg'); m.style.color = ok ? '#1d9e75' : '#c33'; m.textContent = t; }
    mask.querySelector('[data-x-close]').onclick = function () { mask.remove(); };
    mask.addEventListener('click', function (e) { if (e.target === mask) mask.remove(); });
    var tabs = mask.querySelectorAll('[data-x-tab]');
    Array.prototype.forEach.call(tabs, function (b) {
      b.onclick = function () {
        Array.prototype.forEach.call(tabs, function (x) {
          x.style.background = x === b ? 'var(--accent,#4f6ef7)' : 'var(--panel,#eef2f7)';
          x.style.color = x === b ? '#fff' : 'inherit';
        });
        Array.prototype.forEach.call(mask.querySelectorAll('[data-x-pane]'), function (p) {
          p.hidden = p.getAttribute('data-x-pane') !== b.getAttribute('data-x-tab');
        });
        msg('', false);
      };
    });
    mask.querySelector('#xlGhGo').onclick = function () { location.href = ssoUrl(); };
    // 扫码登录 / 通过小蓝页登录
    var qrTimer = 0, qrBox = mask.querySelector('[data-x-pane="qr"]');
    function qrStop() { if (qrTimer) { clearInterval(qrTimer); qrTimer = 0; } }
    mask.querySelector('#xlXlEntry').onclick = function () {
      location.href = 'https://mc-creator-jerry-webpage.pages.dev/sso.html?next=' + encodeURIComponent(location.pathname + location.search);
    };
    mask.querySelector('#xlQrEntry').onclick = function () {
      qrStop();
      Array.prototype.forEach.call(mask.querySelectorAll('[data-x-tab]'), function (b) {
        b.style.background = 'var(--panel,#eef2f7)'; b.style.color = 'inherit';
      });
      Array.prototype.forEach.call(mask.querySelectorAll('[data-x-pane]'), function (p) { p.hidden = true; });
      qrBox.hidden = false;
      msg('正在生成二维码…', true);
      fetch('/api/qr/create', { method: 'POST', credentials: 'include' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (!d.ok || !d.url) { msg('二维码生成失败，请重试'); return; }
          try {
            var qr = qrcode(0, 'M'); qr.addData(d.url); qr.make();
            mask.querySelector('#xlQrImg').src = qr.createDataURL(6, 4);
          } catch (e) { msg('二维码渲染失败，请刷新重试'); return; }
          mask.querySelector('#xlQrTip').innerHTML = '请用手机扫描二维码，在手机上确认登录<br/>（5 分钟内有效）';
          msg('', true);
          var tries = 0;
          qrTimer = setInterval(function () {
            if (qrBox.hidden) { qrStop(); return; }
            if (++tries > 100) { qrStop(); mask.querySelector('#xlQrTip').textContent = '二维码已过期，请重新打开'; return; }
            fetch('/api/qr/status?sid=' + encodeURIComponent(d.sid) + '&poll=' + encodeURIComponent(d.poll), { credentials: 'include' })
              .then(function (r) { return r.json(); })
              .then(function (s) {
                if (s.status === 'ok') { qrStop(); msg('登录成功', true); setTimeout(function () { location.reload(); }, 600); }
                else if (s.status === 'expired' || s.status === 'invalid') { qrStop(); mask.querySelector('#xlQrTip').textContent = '二维码已失效，请重新打开'; }
              }).catch(function () {});
          }, 1800);
        })
        .catch(function () { msg('网络错误，请重试'); });
    };
    var oldClose = mask.querySelector('[data-x-close]').onclick;
    mask.querySelector('[data-x-close]').onclick = function () { qrStop(); if (oldClose) oldClose(); };
    mask.querySelector('#xlSend').onclick = function () {
      var email = mask.querySelector('#xlEmail').value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg('请输入有效的邮箱地址'); return; }
      var btn = this; btn.disabled = true; msg('发送中…', true);
      fetch('/api/email/send', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: email, intent: 'login' }) })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          btn.disabled = false;
          if (res.ok && res.d && res.d.ok) msg('验证码已发送到 ' + email + '（10 分钟内有效）', true);
          else if (res.d && res.d.error === 'too_frequent') msg('发送过于频繁，请稍后再试');
          else msg((res.d && res.d.error) || '发送失败，请重试');
        }).catch(function () { btn.disabled = false; msg('网络错误，请重试'); });
    };
    mask.querySelector('#xlCodeGo').onclick = function () {
      var email = mask.querySelector('#xlEmail').value.trim();
      var code = mask.querySelector('#xlCode').value.trim();
      if (!email || !/^\d{6}$/.test(code)) { msg('请填邮箱和 6 位验证码'); return; }
      var btn = this; btn.disabled = true; msg('验证中…', true);
      fetch('/api/email/verify', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: email, code: code }) })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          btn.disabled = false;
          if (res.ok && res.d && res.d.ok) location.reload();
          else msg((res.d && res.d.error) || '验证失败，请检查验证码');
        }).catch(function () { btn.disabled = false; msg('网络错误，请重试'); });
    };
    mask.querySelector('#xlPwdGo').onclick = function () {
      var login = mask.querySelector('#xlAccount').value.trim();
      var pass = mask.querySelector('#xlPass').value;
      if (!login || !pass) { msg('请输入账号和密码'); return; }
      var btn = this; btn.disabled = true; msg('登录中…', true);
      fetch('/api/login/password', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ login: login, password: pass }) })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          btn.disabled = false;
          if (res.ok && res.d && res.d.ok) location.reload();
          else msg((res.d && res.d.error) || '登录失败，请重试');
        }).catch(function () { btn.disabled = false; msg('网络错误，请重试'); });
    };
    try { mask.querySelector('#xlEmail').focus(); } catch (e) {}
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.classList && (t.classList.contains('pwd-login-btn') || t.classList.contains('bs-link') && /sso\/start/.test(t.getAttribute('href') || '') || t.classList.contains('login-btn') || t.hasAttribute && t.hasAttribute('data-tea-login'))) {
      e.preventDefault(); e.stopPropagation(); openMask();
    }
  }, true);
})();
