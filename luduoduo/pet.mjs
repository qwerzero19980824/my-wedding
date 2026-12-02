import {CatRenderer} from './rig-renderer.js?v=14';
import {REST_SHEET, restBox} from './rest-frames.mjs?v=13';
import {Purr} from './purr.mjs';

const stage = document.querySelector('#pet-stage');
const canvas = document.querySelector('#pet-cat');
const marker = document.querySelector('#contact');
const status = document.querySelector('#pet-feedback');
const loading = document.querySelector('#pet-loading');
const sound = document.querySelector('#pet-sound');
const night = document.querySelector('#pet-night');
const expand = document.querySelector('#pet-expand');
const buttons = [...document.querySelectorAll('[data-stroke]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const purr = new Purr();
const neutral = {x:0, y:0, breath:0, ear:0};
const eyes = {x:0, y:0, blink:0, pupil:0};
const zones = {
  head: {x:.79, y:.36, rx:.18, ry:.30, message:'多多低了低头，任你轻摸。'},
  tail: {x:.23, y:.81, rx:.21, ry:.13, message:'多多轻轻动了动尾巴。'},
  back: {x:.42, y:.50, rx:.34, ry:.35, message:'多多放松地趴着，让你顺顺背。'}
};
const frame = 3;
const [left, top, width, height] = REST_SHEET.rects[frame];
const tile = [(left+.5)/REST_SHEET.width, (top+.5)/REST_SHEET.height,
  (width-1)/REST_SHEET.width, (height-1)/REST_SHEET.height];

let renderer, sheet, observer, box;
let pointerId = null;
let contact = null;
let strokeButton = null;
let soundEnabled = false;
let strength = 0;
let last = 0;
let raf = 0;
let breath = 0;
let soundChange = 0;
const deformation = {x:.42, y:.5, amount:0, direction:0};

function schedule() {
  if (sheet && !document.hidden && !raf) raf = requestAnimationFrame(paint);
}

function paint(now) {
  raf = 0;
  const dt = last ? Math.min(.05, (now-last)/1000) : 0;
  last = now;
  if (strokeButton) {
    const progress = (now-strokeButton.start)/850;
    if (progress >= 1) {
      strokeButton = null;
      endContact();
    } else {
      const area = zones[strokeButton.zone];
      contactAt(area.x + Math.sin(progress*Math.PI*2)*area.rx*.46, area.y, strokeButton.zone, 1);
    }
  }
  const active = contact && now-contact.time < 180;
  const target = active ? .28 + contact.speed*.72 : 0;
  const blend = 1-Math.exp(-dt*14);
  strength += (target-strength)*blend;
  if (contact) {
    deformation.x += (contact.x-deformation.x)*blend;
    deformation.y += (contact.y-deformation.y)*blend;
    deformation.direction += (contact.direction-deformation.direction)*blend;
  }
  deformation.amount = reduced.matches ? 0 : strength;
  breath += dt*1.65;
  const breathingHeight = box.h*(reduced.matches ? 1 : 1+Math.sin(breath)*.008);
  renderer.clear();
  renderer.draw(sheet.texture, {...box, y:box.y+box.h-breathingHeight, h:breathingHeight}, neutral, eyes,
    {pet:0, startle:0, sleep:0, time:now/1000},
    {sprite:true, tile, region:{texture:sheet.region, id:frame+1}, stroke:deformation});
  purr.level(soundEnabled && active && contact.zone !== 'tail' ? strength : 0);
  if (!reduced.matches || active || strokeButton || strength > .01) schedule();
  else last = 0;
}

function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.resize(w, h, Math.min(devicePixelRatio || 1, 2));
  box = restBox(frame, w*.5, h*.72, Math.min(w*.84, h*1.24));
  schedule();
}

function contactAt(x, y, zone, speed) {
  const direction = contact ? Math.max(-1, Math.min(1, (x-contact.x)*22)) : 0;
  if (!contact) Object.assign(deformation, {x, y, direction});
  contact = {x, y, zone, speed, direction, time:performance.now()};
  if (status.textContent !== zones[zone].message) status.textContent = zones[zone].message;
  marker.hidden = false;
  marker.style.left = `${box.x+x*box.w-12.5}px`;
  marker.style.top = `${box.y+y*box.h-12.5}px`;
  stage.dataset.contact = zone;
  schedule();
}

function endContact() {
  contact = null;
  marker.hidden = true;
  delete stage.dataset.contact;
  purr.level(0);
  if (status.textContent !== '多多趴着休息。') status.textContent = '多多趴着休息。';
}

function sample(event) {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX-rect.left-box.x)/box.w;
  const y = (event.clientY-rect.top-box.y)/box.h;
  const zone = Object.keys(zones).find(key => {
    const {x:cx, y:cy, rx, ry} = zones[key];
    return Math.hypot((x-cx)/rx, (y-cy)/ry) < 1;
  });
  if (!zone) { endContact(); return; }
  const speed = contact ? Math.min(1, Math.hypot(x-contact.x, y-contact.y)*16) : .25;
  contactAt(x, y, zone, speed);
}

