'use strict';

const book = get('book');
const bookScene = book.querySelector('.book-scene');
const bookControls = [...book.querySelectorAll('.book-header, .book-footer')];
const bookStage = get('book-stage');
const bookBack = get('close-book');
const bookPrev = get('book-prev');
const bookNext = get('book-next');
const pageText = get('book-page');
const readingStorageKey = 'travel-reading-positions-v1';
const readingPositions = new Map();

try {
  const saved = JSON.parse(localStorage.getItem(readingStorageKey));
  for (const [title, page] of Object.entries(saved ?? {})) {
    if (Number.isInteger(page) && page >= 0) readingPositions.set(title, page);
  }
} catch {}

let bookAlbum;
let edition;
let bookOpener;
let bookSourceCase;
let flip;
let dimensions;
let bookLeaves = [];
let busy = false;
let pageTouch;
let coverMotion;
let pagePreviewTimer;
let pagePreviews = new Map();

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function photoSource(album, bookEdition, number) {
  return bookEdition.artwork?.[number] ?? album.photos[number - 1];
}

function readingPage(album) {
  return Math.max(0, Math.min(album.photos.length - 1, readingPositions.get(album.title) ?? 0));
}

function rememberReadingPage(title, page) {
  if ((readingPositions.get(title) ?? 0) === page) return;
  readingPositions.set(title, page);
  try {
    localStorage.setItem(readingStorageKey, JSON.stringify(Object.fromEntries(readingPositions)));
  } catch {}
}

function prepareOpeningSpread(album) {
  clearTimeout(pagePreviewTimer);
  pagePreviewTimer = setTimeout(() => {
    const firstPage = readingPage(album);
    const spreadStart = firstPage - firstPage % 2;
    pagePreviews = new Map(bookPhotoNumbers(album).slice(spreadStart, spreadStart + 2).map(number => {
      const source = photoSource(album, travelBooks[album.title], number);
      const image = new Image();
      image.src = source;
      image.decode().catch(() => {});
      return [source, image];
    }));
  }, 150);
}

function photoLeaf(photoNumber, index) {
  const leaf = el('article', 'paper-leaf photo-leaf');
  const layouts = ['center', 'high', 'low', 'right', 'left', 'offset'];
  leaf.dataset.photoNumber = photoNumber;
  leaf.dataset.layout = layouts[index % layouts.length];
  leaf.dataset.sheet = index % 2 ? 'a' : 'b';

  const source = photoSource(bookAlbum, edition, photoNumber);
  const image = pagePreviews.get(source) ?? new Image();
  pagePreviews.delete(source);
  const customPaper = edition.artwork?.[photoNumber];
  image.alt = `${bookAlbum.title} · 照片 ${photoNumber}`;
  image.draggable = false;
  image.decoding = 'async';
  image.dataset.source = source;
  if (customPaper) {
    leaf.classList.add('with-artwork');
    image.className = 'paper-artwork';
    leaf.append(image);
  } else {
    const figure = el('figure', 'paper-figure');
    const mount = el('div', 'paper-mount');
    const slip = el('span', 'paper-slip');
    slip.setAttribute('aria-hidden', 'true');
    mount.append(image);
    figure.append(slip, mount);
    leaf.append(figure);
  }
  return leaf;
}

function warmBookPages(page) {
  for (const leaf of bookLeaves.slice(Math.max(0, page - 3), page + 6)) {
    const image = leaf.querySelector('img');
    if (!image.hasAttribute('src')) image.src = image.dataset.source;
  }
}

function sizeBook() {
  const columns = bookStage.clientWidth < 740 ? 1 : 2;
  const width = Math.max(1, Math.floor(Math.min(
    445, (bookStage.clientWidth - 12) / columns, (bookStage.clientHeight - 14) * .75,
  )));
  return {columns, width, height: Math.round(width * 4 / 3)};
}

