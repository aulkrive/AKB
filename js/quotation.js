/* ============================================================
   CV. AKB — quotation.js
   Interactive shipping quotation request form.

   - Form validation (HTML + custom)
   - Shows estimated price range when a cargo category is selected
   - Generates a structured WhatsApp message containing the form
     data and opens wa.me with the configured business number
   - If no WhatsApp number is configured, displays a clear notice
     and DOES NOT generate a misleading link

   This is NOT a price calculator. The displayed price is always
   an estimate; the final price must be confirmed by CV. AKB.
   ============================================================ */

(function (global) {
  'use strict';

  const STORAGE = global.AKBStorage;
  if (!STORAGE) {
    console.warn('[CV.AKB quotation] storage.js not loaded.');
    return;
  }

  // Map cargo category (form value) -> service id in storage
  // so we can fetch the live estimated price range from admin data.
  const CATEGORY_TO_SERVICE = {
    heavy: 'svc_heavy',
    motorcycle: 'svc_motorcycle',
    car: 'svc_car',
    other: null
  };

  const CATEGORY_LABELS = {
    heavy: 'Alat Berat (Heavy Equipment)',
    motorcycle: 'Sepeda Motor (Motorcycle)',
    car: 'Mobil (Car)',
    other: 'Lainnya (Other)'
  };

  let form, feedbackEl;

  function init() {
    form = document.getElementById('quotation-form');
    if (!form) return;
    feedbackEl = document.getElementById('quote-feedback');

    const categorySelect = form.querySelector('[name="category"]');
    if (categorySelect) {
      categorySelect.addEventListener('change', updatePriceEstimate);
    }

    form.addEventListener('submit', handleSubmit);

    // Initialize estimate display
    updatePriceEstimate();
  }

  function updatePriceEstimate() {
    const categorySelect = form.querySelector('[name="category"]');
    const estimateBox = document.getElementById('price-estimate');
    const estimateValue = document.getElementById('price-estimate-value');
    if (!categorySelect || !estimateBox || !estimateValue) return;

    const category = categorySelect.value;
    if (!category) {
      estimateBox.style.display = 'none';
      return;
    }

    let range = null;
    if (CATEGORY_TO_SERVICE[category]) {
      const svc = STORAGE.getService(CATEGORY_TO_SERVICE[category]);
      if (svc && svc.priceMin && svc.priceMax) {
        range = { min: svc.priceMin, max: svc.priceMax };
      }
    }

    estimateBox.style.display = 'flex';
    if (range) {
      estimateValue.textContent = STORAGE.formatPriceRange(range.min, range.max);
    } else {
      estimateValue.textContent = 'Harga menyesuaikan';
    }
  }

  function validateField(name, value, rules) {
    const errors = [];
    if (rules.required && !value.trim()) errors.push('Wajib diisi.');
    if (rules.phone && value.trim()) {
      const cleaned = value.replace(/[\s\-+()]/g, '');
      if (!/^\d{8,15}$/.test(cleaned)) {
        errors.push('Nomor WhatsApp tidak valid (8-15 digit).');
      }
    }
    if (rules.maxLength && value.length > rules.maxLength) {
      errors.push('Maksimal ' + rules.maxLength + ' karakter.');
    }
    return errors;
  }

  function showFieldError(name, messages) {
    const input = form.querySelector('[name="' + name + '"]');
    const errorEl = form.querySelector('[data-error-for="' + name + '"]');
    if (input) {
      if (messages.length) input.classList.add('is-invalid');
      else input.classList.remove('is-invalid');
    }
    if (errorEl) {
      if (messages.length) {
        errorEl.textContent = messages[0];
        errorEl.classList.add('is-visible');
      } else {
        errorEl.classList.remove('is-visible');
        errorEl.textContent = '';
      }
    }
  }

  function validate() {
    const data = getFormData();
    const checks = {
      name: { required: true, maxLength: 100 },
      whatsapp: { required: true, phone: true },
      category: { required: true },
      cargoDescription: { required: true, maxLength: 500 },
      origin: { required: true, maxLength: 200 },
      destination: { required: true, maxLength: 200 },
      dimensions: { maxLength: 200 },
      pickupAddress: { maxLength: 300 },
      deliveryAddress: { maxLength: 300 },
      notes: { maxLength: 500 }
    };
    let valid = true;
    Object.keys(checks).forEach(function (name) {
      const errors = validateField(name, data[name] || '', checks[name]);
      showFieldError(name, errors);
      if (errors.length) valid = false;
    });
    return valid ? data : null;
  }

  function getFormData() {
    const data = {};
    const fields = form.querySelectorAll('input, select, textarea');
    fields.forEach(function (f) {
      if (f.name) data[f.name] = f.value.trim();
    });
    return data;
  }

  function buildWhatsAppMessage(data) {
    const lines = [];
    lines.push('Permintaan Penawaran Pengiriman - CV. AKB');
    lines.push('=========================================');
    lines.push('');
    lines.push('Nama: ' + data.name);
    lines.push('WhatsApp: ' + data.whatsapp);
    lines.push('Kategori Kiriman: ' + (CATEGORY_LABELS[data.category] || data.category));
    lines.push('Deskripsi Kiriman: ' + data.cargoDescription);
    lines.push('Asal (kota/pelabuhan): ' + data.origin);
    lines.push('Tujuan (kota/pelabuhan): ' + data.destination);
    if (data.dimensions) lines.push('Estimasi dimensi/jumlah: ' + data.dimensions);
    if (data.pickupAddress) lines.push('Alamat Penjemputan: ' + data.pickupAddress);
    if (data.deliveryAddress) lines.push('Alamat Pengantaran: ' + data.deliveryAddress);
    if (data.notes) lines.push('Catatan Tambahan: ' + data.notes);
    lines.push('');
    lines.push('Mohon konfirmasi ketersediaan rute dan harga akhir. Terima kasih.');
    return lines.join('\n');
  }

  function showFeedback(type, message) {
    if (!feedbackEl) return;
    feedbackEl.textContent = message;
    feedbackEl.className = 'quote-feedback is-visible is-' + type;
    if (type === 'success') {
      setTimeout(function () {
        feedbackEl.classList.remove('is-visible');
      }, 6000);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const data = validate();
    if (!data) {
      showFeedback('error', 'Mohon lengkapi semua field yang wajib diisi dengan benar.');
      // focus first invalid
      const firstInvalid = form.querySelector('.is-invalid');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const settings = STORAGE.getSettings();
    const waNumber = (settings.whatsapp || '').trim();

    if (!waNumber) {
      // No WhatsApp number configured. Show a clear notice; do NOT
      // generate a misleading link.
      showFeedback('error',
        'Nomor WhatsApp CV. AKB belum dikonfigurasi. ' +
        'Silakan hubungi CV. AKB melalui kontak lain atau minta administrator ' +
        'mengisi nomor WhatsApp di dasbor admin.');
      return;
    }

    const message = buildWhatsAppMessage(data);
    const link = STORAGE.formatWhatsAppLink(waNumber, message);
    showFeedback('success',
      'Permintaan Anda akan diteruskan ke WhatsApp CV. AKB. ' +
      'Tim kami akan menghubungi Anda untuk konfirmasi rute dan harga akhir.');
    // Open WhatsApp in a new tab
    try {
      global.open(link, '_blank', 'noopener,noreferrer');
    } catch (e) {
      // Pop-up blocked — fallback to location.href
      global.location.href = link;
    }
    // Reset the form (but keep category for convenience? no, reset fully)
    form.reset();
    updatePriceEstimate();
  }

  global.AKBQuotation = { init: init };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})(typeof window !== 'undefined' ? window : this);