function stopPointer() {
  if (pointerId !== null && stage.hasPointerCapture(pointerId)) stage.releasePointerCapture(pointerId);
  pointerId = null;
  endContact();
}

const events = new AbortController();
const on = (target, event, handler) => target.addEventListener(event, handler, {signal:events.signal});
on(stage, 'pointerdown', event => {
  if (!sheet || !event.isPrimary || event.button !== 0 || event.target.closest('button')) return;
  strokeButton = null;
  sample(event);
  if (!contact) return;
  pointerId = event.pointerId;
  stage.setPointerCapture(pointerId);
});
on(stage, 'pointermove', event => {
  if (!sheet || event.target.closest('button')) return;
  if (event.pointerId !== pointerId && (event.pointerType !== 'mouse' || event.buttons !== 0)) return;
  strokeButton = null;
  sample(event);
});
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  on(stage, event, input => { if (pointerId === input.pointerId) stopPointer(); });
}
on(stage, 'pointerleave', () => { if (pointerId === null && !strokeButton) endContact(); });
on(window, 'blur', () => { strokeButton = null; stopPointer(); });
for (const button of buttons) {
  on(button, 'click', () => { strokeButton = {zone:button.dataset.stroke, start:performance.now()}; schedule(); });
}
on(sound, 'click', async () => {
  const ticket = ++soundChange;
  const enabled = sound.getAttribute('aria-pressed') !== 'true';
  sound.setAttribute('aria-pressed', String(enabled));
  sound.textContent = enabled ? '呼噜声：开' : '呼噜声：关';
  if (!enabled) { soundEnabled = false; purr.level(0); return; }
  const available = await purr.enable();
  if (ticket !== soundChange) return;
  soundEnabled = available;
  if (!available) {
    sound.setAttribute('aria-pressed', 'false');
    sound.textContent = '呼噜声不可用';
  }
});
on(night, 'click', () => night.setAttribute('aria-pressed', String(document.body.classList.toggle('night'))));
on(expand, 'click', () => expand.setAttribute('aria-pressed', String(document.body.classList.toggle('immersive'))));
on(document, 'keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('immersive')) expand.click();
});
on(document, 'visibilitychange', () => {
  if (document.hidden) {
    strokeButton = null;
    stopPointer();
    cancelAnimationFrame(raf);
    raf = last = 0;
  } else schedule();
});
on(reduced, 'change', schedule);
on(window, 'pagehide', event => {
  if (event.persisted) return;
  events.abort();
  observer?.disconnect();
  cancelAnimationFrame(raf);
  purr.close();
  renderer?.destroy();
});

try {
  renderer = new CatRenderer(canvas);
  sheet = await renderer.load(REST_SHEET.file, {regions:REST_SHEET.rects});
  if (!events.signal.aborted) {
    observer = new ResizeObserver(resize);
    observer.observe(stage);
    resize();
    loading.hidden = true;
    for (const button of [...buttons, sound]) button.disabled = false;
  }
} catch (error) {
  loading.textContent = `多多暂时没能加载。${error.message}`;
}
