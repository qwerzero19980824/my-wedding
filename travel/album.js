'use strict';

const get = id => document.getElementById(id);
const app = get('app');
const track = get('track');
const rail = get('album-rail');
const positions = get('positions');
const prevAlbum = get('prev-album');
const nextAlbum = get('next-album');
const caption = app.querySelector('.album-caption');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const coarsePointer = matchMedia('(pointer: coarse)');
const coverStorage = 'https://my-wedding-poster-library.yuyanp52.workers.dev';
const coverMedia = coverStorage + '/media/assets/';
const hostedCovers = travelAlbums[0]?.photos[0]?.startsWith(coverMedia);

let step = 0;
let caseSize = 0;
let viewportWidth = 0;
let current = -1;
let frame = 0;
let settleFrame = 0;
let settleTarget;
let settleVelocity = 0;
let highlightedCover;
let drag;
let dragSpan = 0;
const releasePauseMs = 50;
const wheelPauseMs = 180;
let browseIdleTimer;
let browsing = false;
let ignorePointerClick = false;
let captionMotion;
let renderedPosition = 0;
let pendingPosition;
let renderedTurn = 0;
let gestureTurn = 0;
let centerFacing = 1;
let lastGestureFrame;
let wheelTravel = 0;
let glide;

function dateText(date) {
  if (!date) return '日期未记录';
  if (date.includes('-')) {
    const [month, day] = date.split('-').map(Number);
    return `${month} 月 ${day} 日`;
  }
  const [year, month] = date.split('.');
  return `${year} 年 ${Number(month)} 月`;
}

function setTime(element, date, label = dateText(date)) {
  if (date) element.dateTime = date.replace('.', '-');
  else element.removeAttribute('datetime');
  element.textContent = label;
}

function iconButton(label, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', label);
  button.addEventListener('click', onClick);
  return button;
}

function buildCase(album, index) {
  const slot = document.createElement('div');
  slot.className = 'slot';
  const button = iconButton(`${album.title}，${album.place}，${dateText(album.date)}`, event => {
    if (event.detail > 0 && ignorePointerClick) return;
    if (Math.round(renderedPosition) === index) {
      openTravelBook(index, button);
    }
    else center(index);
  });
  button.className = 'case';
  button.style.setProperty('--spine-accent', album.accent);
  if (album.lettering.length > 6) button.dataset.longArt = '';

  const face = document.createElement('span');
  face.className = 'face';
  const cover = new Image();
  cover.alt = '';
  cover.decoding = 'async';
  cover.loading = 'lazy';
  // The hosted shelf assigns the image after checking the saved cover.
  if (!hostedCovers) cover.src = album.photos[album.coverIndex];
  cover.draggable = false;
  cover.className = 'cover-image';
  cover.style.setProperty('--focus', album.focus);

  const title = document.createElement('span');
  title.className = 'album-art-type';
  title.setAttribute('aria-hidden', 'true');
  title.textContent = album.lettering;

  const artwork = document.createElement('span');
  artwork.className = 'face-art';
  artwork.append(cover, title);
  const softened = artwork.cloneNode(true);
  softened.classList.add('face-art-soft');
  softened.setAttribute('aria-hidden', 'true');
  face.append(artwork, softened);

  const glow = document.createElement('span');
  glow.className = 'case-glow';
  glow.setAttribute('aria-hidden', 'true');
  // Keep the face first: the book-opening animation clones this child.
  button.append(face, glow);
  for (const side of ['left', 'right']) {
    const spine = document.createElement('span');
    spine.className = `case-spine case-spine-${side}`;
    spine.setAttribute('aria-hidden', 'true');
    const name = document.createElement('span');
    name.className = 'spine-name';
    name.textContent = album.lettering.replace(/\s+/g, ' ');
    const date = document.createElement('time');
    date.className = 'spine-date';
    setTime(date, album.date, album.date || '');
    spine.append(name, date);
    button.append(spine);
  }
  slot.append(button);
  return {slot, button, face};
}

const cases = travelAlbums.map(buildCase);
const openingAlbum = travelAlbums.findIndex(album => album.title === '金字塔');
const dots = travelAlbums.map((album, index) => iconButton('定位到' + album.title, () => center(index)));
rail.append(...cases.map(item => item.slot));
positions.append(...dots);