function syncPageControls() {
  if (!book.open || !flip) return;
  const page = flip.getCurrentPageIndex();
  const leafCount = bookLeaves.length;
  warmBookPages(page);
  const space = flip.getOrientation() === 'landscape' ? 2 : 1;
  const lastVisible = Math.min(page + space, leafCount);
  const range = space > 1 && page + 1 !== lastVisible ? `${page + 1}–${lastVisible}` : page + 1;
  pageText.textContent = `${range} / ${leafCount} 页`;
  rememberReadingPage(bookAlbum.title, page);
  const unavailable = busy || book.classList.contains('is-cover-moving');
  bookPrev.disabled = unavailable || page === 0;
  bookNext.disabled = unavailable || lastVisible >= leafCount;
  book.dispatchEvent(new Event('bookpagechange'));
}

function mountBook(size) {
  if (flip) flip.destroy();
  const host = el('div', 'book-volume');
  host.style.width = size.width * size.columns + 'px';
  host.style.height = size.height + 'px';
  host.style.setProperty('--leaf-width', size.width + 'px');
  host.style.setProperty('--leaf-height', size.height + 'px');
  host.toggleAttribute('data-single', size.columns === 1);
  bookLeaves = bookPhotoNumbers(bookAlbum).map(photoLeaf);
  host.append(...bookLeaves);
  bookStage.replaceChildren(host);

  const page = readingPage(bookAlbum);
  warmBookPages(page);
  dimensions = size;
  busy = false;
  const player = new St.PageFlip(host, {
    width: size.width,
    height: size.height,
    size: 'fixed',
    usePortrait: true,
    autoSize: false,
    drawShadow: true,
    maxShadowOpacity: .27,
    flippingTime: reducedMotion.matches ? 1 : 700,
    startPage: page,
    showCover: false,
    showPageCorners: true,
    mobileScrollSupport: false,
  });
  flip = player;
  player.on('init', () => {
    if (player === flip) syncPageControls();
  });
  player.on('flip', () => {
    if (player === flip) syncPageControls();
  });
  player.on('changeState', event => {
    if (player !== flip) return;
    busy = event.data !== 'read';
    syncPageControls();
  });
  player.loadFromHTML(bookLeaves);
  syncPageControls();
  return host;
}

function clearCoverMotion() {
  book.classList.remove('is-cover-moving');
  bookStage.inert = false;
  if (coverMotion) {
    const motion = coverMotion;
    coverMotion = undefined;
    motion.sourceCase.classList.remove('is-in-flight');
    motion.animations.forEach(animation => animation.cancel());
    motion.cover.remove();
  }
  syncPageControls();
}

function finishCoverMotion() {
  const closing = coverMotion?.closing;
  clearCoverMotion();
  if (closing && book.open) book.close();
}

function rectInPixels({left, top, width, height}) {
  return {left: left + 'px', top: top + 'px', width: width + 'px', height: height + 'px'};
}

function cloneAlbumFace(source) {
  const front = source.cloneNode(true);
  front.classList.add('book-flight-front');
  front.style.transform = ''; // The carousel may currently display the reverse artwork.
  front.style.borderColor = getComputedStyle(source).borderColor;
  return front;
}

