'use strict';

const editCoverButton = get('book-edit');
const coverTools = get('book-cover-tools');
const coverStatus = get('book-cover-status');
const coverButtons = [get('set-cover-first'), get('set-cover-second')];
const coverAuth = get('cover-auth');
const coverPassword = get('cover-password');
const coverAuthStatus = get('cover-auth-status');
const coverAuthSubmit = get('cover-auth-submit');
const coverCacheKey = 'travel-cloud-covers-v1';
const defaultCoverIndexes = travelAlbums.map(album => album.coverIndex);
const coverReads = new Map();
const resolvedCovers = new Set();
const coverWrites = new Map();

let coverRefresh;
let coverRevision = 0;
let useIndividualCoverReads = false;
let editingCovers = false;
let coverToken = '';
let authRequest;
let savingCoverIndex;
let coverStatusAlbum;

function coverRecord(album) {
  // Each theme identifies one album. Separate objects let different albums be edited concurrently.
  return 'asset-travel-cover-v1-' + travelBooks[album.title].theme;
}

function applyCover(albumIndex, photoIndex) {
  const album = travelAlbums[albumIndex];
  album.coverIndex = photoIndex;
  const photo = album.photos[photoIndex];
  const thumbnail = hostedCovers ? photo.replace(/\/asset-travel-([a-f0-9]{64})$/, '/asset-travel-thumb-v1-$1') : photo;
  for (const image of cases[albumIndex].face.querySelectorAll('.cover-image')) {
    if (image.dataset.coverPhoto === photo) continue;
    image.dataset.coverPhoto = photo;
    image.onerror = thumbnail === photo ? null : () => {
      image.onerror = null;
      image.src = photo;
    };
    image.src = thumbnail;
  }
  if (book.open && bookAlbum === album) syncCoverTools();
}

function recoverCachedCovers() {
  if (!hostedCovers) return;
  try {
    const cache = JSON.parse(localStorage.getItem(coverCacheKey));
    travelAlbums.forEach((album, index) => {
      const photoIndex = album.photos.indexOf(cache?.[coverRecord(album)]);
      if (photoIndex < 0) return;
      resolvedCovers.add(index);
      applyCover(index, photoIndex);
    });
  } catch {}
}

function storeCoverCache() {
  if (!hostedCovers) return;
  try {
    const entries = [...resolvedCovers].map(index => {
      const album = travelAlbums[index];
      return [coverRecord(album), album.photos[album.coverIndex]];
    });
    localStorage.setItem(coverCacheKey, JSON.stringify(Object.fromEntries(entries)));
  } catch {}
}

async function fetchCover(url, options, timeoutMs = 12000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {...options, signal: controller.signal});
  } finally {
    clearTimeout(timeout);
  }
}

async function retryCoverRead(read) {
  try {
    return await read();
  } catch {
    await new Promise(resolve => setTimeout(resolve, 650));
    return read();
  }
}

async function readCover(albumIndex) {
  const album = travelAlbums[albumIndex];
  const key = coverRecord(album);
  let photo;
  if (hostedCovers) {
    // The existing media route also serves immutable images. Fetch this mutable record fresh.
    photo = await retryCoverRead(async () => {
      const response = await fetchCover(coverMedia + key + '?cover=' + Date.now(), {cache: 'no-store'}, 4000);
      if (response.status === 404) return;
      if (!response.ok) throw new Error('Could not read cover');
      return (await response.json()).photo;
    });
  } else {
    photo = localStorage.getItem(key);
  }
  return album.photos.indexOf(photo);
}

function loadCover(albumIndex, refresh) {
  const pending = coverReads.get(albumIndex);
  if (pending) return pending;
  if (albumIndex === savingCoverIndex || (!refresh && resolvedCovers.has(albumIndex))) return;

  const request = readCover(albumIndex)
    .then(photoIndex => {
      resolvedCovers.add(albumIndex);
      applyCover(albumIndex, photoIndex >= 0 ? photoIndex : defaultCoverIndexes[albumIndex]);
    })
    .catch(() => {
      if (!resolvedCovers.has(albumIndex)) applyCover(albumIndex, defaultCoverIndexes[albumIndex]);
    })
    .finally(() => coverReads.delete(albumIndex));
  coverReads.set(albumIndex, request);
  return request;
}

