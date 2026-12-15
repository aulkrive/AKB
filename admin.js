/* ============================================================
   CV. AKB — admin.js
   Admin dashboard controller.

   - Login (DEMO ONLY — see security notice in storage.js & README)
   - Dashboard overview (counts + recent activity)
   - Services CRUD (create / read / update / delete)
   - Articles CRUD
   - Settings (WhatsApp number, contact info, hero text, etc.)
   - All data persisted in browser localStorage (shared with
     public site via the same keys)

   SECURITY: This is a demonstration login. localStorage is NOT
   a secure credential store and JavaScript clients cannot truly
   protect secrets. Do NOT use this as production authentication.
   ============================================================ */

(function (global) {
  'use strict';

  const STORAGE = global.AKBStorage;
  if (!STORAGE) {
    console.error('[CV.AKB admin] storage.js not loaded.');
    return;
  }

  /* ---------- utils ---------- */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'html') node.innerHTML = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k === 'value') node.value = attrs[k];
        else if (k === 'checked') node.checked = !!attrs[k];
        else if (k === 'disabled') node.disabled = !!attrs[k];
        else if (k.slice(0, 5) === 'data-' || k === 'href' || k === 'src' || k === 'alt' ||
                 k === 'type' || k === 'placeholder' || k === 'aria-label' || k === 'target' ||
                 k === 'rel' || k === 'min' || k === 'max' || k === 'step' || k === 'rows' ||
                 k === 'for' || k === 'id') node.setAttribute(k, attrs[k]);
        else node[k] = attrs[k];
      });
    }
    if (children) {
      if (!Array.isArray(children)) children = [children];
      children.forEach(function (c) {
        if (c == null) return;
        node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      });
    }
    return node;
  }

  function escapeHTML(str) {
    if (str == null) return '';
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function formatDate(iso) {
    if (!iso) return '-';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return iso;
      return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch (e) {
      return iso;
    }
  }

  function formatDateTime(iso) {
    if (!iso) return '-';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return iso;
      return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) +
        ' ' + d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return iso;
    }
  }

  /* ---------- toast ---------- */

  function toast(message, type) {
    let stack = $('.toast-stack');
    if (!stack) {
      stack = el('div', { class: 'toast-stack', 'aria-live': 'polite' });
      document.body.appendChild(stack);
    }
    const t = el('div', { class: 'toast is-' + (type || 'info') }, [
      el('span', { class: 'toast__icon', html: type === 'success' ? '✓' : (type === 'error' ? '!' : 'i') }),
      el('span', { text: message })
    ]);
    stack.appendChild(t);
    setTimeout(function () {
      t.style.opacity = '0';
      t.style.transform = 'translateX(20px)';
      setTimeout(function () { t.remove(); }, 300);
    }, 3500);
  }

  /* ---------- confirm dialog ---------- */

  function confirmDialog(title, message, confirmLabel, onConfirm) {
    const overlay = el('div', { class: 'modal-overlay is-open' });
    const modal = el('div', { class: 'modal', style: 'max-width:440px;' });
    modal.appendChild(el('div', { class: 'modal__header' }, [
      el('h3', { class: 'modal__title', text: title }),
      el('button', { class: 'modal__close', 'aria-label': 'Batal', html: '&times;' })
    ]));
    modal.appendChild(el('div', { class: 'modal__body' }, [el('p', { text: message })]));
    modal.appendChild(el('div', { class: 'modal__footer' }, [
      el('button', { class: 'btn btn--ghost', 'data-cancel': '1', text: 'Batal' }),
      el('button', { class: 'btn btn--danger', 'data-confirm': '1', text: confirmLabel || 'Hapus' })
    ]));
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';
    function close() {
      overlay.remove();
      document.body.style.overflow = '';
    }
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target.classList.contains('modal__close') || e.target.hasAttribute('data-cancel')) {
        close();
      } else if (e.target.hasAttribute('data-confirm')) {
        close();
        if (onConfirm) onConfirm();
      }
    });
  }

  /* ============================================================
     LOGIN
     ============================================================ */

  function initLogin() {
    const loginPage = $('#login-page');
    if (!loginPage) return;

    // If already logged in, skip to dashboard
    if (STORAGE.getAdminSession()) {
      showDashboard();
      return;
    }

    const form = $('#login-form');
    const errorEl = $('#login-error');
    const userInput = $('#login-username');
    const passInput = $('#login-password');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const u = (userInput.value || '').trim();
      const p = passInput.value || '';
      if (!u || !p) {
        errorEl.textContent = 'Mohon isi username dan password.';
        errorEl.classList.add('is-visible');
        return;
      }
      if (STORAGE.verifyCredentials(u, p)) {
        STORAGE.startAdminSession(u);
        errorEl.classList.remove('is-visible');
        toast('Login berhasil. Selamat datang!', 'success');
        setTimeout(showDashboard, 300);
      } else {
        errorEl.textContent = 'Username atau password salah. Silakan coba lagi.';
        errorEl.classList.add('is-visible');
        passInput.value = '';
        passInput.focus();
      }
    });
  }

  function showDashboard() {
    const loginPage = $('#login-page');
    if (loginPage) loginPage.style.display = 'none';
    const dash = $('#dashboard');
    if (dash) dash.style.display = 'grid';
    initDashboard();
  }

  function logout() {
    STORAGE.endAdminSession();
    global.location.reload();
  }

  /* ============================================================
     DASHBOARD
     ============================================================ */

  function initDashboard() {
    STORAGE.init();
    // Sidebar navigation
    $all('.sidebar__link').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        const target = link.getAttribute('data-view');
        if (target) switchView(target);
      });
    });
    // Logout button
    const logoutBtn = $('#btn-logout');
    if (logoutBtn) logoutBtn.addEventListener('click', logout);

    // Mobile sidebar toggle
    const menuToggle = $('#menu-toggle');
    const sidebar = $('.sidebar');
    if (menuToggle && sidebar) {
      menuToggle.addEventListener('click', function () {
        sidebar.classList.toggle('is-open');
      });
    }

    // Initial view
    switchView('overview');
  }

  function switchView(name) {
    $all('.view').forEach(function (v) { v.classList.remove('is-active'); });
    const view = $('#view-' + name);
    if (view) view.classList.add('is-active');

    $all('.sidebar__link').forEach(function (l) { l.classList.remove('is-active'); });
    const active = $('.sidebar__link[data-view="' + name + '"]');
    if (active) active.classList.add('is-active');

    // Close mobile sidebar on navigation
    const sidebar = $('.sidebar');
    if (sidebar) sidebar.classList.remove('is-open');

    // Render the view's content
    if (name === 'overview') renderOverview();
    else if (name === 'services') renderServicesTable();
    else if (name === 'articles') renderArticlesTable();
    else if (name === 'settings') renderSettings();
  }

  /* ---------- overview ---------- */

  function renderOverview() {
    const services = STORAGE.getServices();
    const articles = STORAGE.getArticles();
    const publishedArticles = articles.filter(a => a.status === 'published');
    const draftArticles = articles.filter(a => a.status === 'draft');

    const setStat = function (id, val) {
      const node = $('#' + id);
      if (node) node.textContent = val;
    };
    setStat('stat-services', services.length);
    setStat('stat-articles', publishedArticles.length);
    setStat('stat-drafts', draftArticles.length);
    setStat('stat-published-services', services.filter(s => s.status === 'published').length);

    // Recent activity
    const list = $('#activity-list');
    if (!list) return;
    list.innerHTML = '';

    // Combine recent updates
    const items = [];
    services.forEach(function (s) {
      items.push({ title: 'Layanan: ' + s.title, meta: 'Diperbarui ' + formatDateTime(s.updatedAt), time: s.updatedAt });
    });
    articles.forEach(function (a) {
      items.push({ title: 'Artikel: ' + a.title, meta: (a.status === 'published' ? 'Dipublikasi ' : 'Draft ') + formatDateTime(a.updatedAt), time: a.updatedAt });
    });
    items.sort(function (a, b) { return new Date(b.time) - new Date(a.time); });
    items.slice(0, 6).forEach(function (item) {
      const row = el('div', { class: 'activity-item' });
      row.appendChild(el('div', { class: 'activity-item__dot' }));
      const meta = el('div');
      meta.appendChild(el('div', { class: 'activity-item__title', text: item.title }));
      meta.appendChild(el('div', { class: 'activity-item__meta', text: item.meta }));
      row.appendChild(meta);
      list.appendChild(row);
    });
    if (!items.length) {
      list.appendChild(el('div', { class: 'table-empty', text: 'Belum ada aktivitas.' }));
    }
  }

  /* ============================================================
     SERVICES CRUD
     ============================================================ */

  function renderServicesTable() {
    const tbody = $('#services-tbody');
    if (!tbody) return;
    const services = STORAGE.getServices();
    tbody.innerHTML = '';

    if (!services.length) {
      const tr = el('tr');
      tr.appendChild(el('td', { colspan: '5', class: 'table-empty' }, [
        el('p', { text: 'Belum ada layanan.' })
      ]));
      tbody.appendChild(tr);
      return;
    }

    services.forEach(function (svc) {
      const tr = el('tr');
      // Thumbnail
      const tdThumb = el('td');
      if (svc.image) {
        const img = el('img', { class: 'data-table__thumb', src: svc.image, alt: '' });
        img.addEventListener('error', function () { this.style.visibility = 'hidden'; });
        tdThumb.appendChild(img);
      } else {
        tdThumb.appendChild(el('div', { class: 'data-table__thumb', style: 'background:var(--navy);' }));
      }
      tr.appendChild(tdThumb);
      // Title + tagline
      tr.appendChild(el('td', { class: 'data-table__title-cell', html: escapeHTML(svc.title) +
        '<small>' + escapeHTML(svc.tagline || '') + '</small>' }));
      // Price
      tr.appendChild(el('td', { text: STORAGE.formatPriceRange(svc.priceMin, svc.priceMax) }));
      // Status
      tr.appendChild(el('td', {}, [el('span', { class: 'badge badge--' + (svc.status === 'published' ? 'published' : 'draft'), text: svc.status || 'draft' })]));
      // Actions
      const tdAct = el('td', { class: 'data-table__actions' });
      tdAct.appendChild(el('button', { class: 'btn btn--ghost btn--sm', 'data-edit-svc': svc.id, text: 'Edit' }));
      tdAct.appendChild(el('button', { class: 'btn btn--danger btn--sm', 'data-delete-svc': svc.id, text: 'Hapus' }));
      tr.appendChild(tdAct);
      tbody.appendChild(tr);
    });

    // Wire up buttons
    $all('[data-edit-svc]').forEach(function (b) {
      b.addEventListener('click', function () { openServiceModal(b.getAttribute('data-edit-svc')); });
    });
    $all('[data-delete-svc]').forEach(function (b) {
      b.addEventListener('click', function () {
        const id = b.getAttribute('data-delete-svc');
        const svc = STORAGE.getService(id);
        confirmDialog(
          'Hapus Layanan?',
          'Anda akan menghapus "' + (svc ? svc.title : 'layanan ini') + '". Tindakan ini tidak dapat dibatalkan.',
          'Hapus',
          function () {
            if (STORAGE.deleteService(id)) {
              toast('Layanan dihapus.', 'success');
              renderServicesTable();
              renderOverview();
            } else {
              toast('Gagal menghapus layanan.', 'error');
            }
          }
        );
      });
    });
  }

  function openServiceModal(id) {
    const isEdit = !!id;
    const svc = isEdit ? STORAGE.getService(id) : null;

    const overlay = el('div', { class: 'modal-overlay is-open' });
    const modal = el('div', { class: 'modal' });
    modal.appendChild(el('div', { class: 'modal__header' }, [
      el('h3', { class: 'modal__title', text: isEdit ? 'Edit Layanan' : 'Tambah Layanan' }),
      el('button', { class: 'modal__close', 'aria-label': 'Tutup', html: '&times;' })
    ]));

    const body = el('div', { class: 'modal__body' });
    const form = el('div', { class: 'form-grid' });

    form.appendChild(fieldWrap('svc-title', 'Judul Layanan', 'req', 'text', svc ? svc.title : '', 'Pengiriman Alat Berat'));
    form.appendChild(fieldWrap('svc-tagline', 'Tagline (EN)', '', 'text', svc ? svc.tagline : '', 'Heavy Equipment Transportation'));
    form.appendChild(fieldWrap('svc-image', 'URL Gambar', '', 'text', svc ? svc.image : '', 'assets/images/heavy-equipment.jpg', 'full'));
    // Image preview
    const previewBox = el('div', { class: 'form-field form-field--full' });
    const previewLabel = el('label', { class: 'form-label', text: 'Pratinjau Gambar' });
    const preview = el('div', { class: 'image-preview' });
    const previewImg = el('img', { alt: 'Pratinjau' });
    preview.appendChild(previewImg);
    previewBox.appendChild(previewLabel);
    previewBox.appendChild(preview);
    form.appendChild(previewBox);

    form.appendChild(textareaField('svc-desc', 'Deskripsi', 'req', svc ? svc.description : '', 'Deskripsi singkat layanan...'));
    form.appendChild(textareaField('svc-examples', 'Contoh Kiriman (pisahkan dengan koma)', '', svc && svc.cargoExamples ? svc.cargoExamples.join(', ') : '', 'Excavator, Bulldozer, Wheel Loader'));

    form.appendChild(numberField('svc-price-min', 'Harga Minimum (Rp)', 'req', svc ? svc.priceMin : '', '0', '10000000'));
    form.appendChild(numberField('svc-price-max', 'Harga Maximum (Rp)', 'req', svc ? svc.priceMax : '', '0', '50000000'));

    // Status select
    const statusField = el('div', { class: 'form-field' });
    statusField.appendChild(el('label', { class: 'form-label', for: 'svc-status', text: 'Status' }));
    const statusSel = el('select', { class: 'form-select', id: 'svc-status', name: 'status' });
    ['draft', 'published'].forEach(function (s) {
      const opt = el('option', { value: s, text: s === 'published' ? 'Published' : 'Draft' });
      if (svc && svc.status === s) opt.selected = true;
      statusSel.appendChild(opt);
    });
    statusField.appendChild(statusSel);
    form.appendChild(statusField);

    // Order
    form.appendChild(numberField('svc-order', 'Urutan Tampil', '', svc ? svc.order : '', '1', '1'));

    body.appendChild(form);
    modal.appendChild(body);

    modal.appendChild(el('div', { class: 'modal__footer' }, [
      el('button', { class: 'btn btn--ghost', 'data-cancel': '1', text: 'Batal' }),
      el('button', { class: 'btn btn--primary', 'data-save': '1', text: isEdit ? 'Simpan Perubahan' : 'Tambah Layanan' })
    ]));

    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    // Wire up preview
    const imageInput = $('#svc-image');
    function refreshPreview() {
      const url = imageInput.value.trim();
      if (url) {
        previewImg.src = url;
        preview.classList.add('is-visible');
        previewImg.onerror = function () { preview.classList.remove('is-visible'); };
      } else {
        preview.classList.remove('is-visible');
      }
    }
    imageInput.addEventListener('input', refreshPreview);
    refreshPreview();

    function close() {
      overlay.remove();
      document.body.style.overflow = '';
    }

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target.classList.contains('modal__close') || e.target.hasAttribute('data-cancel')) {
        close();
      } else if (e.target.hasAttribute('data-save')) {
        saveServiceFromModal(isEdit ? id : null, form, close);
      }
    });
  }

  function saveServiceFromModal(id, form, close) {
    const data = {
      id: id,
      title: $('#svc-title', form).value.trim(),
      tagline: $('#svc-tagline', form).value.trim(),
      description: $('#svc-desc', form).value.trim(),
      cargoExamples: $('#svc-examples', form).value.split(',').map(s => s.trim()).filter(Boolean),
      priceMin: parseInt($('#svc-price-min', form).value, 10) || 0,
      priceMax: parseInt($('#svc-price-max', form).value, 10) || 0,
      image: $('#svc-image', form).value.trim(),
      status: $('#svc-status', form).value,
      order: parseInt($('#svc-order', form).value, 10) || 99
    };

    // Validation
    const errors = [];
    if (!data.title) errors.push('Judul wajib diisi.');
    if (!data.description) errors.push('Deskripsi wajib diisi.');
    if (data.priceMin < 0 || data.priceMax < 0) errors.push('Harga tidak boleh negatif.');
    if (data.priceMin && data.priceMax && data.priceMin > data.priceMax) errors.push('Harga minimum tidak boleh lebih besar dari maximum.');
    if (errors.length) {
      toast(errors[0], 'error');
      return;
    }

    const saved = STORAGE.saveService(data);
    if (saved) {
      toast(id ? 'Layanan diperbarui.' : 'Layanan ditambahkan.', 'success');
      close();
      renderServicesTable();
      renderOverview();
    } else {
      toast('Gagal menyimpan layanan.', 'error');
    }
  }

  /* ============================================================
     ARTICLES CRUD
     ============================================================ */

  function renderArticlesTable() {
    const tbody = $('#articles-tbody');
    if (!tbody) return;
    const articles = STORAGE.getArticles();
    tbody.innerHTML = '';

    if (!articles.length) {
      const tr = el('tr');
      tr.appendChild(el('td', { colspan: '5', class: 'table-empty' }, [
        el('p', { text: 'Belum ada artikel.' })
      ]));
      tbody.appendChild(tr);
      return;
    }

    articles.forEach(function (art) {
      const tr = el('tr');
      const tdThumb = el('td');
      if (art.image) {
        const img = el('img', { class: 'data-table__thumb', src: art.image, alt: '' });
        img.addEventListener('error', function () { this.style.visibility = 'hidden'; });
        tdThumb.appendChild(img);
      } else {
        tdThumb.appendChild(el('div', { class: 'data-table__thumb', style: 'background:var(--navy);' }));
      }
      tr.appendChild(tdThumb);
      tr.appendChild(el('td', { class: 'data-table__title-cell', html: escapeHTML(art.title) +
        '<small>' + escapeHTML(art.category || '') + '</small>' }));
      tr.appendChild(el('td', { text: formatDate(art.publishedAt) }));
      tr.appendChild(el('td', {}, [el('span', { class: 'badge badge--' + (art.status === 'published' ? 'published' : 'draft'), text: art.status || 'draft' })]));
      const tdAct = el('td', { class: 'data-table__actions' });
      tdAct.appendChild(el('button', { class: 'btn btn--ghost btn--sm', 'data-edit-art': art.id, text: 'Edit' }));
      tdAct.appendChild(el('button', { class: 'btn btn--danger btn--sm', 'data-delete-art': art.id, text: 'Hapus' }));
      tr.appendChild(tdAct);
      tbody.appendChild(tr);
    });

    $all('[data-edit-art]').forEach(function (b) {
      b.addEventListener('click', function () { openArticleModal(b.getAttribute('data-edit-art')); });
    });
    $all('[data-delete-art]').forEach(function (b) {
      b.addEventListener('click', function () {
        const id = b.getAttribute('data-delete-art');
        const art = STORAGE.getArticle(id);
        confirmDialog(
          'Hapus Artikel?',
          'Anda akan menghapus "' + (art ? art.title : 'artikel ini') + '". Tindakan ini tidak dapat dibatalkan.',
          'Hapus',
          function () {
            if (STORAGE.deleteArticle(id)) {
              toast('Artikel dihapus.', 'success');
              renderArticlesTable();
              renderOverview();
            } else {
              toast('Gagal menghapus artikel.', 'error');
            }
          }
        );
      });
    });
  }

  function openArticleModal(id) {
    const isEdit = !!id;
    const art = isEdit ? STORAGE.getArticle(id) : null;

    const overlay = el('div', { class: 'modal-overlay is-open' });
    const modal = el('div', { class: 'modal' });
    modal.appendChild(el('div', { class: 'modal__header' }, [
      el('h3', { class: 'modal__title', text: isEdit ? 'Edit Artikel' : 'Tambah Artikel' }),
      el('button', { class: 'modal__close', 'aria-label': 'Tutup', html: '&times;' })
    ]));

    const body = el('div', { class: 'modal__body' });
    const form = el('div', { class: 'form-grid' });

    form.appendChild(fieldWrap('art-title', 'Judul Artikel', 'req', 'text', art ? art.title : '', 'Tips Pengiriman...'));
    form.appendChild(fieldWrap('art-category', 'Kategori', '', 'text', art ? art.category : '', 'Informasi Pengiriman'));

    form.appendChild(fieldWrap('art-image', 'URL Gambar', '', 'text', art ? art.image : '', 'assets/images/article-1.jpg', 'full'));

    form.appendChild(textareaField('art-excerpt', 'Ringkasan (excerpt)', '', art ? art.excerpt : '', 'Ringkasan singkat artikel...'));
    form.appendChild(textareaField('art-body', 'Isi Artikel', 'req', art ? art.body : '', 'Tulis isi artikel di sini...', 8));

    form.appendChild(fieldWrap('art-publishedAt', 'Tanggal Publikasi', '', 'date', art ? art.publishedAt : new Date().toISOString().slice(0, 10), ''));

    const statusField = el('div', { class: 'form-field' });
    statusField.appendChild(el('label', { class: 'form-label', for: 'art-status', text: 'Status' }));
    const statusSel = el('select', { class: 'form-select', id: 'art-status', name: 'status' });
    ['draft', 'published'].forEach(function (s) {
      const opt = el('option', { value: s, text: s === 'published' ? 'Published' : 'Draft' });
      if (art && art.status === s) opt.selected = true;
      statusSel.appendChild(opt);
    });
    statusField.appendChild(statusSel);
    form.appendChild(statusField);

    body.appendChild(form);
    modal.appendChild(body);
    modal.appendChild(el('div', { class: 'modal__footer' }, [
      el('button', { class: 'btn btn--ghost', 'data-cancel': '1', text: 'Batal' }),
      el('button', { class: 'btn btn--primary', 'data-save': '1', text: isEdit ? 'Simpan Perubahan' : 'Tambah Artikel' })
    ]));

    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    function close() {
      overlay.remove();
      document.body.style.overflow = '';
    }

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target.classList.contains('modal__close') || e.target.hasAttribute('data-cancel')) {
        close();
      } else if (e.target.hasAttribute('data-save')) {
        saveArticleFromModal(isEdit ? id : null, form, close);
      }
    });
  }

  function saveArticleFromModal(id, form, close) {
    const data = {
      id: id,
      title: $('#art-title', form).value.trim(),
      category: $('#art-category', form).value.trim() || 'Informasi Pengiriman',
      excerpt: $('#art-excerpt', form).value.trim(),
      body: $('#art-body', form).value.trim(),
      image: $('#art-image', form).value.trim(),
      publishedAt: $('#art-publishedAt', form).value,
      status: $('#art-status', form).value
    };
    if (!data.title) { toast('Judul wajib diisi.', 'error'); return; }
    if (!data.body) { toast('Isi artikel wajib diisi.', 'error'); return; }
    if (!data.publishedAt) data.publishedAt = new Date().toISOString().slice(0, 10);

    const saved = STORAGE.saveArticle(data);
    if (saved) {
      toast(id ? 'Artikel diperbarui.' : 'Artikel ditambahkan.', 'success');
      close();
      renderArticlesTable();
      renderOverview();
    } else {
      toast('Gagal menyimpan artikel.', 'error');
    }
  }

  /* ============================================================
     SETTINGS
     ============================================================ */

  function renderSettings() {
    const s = STORAGE.getSettings();
    const wrap = $('#view-settings');
    if (!wrap) return;

    wrap.innerHTML = '';

    // Security notice
    wrap.appendChild(el('div', { class: 'security-notice' }, [
      el('strong', { text: 'Perhatian: ' }),
      el('span', { text: 'Sistem login ini hanya untuk demonstrasi. localStorage tidak aman untuk autentikasi produksi. Jangan menyimpan informasi sensitif.' })
    ]));

    // Contact settings
    const contactCard = el('div', { class: 'settings-card' });
    contactCard.appendChild(el('h3', { text: 'Informasi Kontak' }));
    contactCard.appendChild(el('p', { class: 'help', text: 'Nomor WhatsApp dalam format internasional tanpa tanda + (contoh: 6281234567890). Jika dikosongkan, tombol WhatsApp tidak akan ditampilkan.' }));
    const cg = el('div', { class: 'form-grid' });
    cg.appendChild(fieldWrap('set-whatsapp', 'Nomor WhatsApp', '', 'text', s.whatsapp || '', '6281234567890'));
    cg.appendChild(fieldWrap('set-email', 'Email', '', 'email', s.email || '', 'info@cvakb.example'));
    cg.appendChild(fieldWrap('set-phone', 'Telepon', '', 'text', s.phone || '', '+62 21 1234 5678'));
    cg.appendChild(textareaField('set-address', 'Alamat Kantor', '', s.address || '', 'Jl. Contoh No. 1, Jakarta', 3));
    contactCard.appendChild(cg);
    contactCard.appendChild(el('div', { class: 'settings-actions' }, [
      el('button', { class: 'btn btn--primary', id: 'save-contact', text: 'Simpan Kontak' })
    ]));
    wrap.appendChild(contactCard);

    // Hero / about text
    const textCard = el('div', { class: 'settings-card' });
    textCard.appendChild(el('h3', { text: 'Teks Situs' }));
    textCard.appendChild(el('p', { class: 'help', text: 'Konten teks utama yang tampil di halaman publik.' }));
    const tg = el('div', { class: 'form-grid' });
    tg.appendChild(textareaField('set-hero-headline', 'Headline Hero', '', s.heroHeadline || '', '', 2));
    tg.appendChild(textareaField('set-hero-sub', 'Sub-headline Hero', '', s.heroSub || '', '', 3));
    tg.appendChild(textareaField('set-about', 'Teks Tentang Kami', '', s.aboutText || '', '', 5));
    tg.appendChild(textareaField('set-footer', 'Deskripsi Footer', '', s.footerDescription || '', '', 3));
    textCard.appendChild(tg);
    textCard.appendChild(el('div', { class: 'settings-actions' }, [
      el('button', { class: 'btn btn--primary', id: 'save-text', text: 'Simpan Teks' })
    ]));
    wrap.appendChild(textCard);

    // Data management
    const dataCard = el('div', { class: 'settings-card' });
    dataCard.appendChild(el('h3', { text: 'Manajemen Data' }));
    dataCard.appendChild(el('p', { class: 'help', text: 'Data disimpan di browser (localStorage). Tidak tersinkron antar perangkat atau pengguna. Tombol di bawah akan mengembalikan data ke kondisi awal (seed).' }));
    dataCard.appendChild(el('div', { class: 'settings-actions' }, [
      el('button', { class: 'btn btn--danger', id: 'btn-reset-data', text: 'Reset Semua Data ke Default' })
    ]));
    wrap.appendChild(dataCard);

    // Wire up
    $('#save-contact').addEventListener('click', function () {
      const whatsapp = $('#set-whatsapp').value.trim().replace(/[^\d]/g, '');
      STORAGE.saveSettings({
        whatsapp: whatsapp,
        email: $('#set-email').value.trim(),
        phone: $('#set-phone').value.trim(),
        address: $('#set-address').value.trim()
      });
      toast('Pengaturan kontak disimpan.', 'success');
    });
    $('#save-text').addEventListener('click', function () {
      STORAGE.saveSettings({
        heroHeadline: $('#set-hero-headline').value.trim(),
        heroSub: $('#set-hero-sub').value.trim(),
        aboutText: $('#set-about').value.trim(),
        footerDescription: $('#set-footer').value.trim()
      });
      toast('Pengaturan teks disimpan.', 'success');
    });
    $('#btn-reset-data').addEventListener('click', function () {
      confirmDialog(
        'Reset Semua Data?',
        'SEMUA layanan, artikel, testimonial, dan pengaturan akan dikembalikan ke kondisi awal. Perubahan yang belum diekspor akan hilang permanen.',
        'Reset Data',
        function () {
          STORAGE.resetAll();
          toast('Data direset ke kondisi awal.', 'success');
          switchView('overview');
        }
      );
    });
  }

  /* ---------- form field helpers ---------- */

  function fieldWrap(id, label, flags, type, value, placeholder, layout) {
    const wrap = el('div', { class: 'form-field' + (layout === 'full' ? ' form-field--full' : '') });
    wrap.appendChild(el('label', { class: 'form-label', for: id, html: label + (flags.indexOf('req') >= 0 ? ' <span class="req">*</span>' : '') }));
    const input = el('input', { class: 'form-input', id: id, type: type || 'text', value: value || '', placeholder: placeholder || '' });
    wrap.appendChild(input);
    return wrap;
  }
  function textareaField(id, label, flags, value, placeholder, rows) {
    const wrap = el('div', { class: 'form-field form-field--full' });
    wrap.appendChild(el('label', { class: 'form-label', for: id, html: label + (flags.indexOf('req') >= 0 ? ' <span class="req">*</span>' : '') }));
    const ta = el('textarea', { class: 'form-textarea', id: id, placeholder: placeholder || '', rows: rows || 4 });
    ta.value = value || '';
    wrap.appendChild(ta);
    return wrap;
  }
  function numberField(id, label, flags, value, min, placeholder) {
    const wrap = el('div', { class: 'form-field' });
    wrap.appendChild(el('label', { class: 'form-label', for: id, html: label + (flags.indexOf('req') >= 0 ? ' <span class="req">*</span>' : '') }));
    const input = el('input', { class: 'form-input', id: id, type: 'number', min: min || '0', step: '1', value: value != null && value !== '' ? value : '', placeholder: placeholder || '' });
    wrap.appendChild(input);
    return wrap;
  }

  /* ---------- global handlers for "Tambah" buttons ---------- */

  function initActionButtons() {
    const addSvc = $('#btn-add-service');
    if (addSvc) addSvc.addEventListener('click', function () { openServiceModal(null); });
    const addArt = $('#btn-add-article');
    if (addArt) addArt.addEventListener('click', function () { openArticleModal(null); });
  }

  /* ---------- init ---------- */

  function init() {
    initLogin();
    initActionButtons();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})(typeof window !== 'undefined' ? window : this);