// When a case is edge-on, the rail or track can receive the tap between its faces.
track.addEventListener('click', event => {
  if (!event.detail || ignorePointerClick || event.target.closest('.case')) return;
  const rect = track.getBoundingClientRect();
  if (Math.abs(event.clientX - (rect.left + rect.width / 2)) > Math.max(22, step / 2)
    || Math.abs(event.clientY - (rect.top + rect.height / 2)) > caseSize / 2) return;
  const index = bounded(Math.round(renderedPosition));
  openTravelBook(index, cases[index].button);
});
get('album-total').textContent = `${travelAlbums.length} 张旅行专辑`;

function bounded(index) {
  return Math.min(cases.length - 1, Math.max(0, index));
}

function focusCover(index) {
  cases[bounded(index)].button.focus({preventScroll: true});
}

function highlightCover(button) {
  if (highlightedCover === button) return;
  highlightedCover?.removeAttribute('data-highlight');
  highlightedCover = button;
  button?.setAttribute('data-highlight', '');
}

function select(index) {
  caption.style.visibility = '';
  prevAlbum.disabled = index === 0;
  nextAlbum.disabled = index === cases.length - 1;
  if (index === current) return;
  const hasSelection = current >= 0;
  current = index;
  const album = travelAlbums[index];
  get('album-title').textContent = album.title;
  get('album-place').textContent = album.place;
  setTime(get('album-date'), album.date);
  app.style.setProperty('--accent', album.accent);
  if (hasSelection && !reducedMotion.matches && !track.classList.contains('is-dragging')) {
    captionMotion?.cancel();
    captionMotion = caption.animate(
      [{opacity: .86, transform: 'translateY(2px)'}, {opacity: 1, transform: 'translateY(0)'}],
      {duration: 115, easing: 'ease-out'},
    );
  }

  cases.forEach(({button}, i) => {
    const selected = i === index;
    button.setAttribute('aria-pressed', String(selected));
    button.setAttribute('aria-description', selected ? '打开相册' : '移至中央');
    button.tabIndex = selected ? 0 : -1;
    dots[i].setAttribute('aria-current', String(selected));
  });
  app.dispatchEvent(new CustomEvent('albumchange', {detail: album}));
}

function easedDistance(distance, range) {
  const progress = Math.min(distance / range, 1);
  return progress * progress * (3 - 2 * progress);
}

// Measured from 录屏展示.MP4, 4.00–4.70 s. Distances are album slots;
// x/y and perspective are in cover widths. Angles continue THROUGH the spine.
// Keeping -90 → -155 (rather than -90 → +25) prevents the premature face flash.
const arrivalKeys = [
  [0,    .0099, -.0021, -155.0784, -6.5719, -2.3506, .9631, 3.3845],
  [.07,  .0287, -.0014, -135.0858, -5.1059, -1.0295, .9612, 3.4283],
  [.20,  .0814, -.0010,  -97.8018, -3.0573,  1.3398, .9598, 3.3911],
  [.26,  .0900, 0,      -90,      -1.0000,  0,      .9600, 3.4200],
  [.32,  .1023, 0,      -85.6100,   .9228, -1.1529, .9612, 3.4600],
  [1,    .6325, 0,      -66.7312,   .2428,  -.2208, .9612, 3.1882],
];

// Monotone cubic tangents keep the measured path C1-continuous, including the
// narrow edge. Compute once; the animation loop only evaluates polynomials.
function interpolateArrival(keys) {
  const tangents = keys.map((key, i) => key.map((_, column) => {
    if (!column || i === 0 || i === keys.length - 1) return 0;
    const before = keys[i - 1], after = keys[i + 1];
    const h0 = key[0] - before[0], h1 = after[0] - key[0];
    const m0 = (key[column] - before[column]) / h0;
    const m1 = (after[column] - key[column]) / h1;
    if (m0 * m1 <= 0) return 0;
    const w0 = 2 * h1 + h0, w1 = h1 + 2 * h0;
    return (w0 + w1) / (w0 / m0 + w1 / m1);
  }));

  return function sample(distance) {
    const d = Math.max(0, Math.min(1, distance));
    let i = 0;
    while (i < keys.length - 2 && d > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], h = b[0] - a[0];
    const t = (d - a[0]) / h, t2 = t * t, t3 = t2 * t;
    return a.slice(1).map((v, k) => (2 * t3 - 3 * t2 + 1) * v
      + (t3 - 2 * t2 + t) * h * tangents[i][k + 1]
      + (-2 * t3 + 3 * t2) * b[k + 1]
      + (t3 - t2) * h * tangents[i + 1][k + 1]);
  };
}