function refreshShelfCovers(refresh = false) {
  if (coverRefresh) return coverRefresh;
  coverRefresh = refreshCoverChoices(refresh)
    .finally(() => { coverRefresh = undefined; });
  return coverRefresh;
}

async function refreshCoverChoices(refresh) {
  if (hostedCovers && !useIndividualCoverReads) {
    const revision = coverRevision;
    try {
      const covers = await retryCoverRead(async () => {
        const response = await fetchCover(coverStorage + '/api/travel-covers', {cache: 'no-store'}, 4000);
        if ([401, 404, 405].includes(response.status)) return null;
        if (!response.ok) throw new Error('Could not read cover catalog');
        const data = (await response.json()).covers;
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid cover catalog');
        return data;
      });
      if (covers) {
        travelAlbums.forEach((album, index) => {
          if (index === savingCoverIndex || (coverWrites.get(index) ?? 0) > revision) return;
          const photoIndex = album.photos.indexOf(covers[coverRecord(album)]);
          resolvedCovers.add(index);
          applyCover(index, photoIndex >= 0 ? photoIndex : defaultCoverIndexes[index]);
        });
        storeCoverCache();
        return;
      }
      useIndividualCoverReads = true;
    } catch {
      travelAlbums.forEach((album, index) => {
        if (!resolvedCovers.has(index) && index !== savingCoverIndex) applyCover(index, defaultCoverIndexes[index]);
      });
      return;
    }
  }

  const remaining = new Set(travelAlbums.keys());

  async function readNextCover() {
    while (remaining.size) {
      const center = settleTarget ?? renderedPosition;
      let nearest;
      for (const index of remaining) {
        if (nearest === undefined || Math.abs(index - center) < Math.abs(nearest - center)) nearest = index;
      }
      remaining.delete(nearest);
      await loadCover(nearest, refresh || useIndividualCoverReads);
    }
  }

  // Older Worker deployments can still serve the per-album settings.
  await Promise.all(Array.from({length: hostedCovers ? 6 : 1}, readNextCover));
  storeCoverCache();
}

function syncCoverTools() {
  const savingCover = savingCoverIndex !== undefined;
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
  const coverKnown = resolvedCovers.has(travelAlbums.indexOf(bookAlbum));
  coverButtons.forEach((button, offset) => {
    button.hidden = offset === 1 && !dual;
    if (button.hidden) return;
    const photoIndex = Number(bookLeaves[page + offset].dataset.photoNumber) - 1;
    const selected = coverKnown && photoIndex === bookAlbum.coverIndex;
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
  if (!editingCovers || !book.open || busy || savingCoverIndex !== undefined) return;
  const album = bookAlbum;
  const albumIndex = travelAlbums.indexOf(album);
  const photo = album.photos[photoIndex];
  if (!photo || (resolvedCovers.has(albumIndex) && photoIndex === album.coverIndex)) return;
  const feedback = text => {
    if (book.open && bookAlbum === album) coverStatus.textContent = text;
  };

  savingCoverIndex = albumIndex;
  feedback('正在保存…');
  syncCoverTools();
  try {
    // Finish any earlier read before writing, and suppress fresh reads until the save ends.
    await coverReads.get(albumIndex);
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
    coverWrites.set(albumIndex, ++coverRevision);
    resolvedCovers.add(albumIndex);
    applyCover(albumIndex, photoIndex);
    storeCoverCache();
    feedback('已设为封面');
  } catch {
    feedback('保存失败，请重试。');
  } finally {
    savingCoverIndex = undefined;
    if (!resolvedCovers.has(albumIndex)) loadCover(albumIndex);
    syncCoverTools();
  }
}

for (const button of coverButtons) button.onclick = () => saveBookCover(Number(button.dataset.photoIndex));
book.addEventListener('bookpagechange', syncCoverTools);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') refreshShelfCovers(true);
});
window.addEventListener('pageshow', event => {
  if (event.persisted) refreshShelfCovers(true);
});
window.addEventListener('online', () => refreshShelfCovers(true));
recoverCachedCovers();
refreshShelfCovers();