function animateCover(sourceCase, front, origin, host, size, closing = false) {
  const spread = host.getBoundingClientRect();
  const dual = size.columns === 2;
  const start = rectInPixels(origin);
  const landing = rectInPixels({
    left: spread.left + (dual ? size.width : 0),
    top: spread.top,
    width: size.width,
    height: size.height,
  });

  const cover = el('div', 'book-flight');
  const hinge = el('div', 'book-flight-hinge');
  const back = el('div', 'book-flight-back');
  if (dual) {
    const leftLeaf = bookLeaves[flip.getCurrentPageIndex()].cloneNode(true);
    leftLeaf.className = 'paper-leaf photo-leaf';
    leftLeaf.removeAttribute('style');
    back.append(leftLeaf);
  }
  cover.setAttribute('aria-hidden', 'true');
  Object.assign(cover.style, start);
  cover.style.setProperty('--leaf-width', landing.width);
  cover.style.setProperty('--leaf-height', landing.height);
  cover.toggleAttribute('data-long-art', sourceCase.hasAttribute('data-long-art'));
  hinge.append(front, back);
  cover.append(hinge);
  book.append(cover);
  sourceCase.classList.add('is-in-flight');
  book.classList.add('is-cover-moving');
  bookStage.inert = true;

  const options = {duration: closing ? 900 : 1180, fill: 'both', direction: closing ? 'reverse' : 'normal'};
  const fullSpread = 'inset(-32px -32px -40px -32px)';
  const rightPage = dual ? 'inset(-32px -32px -40px 50%)' : fullSpread;
  const hingeTransform = angle => `perspective(${size.width * 5.2}px) rotateY(${angle}deg)`;
  const openAngle = dual ? -180 : -104;
  const animations = [
    bookScene.animate([
      {opacity: 0, easing: 'ease-in-out'}, {opacity: 1, offset: .63}, {opacity: 1},
    ], options),
    host.animate([
      {clipPath: rightPage, opacity: 0},
      {clipPath: rightPage, opacity: 0, offset: .4, easing: 'ease-out'},
      {clipPath: rightPage, opacity: 1, offset: .62},
      {clipPath: rightPage, opacity: 1, offset: .86, easing: 'ease-out'},
      {clipPath: fullSpread, opacity: 1, offset: .95},
      {clipPath: fullSpread, opacity: 1},
    ], options),
    ...bookControls.map(control => control.animate([
      {opacity: 0}, {opacity: 0, offset: .61, easing: 'ease-out'}, {opacity: 1},
    ], options)),
    cover.animate([
      {...start, opacity: 1, easing: 'cubic-bezier(.24,.62,.3,1)'},
      {...landing, opacity: 1, offset: .74},
      {...landing, opacity: 1, offset: .95},
      {...landing, opacity: 0},
    ], options),
    hinge.animate([
      {transform: hingeTransform(0)},
      {transform: hingeTransform(0), offset: .22, easing: 'cubic-bezier(.38,.06,.25,1)'},
      {transform: hingeTransform(openAngle), offset: .95},
      {transform: hingeTransform(openAngle)},
    ], options),
  ];
  const startTime = document.timeline.currentTime;
  for (const animation of animations) animation.startTime = startTime;
  coverMotion = {cover, sourceCase, animations, closing};
  animations.at(-1).onfinish = () => {
    if (coverMotion?.cover === cover) finishCoverMotion();
  };
}

function openTravelBook(index, opener) {
  if (book.open || !travelAlbums[index]) return;
  center(index, true);
  clearTimeout(pagePreviewTimer);
  bookAlbum = travelAlbums[index];
  edition = travelBooks[bookAlbum.title];
  bookOpener = opener;

  const sourceCase = bookSourceCase = cases[index].button;
  const source = sourceCase.firstElementChild;
  const origin = source.getBoundingClientRect();
  const useMotion = !reducedMotion.matches && origin.width > 0 && origin.height > 0 && typeof source.animate === 'function';
  const front = useMotion ? cloneAlbumFace(source) : null;

  book.dataset.theme = edition.theme;
  for (const [key, css] of Object.entries({desk: '--desk', light: '--desk-light', ink: '--desk-ink', paper: '--paper'})) {
    if (edition.palette?.[key]) book.style.setProperty(css, edition.palette[key]);
    else book.style.removeProperty(css);
  }
  for (const side of ['a', 'b']) {
    book.style.setProperty(`--sheet-${side}`, `url("${travelPaper[`${edition.theme}-${side}.webp`]}")`);
  }
  get('book-title').textContent = bookAlbum.title;
  get('book-place').textContent = bookAlbum.place;
  setTime(get('book-date'), bookAlbum.date);
  book.classList.toggle('is-cover-moving', useMotion);

  book.showModal();
  document.body.style.overflow = 'hidden';
  const size = sizeBook();
  const host = mountBook(size);
  if (front) animateCover(sourceCase, front, origin, host, size);
  bookBack.focus({preventScroll: true});
}

function turnPage(offset, corner = 'bottom') {
  if (!flip || busy || coverMotion) return;
  if (offset < 0 && !bookPrev.disabled) flip.flipPrev(corner);
  if (offset > 0 && !bookNext.disabled) flip.flipNext(corner);
}

