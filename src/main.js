import './style.css';
import { createStation } from './station3d.js';
import { DEFAULT_VIEW, VIEWS } from './scene/views.js';
import { BAND_COLORS } from './scene/materials.js';
import { TIMES_OF_DAY } from './scene/lighting.js';

const params = new URLSearchParams(window.location.search);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = window.matchMedia('(hover: none)').matches;
if (touch) document.getElementById('hint').textContent = 'Arraste para girar · pinça para aproximar';

const allowed = (value, options, fallback) => (options.includes(value) ? value : fallback);
const requested = {
  view: allowed(params.get('view'), Object.keys(VIEWS), null),
  band: allowed(params.get('band'), Object.keys(BAND_COLORS), 'royal'),
  logos: allowed(params.get('logos'), ['1', '2'], '1'),
  time: allowed(params.get('time'), Object.keys(TIMES_OF_DAY), 'day'),
};

const shell = document.querySelector('.mq');
shell.classList.toggle('is-night', requested.time === 'night');

const press = (group, active) => group.forEach((button) => button.setAttribute('aria-pressed', String(button === active)));
const bind = (attribute, initial, apply) => {
  const group = [...document.querySelectorAll(`[data-${attribute}]`)];
  press(group, group.find((button) => button.dataset[attribute] === initial));
  group.forEach((button) =>
    button.addEventListener('click', () => {
      apply(button.dataset[attribute]);
      press(group, button);
    }),
  );
  return group;
};

createStation(document.querySelector('canvas'), {
  reduced,
  touch,
  standalone: true,
  view: requested.view,
  band: requested.band,
  logos: Number(requested.logos),
  time: requested.time,
}).then((station) => {
  shell.classList.add('is-loaded');
  const viewButtons = bind('view', requested.view ?? DEFAULT_VIEW, (name) => station.setView(name));
  bind('band', requested.band, (name) => station.setBandColor(name));
  bind('logos', requested.logos, (count) => station.setLogoCount(Number(count)));
  bind('time', requested.time, (name) => {
    station.setTimeOfDay(name);
    shell.classList.toggle('is-night', name === 'night');
  });

  const stage = document.querySelector('.mq__stage');
  ['pointerdown', 'wheel'].forEach((type) => stage.addEventListener(type, () => press(viewButtons, null), { passive: true }));

  const sync = () => (document.hidden ? station.stop() : station.start());
  document.addEventListener('visibilitychange', sync);
  sync();
  if (params.has('debug')) window.__station = station;
});
