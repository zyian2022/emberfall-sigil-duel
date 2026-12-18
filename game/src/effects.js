// Synthesised sound and particle flourishes — no audio files, no network.

let audioCtx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function tone(freq, start, length, type = 'sine', gain = 0.08) {
  if (!audioCtx || muted) return;
  const osc = audioCtx.createOscillator();
  const amp = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(amp).connect(audioCtx.destination);
  osc.start(start);
  osc.stop(start + length);
}

// kind: play | hit | heal | death | win | loss | select | turn
export function playSound(kind) {
  if (muted) return;
  try {
    audioCtx = audioCtx ?? new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
  } catch {
    return;
  }
  const t = audioCtx.currentTime;
  if (kind === 'play') { tone(392, t, 0.16, 'triangle'); tone(587, t + 0.07, 0.2, 'triangle'); }
  else if (kind === 'hit') { tone(140, t, 0.18, 'sawtooth', 0.06); tone(90, t, 0.24, 'square', 0.04); }
  else if (kind === 'heal') { tone(523, t, 0.2, 'sine'); tone(784, t + 0.1, 0.26, 'sine'); }
  else if (kind === 'death') { tone(330, t, 0.3, 'triangle'); tone(196, t + 0.12, 0.4, 'triangle'); }
  else if (kind === 'select') tone(880, t, 0.07, 'sine', 0.04);
  else if (kind === 'turn') tone(440, t, 0.12, 'triangle', 0.05);
  else if (kind === 'win') [523, 659, 784, 1046].forEach((f, i) => tone(f, t + i * 0.14, 0.5, 'triangle', 0.09));
  else if (kind === 'loss') [392, 330, 262, 196].forEach((f, i) => tone(f, t + i * 0.18, 0.55, 'triangle', 0.08));
}

const particles = [];
let particleCanvas = null;
let particleCtx = null;
let animating = false;

export function mountParticles(canvas) {
  particleCanvas = canvas;
  particleCtx = canvas.getContext('2d');
}

function resizeParticles() {
  if (!particleCanvas) return;
  const rect = particleCanvas.getBoundingClientRect();
  particleCanvas.width = Math.max(2, Math.round(rect.width));
  particleCanvas.height = Math.max(2, Math.round(rect.height));
}

export function burstAt(x, y, color, count = 26) {
  if (!particleCanvas) return;
  resizeParticles();
  const rect = particleCanvas.getBoundingClientRect();
  const px = x - rect.left;
  const py = y - rect.top;
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 190;
    particles.push({
      x: px, y: py,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0.7 + Math.random() * 0.6,
      age: 0,
      size: 2 + Math.random() * 4,
      color,
    });
  }
  if (!animating) {
    animating = true;
    requestAnimationFrame(stepParticles);
  }
}

let lastFrame = 0;
function stepParticles(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000 || 0.016);
  lastFrame = now;
  if (!particleCtx) { animating = false; return; }
  particleCtx.clearRect(0, 0, particleCanvas.width, particleCanvas.height);
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.age += dt;
    if (p.age >= p.life) { particles.splice(i, 1); continue; }
    p.vy += 260 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    particleCtx.globalAlpha = 1 - p.age / p.life;
    particleCtx.fillStyle = p.color;
    particleCtx.beginPath();
    particleCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    particleCtx.fill();
  }
  particleCtx.globalAlpha = 1;
  if (particles.length > 0) requestAnimationFrame(stepParticles);
  else animating = false;
}

// Floating combat numbers over a board element.
export function floatText(element, text, className = 'floater-damage') {
  if (!element) return;
  const stage = element.closest('#stage') ?? document.body;
  const stageRect = stage.getBoundingClientRect();
  const rect = element.getBoundingClientRect();
  const node = document.createElement('div');
  node.className = `floater ${className}`;
  node.textContent = text;
  node.style.left = `${rect.left - stageRect.left + rect.width / 2}px`;
  node.style.top = `${rect.top - stageRect.top}px`;
  stage.appendChild(node);
  setTimeout(() => node.remove(), 1250);
}