// The left-hand album moves right, reaches edge-on, then unfolds with its binding
// on the same screen edge as a right-hand album. Both curves share the resting pose.
const arriveFromRight = interpolateArrival(arrivalKeys);
const arriveFromLeft = interpolateArrival(arrivalKeys.map(([d, x, y, yaw, pitch, roll, scale, perspective]) => [
  d, d === 0 ? x : -x, y, yaw < -90 ? 180 + yaw : -yaw,
  yaw < -90 ? -pitch : pitch, d === 0 ? roll : -roll, scale, perspective,
]));

function mix(a, b, t) { return a + (b - a) * t; }
function angleNear(angle, reference) {
  // The same artwork is printed on both sides. Unwrap each case independently
  // so reversing a gesture never makes it spin through an unnecessary front.
  return angle + 180 * Math.round((reference - angle) / 180);
}

function renderCases(position, sweep = renderedTurn, blend) {
  if (!step) return;
  renderedPosition = position;
  const closest = bounded(Math.round(position));
  if (reducedMotion.matches) { position = closest; sweep = 0; }
  renderedTurn = sweep;
  const translation = `translate3d(${(-position * step).toFixed(3)}px, 0, 0)`;
  if (rail.style.transform !== translation) rail.style.transform = translation;
  const sweepAmount = Math.abs(sweep);
  const arrivingIndex = centerFacing >= 0 ? Math.ceil(position) : Math.floor(position);
  const arrivalDistance = Math.abs(arrivingIndex - position);
  const destinationGate = settleTarget === undefined ? 1
    : 1 - easedDistance(Math.max(0, Math.abs(settleTarget - position) - .8), .4);
  const gather = destinationGate * .30 * (1 - easedDistance(Math.abs(arrivalDistance - .28),
    arrivalDistance > .28 ? .72 : .28));
  // Include a cover-width buffer for incoming 3D poses and the entrance animation.
  const drawDistance = coarsePointer.matches ? Math.ceil((viewportWidth / 2 + caseSize) / step) : Infinity;

  cases.forEach(({slot, button, face}, index) => {
    const distance = index - position, d = Math.abs(distance), side = Math.sign(distance);
    const visible = d <= drawDistance;
    if (slot.visible !== visible) {
      slot.visible = visible;
      slot.classList.toggle('is-offscreen', !visible);
    }
    if (!visible) return;
    const layer = String(Math.max(1, 100 - Math.round(d * 15)));
    if (slot.style.zIndex !== layer) slot.style.zIndex = layer;
    // Distant cases have an identical pose; translate their shared rail only.
    const poseKey = Math.max(-1, Math.min(1, distance));
    if (!blend && slot.lastPose === poseKey && slot.lastTurn === sweep && slot.lastFacing === centerFacing && slot.lastGather === gather && slot.wasBrowsing === browsing) return;
    slot.wasBrowsing = browsing;
    slot.lastPose = blend ? undefined : poseKey; slot.lastTurn = sweep; slot.lastFacing = centerFacing; slot.lastGather = gather;

    const outward = easedDistance(d, 1), prominence = (1 - outward) * (1 - sweepAmount);
    const incoming = Math.max(0, side * centerFacing);

    // Opposite covers close toward their standing pose as the incoming one opens.
    let yaw = mix(24.9216, -side * 66.7312, outward);
    let pitch = mix(6.5719, .2428, outward);
    let roll = mix(-2.3506, -.2208, outward);
    let x = side * (.6325 * Math.sin(Math.min(d, 1) * Math.PI / 2))
      + .0099 * (1 - outward);
    let y = -.0021 * (1 - outward);
    let scale = mix(.9631, .9612, outward), perspective = mix(3.3845, 3.1882, outward);
    if (incoming) {
      const measured = side > 0 ? arriveFromRight(d) : arriveFromLeft(d);
      yaw = mix(angleNear(yaw, measured[2]), measured[2], incoming);
      const isBack = Math.abs(measured[2]) > 90;
      pitch = mix(pitch, isBack ? -measured[3] : measured[3], incoming);
      roll = mix(roll, measured[4], incoming);
      x = mix(x, measured[0], incoming);
      y = mix(y, measured[1], incoming);
      scale = mix(scale, measured[5], incoming);
      perspective = mix(perspective, measured[6], incoming);
    }
    // The recording keeps the neighbouring faces visible throughout the swipe.
    if (d > 1) x += side * (d - 1) * step / caseSize;
    // In the reference the neighbours close the gap while the incoming case is
    // edge-on, then move out to make room for the expanded cover.
    if (index !== arrivingIndex) x -= side * gather;
    if (browsing) {
      // The central case stays edge-on as the row slides past (录屏展示, 30.8–31.8 s).
      yaw = -90 + side * 23.2688 * easedDistance(Math.max(0, d - .28), .51);
      pitch = .2428;
      roll = -.2208;
      x = distance * step / caseSize;
      y = 0;
    }
    if (slot.angle !== undefined) yaw = angleNear(yaw, slot.angle);
    let physicalPitch = Math.cos(yaw * Math.PI / 180) < 0 ? -pitch : pitch;
    const start = blend?.poses[index];
    if (start) {
      const amount = blend.amount;
      yaw = mix(start.yaw, angleNear(yaw, start.yaw), amount);
      physicalPitch = mix(start.pitch, physicalPitch, amount);
      roll = mix(start.roll, roll, amount);
      const startX = start.x + (browsing ? (start.position - position) * step / caseSize : 0);
      x = mix(startX, x, amount); y = mix(start.y, y, amount);
      scale = mix(start.scale, scale, amount);
      perspective = mix(start.perspective, perspective, amount);
    }
    slot.angle = yaw;
    slot.pose = {position, x, y, yaw, pitch: physicalPitch, roll, scale, perspective};
    // Rear artwork faces the viewer, keeping titles readable through the turn.
    const back = Math.cos(yaw * Math.PI / 180) < 0;
    if (slot.back !== back) {
      slot.back = back;
      face.style.transform = back ? 'rotateY(180deg)' : '';
    }
    const shift = caseSize * x - distance * step;
    const transform = `translate3d(${shift.toFixed(3)}px, ${(caseSize * y).toFixed(3)}px, 0) perspective(${(caseSize * perspective).toFixed(3)}px) rotateZ(${roll.toFixed(3)}deg) rotateY(${yaw.toFixed(3)}deg) rotateX(${physicalPitch.toFixed(3)}deg) scale(${scale.toFixed(5)})`;
    if (button.style.transform !== transform) button.style.transform = transform;
    const defocus = (easedDistance(Math.max(0, d - .20), 1.28) * (1 - sweepAmount) + .12 * sweepAmount).toFixed(2);
    if (slot.defocus !== defocus) { slot.defocus = defocus; button.style.setProperty('--defocus', defocus); }
    const light = prominence.toFixed(2);
    if (slot.light !== light) { slot.light = light; button.style.setProperty('--prominence', light); }
  });
}

