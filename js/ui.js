/* ==========================================================================
   JalurKita — Komponen UI Reusable (Ikon SVG, Banner Notifikasi, Modal, Toast)
   ========================================================================== */

window.JALURKITA_UI = (function () {
  const ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9.5 21v-6.5h5V21"/></svg>',
    route: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V8"/><path d="M12 8l-5-4"/><path d="M12 8l5-4"/><path d="M4 5l3-1 1 3"/><path d="M20 5l-3-1-1 3"/></svg>',
    reports: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5V3h6v1.5"/><path d="M9 10h6M9 14h6M9 18h4"/></svg>',
    profile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    bell: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/></svg>',
    gps: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="8" opacity="0.45"/></svg>',
    swap: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16"/><path d="M3 8l4-4 4 4"/><path d="M17 20V4"/><path d="M13 16l4 4 4-4"/></svg>',
    clock: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    crown: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M3 18h18l-1.5-10-4.5 4L12 5 9 12 4.5 8 3 18zm1 2h16v2H4v-2z"/></svg>',
    shield: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/></svg>',
    camera: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
    pin: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>',
    vibrate: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="7" y="4" width="10" height="16" rx="2"/><path d="M3 8v8M21 8v8"/></svg>',
    wifiOff: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M2 2l20 20"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M5 12.5a10 10 0 0 1 5.17-2.69"/><path d="M19 12.5a10 10 0 0 0-2.06-1.52"/><path d="M12 20h.01"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>'
  };

  function icon(name) {
    return ICONS[name] || '';
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Banner Notifikasi Real-time (di dalam aplikasi, tanpa layar Notifikasi)
  function showBanner(opts) {
    const container = document.getElementById('banner-container');
    if (!container) return;

    const type = opts.type || 'info';
    const symbolMap = {
      danger: '⚠️',
      warning: '🚧',
      success: '✅',
      info: '🔔'
    };

    const el = document.createElement('div');
    el.className = `rt-banner ${type}`;
    el.innerHTML = `
      <div class="rt-banner-icon">${opts.icon || symbolMap[type] || '🔔'}</div>
      <div class="rt-banner-body">
        <div class="rt-banner-title">${escapeHtml(opts.title || 'Info JalurKita')}</div>
        <div class="rt-banner-text">${escapeHtml(opts.body || '')}</div>
      </div>
      <button type="button" class="rt-banner-close" aria-label="Tutup banner">&times;</button>
    `;

    const closeBtn = el.querySelector('.rt-banner-close');
    const remove = () => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-12px)';
      el.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      setTimeout(() => el.remove(), 220);
    };
    closeBtn.addEventListener('click', remove);

    if (container.children.length >= 2) {
      container.firstElementChild.remove();
    }
    container.appendChild(el);

    const duration = opts.duration || 4600;
    setTimeout(() => {
      if (el.parentNode) remove();
    }, duration);
  }

  function showToast(message, duration) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const pill = document.createElement('div');
    pill.className = 'toast-pill';
    pill.textContent = message;
    root.appendChild(pill);
    setTimeout(() => {
      pill.style.opacity = '0';
      pill.style.transition = 'opacity 0.2s ease';
      setTimeout(() => pill.remove(), 220);
    }, duration || 2400);
  }

  function triggerVibrateFeedback(pattern, enabled, label) {
    const frame = document.getElementById('phone-frame');
    const vToast = document.getElementById('vibrate-toast');
    const vText = document.getElementById('vibrate-toast-text');
    if (!enabled) return;

    window.JALURKITA_HW.vibrate(pattern || [160, 80, 160], true);
    if (frame) {
      frame.classList.remove('vibrating');
      void frame.offsetWidth;
      frame.classList.add('vibrating');
      setTimeout(() => frame.classList.remove('vibrating'), 380);
    }
    if (vToast && vText) {
      vText.textContent = label || 'Getar peringatan aktif';
      vToast.classList.remove('hidden');
      clearTimeout(vToast._timer);
      vToast._timer = setTimeout(() => vToast.classList.add('hidden'), 1800);
    }
  }

  function openModal(html, opts) {
    const root = document.getElementById('modal-root');
    if (!root) return;
    const options = opts || {};
    root.className = options.center ? 'modal-root center' : 'modal-root';
    root.innerHTML = options.center
      ? `<div class="modal-dialog">${html}</div>`
      : `<div class="modal-sheet"><div class="sheet-handle"></div>${html}</div>`;
    root.classList.remove('hidden');

    root.onclick = (ev) => {
      if (ev.target === root && !options.persistent) {
        closeModal();
        if (options.onClose) options.onClose();
      }
    };
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    window.JALURKITA_MAP.destroyPickerMap();
    root.classList.add('hidden');
    root.innerHTML = '';
    root.onclick = null;
  }

  function hydrateNavIcons() {
    document.querySelectorAll('[data-icon]').forEach((el) => {
      const name = el.getAttribute('data-icon');
      if (name) el.innerHTML = icon(name);
    });
  }

  return {
    icon,
    escapeHtml,
    showBanner,
    showToast,
    triggerVibrateFeedback,
    openModal,
    closeModal,
    hydrateNavIcons
  };
})();
