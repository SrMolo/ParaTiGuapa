const canvas = document.getElementById("heartCanvas");
const ctx = canvas.getContext("2d");

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener("resize", resize);

// corazón MÁS ARRIBA para dejar espacio a los textos
let center = { x: canvas.width / 2, y: canvas.height / 2 - 40 };

const heartEdge   = [];
const flowParticles = [];
const columnDots  = [];
const clickBursts = [];

const EDGE_POINTS = 2200;
const MAX_FLOW    = 2200;
const MAX_COLUMN  = 1400;

const HEART_SCALE = 14;

// ---------- UTILIDADES ----------
function heartPoint(t, scale) {
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y =
    13 * Math.cos(t) -
    5 * Math.cos(2 * t) -
    2 * Math.cos(3 * t) -
    Math.cos(4 * t);
  return {
    x: center.x + x * scale,
    y: center.y - y * scale
  };
}

// ---------- INICIALIZACIÓN ----------
function initHeartEdge() {
  heartEdge.length = 0;
  for (let i = 0; i < EDGE_POINTS; i++) {
    const t = (Math.PI * 2 * i) / EDGE_POINTS;
    const base = heartPoint(t, HEART_SCALE);
    heartEdge.push({
      t,
      phase: Math.random() * Math.PI * 2,
      drawX: base.x,
      drawY: base.y
    });
  }
}

function initColumn() {
  columnDots.length = 0;
}

// ---------- FLUJO AL CENTRO ----------
function spawnFlowParticle() {
  if (flowParticles.length >= MAX_FLOW) return;

  const edge = heartEdge[Math.floor(Math.random() * heartEdge.length)];
  const start = heartPoint(edge.t, HEART_SCALE);

  const targetX = center.x;
  const targetY = center.y;
  const dx = targetX - start.x;
  const dy = targetY - start.y;
  const dist = Math.hypot(dx, dy) || 1;

  const speed = 3.8;
  const vx = (dx / dist) * speed;
  const vy = (dy / dist) * speed;

  flowParticles.push({
    x: start.x,
    y: start.y,
    vx,
    vy,
    life: dist / speed,
    maxLife: dist / speed
  });
}

// ---------- EXPLOSIONES POR CLICK ----------
function createClickBurst(x, y) {
  const particles = [];
  const baseLife = 90; // ~1.5–2s

  for (let i = 0; i < 80; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 4;
    const life = baseLife + Math.random() * 20;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life,
      maxLife: life
    });
  }

  clickBursts.push({
    x,
    y,
    particles,
    textLife: baseLife,
    textMaxLife: baseLife
  });
}

canvas.addEventListener("click", e => {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  createClickBurst(x, y);
});

// ---------- UPDATE ----------
function update() {
  center = { x: canvas.width / 2, y: canvas.height / 2 - 40 };

  // contorno
  heartEdge.forEach(p => {
    p.phase += 0.02;
    const wobble = 1.3;
    const base = heartPoint(p.t, HEART_SCALE);
    p.drawX = base.x + Math.cos(p.phase) * wobble;
    p.drawY = base.y + Math.sin(p.phase) * wobble;
  });

  // flujo pared → centro
  for (let i = 0; i < 32; i++) spawnFlowParticle();

  flowParticles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.life--;

    const dx = p.x - center.x;
    const dy = p.y - center.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 12 && columnDots.length < MAX_COLUMN) {
      // recorte vertical de la línea para NO tocar textos:
      // desde un poco por encima del corazón hasta un poco por debajo
      const posY = center.y - 230 + Math.random() * 460;
      columnDots.push({
        x: center.x,
        y: posY,
        vy: (Math.random() - 0.5) * 1.6,
        life: 260 + Math.random() * 140
      });
      p.life = 0;
    }

    const maxR = 16 * HEART_SCALE;
    if (dist > maxR) {
      p.x = center.x + (dx / dist) * maxR;
      p.y = center.y + (dy / dist) * maxR;
    }
  });

  for (let i = flowParticles.length - 1; i >= 0; i--) {
    if (flowParticles[i].life <= 0) flowParticles.splice(i, 1);
  }

  // columna: movimiento rápido pero simétrico
  columnDots.forEach(p => {
    p.y += p.vy;
    const decay = 1.5;
    p.life -= decay;
  });

  for (let i = columnDots.length - 1; i >= 0; i--) {
    if (columnDots[i].life <= 0) columnDots.splice(i, 1);
  }

  // explosiones
  clickBursts.forEach(burst => {
    burst.textLife -= 1.5;

    burst.particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
    });

    burst.particles = burst.particles.filter(p => p.life > 0);
  });

  for (let i = clickBursts.length - 1; i >= 0; i--) {
    if (clickBursts[i].particles.length === 0 &&
        clickBursts[i].textLife <= 0) {
      clickBursts.splice(i, 1);
    }
  }
}

// ---------- DIBUJO ----------
function drawBackground() {
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawHeartEdge() {
  heartEdge.forEach(p => {
    ctx.beginPath();
    ctx.fillStyle = "rgba(255,10,40,0.95)";
    ctx.shadowColor = "rgba(255,10,40,0.8)";
    ctx.shadowBlur = 12;
    ctx.arc(p.drawX, p.drawY, 2.1, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawColumnAndFlow() {
  // columna simétrica, sin tocar textos
  columnDots.forEach(p => {
    const alpha = Math.max(p.life / 260, 0);
    const radius = 2.6;

    ctx.beginPath();
    ctx.fillStyle = `rgba(255,10,40,${alpha})`;
    ctx.shadowColor = "rgba(255,10,40,0.45)";
    ctx.shadowBlur = 6;
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();
  });

  // flujo interior
  flowParticles.forEach(p => {
    const alpha = Math.max(p.life / p.maxLife, 0);
    ctx.beginPath();
    ctx.fillStyle = `rgba(255,10,40,${alpha})`;
    ctx.shadowColor = "rgba(255,10,40,0.6)";
    ctx.shadowBlur = 8;
    ctx.arc(p.x, p.y, 2.1, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawBursts() {
  clickBursts.forEach(burst => {
    burst.particles.forEach(p => {
      const alpha = Math.max(p.life / p.maxLife, 0);
      ctx.beginPath();
      ctx.fillStyle = `rgba(255,10,40,${alpha})`;
      ctx.shadowColor = "rgba(255,10,40,0.6)";
      ctx.shadowBlur = 8;
      ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    if (burst.textLife > 0) {
      const alpha = Math.max(burst.textLife / burst.textMaxLife, 0);
      ctx.save();
      ctx.font = "bold 22px Poppins, system-ui";
      ctx.fillStyle = `rgba(255,10,40,${alpha})`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = `rgba(255,10,40,${alpha * 0.6})`;
      ctx.shadowBlur = 8 * alpha;
      ctx.fillText("TQM Dani", burst.x, burst.y - 25);
      ctx.restore();
    }
  });
}

// ---------- LOOP ----------
function loop() {
  drawBackground();
  update();
  drawHeartEdge();
  drawColumnAndFlow();
  drawBursts();
  requestAnimationFrame(loop);
}

initHeartEdge();
initColumn();
loop();
