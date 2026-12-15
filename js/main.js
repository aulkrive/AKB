/* ============================================================
   CV. AKB — main.js
   Public website controller.

   Responsibilities:
     - Mobile navigation toggle
     - Smooth-scroll for in-page anchors (with sticky header offset)
     - Reveal-on-scroll animations (IntersectionObserver)
     - Render services, articles, testimonials dynamically from
       localStorage (so admin edits show up on the public site)
     - Hydrate configurable company info (WhatsApp, email, address)
     - Build the floating WhatsApp button and contact links
     - Header shadow on scroll
   ============================================================ */

(function (global) {
  'use strict';

  const STORAGE = global.AKBStorage;
  if (!STORAGE) {
    console.warn('[CV.AKB main] storage.js not loaded.');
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
        else if (k.slice(0, 5) === 'data-') node.setAttribute(k, attrs[k]);
        else if (k === 'href' || k === 'src' || k === 'alt' || k === 'target' || k === 'rel' || k === 'aria-label') node.setAttribute(k, attrs[k]);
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
    if (!iso) return '';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return iso;
      const months = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
      return d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
    } catch (e) {
      return iso;
    }
  }

  /* ---------- mobile nav ---------- */

  function initNav() {
    const toggle = $('.nav-toggle');
    const nav = $('.nav');
    if (!toggle || !nav) return;

    toggle.addEventListener('click', function () {
      const open = nav.classList.toggle('nav--mobile-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    });

    // Close on link click (mobile)
    $all('.nav__link, .nav .btn', nav).forEach(function (link) {
      link.addEventListener('click', function () {
        if (nav.classList.contains('nav--mobile-open')) {
          nav.classList.remove('nav--mobile-open');
          toggle.setAttribute('aria-expanded', 'false');
          document.body.style.overflow = '';
        }
      });
    });

    // Close on Escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('nav--mobile-open')) {
        nav.classList.remove('nav--mobile-open');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }
    });
  }

  /* ---------- smooth scroll for in-page anchors ---------- */

  function initSmoothScroll() {
    $all('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        const href = a.getAttribute('href');
        if (!href || href === '#' || href === '#!') return;
        const target = document.getElementById(href.slice(1));
        if (!target) return;
        e.preventDefault();
        const header = $('.site-header');
        const offset = header ? header.offsetHeight + 12 : 0;
        const top = target.getBoundingClientRect().top + global.pageYOffset - offset;
        global.scrollTo({ top: top, behavior: 'smooth' });
      });
    });
  }

  /* ---------- header shadow on scroll ---------- */

  function initHeaderScroll() {
    const header = $('.site-header');
    if (!header) return;
    const onScroll = function () {
      if (global.pageYOffset > 8) header.style.boxShadow = '0 4px 16px rgba(15, 27, 54, 0.06)';
      else header.style.boxShadow = 'none';
    };
    onScroll();
    global.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- reveal on scroll ---------- */

  function initReveal() {
    const items = $all('.reveal');
    if (!items.length) return;
    if (!('IntersectionObserver' in global)) {
      items.forEach(function (i) { i.classList.add('is-visible'); });
      return;
    }
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (i) { io.observe(i); });
  }

  /* ---------- render services from storage ---------- */

  function renderServices() {
    const container = $('#services-grid');
    if (!container) return;
    const services = STORAGE.getServices({ publishedOnly: true });
    container.innerHTML = '';

    if (!services.length) {
      container.appendChild(el('div', { class: 'empty-state' }, [
        el('h3', { text: 'Belum ada layanan aktif' }),
        el('p', { text: 'Silakan hubungi CV. AKB langsung untuk informasi layanan.' })
      ]));
      return;
    }

    services.forEach(function (svc) {
      const card = el('article', { class: 'service-card reveal' });
      const media = el('div', { class: 'service-card__media' });
      if (svc.image) {
        const img = el('img', { src: svc.image, alt: svc.title || 'Layanan CV. AKB', loading: 'lazy' });
        img.addEventListener('error', function () {
          this.style.display = 'none';
          media.style.background = 'var(--navy)';
        });
        media.appendChild(img);
      } else {
        media.style.background = 'var(--navy)';
      }
      media.appendChild(el('span', { class: 'service-card__tag', text: svc.tagline || 'Layanan' }));
      card.appendChild(media);

      const body = el('div', { class: 'service-card__body' });
      body.appendChild(el('h3', { class: 'service-card__title', text: svc.title }));

      const examples = Array.isArray(svc.cargoExamples) ? svc.cargoExamples : [];
      const descText = svc.description + (examples.length ? '\n\nContoh kiriman: ' + examples.join(', ') + '.' : '');
      body.appendChild(el('p', { class: 'service-card__desc', text: descText }));

      const priceBox = el('div', { class: 'service-card__price' });
      priceBox.appendChild(el('div', { class: 'service-card__price-label', text: 'Estimasi Harga' }));
      priceBox.appendChild(el('div', { class: 'service-card__price-value',
        text: STORAGE.formatPriceRange(svc.priceMin, svc.priceMax) }));
      body.appendChild(priceBox);

      const cta = el('a', {
        class: 'btn btn--primary btn--block service-card__cta',
        href: '#quote',
        'aria-label': 'Minta penawaran untuk ' + (svc.title || 'layanan ini')
      }, 'Minta Penawaran');
      body.appendChild(cta);

      card.appendChild(body);
      container.appendChild(card);
    });

    // Re-run reveal for newly inserted items
    initReveal();
  }

  /* ---------- render articles from storage ---------- */

  function renderArticles() {
    const container = $('#articles-grid');
    if (!container) return;
    const articles = STORAGE.getArticles({ publishedOnly: true }).slice(0, 6);
    container.innerHTML = '';

    if (!articles.length) {
      container.appendChild(el('div', { class: 'empty-state' }, [
        el('h3', { text: 'Belum ada artikel' }),
        el('p', { text: 'Artikel dan informasi terbaru akan tampil di sini.' })
      ]));
      return;
    }

    articles.forEach(function (art) {
      const card = el('article', { class: 'article-card reveal' });
      const media = el('div', { class: 'article-card__media' });
      if (art.image) {
        const img = el('img', { src: art.image, alt: art.title || 'Artikel', loading: 'lazy' });
        img.addEventListener('error', function () { this.style.display = 'none'; });
        media.appendChild(img);
      }
      media.appendChild(el('span', { class: 'article-card__category', text: art.category || 'Artikel' }));
      card.appendChild(media);

      const body = el('div', { class: 'article-card__body' });
      body.appendChild(el('div', { class: 'article-card__date', text: formatDate(art.publishedAt) }));
      body.appendChild(el('h3', { class: 'article-card__title', text: art.title }));
      body.appendChild(el('p', { class: 'article-card__desc', text: art.excerpt || art.body.slice(0, 140) + '...' }));

      const link = el('a', { class: 'article-card__link', href: '#', 'data-article-id': art.id }, ['Baca Selengkapnya', ' →']);
      link.addEventListener('click', function (e) {
        e.preventDefault();
        openArticleModal(art);
      });
      body.appendChild(link);

      card.appendChild(body);
      container.appendChild(card);
    });

    initReveal();
  }

  /* ---------- article modal ---------- */

  function openArticleModal(article) {
    let modal = $('#article-modal');
    if (!modal) {
      modal = el('div', { class: 'modal-overlay', id: 'article-modal' });
      modal.appendChild(el('div', { class: 'modal' }, [
        el('div', { class: 'modal__header' }, [
          el('h3', { class: 'modal__title', text: 'Artikel' }),
          el('button', { class: 'modal__close', 'aria-label': 'Tutup', html: '&times;' })
        ]),
        el('div', { class: 'modal__body' })
      ]));
      document.body.appendChild(modal);
      modal.addEventListener('click', function (e) {
        if (e.target === modal || e.target.classList.contains('modal__close')) {
          modal.classList.remove('is-open');
          document.body.style.overflow = '';
        }
      });
    }
    const body = $('.modal__body', modal);
    const titleEl = $('.modal__title', modal);
    titleEl.textContent = article.title || 'Artikel';
    body.innerHTML = '';
    if (article.image) {
      const img = el('img', { src: article.image, alt: article.title, style: 'width:100%;border-radius:12px;margin-bottom:20px;' });
      img.addEventListener('error', function () { this.style.display = 'none'; });
      body.appendChild(img);
    }
    body.appendChild(el('div', { class: 'article-card__date', text: formatDate(article.publishedAt) + ' • ' + (article.category || 'Artikel') }));
    const content = el('div');
    (article.body || '').split('\n').forEach(function (para) {
      if (para.trim()) content.appendChild(el('p', { text: para, style: 'margin-top:12px;color:var(--navy);line-height:1.7;' }));
    });
    body.appendChild(content);
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  /* ---------- render testimonials ---------- */

  function renderTestimonials() {
    const container = $('#testimonials-grid');
    if (!container) return;
    const items = STORAGE.getTestimonials();
    container.innerHTML = '';
    if (!items.length) {
      container.appendChild(el('div', { class: 'empty-state' }, [
        el('h3', { text: 'Belum ada testimonial' })
      ]));
      return;
    }
    items.forEach(function (t) {
      const card = el('article', { class: 'testimonial-card reveal' });
      card.appendChild(el('div', { class: 'testimonial-card__quote-mark', html: '&ldquo;' }));
      // Stars
      const stars = el('div', { class: 'testimonial-card__stars', 'aria-label': (t.rating || 5) + ' dari 5 bintang' });
      for (let i = 1; i <= 5; i++) {
        stars.appendChild(el('span', { html: i <= (t.rating || 5) ? '★' : '☆' }));
      }
      card.appendChild(stars);
      card.appendChild(el('p', { class: 'testimonial-card__text', text: '"' + t.text + '"' }));
      const author = el('div', { class: 'testimonial-card__author' });
      const avatarWrap = el('div', { class: 'testimonial-card__avatar' });
      if (t.avatar) {
        const img = el('img', { src: t.avatar, alt: t.name });
        img.addEventListener('error', function () { this.style.display = 'none'; });
        avatarWrap.appendChild(img);
      }
      author.appendChild(avatarWrap);
      const meta = el('div');
      meta.appendChild(el('div', { class: 'testimonial-card__name', text: t.name }));
      meta.appendChild(el('div', { class: 'testimonial-card__role', text: t.role }));
      author.appendChild(meta);
      card.appendChild(author);
      if (t.isDemo) {
        card.appendChild(el('span', { class: 'demo-badge', text: 'Contoh Demo' }));
      }
      container.appendChild(card);
    });
    initReveal();
  }

  /* ---------- hydrate configurable content ---------- */

  function hydrateConfigurable() {
    const s = STORAGE.getSettings();

    // Hero
    const heroH1 = $('#hero-headline');
    if (heroH1) heroH1.textContent = s.heroHeadline;
    const heroSub = $('#hero-sub');
    if (heroSub) heroSub.textContent = s.heroSub;

    // About
    const aboutBody = $('#about-body');
    if (aboutBody) aboutBody.textContent = s.aboutText;

    // Footer description
    const footerDesc = $('#footer-description');
    if (footerDesc) footerDesc.textContent = s.footerDescription;

    // Company name in footer brand
    $all('[data-company-name]').forEach(function (node) { node.textContent = s.companyName; });

    // Contact info
    const waValue = $('#contact-whatsapp-value');
    const waPlaceholder = $('#contact-whatsapp-placeholder');
    if (waValue && waPlaceholder) {
      if (s.whatsapp) {
        waValue.textContent = '+' + s.whatsapp;
        waPlaceholder.style.display = 'none';
        waValue.style.display = 'inline';
        const waLink = $('#contact-whatsapp-link');
        if (waLink) waLink.href = STORAGE.formatWhatsAppLink(s.whatsapp, 'Halo CV. AKB, saya ingin berkonsultasi tentang pengiriman.');
      } else {
        waValue.style.display = 'none';
        waPlaceholder.style.display = 'inline-block';
      }
    }

    const emailValue = $('#contact-email-value');
    const emailPlaceholder = $('#contact-email-placeholder');
    if (emailValue && emailPlaceholder) {
      if (s.email) {
        emailValue.textContent = s.email;
        emailValue.href = 'mailto:' + s.email;
        emailPlaceholder.style.display = 'none';
        emailValue.style.display = 'inline';
      } else {
        emailValue.style.display = 'none';
        emailPlaceholder.style.display = 'inline-block';
      }
    }

    const phoneValue = $('#contact-phone-value');
    const phonePlaceholder = $('#contact-phone-placeholder');
    if (phoneValue && phonePlaceholder) {
      if (s.phone) {
        phoneValue.textContent = s.phone;
        phonePlaceholder.style.display = 'none';
        phoneValue.style.display = 'inline';
      } else {
        phoneValue.style.display = 'none';
        phonePlaceholder.style.display = 'inline-block';
      }
    }

    const addressValue = $('#contact-address-value');
    const addressPlaceholder = $('#contact-address-placeholder');
    if (addressValue && addressPlaceholder) {
      if (s.address) {
        addressValue.textContent = s.address;
        addressPlaceholder.style.display = 'none';
        addressValue.style.display = 'inline';
      } else {
        addressValue.style.display = 'none';
        addressPlaceholder.style.display = 'inline-block';
      }
    }

    // Floating WhatsApp button
    initFloatingWA(s);

    // CTA banner buttons
    $all('[data-wa-link]').forEach(function (link) {
      if (s.whatsapp) {
        link.href = STORAGE.formatWhatsAppLink(s.whatsapp, 'Halo CV. AKB, saya ingin konsultasi pengiriman.');
        link.removeAttribute('aria-disabled');
        link.classList.remove('is-disabled');
      } else {
        link.href = '#contact';
        link.setAttribute('aria-disabled', 'true');
      }
    });

    // Footer contact info
    const footerWA = $('#footer-whatsapp');
    if (footerWA) footerWA.textContent = s.whatsapp ? '+' + s.whatsapp : 'Belum dikonfigurasi';
    const footerEmail = $('#footer-email');
    if (footerEmail) footerEmail.textContent = s.email || 'Belum dikonfigurasi';
    const footerAddress = $('#footer-address');
    if (footerAddress) footerAddress.textContent = s.address || 'Belum dikonfigurasi';
  }

  function initFloatingWA(settings) {
    const existing = $('#floating-wa');
    if (existing) existing.remove();
    if (!settings.whatsapp) return;
    const a = el('a', {
      id: 'floating-wa',
      class: 'floating-wa',
      href: STORAGE.formatWhatsAppLink(settings.whatsapp, 'Halo CV. AKB, saya ingin konsultasi tentang pengiriman.'),
      target: '_blank',
      rel: 'noopener noreferrer',
      'aria-label': 'Hubungi CV. AKB via WhatsApp'
    });
    a.appendChild(el('span', { class: 'floating-wa__pulse' }));
    a.appendChild(el('span', { class: 'floating-wa__icon', html: WA_ICON_SVG }));
    document.body.appendChild(a);
  }

  const WA_ICON_SVG = '<svg viewBox="0 0 32 32" fill="currentColor" width="28" height="28" aria-hidden="true">' +
    '<path d="M16.04 4c-6.6 0-12 5.4-12 12 0 2.13.56 4.13 1.6 5.93L4 28l6.27-1.6c1.73.95 3.7 1.6 5.77 1.6 6.6 0 12-5.4 12-12s-5.4-12-12-12zm0 21.93c-1.87 0-3.6-.5-5.13-1.4l-.37-.2-3.7.97.97-3.6-.23-.37c-1-1.6-1.5-3.4-1.5-5.27 0-5.5 4.5-10 10-10s10 4.5 10 10-4.5 9.87-10 9.87zm5.5-7.5c-.3-.13-1.8-.87-2-1-.3-.13-.5-.13-.7.13-.2.3-.87 1-1 1.2-.2.2-.37.2-.67.07-.3-.13-1.27-.47-2.4-1.5-.9-.8-1.5-1.77-1.67-2.07-.2-.3 0-.5.13-.63.13-.13.3-.37.43-.5.13-.13.17-.27.27-.43.13-.2.07-.37 0-.5-.13-.13-.7-1.67-.97-2.27-.27-.6-.5-.5-.7-.5-.13 0-.37 0-.6 0-.2 0-.5.07-.77.37-.27.3-1 1-1 2.4 0 1.4 1 2.77 1.13 2.97.13.2 2 3.13 4.87 4.4.67.3 1.2.5 1.6.6.67.2 1.3.17 1.8.1.5-.07 1.8-.73 2.07-1.43.27-.7.27-1.3.2-1.43-.07-.13-.27-.2-.57-.33z"/>' +
    '</svg>';

  /* ---------- current year in footer ---------- */

  function initYear() {
    $all('[data-year]').forEach(function (n) { n.textContent = new Date().getFullYear(); });
  }

  /* ---------- init ---------- */

  function init() {
    // Ensure seed data is in place even if storage.js init ran before DOM
    STORAGE.init();
    initNav();
    initSmoothScroll();
    initHeaderScroll();
    renderServices();
    renderArticles();
    renderTestimonials();
    hydrateConfigurable();
    initYear();
    initReveal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})(typeof window !== 'undefined' ? window : this);