// High-frequency input only replaces the next pose; paint at most once per frame.
function queuePosition(position) {
  pendingPosition = bounded(position);
  requestGesturePaint();
}

function requestGesturePaint() {
  if (!frame) frame = requestAnimationFrame(paintGesture);
}

let gestureTransition;
function capturePoses() {
  return cases.map(({slot}) => slot.visible && slot.pose && ({...slot.pose, position: renderedPosition,
    x: slot.pose.x + (slot.pose.position - renderedPosition) * step / caseSize}));
}

function paintGesture(now) {
  frame = 0;
  if (glide) {
    const t = Math.min(1, Math.max(0, now - glide.started) / glide.duration);
    pendingPosition = bounded(glide.from + glide.distance * t * (2 - t));
    if (t === 1 || pendingPosition === 0 || pendingPosition === cases.length - 1) {
      glide = undefined;
      scheduleBrowseSettle(releasePauseMs);
    }
  }
  const elapsed = lastGestureFrame === undefined ? 16 : Math.max(0, now - lastGestureFrame);
  const remaining = gestureTurn - renderedTurn;
  const sweep = Math.abs(remaining) < .0005 ? gestureTurn
    : renderedTurn + remaining * (1 - Math.exp(-elapsed / 33));
  if (gestureTurn) centerFacing = -gestureTurn;
  paintPendingPosition(now, sweep);
  if (glide || renderedTurn !== gestureTurn || gestureTransition) {
    lastGestureFrame = now;
    requestGesturePaint();
  } else lastGestureFrame = undefined;
}

