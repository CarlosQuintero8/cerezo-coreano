import './style.css';
import { CherryExperience } from './scene.js';
import { AmbientAudio } from './audio.js';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const audio = new AmbientAudio();
let experience;
let toastTimer;

function toast(message) {
  const element = $('#toast');
  element.textContent = message;
  element.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove('show'), 2600);
}

function updateTour(active) {
  $('#tour-button').setAttribute('aria-pressed', String(active));
  $('#tour-label').textContent = active ? 'Pausar paseo' : 'Iniciar paseo';
}

function updateView(name) {
  $$('.view-button').forEach((button) => {
    const active = button.dataset.view === name;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function setRangeFill(input) {
  input.style.setProperty('--value', `${input.value}%`);
}

async function init() {
  const loading = $('#loading');
  try {
    experience = new CherryExperience($('#scene'), {
      onProgress(progress) {
        $('#loading-progress').style.width = `${Math.round(progress * 100)}%`;
      },
      onExplore() {
        document.body.classList.add('exploring');
      },
      onReset() {
        document.body.classList.remove('exploring');
      },
      onTourChange: updateTour,
      onViewChange: updateView,
      onTourEnd() {
        toast('Has llegado al final del paseo · Pulsa ↺ para volver');
      },
    });
    await experience.init();
    loading.classList.add('loaded');
    document.body.classList.add('ready');
  } catch (error) {
    console.error(error);
    $('.loading-title').textContent = 'No pudimos abrir el jardín';
    $('.loading-korean').textContent = 'Tu navegador necesita ser compatible con WebGL.';
    $('.loading-track').style.display = 'none';
  }
}

$('#tour-button').addEventListener('click', () => {
  if (!experience) return;
  experience.setTour(!experience.autoWalk);
});

$('#reset-button').addEventListener('click', () => {
  experience?.reset();
  document.body.classList.remove('exploring');
});

$('#brand-home').addEventListener('click', (event) => {
  event.preventDefault();
  experience?.reset();
});

$$('.view-button').forEach((button) => {
  button.addEventListener('click', () => experience?.setView(button.dataset.view));
});

const panel = $('#environment-panel');
const panelToggle = $('#panel-toggle');
if (window.matchMedia('(max-width: 720px)').matches) {
  panel.classList.add('collapsed');
  panelToggle.setAttribute('aria-expanded', 'false');
}
panelToggle.addEventListener('click', () => {
  const collapsed = panel.classList.toggle('collapsed');
  panelToggle.setAttribute('aria-expanded', String(!collapsed));
});

const petalsRange = $('#petals-range');
petalsRange.addEventListener('input', () => {
  const value = Number(petalsRange.value);
  setRangeFill(petalsRange);
  $('#petals-value').textContent = value === 0 ? 'Ninguna' : value < 25 ? 'Ligera' : value < 76 ? 'Suave' : 'Abundante';
  experience?.setPetals(value / 100);
});
setRangeFill(petalsRange);

const breezeRange = $('#breeze-range');
breezeRange.addEventListener('input', () => {
  const value = Number(breezeRange.value);
  setRangeFill(breezeRange);
  $('#breeze-value').textContent = `${(value * 0.068).toFixed(1)} m/s`;
  experience?.setBreeze(value / 100);
  audio.setBreeze(value / 100);
});
setRangeFill(breezeRange);

const timeNames = {
  dawn: 'El primer suspiro del día',
  day: 'Una mañana de abril',
  sunset: 'La calma del atardecer',
};
$$('.time-control button').forEach((button) => {
  button.addEventListener('click', () => {
    const time = button.dataset.time;
    $$('.time-control button').forEach((item) => {
      item.classList.toggle('active', item === button);
      item.setAttribute('aria-pressed', String(item === button));
    });
    $('.panel-heading strong').textContent = timeNames[time];
    experience?.setTimeOfDay(time);
  });
});

$('#sound-button').addEventListener('click', async () => {
  try {
    const enabled = await audio.toggle();
    const button = $('#sound-button');
    button.setAttribute('aria-pressed', String(enabled));
    button.setAttribute('aria-label', enabled ? 'Silenciar sonido ambiental' : 'Activar sonido ambiental');
    toast(enabled ? 'Sonido ambiental activado' : 'Sonido ambiental silenciado');
  } catch {
    toast('El sonido no está disponible en este navegador');
  }
});

$('#capture-button').addEventListener('click', async () => {
  if (!experience) return;
  try {
    const blob = await experience.capture();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bom-cerezos-${new Date().toISOString().slice(0, 10)}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast('Un instante de primavera, guardado');
  } catch {
    toast('No se pudo guardar la fotografía');
  }
});

$('#fullscreen-button').addEventListener('click', async () => {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    else await document.exitFullscreen();
  } catch {
    toast('La pantalla completa no está disponible');
  }
});

document.addEventListener('fullscreenchange', () => {
  $('#fullscreen-button').setAttribute('aria-label', document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa');
});

const helpModal = $('#help-modal');
$('#help-button').addEventListener('click', () => helpModal.showModal());
$('#close-help').addEventListener('click', () => helpModal.close());
$('#start-exploring').addEventListener('click', () => {
  helpModal.close();
  experience?.setTour(true);
});
helpModal.addEventListener('click', (event) => {
  const rect = helpModal.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) helpModal.close();
});

for (const [selector, direction] of [['#move-forward', 1], ['#move-backward', -1]]) {
  const button = $(selector);
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    experience?.setMobileMovement(direction);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, () => experience?.setMobileMovement(0));
  }
}

window.addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLButtonElement || document.querySelector('dialog[open]')) return;
  if (event.code === 'Space') {
    event.preventDefault();
    if (experience) experience.setTour(!experience.autoWalk);
  } else if (event.code === 'KeyH') {
    const hidden = document.body.classList.toggle('ui-hidden');
    if (!hidden) toast('Interfaz visible · Pulsa H para ocultarla de nuevo');
  } else if (event.code === 'KeyR') {
    experience?.reset();
  } else if (event.code === 'Escape' && document.body.classList.contains('ui-hidden')) {
    document.body.classList.remove('ui-hidden');
  }
});

// Leave a clean loading frame before building the procedural geometry.
requestAnimationFrame(() => setTimeout(init, 60));
