import './style.css';
import { createStation } from './station3d.js';
import { DEFAULT_VIEW, VIEWS } from './scene/views.js';
import { BAND_COLORS } from './scene/materials.js';

const params = new URLSearchParams(window.location.search);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = window.matchMedia('(hover: none)').matches;
if (touch) document.getElementById('hint').textContent = 'Arraste para girar · pinça para aproximar';

const requestedView = VIEWS[params.get('view')] ? params.get('view') : null;
const requestedBand = BAND_COLORS[params.get('band')] ? params.get('band') : 'royal';
const viewButtons = [...document.querySelectorAll('[data-view]')];
const bandButtons = [...document.querySelectorAll('[data-band]')];
const press = (buttons, active) => buttons.forEach((button) => button.setAttribute('aria-pressed', String(button === active)));

createStation(document.querySelector('canvas'), { reduced, touch, standalone: true, view: requestedView, band: requestedBand }).then((station) => {
  document.querySelector('.mq').classList.add('is-loaded');
  press(viewButtons, viewButtons.find((button) => button.dataset.view === (requestedView ?? DEFAULT_VIEW)));
  press(bandButtons, bandButtons.find((button) => button.dataset.band === requestedBand));

  viewButtons.forEach((button) =>
    button.addEventListener('click', () => {
      station.setView(button.dataset.view);
      press(viewButtons, button);
    }),
  );
  bandButtons.forEach((button) =>
    button.addEventListener('click', () => {
      station.setBandColor(button.dataset.band);
      press(bandButtons, button);
    }),
  );
  const stage = document.querySelector('.mq__stage');
  ['pointerdown', 'wheel'].forEach((type) => stage.addEventListener(type, () => press(viewButtons, null), { passive: true }));

  const sync = () => (document.hidden ? station.stop() : station.start());
  document.addEventListener('visibilitychange', sync);
  sync();
  if (params.has('debug')) window.__station = station;
});
