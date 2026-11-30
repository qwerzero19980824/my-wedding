'use strict';

const coverStorage = 'https://my-wedding-poster-library.yuyanp52.workers.dev';
const coverMedia = coverStorage + '/media/assets/';
const hostedCovers = travelAlbums[0]?.photos[0]?.startsWith(coverMedia);
const editCoverButton = get('book-edit');
const coverTools = get('book-cover-tools');
const coverStatus = get('book-cover-status');
const coverButtons = [get('set-cover-first'), get('set-cover-second')];
const coverAuth = get('cover-auth');
const coverPassword = get('cover-password');
const coverAuthStatus = get('cover-auth-status');
const coverAuthSubmit = get('cover-auth-submit');
const coverReads = new Map();

let coverReadTimer;
let editingCovers = false;
let coverToken = '';
let authRequest;
let savingCover = false;
let coverStatusAlbum;

function coverRecord(album) {
  // Each theme identifies one album. Separate objects let different albums be edited concurrently.
  return 'asset-travel-cover-v1-' + travelBooks[album.title].theme;
}

function applyCover(albumIndex, photoIndex) {
  const album = travelAlbums[albumIndex];
  if (album.coverIndex === photoIndex) return;
  album.coverIndex = photoIndex;
  const photo = album.photos[photoIndex];
  for (const image of cases[albumIndex].face.querySelectorAll('.cover-image')) image.src = photo;
  if (book.open && bookAlbum === album) syncCoverTools();
}

async function fetchCover(url, options) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    return await fetch(url, {...options, signal: controller.signal});
  } finally {
    clearTimeout(timeout);
  }
}

async function readCover(albumIndex) {
  const album = travelAlbums[albumIndex];
  const key = coverRecord(album);
  let photo;
  if (hostedCovers) {
    // The existing media route also serves immutable images. Fetch this mutable record fresh.
    const response = await fetchCover(coverMedia + key + '?cover=' + Date.now(), {cache: 'no-store', priority: 'low'});
    if (response.status === 404) return;
    if (!response.ok) throw new Error('Could not read cover');
    photo = (await response.json()).photo;
  } else {
    photo = localStorage.getItem(key);
  }
  const photoIndex = album.photos.indexOf(photo);
  if (photoIndex >= 0) applyCover(albumIndex, photoIndex);
}

function loadCover(albumIndex) {
  if (!coverReads.has(albumIndex)) {
    coverReads.set(albumIndex, readCover(albumIndex).catch(() => {
      if (!savingCover) coverReads.delete(albumIndex);
    }));
  }
  return coverReads.get(albumIndex);
}

function queueNearbyCovers() {
  clearTimeout(coverReadTimer);
  const center = current;
  coverReadTimer = setTimeout(async () => {
    for (const offset of [0, -1, 1, -2, 2, -3, 3, -4, 4]) {
      if (current !== center) return;
      const index = center + offset;
      if (travelAlbums[index]) await loadCover(index);
    }
  }, hostedCovers ? 180 : 0);
}

function syncCoverTools() {
  editCoverButton.textContent = editingCovers ? '完成编辑' : '编辑';
  editCoverButton.setAttribute('aria-pressed', String(editingCovers));
  editCoverButton.disabled = savingCover;
  coverTools.hidden = !editingCovers || !book.open || !flip;
  if (coverTools.hidden) return;
  if (coverStatusAlbum !== bookAlbum) {
    coverStatusAlbum = bookAlbum;
    coverStatus.textContent = '';
  }

  const page = flip.getCurrentPageIndex();
  const dual = flip.getOrientation() === 'landscape' && Boolean(bookLeaves[page + 1]);
  coverButtons.forEach((button, offset) => {
    button.hidden = offset === 1 && !dual;
    if (button.hidden) return;
    const photoIndex = Number(bookLeaves[page + offset].dataset.photoNumber) - 1;
    const selected = photoIndex === bookAlbum.coverIndex;
    const side = dual ? (offset === 0 ? '左页' : '右页') : '';
    button.dataset.photoIndex = photoIndex;
    button.toggleAttribute('data-current', selected);
    button.textContent = side + (selected ? '已是封面' : '设为封面');
    button.disabled = savingCover || busy || selected;
  });
}

function promptCoverAuth(message = '') {
  coverAuthStatus.textContent = message;
  coverAuth.showModal();
  coverPassword.focus();
}

editCoverButton.onclick = () => {
  if (editingCovers) {
    editingCovers = false;
    coverToken = '';
    coverStatus.textContent = '';
    syncCoverTools();
  } else if (hostedCovers) {
    promptCoverAuth();
  } else {
    editingCovers = true;
    syncCoverTools();
  }
};

get('cover-auth-cancel').onclick = () => coverAuth.close();
coverAuth.addEventListener('close', () => {
  authRequest?.abort();
  coverPassword.value = '';
});

get('cover-auth-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (authRequest) return;
  const token = coverPassword.value;
  coverPassword.value = '';
  coverAuthSubmit.disabled = true;
  coverAuthStatus.textContent = '正在验证…';
  const controller = authRequest = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(coverStorage + '/api/auth', {
      cache: 'no-store',
      headers: {Authorization: 'Bearer ' + token},
      signal: controller.signal,
    });
    if (!coverAuth.open) return;
    if (response.status === 401) {
      coverAuthStatus.textContent = '编辑口令不正确，请重试。';
      coverPassword.focus();
      return;
    }
    if (!response.ok || !(await response.json()).ok) throw new Error('Could not authenticate');
    if (!coverAuth.open || controller.signal.aborted) return;
    coverToken = token;
    editingCovers = true;
    coverAuth.close();
    syncCoverTools();
  } catch {
    if (coverAuth.open) coverAuthStatus.textContent = '无法验证口令，请稍后再试。';
  } finally {
    clearTimeout(timeout);
    authRequest = undefined;
    coverAuthSubmit.disabled = false;
  }
});

async function saveBookCover(photoIndex) {
  if (!editingCovers || !book.open || busy || savingCover) return;
  const album = bookAlbum;
  const albumIndex = travelAlbums.indexOf(album);
  const photo = album.photos[photoIndex];
  if (!photo || photoIndex === album.coverIndex) return;
  const feedback = text => {
    if (book.open && bookAlbum === album) coverStatus.textContent = text;
  };

  savingCover = true;
  feedback('正在保存…');
  syncCoverTools();
  try {
    await loadCover(albumIndex);
    const key = coverRecord(album);
    if (hostedCovers) {
      const response = await fetchCover(coverStorage + '/api/assets/' + key, {
        method: 'PUT',
        headers: {Authorization: 'Bearer ' + coverToken, 'Content-Type': 'application/json'},
        body: JSON.stringify({photo}),
      });
      if (response.status === 401) {
        editingCovers = false;
        coverToken = '';
        if (book.open) promptCoverAuth('编辑会话已失效，请重新输入口令。');
        return;
      }
      if (!response.ok || (await response.json()).id !== key) throw new Error('Could not save cover');
    } else {
      localStorage.setItem(key, photo);
    }
    applyCover(albumIndex, photoIndex);
    feedback('已设为封面');
  } catch {
    feedback('保存失败，请重试。');
  } finally {
    savingCover = false;
    syncCoverTools();
  }
}

for (const button of coverButtons) button.onclick = () => saveBookCover(Number(button.dataset.photoIndex));
book.addEventListener('bookpagechange', syncCoverTools);
app.addEventListener('albumchange', queueNearbyCovers);
if (current >= 0) queueNearbyCovers();