function flushPosition() {
  cancelAnimationFrame(frame);
  frame = 0;
  lastGestureFrame = undefined;
  if (pendingPosition !== undefined) paintPendingPosition(performance.now(), renderedTurn);
}

function paintPendingPosition(now, sweep) {
  let blend;
  if (gestureTransition) {
    const t = Math.max(0, now - gestureTransition.started) / 105;
    if (t < 1) blend = {poses: gestureTransition.poses, amount: easedDistance(t, 1)};
    else gestureTransition = undefined;
  }
  const position = pendingPosition ?? renderedPosition;
  pendingPosition = undefined;
  renderCases(position, sweep, blend);
  if (browsing) {
    prevAlbum.disabled = position <= 0;
    nextAlbum.disabled = position >= cases.length - 1;
  }
}

function playEntrance() {
  if (reducedMotion.matches) return;
  for (const [index, {slot}] of cases.entries()) {
    const distance = index - current;
    slot.style.setProperty('--entry-delay', `${Math.min(Math.abs(distance), 5) * 32}ms`);
    slot.style.setProperty('--entry-x', String(-Math.sign(distance) * Math.min(Math.abs(distance), 4) * .045));
  }
  track.classList.add('is-entering');
}

function finishEntrance() {
  track.classList.remove('is-entering');
}

function stopSettling() {
  cancelAnimationFrame(settleFrame);
  settleFrame = 0;
  settleTarget = undefined;
  settleVelocity = 0;
  highlightCover();
  track.classList.remove('is-settling');
}

function syncCoverFocus() {
  if (track.contains(document.activeElement)) focusCover(current);
}

function center(index, instant = false, velocity = settleVelocity, fromGesture = false) {
  glide = undefined;
  flushPosition();
  finishEntrance();
  clearTimeout(browseIdleTimer);
  track.classList.remove('is-browsing');
  const target = bounded(index);
  const offset = renderedPosition - target;
  const startTurn = renderedTurn;
  const wasBrowsing = browsing;
  const releaseTurn = fromGesture ? gestureTurn || startTurn : browsing ? 0 : gestureTurn || startTurn;
  browsing = false;
  gestureTransition = undefined;
  const initialPoses = capturePoses();
  const finalFacing = instant ? Math.sign(centerFacing) || 1
    : -Math.sign(releaseTurn || offset) || Math.sign(centerFacing) || 1;
  gestureTurn = 0;
  if (!instant && !reducedMotion.matches && target === settleTarget) return;
  cancelAnimationFrame(settleFrame);

  if (instant || reducedMotion.matches || (Math.abs(offset * step) <= 1 && !velocity && !startTurn && !wasBrowsing)) {
    stopSettling();
    centerFacing = finalFacing;
    renderCases(target, 0);
    select(target);
    return;
  }

  track.classList.add('is-settling');
  settleTarget = target;
  if (!fromGesture) highlightCover(cases[target].button);
  const started = performance.now();
  const duration = fromGesture ? 300 : 460 + Math.min(390, Math.abs(offset) * 50);
  // Longer jumps reserve more of the timeline for opening the incoming cover.
  const pace = fromGesture ? 1 : 1.52 + Math.min(.20, Math.max(0, Math.abs(offset) - 1) * .11);
  const direction = -Math.sign(offset);
  const carry = direction * Math.min(Math.max(0, velocity * direction) / pace, 2 * Math.abs(offset) / duration);
  const browseTurn = !fromGesture && !startTurn && Math.abs(offset) > 1.5 ? Math.sign(offset) * .52 : 0;

  function settle(now) {
    const time = Math.min(1, Math.max(0, now - started) / duration);
    const travelTime = 1 - (1 - time) ** pace;
    const remaining = 1 - travelTime;
    const progress = easedDistance(travelTime, 1);
    const opening = easedDistance(Math.max(0, time - .05), .88);
    centerFacing = finalFacing;
    if (time === 1) {
      stopSettling();
      centerFacing = finalFacing;
      renderCases(target, 0);
      select(target);
      syncCoverFocus();
      return;
    }

    // A continuous curve carries compatible input speed and comes to rest at the centre.
    const position = bounded(target + offset * (1 - progress) + carry * duration * travelTime * remaining ** 2);
    const timeRate = pace * (1 - time) ** (pace - 1);
    settleVelocity = (-offset * 6 * travelTime * remaining / duration + carry * remaining * (1 - 3 * travelTime)) * timeRate;
    const throughRow = browseTurn * easedDistance(time, .27) * (1 - easedDistance(Math.max(0, time - .52), .48));
    // Carry the exact displayed pose into a new route, including interrupted
    // clicks. Crossfade the numeric poses briefly; direction itself stays fixed.
    const blend = fromGesture ? {poses: initialPoses, amount: opening} : time < .24 ? {poses: initialPoses, amount: 1 - (1 - time / .24) ** 3} : undefined;
    renderCases(position, startTurn * (1 - opening) + throughRow, blend);
    if (!fromGesture && Math.abs(target - position) < .13 && Math.abs(renderedTurn) < .23) select(target);
    settleFrame = requestAnimationFrame(settle);
  }

  settleFrame = requestAnimationFrame(settle);
}

