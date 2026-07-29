(function () {
  'use strict';

  const images = [
    { id: 1,  title: "Misty Peaks",       category: "nature", src: "https://picsum.photos/id/1018/800/600" },
    { id: 2,  title: "Downtown Lights",   category: "city",   src: "https://picsum.photos/id/1015/800/600" },
    { id: 3,  title: "Quiet Portrait",    category: "people", src: "https://picsum.photos/id/1027/800/600" },
    { id: 4,  title: "Forest Trail",      category: "nature", src: "https://picsum.photos/id/1043/800/600" },
    { id: 5,  title: "Skyline Dusk",      category: "city",   src: "https://picsum.photos/id/1031/800/600" },
    { id: 6,  title: "Coastal Cliffs",    category: "nature", src: "https://picsum.photos/id/1039/800/600" },
    { id: 7,  title: "Street Life",       category: "people", src: "https://picsum.photos/id/1012/800/600" },
    { id: 8,  title: "City Bridge",       category: "city",   src: "https://picsum.photos/id/1050/800/600" },
    { id: 9,  title: "Golden Fields",     category: "nature", src: "https://picsum.photos/id/1080/800/600" },
    { id: 10, title: "Candid Smile",      category: "people", src: "https://picsum.photos/id/1025/800/600" },
    { id: 11, title: "Alley Reflections", category: "city",   src: "https://picsum.photos/id/1074/800/600" },
    { id: 12, title: "Mountain Lake",     category: "nature", src: "https://picsum.photos/id/1036/800/600" }
  ];

  // ---------- state (in-memory only; no persistence) ----------
  const state = {
    filter: 'all',
    search: '',
    sort: 'default',
    view: 'grid',
    favorites: new Set(),
    currentIndex: 0,
    slideshowTimer: null,
    slideshowOn: false
  };

  const categories = ['all', ...new Set(images.map(i => i.category))];

  // ---------- element refs ----------
  const gallery = document.getElementById('gallery');
  const filtersEl = document.getElementById('filters');
  const searchInput = document.getElementById('searchInput');
  const sortSelect = document.getElementById('sortSelect');
  const emptyState = document.getElementById('emptyState');
  const galleryStatus = document.getElementById('galleryStatus');
  const toast = document.getElementById('toast');

  const lightbox = document.getElementById('lightbox');
  const lbImageWrap = document.getElementById('lbImageWrap');
  const lbImage = document.getElementById('lbImage');
  const lbSkeleton = document.getElementById('lbSkeleton');
  const lbTitle = document.getElementById('lbTitle');
  const lbCategory = document.getElementById('lbCategory');
  const lbCounter = document.getElementById('lbCounter');
  const lbThumbstrip = document.getElementById('lbThumbstrip');
  const lbFavorite = document.getElementById('lbFavorite');
  const lbSlideshow = document.getElementById('lbSlideshow');
  const lbSlideshowIcon = document.getElementById('lbSlideshowIcon');
  const lbDownload = document.getElementById('lbDownload');

  // ---------- derived data ----------
  function getFiltered() {
    let list = images.slice();

    if (state.filter === 'favorites') {
      list = list.filter(i => state.favorites.has(i.id));
    } else if (state.filter !== 'all') {
      list = list.filter(i => i.category === state.filter);
    }

    if (state.search.trim()) {
      const q = state.search.trim().toLowerCase();
      list = list.filter(i => i.title.toLowerCase().includes(q));
    }

    if (state.sort === 'title-asc') list.sort((a, b) => a.title.localeCompare(b.title));
    else if (state.sort === 'title-desc') list.sort((a, b) => b.title.localeCompare(a.title));
    else if (state.sort === 'category') list.sort((a, b) => a.category.localeCompare(b.category) || a.title.localeCompare(b.title));

    return list;
  }

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove('show'), 1800);
  }

  // ---------- filters ----------
  function renderFilters() {
    const chips = categories.map(cat => {
      const count = cat === 'all' ? images.length : images.filter(i => i.category === cat).length;
      return { key: cat, label: cat[0].toUpperCase() + cat.slice(1), count };
    });
    chips.push({ key: 'favorites', label: 'Favorites', count: state.favorites.size });

    filtersEl.innerHTML = chips.map(c => `
      <button class="filter-btn ${c.key === state.filter ? 'active' : ''}" data-cat="${c.key}">
        ${c.label} <span class="count">${c.count}</span>
      </button>
    `).join('');

    filtersEl.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.filter = btn.dataset.cat;
        renderFilters();
        renderGallery();
      });
    });
  }

  // ---------- gallery grid ----------
  function renderGallery() {
    const visible = getFiltered();

    gallery.classList.toggle('masonry', state.view === 'masonry');
    emptyState.classList.toggle('hidden', visible.length !== 0);
    galleryStatus.textContent = `Showing ${visible.length} of ${images.length} photo${images.length === 1 ? '' : 's'}`;

    gallery.innerHTML = visible.map((img, idx) => {
      const isFav = state.favorites.has(img.id);
      return `
      <div class="gallery-item" data-id="${img.id}" style="animation-delay:${Math.min(idx, 12) * 0.05}s">
        <div class="img-skeleton"></div>
        <img data-src="${img.src}" alt="${img.title}" loading="lazy">
        <div class="fav-icon ${isFav ? 'is-fav' : ''}" data-fav="${img.id}">
          <svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${isFav ? 'filled' : ''}"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"></path></svg>
        </div>
        <div class="zoom-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="11" y1="8" x2="11" y2="14"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>
        </div>
        <div class="item-overlay">
          <div class="info">
            <h3>${img.title}</h3>
            <span>${img.category}</span>
          </div>
        </div>
      </div>
    `;
    }).join('');

    // click to open lightbox
    gallery.querySelectorAll('.gallery-item').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('.fav-icon')) return;
        const id = parseInt(el.dataset.id, 10);
        const idxInVisible = getFiltered().findIndex(i => i.id === id);
        openLightbox(idxInVisible);
      });
    });

    // favorite toggle from grid
    gallery.querySelectorAll('[data-fav]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(parseInt(el.dataset.fav, 10));
      });
    });

    // lazy-load real images + masonry row sizing
    const lazyImgs = gallery.querySelectorAll('img[data-src]');
    const io = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        loadImage(el);
        observer.unobserve(el);
      });
    }, { rootMargin: '200px' });
    lazyImgs.forEach(img => io.observe(img));
  }

  function loadImage(el) {
    el.src = el.dataset.src;
    el.addEventListener('load', () => {
      el.classList.add('loaded');
      const skeleton = el.previousElementSibling;
      if (skeleton && skeleton.classList.contains('img-skeleton')) skeleton.style.display = 'none';
      if (state.view === 'masonry') sizeMasonryItem(el);
    }, { once: true });
  }

  function sizeMasonryItem(imgEl) {
    const item = imgEl.closest('.gallery-item');
    if (!item) return;
    const rowHeight = 10;
    const rowGap = 18;
    const ratio = imgEl.naturalHeight / imgEl.naturalWidth;
    const width = item.getBoundingClientRect().width;
    const height = width * ratio;
    const span = Math.ceil((height + rowGap) / (rowHeight + rowGap));
    item.style.gridRowEnd = `span ${span}`;
  }

  function toggleFavorite(id) {
    if (state.favorites.has(id)) state.favorites.delete(id);
    else state.favorites.add(id);
    renderFilters();
    renderGallery();
    if (lightbox.classList.contains('active')) updateFavoriteButton();
  }

  // ---------- lightbox ----------
  function openLightbox(index) {
    state.currentIndex = index;
    updateLightbox(true);
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    stopSlideshow();
    resetZoom();
    lightbox.classList.remove('active');
    document.body.style.overflow = '';
  }

  function updateFavoriteButton() {
    const visible = getFiltered();
    const img = visible[state.currentIndex];
    if (!img) return;
    const isFav = state.favorites.has(img.id);
    lbFavorite.classList.toggle('active', isFav);
    lbFavorite.querySelector('svg').classList.toggle('filled', isFav);
  }

  function renderThumbstrip(visible) {
    lbThumbstrip.innerHTML = visible.map((img, idx) => `
      <div class="lb-thumb ${idx === state.currentIndex ? 'active' : ''}" data-idx="${idx}">
        <img src="${img.src}" alt="${img.title}" loading="lazy">
      </div>
    `).join('');

    lbThumbstrip.querySelectorAll('.lb-thumb').forEach(el => {
      el.addEventListener('click', () => {
        state.currentIndex = parseInt(el.dataset.idx, 10);
        updateLightbox();
      });
    });

    const active = lbThumbstrip.querySelector('.lb-thumb.active');
    if (active) active.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }

  function updateLightbox(rebuildThumbs) {
    const visible = getFiltered();
    if (visible.length === 0) { closeLightbox(); return; }
    if (state.currentIndex >= visible.length) state.currentIndex = 0;
    if (state.currentIndex < 0) state.currentIndex = visible.length - 1;

    const img = visible[state.currentIndex];
    resetZoom();
    lbSkeleton.classList.remove('hidden');
    lbImage.style.opacity = 0;

    const highRes = img.src.replace('800/600', '1400/1000');
    const loader = new Image();
    loader.onload = () => {
      lbImage.src = highRes;
      lbImage.alt = img.title;
      lbSkeleton.classList.add('hidden');
      lbImage.style.opacity = 1;
    };
    loader.src = highRes;

    lbTitle.textContent = img.title;
    lbCategory.textContent = img.category;
    lbCounter.textContent = `${state.currentIndex + 1} / ${visible.length}`;
    updateFavoriteButton();

    if (rebuildThumbs !== false) renderThumbstrip(visible);
    else {
      lbThumbstrip.querySelectorAll('.lb-thumb').forEach((el, idx) => {
        el.classList.toggle('active', idx === state.currentIndex);
      });
      const active = lbThumbstrip.querySelector('.lb-thumb.active');
      if (active) active.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    }
  }

  function nextImage() {
    const visible = getFiltered();
    state.currentIndex = (state.currentIndex + 1) % visible.length;
    updateLightbox(false);
  }

  function prevImage() {
    const visible = getFiltered();
    state.currentIndex = (state.currentIndex - 1 + visible.length) % visible.length;
    updateLightbox(false);
  }

  // ---------- zoom & pan ----------
  let zoomed = false;
  let dragging = false;
  let startX = 0, startY = 0, curX = 0, curY = 0;

  function resetZoom() {
    zoomed = false;
    curX = 0; curY = 0;
    lbImage.classList.remove('zoomed', 'dragging');
    lbImage.style.transform = '';
  }

  lbImage.addEventListener('click', (e) => {
    if (dragging) return;
    zoomed = !zoomed;
    lbImage.classList.toggle('zoomed', zoomed);
    if (!zoomed) { curX = 0; curY = 0; lbImage.style.transform = ''; }
  });

  lbImage.addEventListener('pointerdown', (e) => {
    if (!zoomed) return;
    dragging = true;
    lbImage.classList.add('dragging');
    startX = e.clientX - curX;
    startY = e.clientY - curY;
    lbImage.setPointerCapture(e.pointerId);
  });

  lbImage.addEventListener('pointermove', (e) => {
    if (!dragging || !zoomed) return;
    curX = e.clientX - startX;
    curY = e.clientY - startY;
    lbImage.style.transform = `scale(1.9) translate(${curX / 1.9}px, ${curY / 1.9}px)`;
  });

  ['pointerup', 'pointercancel', 'pointerleave'].forEach(evt => {
    lbImage.addEventListener(evt, () => {
      dragging = false;
      lbImage.classList.remove('dragging');
    });
  });

  // ---------- swipe navigation (touch) ----------
  let touchStartX = null;
  lbImageWrap.addEventListener('touchstart', (e) => {
    if (zoomed) return;
    touchStartX = e.touches[0].clientX;
  }, { passive: true });

  lbImageWrap.addEventListener('touchend', (e) => {
    if (zoomed || touchStartX === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 50) dx < 0 ? nextImage() : prevImage();
    touchStartX = null;
  });

  // ---------- slideshow ----------
  function startSlideshow() {
    state.slideshowOn = true;
    lbSlideshow.classList.add('active');
    lbSlideshowIcon.innerHTML = '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>';
    state.slideshowTimer = setInterval(nextImage, 2800);
  }

  function stopSlideshow() {
    state.slideshowOn = false;
    lbSlideshow.classList.remove('active');
    lbSlideshowIcon.innerHTML = '<polygon points="5 3 19 12 5 21 5 3"></polygon>';
    clearInterval(state.slideshowTimer);
  }

  function toggleSlideshow() {
    state.slideshowOn ? stopSlideshow() : startSlideshow();
  }

  // ---------- download ----------
  async function downloadCurrent() {
    const visible = getFiltered();
    const img = visible[state.currentIndex];
    if (!img) return;
    try {
      const res = await fetch(lbImage.src);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${img.title.replace(/\s+/g, '-').toLowerCase()}.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Download started');
    } catch (err) {
      window.open(lbImage.src, '_blank');
      showToast('Opened image in a new tab');
    }
  }

  // ---------- event wiring ----------
  searchInput.addEventListener('input', (e) => {
    state.search = e.target.value;
    renderGallery();
  });

  sortSelect.addEventListener('change', (e) => {
    state.sort = e.target.value;
    renderGallery();
  });

  document.querySelectorAll('.view-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.view = btn.dataset.view;
      renderGallery();
    });
  });

  document.getElementById('lbNext').addEventListener('click', nextImage);
  document.getElementById('lbPrev').addEventListener('click', prevImage);
  document.getElementById('lbClose').addEventListener('click', closeLightbox);
  lbFavorite.addEventListener('click', () => {
    const visible = getFiltered();
    const img = visible[state.currentIndex];
    if (img) toggleFavorite(img.id);
  });
  lbSlideshow.addEventListener('click', toggleSlideshow);
  lbDownload.addEventListener('click', downloadCurrent);

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('active')) return;
    if (e.key === 'ArrowRight') nextImage();
    if (e.key === 'ArrowLeft') prevImage();
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'f' || e.key === 'F') lbFavorite.click();
    if (e.key === ' ') { e.preventDefault(); toggleSlideshow(); }
  });

  window.addEventListener('resize', () => {
    if (state.view === 'masonry') {
      gallery.querySelectorAll('img.loaded').forEach(sizeMasonryItem);
    }
  });

  // ---------- init ----------
  renderFilters();
  renderGallery();
})();
