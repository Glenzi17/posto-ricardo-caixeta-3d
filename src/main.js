import './style.css';
import { createPosto } from './posto3d.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = window.matchMedia('(hover: none)').matches;
if (touch) document.getElementById('hint').textContent = 'Arraste para girar · pinça para aproximar';

const api = createPosto(document.querySelector('canvas'), { reduced, standalone: true });
document.querySelector('.mq').classList.add('is-loaded');
const sync = () => (document.hidden ? api.stop() : api.start());
document.addEventListener('visibilitychange', sync);
sync();