function sizeTrack() {
  const actualStep = cases[0].slot.getBoundingClientRect().width;
  const actualSize = cases[0].button.offsetWidth;
  viewportWidth = track.clientWidth;
  if (!actualStep || (actualStep === step && actualSize === caseSize)) return;
  // A resize changes the pointer-to-album distance. End the old gesture before re-centering.
  if (drag) {
    const pointerId = drag.id;
    drag = undefined;
    ignorePointerClick = true;
    track.classList.remove('is-dragging', 'is-tracking');
    if (track.hasPointerCapture(pointerId)) track.releasePointerCapture(pointerId);
  }
  cancelAnimationFrame(frame);
  frame = 0;
  lastGestureFrame = undefined;
  pendingPosition = undefined;
  step = actualStep;
  caseSize = actualSize;
  // Include the distance a tilted cover travels outward, beyond its narrow track slot.
  dragSpan = caseSize * .6325;
  for (const {slot} of cases) slot.lastPose = undefined;
  const initialAlbum = openingAlbum < 0 ? Math.floor(cases.length / 2) : openingAlbum;
  center(settleTarget ?? (browsing ? Math.round(renderedPosition) : current < 0 ? initialAlbum : current), true);
}

track.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || drag || !step) return;
  const touch = event.pointerType === 'touch';
  glide = undefined;
  flushPosition();
  finishEntrance();
  clearTimeout(browseIdleTimer);
  // A finger touching a moving shelf takes ownership of the displayed position immediately.
  const pausedSettle = touch && Boolean(settleFrame);
  if (pausedSettle) stopSettling();
  if (!browsing) gestureTurn = 0;
  wheelTravel = 0;
  track.classList.add('is-tracking');
  if (!touch) highlightCover(event.target.closest('.case') ?? undefined);
  ignorePointerClick = false;
  drag = {id: event.pointerId, x: event.clientX, y: event.clientY, start: renderedPosition,
    lastX: event.clientX, moving: false, touch, pausedSettle, span: touch ? step : dragSpan,
    sampleX: event.clientX, sampleTime: event.timeStamp, velocity: 0};
});

function beginBrowsing() {
  if (browsing) return;
  stopSettling();
  browsing = true;
  caption.style.visibility = 'hidden';
  track.classList.add('is-browsing');
  if (!reducedMotion.matches) gestureTransition = {poses: capturePoses(), started: performance.now()};
}

track.addEventListener('wheel', event => {
  if (event.ctrlKey || drag || !step) return;
  const delta = event.deltaX || (event.shiftKey ? event.deltaY : 0);
  if (!delta) return;
  event.preventDefault();
  finishEntrance();
  glide = undefined;
  if (!browsing) wheelTravel = 0;
  beginBrowsing();
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewportWidth : 1;
  const pixels = delta * unit;
  wheelTravel += pixels;
  if (!gestureTurn || Math.abs(wheelTravel) >= 5) {
    gestureTurn = reducedMotion.matches ? 0 : -Math.sign(wheelTravel);
    wheelTravel = 0;
  }
  queuePosition((pendingPosition ?? renderedPosition) + pixels / dragSpan);
  scheduleBrowseSettle(wheelPauseMs);
}, {passive: false});
function moveDrag(event) {
  if (!drag || drag.id !== event.pointerId) return;
  const distance = event.clientX - drag.x;
  if (!drag.moving) {
    const threshold = drag.touch ? 7 : 4;
    const vertical = Math.abs(event.clientY - drag.y);
    if (drag.touch && Math.max(Math.abs(distance), vertical) >= threshold) ignorePointerClick = true;
    if (Math.abs(distance) < threshold || Math.abs(distance) < vertical * (drag.touch ? .8 : 1)) return;
    drag.start = renderedPosition;
    drag.moving = true;
    if (drag.touch && gestureTransition) gestureTransition = {poses: capturePoses(), started: performance.now()};
    beginBrowsing();
    highlightCover();
    ignorePointerClick = true;
    track.classList.add('is-dragging');
    if (event.type === 'pointermove') track.setPointerCapture(event.pointerId);
  }
  if (drag.touch && event.clientX !== drag.sampleX) {
    const elapsed = event.timeStamp - drag.sampleTime;
    const speed = (drag.sampleX - event.clientX) / drag.span / Math.max(8, elapsed);
    drag.velocity = elapsed > 55 || speed * drag.velocity <= 0 ? speed : mix(drag.velocity, speed, .65);
    drag.sampleX = event.clientX;
    drag.sampleTime = event.timeStamp;
  }
  const position = bounded(drag.start - distance / drag.span);
  if (!reducedMotion.matches && (!gestureTurn || Math.abs(event.clientX - drag.lastX) >= 6)) {
    gestureTurn = Math.sign(event.clientX - drag.lastX);
    drag.lastX = event.clientX;
  }
  queuePosition(position);
}