// Own touch gestures on the photo surface. Capture prevents the book engine
// from also handling the same gesture with its shorter swipe timeout.
bookStage.addEventListener('touchstart', event => {
  event.stopPropagation();
  pageTouch = undefined;
  if (event.touches.length !== 1 || !book.open || !flip || busy || coverMotion) return;
  const {identifier, clientX, clientY} = event.touches[0];
  const stage = bookStage.getBoundingClientRect();
  const corner = clientY < stage.top + stage.height / 2 ? 'top' : 'bottom';
  pageTouch = {identifier, x: clientX, y: clientY, started: event.timeStamp, corner};
}, {capture: true, passive: true});

bookStage.addEventListener('touchmove', event => {
  event.stopPropagation();
  if (event.touches.length !== 1) pageTouch = undefined;
  if (!pageTouch) return;
  const touch = event.touches[0];
  if (touch.identifier !== pageTouch.identifier) return;
  const dx = Math.abs(touch.clientX - pageTouch.x);
  const dy = Math.abs(touch.clientY - pageTouch.y);
  if (event.cancelable && dx >= 8 && dx >= dy) event.preventDefault();
}, {capture: true, passive: false});

bookStage.addEventListener('touchend', event => {
  event.stopPropagation();
  if (!pageTouch) return;
  const gesture = pageTouch;
  pageTouch = undefined;
  const touch = Array.from(event.changedTouches).find(point => point.identifier === gesture.identifier);
  if (!touch || event.touches.length) return;
  if (event.cancelable) event.preventDefault();

  const dx = touch.clientX - gesture.x;
  const distance = Math.abs(dx);
  const vertical = Math.abs(touch.clientY - gesture.y);
  if (distance < 1.2 * vertical) return;
  const threshold = Math.max(18, Math.min(26, dimensions.width * .055));
  const elapsed = Math.max(1, event.timeStamp - gesture.started);
  if (distance >= threshold || (distance >= 14 && distance / elapsed >= .18)) {
    turnPage(dx < 0 ? 1 : -1, gesture.corner);
  }
}, {capture: true, passive: false});

bookStage.addEventListener('touchcancel', event => {
  event.stopPropagation();
  pageTouch = undefined;
}, {capture: true, passive: true});

function requestBookClose() {
  if (!book.open || coverMotion?.closing) return;
  if (reducedMotion.matches) {
    book.close();
    return;
  }
  if (coverMotion) {
    coverMotion.closing = true;
    coverMotion.animations.forEach(animation => animation.reverse());
    return;
  }

  const source = bookSourceCase.firstElementChild;
  const origin = source.getBoundingClientRect();
  const host = bookStage.firstElementChild;
  if (!flip || !host || !origin.width || !origin.height || typeof source.animate !== 'function') {
    book.close();
    return;
  }
  if (busy) flip.getRender().finishAnimation();
  animateCover(bookSourceCase, cloneAlbumFace(source), origin, host, dimensions, true);
}

bookPrev.onclick = () => turnPage(-1);
bookNext.onclick = () => turnPage(1);
bookBack.onclick = requestBookClose;
book.addEventListener('cancel', event => {
  event.preventDefault();
  requestBookClose();
});
book.addEventListener('keydown', event => {
  const offset = arrowOffset(event.key);
  if (!offset) return;
  event.preventDefault();
  turnPage(offset);
});
book.addEventListener('close', () => {
  if (book.open) return;
  pageTouch = undefined;
  clearCoverMotion();
  if (flip) {
    flip.destroy();
    flip = undefined;
  }
  bookStage.replaceChildren();
  bookLeaves = [];
  document.body.style.overflow = '';
  prepareOpeningSpread(bookAlbum);
  bookOpener?.focus({preventScroll: true});
});

new ResizeObserver(() => {
  if (!book.open || !dimensions) return;
  const size = sizeBook();
  if (dimensions.width === size.width && dimensions.columns === size.columns) return;
  pageTouch = undefined;
  finishCoverMotion();
  if (book.open) mountBook(size);
}).observe(bookStage);

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) finishCoverMotion();
  if (flip) flip.getSettings().flippingTime = reducedMotion.matches ? 1 : 700;
});

app.addEventListener('albumchange', event => prepareOpeningSpread(event.detail));
if (current >= 0) prepareOpeningSpread(travelAlbums[current]);
