(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const menu = $('.menu-toggle');
  menu?.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    $('.site-nav').classList.toggle('open', open);
  });
  const chat = $('.chat-toggle'),
    panel = $('.chat-panel');
  const setChat = open => {
    panel.hidden = !open;
    chat.setAttribute('aria-expanded', String(open));
  };
  chat?.addEventListener('click', () => setChat(panel.hidden));
  $('.chat-close')?.addEventListener('click', () => setChat(false));
  let gallery = [],
    mediaIndex = 0;
  const dialog = $('#lightbox');
  const viewerImage = $('#lightbox-image');
  const viewerVideo = $('#lightbox-video');
  const closeViewer = $('.lightbox-close');
  const previous = $('.lightbox-prev');
  const next = $('.lightbox-next');
  const stopVideo = () => {
    if (viewerVideo?.hasAttribute('src')) {
      viewerVideo.pause();
      viewerVideo.removeAttribute('src');
      viewerVideo.removeAttribute('poster');
      viewerVideo.load();
    }
  };
  const showMedia = () => {
    const current = gallery[mediaIndex];
    stopVideo();
    viewerImage.hidden = current.video === true;
    if (viewerVideo) viewerVideo.hidden = !current.video;
    if (current.video) {
      viewerVideo.poster = current.poster;
      viewerVideo.src = current.src;
      viewerVideo.setAttribute('aria-label', current.caption);
    } else {
      viewerImage.src = current.src;
      viewerImage.alt = current.caption;
    }
    $('#lightbox-caption').textContent = current.caption;
    previous.hidden = next.hidden = gallery.length < 2;
  };
  const openGallery = (items, index = 0) => {
    gallery = items;
    mediaIndex = index;
    const viewerName = items.some(item => item.video) ? 'media' : 'photo';
    dialog.setAttribute('aria-label', viewerName === 'media' ? 'Media viewer' : 'Photo viewer');
    closeViewer.setAttribute('aria-label', `Close ${viewerName} viewer`);
    previous.setAttribute('aria-label', `Previous ${viewerName}`);
    next.setAttribute('aria-label', `Next ${viewerName}`);
    showMedia();
    dialog.showModal();
  };
  const moveMedia = step => {
    mediaIndex = (mediaIndex + step + gallery.length) % gallery.length;
    showMedia();
  };
  closeViewer?.addEventListener('click', () => dialog.close());
  previous?.addEventListener('click', () => moveMedia(-1));
  next?.addEventListener('click', () => moveMedia(1));
  dialog?.addEventListener('close', stopVideo);
  dialog?.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog?.addEventListener('keydown', event => {
    if (event.target === viewerVideo || gallery.length < 2) return;
    if (event.key === 'ArrowLeft') moveMedia(-1);
    if (event.key === 'ArrowRight') moveMedia(1);
  });
  const mediaFromButton = button => ({
    src: button.dataset.video || button.dataset.photo,
    video: Boolean(button.dataset.video),
    poster: button.dataset.poster,
    caption: button.dataset.caption || ''
  });
  document.querySelectorAll('[data-photo], [data-video]').forEach(button => button.addEventListener('click', () => {
    const selected = mediaFromButton(button);
    const eventMedia = [...(button.closest('.event-row')?.querySelectorAll('.event-image') || [])]
      .map(mediaFromButton);
    const index = eventMedia.findIndex(item => item.src === selected.src);
    if (index >= 0) {
      openGallery(eventMedia, index);
    } else {
      openGallery([selected]);
    }
    if (selected.video) viewerVideo.play().catch(() => {});
  }));
  const slides = window.NYS_DATA?.slides || [];
  let slideIndex = 0;
  const updateSlide = () => {
    const image = $('.slide-image img');
    image.src = slides[slideIndex];
    image.alt = `Noble Youth Society photo ${slideIndex+1} of ${slides.length}`;
    $('.slide-counter').textContent = `${slideIndex+1}/${slides.length}`;
  };
  const moveSlide = step => {
    slideIndex = (slideIndex + step + slides.length) % slides.length;
    updateSlide();
  };
  $('.slide-prev')?.addEventListener('click', () => moveSlide(-1));
  $('.slide-next')?.addEventListener('click', () => moveSlide(1));
  $('.slide-image')?.addEventListener('click', () => openGallery(slides.map((src, i) => ({
    src,
    caption: `Noble Youth Society photo ${i+1} of ${slides.length}`
  })), slideIndex));
  let touchX = 0;
  $('.slideshow')?.addEventListener('touchstart', event => {
    touchX = event.changedTouches[0].clientX;
  }, {
    passive: true
  });
  $('.slideshow')?.addEventListener('touchend', event => {
    const distance = event.changedTouches[0].clientX - touchX;
    if (Math.abs(distance) > 50) moveSlide(distance > 0 ? -1 : 1);
  }, {
    passive: true
  });
  const form = $('#contact-form');
  let message = '';
  form?.addEventListener('submit', event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    message =
      `Name: ${values.name}\nEmail: ${values.email}\nPhone: ${values.phone}\nAddress: ${values.address}\nSubject: ${values.subject}\n\n${values.message}`;
    $('#message-preview').textContent = message;
    $('#email-draft').href =
      `mailto:nobleyouthsociety@gmail.com?subject=${encodeURIComponent(values.subject||'NYS website inquiry')}&body=${encodeURIComponent(message)}`;
    $('#copy-status').textContent = '';
    $('#message-dialog').showModal();
  });
  $('.message-close')?.addEventListener('click', () => $('#message-dialog').close());
  $('#copy-message')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(message);
      $('#copy-status').textContent = 'Copied. Paste it into your email app to send.';
    } catch {
      $('#copy-status').textContent = 'Select and copy the message above.';
    }
  });
  const searchForm = $('#search-form');
  const search = () => {
    const query = $('#search-input').value.trim().toLowerCase();
    const terms = query.split(/\s+/).filter(Boolean);
    const results = terms.length ? (window.NYS_DATA?.search || []).filter(item => terms.every(
      term => (item.title + ' ' + item.text).toLowerCase().includes(term))) : [];
    const container = $('#search-results');
    container.replaceChildren();
    $('#search-summary').textContent = query ?
      `${results.length} result${results.length===1?'':'s'} for “${query}”` :
      'Enter a word or phrase to search.';
    for (const item of results) {
      const article = document.createElement('article');
      article.className = 'search-result';
      const heading = document.createElement('h2');
      const link = document.createElement('a');
      link.href = item.url;
      link.textContent = item.title;
      heading.append(link);
      const p = document.createElement('p');
      const start = Math.max(0, item.text.toLowerCase().indexOf(terms[0]) - 80);
      p.textContent = item.text.slice(start, start + 320) + '…';
      article.append(heading, p);
      container.append(article);
    }
  };
  if (searchForm) {
    $('#search-input').value = new URLSearchParams(location.search).get('q') || '';
    searchForm.addEventListener('submit', event => {
      event.preventDefault();
      search();
    });
    search();
  }
})();