track.addEventListener('pointermove', moveDrag);

function scheduleBrowseSettle(delay) {
  clearTimeout(browseIdleTimer);
  browseIdleTimer = setTimeout(() => {
    flushPosition();
    center(Math.round(renderedPosition), false, 0, true);
  }, delay);
}

function startTouchGlide(released, event) {
  const velocity = Math.max(-.012, Math.min(.012, released.velocity));
  if (!released.touch || !released.moving || event.type !== 'pointerup' || reducedMotion.matches
    || event.timeStamp - released.sampleTime > 65 || Math.abs(velocity) < .002
    || Math.abs(released.sampleX - released.x) < released.span * .5
    || (velocity < 0 ? renderedPosition <= 0 : renderedPosition >= cases.length - 1)) return false;
  const duration = Math.min(170, 1.3 / Math.abs(velocity));
  glide = {from: renderedPosition, started: performance.now(), duration, distance: velocity * duration / 2};
  requestGesturePaint();
  return true;
}

function endDrag(event) {
  if (!drag || drag.id !== event.pointerId) return;
  // A quick iOS swipe may report its last displacement only with pointerup.
  if (drag.touch && event.type === 'pointerup' && Number.isFinite(event.clientX)) moveDrag(event);
  if (drag.touch && event.type !== 'pointerup') ignorePointerClick = true;
  const released = drag;
  drag = undefined;
  highlightCover();
  if (released.moving) flushPosition();
  track.classList.remove('is-dragging', 'is-tracking');
  if ((browsing || released.pausedSettle) && !startTouchGlide(released, event)) {
    if (browsing && (gestureTransition || renderedTurn !== gestureTurn)) requestGesturePaint();
    scheduleBrowseSettle(releasePauseMs);
  }
}
window.addEventListener('blur', () => {
  if (!drag) return;
  ignorePointerClick = true;
  endDrag({pointerId: drag.id});
});
for (const eventName of ['pointerup', 'pointercancel']) {
  track.addEventListener(eventName, endDrag);
}
track.addEventListener('lostpointercapture', event => {
  // Touch transfers its implicit capture from the cover to the track when dragging starts.
  if (event.target === track) endDrag(event);
});
track.addEventListener('pointerleave', event => {
  if (!track.hasPointerCapture(event.pointerId)) endDrag(event);
});

function arrowOffset(key) {
  return key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0;
}

app.addEventListener('keydown', event => {
  const offset = arrowOffset(event.key);
  if (!offset) return;
  event.preventDefault();
  const focused = cases.findIndex(item => item.button === event.target);
  const next = (browsing ? Math.round(renderedPosition) : focused < 0 ? current : focused) + offset;
  focusCover(next);
  center(next);
});

prevAlbum.onclick = () => center((settleTarget ?? (browsing ? Math.ceil(renderedPosition) : current)) - 1);
nextAlbum.onclick = () => center((settleTarget ?? (browsing ? Math.floor(renderedPosition) : current)) + 1);
reducedMotion.addEventListener('change', () => {
  center(settleTarget ?? (browsing ? Math.round(renderedPosition) : current), true);
});

new ResizeObserver(sizeTrack).observe(track);
sizeTrack();
playEntrance();
