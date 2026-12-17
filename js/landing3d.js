/* ==========================================================================
   Artha Landing Page — Full-Viewport Scroll-Interactive 3D Bifold Wallet
   Faithful charcoal-black exterior + chocolate-brown interior bifold wallet,
   silver shield badge, woven diamond relief, & neatly fanned Rp 100.000 bills
   ========================================================================== */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const BILL_COUNT = 22;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function seededRand(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawCreamStitching(ctx, x, y, w, h, r, dash = [8, 6], color = 'rgba(232, 222, 200, 0.88)', lineWidth = 2.4) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.setLineDash(dash);
  drawRoundedRectPath(ctx, x, y, w, h, r);
  ctx.stroke();
  ctx.restore();
}

/* --------------------------------------------------------------------------
   1. Charcoal-Black Exterior Pebble Leather + Woven Diamond Band Texture
   -------------------------------------------------------------------------- */
function createExteriorLeatherTextures() {
  const w = 512;
  const h = 512;

  const colC = document.createElement('canvas');
  colC.width = w;
  colC.height = h;
  const ctx = colC.getContext('2d');

  const bmpC = document.createElement('canvas');
  bmpC.width = w;
  bmpC.height = h;
  const bctx = bmpC.getContext('2d');

  // Deep charcoal-black leather base
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#1a1c20');
  grad.addColorStop(0.5, '#141517');
  grad.addColorStop(1, '#1d1f23');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  // Dense authentic fine pebble-grain leather bumps
  for (let i = 0; i < 14000; i++) {
    const px = seededRand(i * 3 + 1) * w;
    const py = seededRand(i * 3 + 2) * h;
    const r = 0.75 + seededRand(i * 3 + 3) * 1.45;
    const bright = seededRand(i * 5 + 7) > 0.48;

    ctx.fillStyle = bright ? 'rgba(255,255,255,0.038)' : 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = bright ? 'rgba(255,255,255,0.34)' : 'rgba(0,0,0,0.36)';
    bctx.beginPath();
    bctx.arc(px, py, r, 0, Math.PI * 2);
    bctx.fill();
  }

  // Signature horizontal woven/diamond embossed band across upper ~18% (Photo 1)
  const bandTop = Math.round(h * 0.115);
  const bandHeight = Math.round(h * 0.088);
  const bandBottom = bandTop + bandHeight;

  // Two parallel embossed horizontal border grooves
  const drawGrooveLine = (yPos) => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(0, yPos - 2, w, 4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.fillRect(0, yPos + 2, w, 2);

    bctx.fillStyle = '#252525';
    bctx.fillRect(0, yPos - 2, w, 4);
    bctx.fillStyle = '#c8c8c8';
    bctx.fillRect(0, yPos + 2, w, 2);
  };
  drawGrooveLine(bandTop);
  drawGrooveLine(bandBottom);

  // Woven diamond embossing inside the upper band
  const cellW = 20;
  const cellH = bandHeight / 2;
  for (let row = 0; row < 2; row++) {
    const cy = bandTop + row * cellH + cellH / 2;
    for (let x = -cellW; x < w + cellW; x += cellW) {
      const cx = x + (row % 2) * (cellW / 2);

      // Color shading for diamond facet
      ctx.beginPath();
      ctx.moveTo(cx, cy - cellH * 0.45);
      ctx.lineTo(cx + cellW * 0.46, cy);
      ctx.lineTo(cx, cy + cellH * 0.45);
      ctx.lineTo(cx - cellW * 0.46, cy);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Bump map diamond relief
      bctx.beginPath();
      bctx.moveTo(cx, cy - cellH * 0.45);
      bctx.lineTo(cx + cellW * 0.46, cy);
      bctx.lineTo(cx, cy + cellH * 0.45);
      bctx.lineTo(cx - cellW * 0.46, cy);
      bctx.closePath();
      bctx.fillStyle = '#d4d4d4';
      bctx.fill();
      bctx.strokeStyle = '#202020';
      bctx.lineWidth = 2.2;
      bctx.stroke();
    }
  }

  // Crisp cream/ivory contrast stitching around perimeter (leaving subtle margin)
  drawCreamStitching(ctx, 18, 18, w - 36, h - 36, 18, [11, 7], 'rgba(232, 224, 204, 0.90)', 2.8);

  const map = new THREE.CanvasTexture(colC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bmpC);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

/* --------------------------------------------------------------------------
   2. Chocolate-Brown Interior Pebble Leather + Perforated Pocket Textures
   -------------------------------------------------------------------------- */
function createInteriorLeatherTexture({ perforated = false, withStitchFrame = true } = {}) {
  const w = 512;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Rich warm chocolate/espresso brown leather (Photo 2 & 3)
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#5a3622');
  g.addColorStop(0.5, '#4c2c1c');
  g.addColorStop(1, '#3d2215');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 6500; i++) {
    const px = seededRand(i * 4 + 2) * w;
    const py = seededRand(i * 4 + 5) * h;
    const r = 0.7 + seededRand(i * 4 + 9) * 1.3;
    ctx.fillStyle = seededRand(i * 3 + 11) > 0.5 ? 'rgba(255,235,210,0.035)' : 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  if (perforated) {
    // Signature perforated dot pattern on left lower pocket (Photo 2)
    ctx.fillStyle = 'rgba(22, 11, 6, 0.82)';
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 10; col++) {
        const dx = 68 + col * 38 + (row % 2) * 16;
        const dy = 135 + row * 52;
        if (dx < w - 50 && dy < h - 45) {
          ctx.beginPath();
          ctx.arc(dx, dy, 6.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  if (withStitchFrame) {
    drawCreamStitching(ctx, 18, 18, w - 36, h - 36, 14, [10, 7], 'rgba(235, 224, 200, 0.88)', 2.8);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* --------------------------------------------------------------------------
   3. Brushed Silver Shield Badge Texture ("A" + "ARTHA")
   -------------------------------------------------------------------------- */
function createShieldFaceTexture() {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, s, s);
  g.addColorStop(0, '#eef1f6');
  g.addColorStop(0.45, '#cfd5de');
  g.addColorStop(1, '#9ba3b0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  // Subtle brushed metal lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1;
  for (let y = 0; y < s; y += 3) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(s, y);
    ctx.stroke();
  }

  // Engraved dark gunmetal monogram 'A' + ARTHA
  ctx.strokeStyle = '#1e2430';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(s * 0.34, s * 0.56);
  ctx.lineTo(s * 0.50, s * 0.22);
  ctx.lineTo(s * 0.66, s * 0.56);
  ctx.moveTo(s * 0.40, s * 0.44);
  ctx.lineTo(s * 0.60, s * 0.44);
  ctx.stroke();

  ctx.fillStyle = '#1e2430';
  ctx.font = '800 22px Outfit, Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ARTHA', s * 0.5, s * 0.74);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* --------------------------------------------------------------------------
   4. Indonesian Rp 100.000 Banknote Texture + Interior Cards
   -------------------------------------------------------------------------- */
function createRupiah100kTexture() {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#be123c');
  bg.addColorStop(0.28, '#e11d48');
  bg.addColorStop(0.54, '#fb7185');
  bg.addColorStop(0.82, '#e11d48');
  bg.addColorStop(1, '#9f1239');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const panelGrad = ctx.createRadialGradient(w * 0.44, h * 0.5, 10, w * 0.44, h * 0.5, 175);
  panelGrad.addColorStop(0, 'rgba(255, 241, 242, 0.92)');
  panelGrad.addColorStop(0.65, 'rgba(254, 205, 211, 0.5)');
  panelGrad.addColorStop(1, 'rgba(225, 29, 72, 0)');
  ctx.fillStyle = panelGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle guilloche waves
  ctx.save();
  ctx.strokeStyle = 'rgba(136, 19, 55, 0.16)';
  ctx.lineWidth = 1.4;
  for (let row = 0; row < 14; row++) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 12) {
      const y = 18 + row * 17 + Math.sin(x * 0.045 + row * 0.5) * 8;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Metallic gold/teal security thread
  const secGrad = ctx.createLinearGradient(0, 0, 0, h);
  secGrad.addColorStop(0, '#fde68a');
  secGrad.addColorStop(0.35, '#f59e0b');
  secGrad.addColorStop(0.7, '#5eead4');
  secGrad.addColorStop(1, '#fde68a');
  ctx.fillStyle = secGrad;
  ctx.fillRect(w * 0.34, 8, 7, h - 16);

  ctx.strokeStyle = 'rgba(255, 241, 242, 0.8)';
  ctx.lineWidth = 3;
  drawRoundedRectPath(ctx, 10, 10, w - 20, h - 20, 10);
  ctx.stroke();

  // Rosette emblem
  ctx.save();
  const rx = w * 0.72;
  const ry = h * 0.52;
  ctx.strokeStyle = 'rgba(255, 241, 242, 0.6)';
  ctx.lineWidth = 2;
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
    ctx.beginPath();
    ctx.ellipse(rx, ry, 42, 16, a, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(136, 19, 55, 0.84)';
  ctx.beginPath();
  ctx.arc(rx, ry, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.font = '800 18px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Rp', rx, ry + 1);
  ctx.restore();

  ctx.fillStyle = '#fff1f2';
  ctx.font = '800 34px Outfit, Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('100000', 26, 54);

  ctx.fillStyle = '#881337';
  ctx.font = '700 12px Inter, sans-serif';
  ctx.fillText('NEGARA KESATUAN REPUBLIK INDONESIA', 26, 74);

  ctx.fillStyle = 'rgba(136, 19, 55, 0.9)';
  drawRoundedRectPath(ctx, 24, h - 62, 186, 36, 6);
  ctx.fill();
  ctx.fillStyle = '#fff1f2';
  ctx.font = '800 20px Outfit, Inter, sans-serif';
  ctx.fillText('Rp 100.000', 36, h - 37);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff1f2';
  ctx.font = '800 32px Outfit, Inter, sans-serif';
  ctx.fillText('100000', w - 26, h - 28);

  ctx.font = '700 12px Inter, sans-serif';
  ctx.fillStyle = '#ffe4e6';
  ctx.fillText('SERATUS RIBU RUPIAH', w - 26, 44);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createCardTexture(title, subtitle, c1, c2) {
  const w = 256;
  const h = 156;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  drawRoundedRectPath(ctx, 0, 0, w, h, 14);
  ctx.fill();

  ctx.fillStyle = '#fcd34d';
  drawRoundedRectPath(ctx, 20, 22, 34, 24, 5);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 23px Outfit, Inter, sans-serif';
  ctx.fillText(title, 20, 96);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '600 13px Inter, sans-serif';
  ctx.fillText(subtitle, 20, 122);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* --------------------------------------------------------------------------
   5. Geometry Helpers (Rounded Panels & Shield Emblem)
   -------------------------------------------------------------------------- */
function createRoundedPanelGeometry(width, height, depth, radius = 0.08, bevel = 0.018) {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw - 0.005, hh - 0.005);

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, depth),
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel
  });
  geo.center();

  // Normalize ExtrudeGeometry UVs from world-space coords to [0..1]
  // so leather stitching, diamond embossing, perforations & cards map 1:1 with zero clamping!
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const spanX = Math.max(0.0001, bb.max.x - bb.min.x);
  const spanY = Math.max(0.0001, bb.max.y - bb.min.y);
  const posAttr = geo.attributes.position;
  const uvAttr = geo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const u = (posAttr.getX(i) - bb.min.x) / spanX;
    const v = (posAttr.getY(i) - bb.min.y) / spanY;
    uvAttr.setXY(i, u, v);
  }
  uvAttr.needsUpdate = true;

  return geo;
}

function createShieldGeometry(w = 0.34, h = 0.38, depth = 0.032) {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw * 0.88, hh * 0.85);
  s.quadraticCurveTo(0, hh * 1.04, hw * 0.88, hh * 0.85);
  s.quadraticCurveTo(hw * 0.98, hh * 0.12, hw * 0.72, -hh * 0.42);
  s.quadraticCurveTo(hw * 0.36, -hh * 0.84, 0, -hh);
  s.quadraticCurveTo(-hw * 0.36, -hh * 0.84, -hw * 0.72, -hh * 0.42);
  s.quadraticCurveTo(-hw * 0.98, hh * 0.12, -hw * 0.88, hh * 0.85);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.014,
    bevelThickness: 0.014
  });
  geo.center();
  return geo;
}

/* --------------------------------------------------------------------------
   6. Build & Choreograph the 3D Bifold Wallet Scene
   -------------------------------------------------------------------------- */
function initWallet3D() {
  const canvas = document.getElementById('wallet3dCanvas');
  const heroTrack = document.getElementById('atas');
  const closingSection = document.getElementById('mulai');
  const fallback = document.getElementById('wallet3dFallback');
  if (!canvas || !heroTrack) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    if (fallback) fallback.hidden = false;
    canvas.style.display = 'none';
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 60);

  // Studio Lighting Rig
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1e293b, 1.45);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.35);
  keyLight.position.set(3.8, 5.4, 5.8);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.15);
  rimLight.position.set(-4.5, 2.5, -3.0);
  scene.add(rimLight);

  const frontFill = new THREE.DirectionalLight(0xf8fafc, 0.9);
  frontFill.position.set(0.2, -1.2, 5.2);
  scene.add(frontFill);

  function syncThemeLighting() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    hemiLight.intensity = isDark ? 1.65 : 1.45;
    rimLight.intensity = isDark ? 1.55 : 1.1;
  }
  syncThemeLighting();
  new MutationObserver(syncThemeLighting).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme']
  });

  // Textures & Materials
  const extTex = createExteriorLeatherTextures();
  const extLeatherMat = new THREE.MeshStandardMaterial({
    map: extTex.map,
    bumpMap: extTex.bumpMap,
    bumpScale: 0.022,
    roughness: 0.54,
    metalness: 0.08
  });

  const intPlainTex = createInteriorLeatherTexture({ perforated: false, withStitchFrame: true });
  const intPerfTex = createInteriorLeatherTexture({ perforated: true, withStitchFrame: true });
  const intPlainMat = new THREE.MeshStandardMaterial({
    map: intPlainTex,
    roughness: 0.62,
    metalness: 0.04
  });
  const intPerfMat = new THREE.MeshStandardMaterial({
    map: intPerfTex,
    roughness: 0.62,
    metalness: 0.04
  });

  const liningDarkMat = new THREE.MeshStandardMaterial({
    color: 0x161210,
    roughness: 0.85,
    metalness: 0.02
  });

  const metalRimMat = new THREE.MeshStandardMaterial({
    color: 0xd4d8df,
    roughness: 0.22,
    metalness: 0.90
  });
  const shieldFaceMat = new THREE.MeshStandardMaterial({
    map: createShieldFaceTexture(),
    roughness: 0.26,
    metalness: 0.82
  });

  // Bifold Wallet Dimensions (landscape men's bifold matching Photo 1: ~2.04w x 1.66h per wing)
  const wingW = 2.04;
  const wingH = 1.66;
  const shellDepth = 0.055;

  const walletRoot = new THREE.Group();
  scene.add(walletRoot);

  // Central flexible leather spine cylinder at x = 0 (strictly vertical along seam)
  const spineGeo = new THREE.CylinderGeometry(0.08, 0.08, wingH + 0.02, 20);
  const spineMesh = new THREE.Mesh(spineGeo, extLeatherMat);
  spineMesh.position.set(0, 0, -0.025);
  walletRoot.add(spineMesh);

  // LEFT WING (pivots around spine x = 0)
  const leftWingPivot = new THREE.Group();
  leftWingPivot.position.set(0, 0, 0);
  walletRoot.add(leftWingPivot);

  const leftOuter = new THREE.Mesh(
    createRoundedPanelGeometry(wingW, wingH, shellDepth, 0.085, 0.014),
    extLeatherMat
  );
  leftOuter.position.set(-wingW / 2 - 0.01, 0, -0.055);
  leftWingPivot.add(leftOuter);

  const leftInnerBase = new THREE.Mesh(
    createRoundedPanelGeometry(wingW - 0.06, wingH - 0.08, 0.02, 0.055, 0.006),
    intPlainMat
  );
  leftInnerBase.position.set(-wingW / 2 - 0.01, 0, -0.002);
  leftWingPivot.add(leftInnerBase);

  // Subtle card peeking in upper left pocket
  const leftCardMini = new THREE.Mesh(
    createRoundedPanelGeometry(1.38, 0.50, 0.012, 0.04, 0.003),
    new THREE.MeshStandardMaterial({ map: createCardTexture('Mandiri', 'Debit Card', '#1e3a8a', '#d97706'), roughness: 0.35 })
  );
  leftCardMini.position.set(-wingW / 2 - 0.01, 0.34, 0.022);
  leftWingPivot.add(leftCardMini);

  // Left Wing: 3 tiered brown leather card pockets + lower perforated pocket (Photo 2)
  const pocketHeights = [1.14, 0.86, 0.58];
  pocketHeights.forEach((ph, idx) => {
    const isBottom = idx === 2;
    const pMesh = new THREE.Mesh(
      createRoundedPanelGeometry(wingW - 0.16, ph, 0.016, 0.045, 0.005),
      isBottom ? intPerfMat : intPlainMat
    );
    pMesh.position.set(-wingW / 2 - 0.01, -wingH / 2 + ph / 2 + 0.06, 0.040 + idx * 0.022);
    leftWingPivot.add(pMesh);
  });

  // RIGHT WING (Front Cover when closed! Pivots around spine x = 0)
  const rightWingPivot = new THREE.Group();
  rightWingPivot.position.set(0, 0, 0);
  walletRoot.add(rightWingPivot);

  const rightOuter = new THREE.Mesh(
    createRoundedPanelGeometry(wingW, wingH, shellDepth, 0.085, 0.014),
    extLeatherMat
  );
  rightOuter.position.set(wingW / 2 + 0.01, 0, -0.055);
  rightWingPivot.add(rightOuter);

  // Brushed Silver Shield Emblem on bottom-right corner of Front Exterior when closed (Photo 1)
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0.30, -wingH / 2 + 0.28, -0.098);
  shieldGroup.rotation.y = Math.PI;
  rightWingPivot.add(shieldGroup);

  const shieldBody = new THREE.Mesh(createShieldGeometry(0.29, 0.33, 0.022), metalRimMat);
  shieldGroup.add(shieldBody);

  const shieldFace = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.25), shieldFaceMat);
  shieldFace.position.set(0, 0.01, 0.024);
  shieldGroup.add(shieldFace);

  // Right Wing Interior: chocolate-brown lining + 2 clean card slots (BCA Debit & GoPay)
  const rightInnerBase = new THREE.Mesh(
    createRoundedPanelGeometry(wingW - 0.06, wingH - 0.08, 0.02, 0.055, 0.006),
    intPlainMat
  );
  rightInnerBase.position.set(wingW / 2 + 0.01, 0, -0.002);
  rightWingPivot.add(rightInnerBase);

  const cardBca = new THREE.Mesh(
    createRoundedPanelGeometry(1.48, 0.56, 0.014, 0.045, 0.004),
    new THREE.MeshStandardMaterial({ map: createCardTexture('BCA Debit', 'Rekening Utama', '#0060af', '#0284c7'), roughness: 0.32 })
  );
  cardBca.position.set(wingW / 2 + 0.01, 0.34, 0.036);
  rightWingPivot.add(cardBca);

  const cardGopay = new THREE.Mesh(
    createRoundedPanelGeometry(1.48, 0.56, 0.014, 0.045, 0.004),
    new THREE.MeshStandardMaterial({ map: createCardTexture('GoPay', 'E-Wallet Aktif', '#00aed6', '#059669'), roughness: 0.32 })
  );
  cardGopay.position.set(wingW / 2 + 0.01, -0.26, 0.036);
  rightWingPivot.add(cardGopay);

  // Chocolate-brown stitched pocket lip across bottom of right wing
  const rightBottomPocket = new THREE.Mesh(
    createRoundedPanelGeometry(wingW - 0.16, 0.34, 0.016, 0.04, 0.004),
    intPlainMat
  );
  rightBottomPocket.position.set(wingW / 2 + 0.01, -wingH / 2 + 0.22, 0.058);
  rightWingPivot.add(rightBottomPocket);

  /* ------------------------------------------------------------------------
     22 Neatly Fanned Rp 100.000 Banknotes (Zero Chaos, Pristine Arch)
     ------------------------------------------------------------------------ */
  const rupiahTex = createRupiah100kTexture();
  const billMat = new THREE.MeshStandardMaterial({
    map: rupiahTex,
    roughness: 0.44,
    metalness: 0.05,
    side: THREE.DoubleSide
  });

  const billsGroup = new THREE.Group();
  walletRoot.add(billsGroup);

  const bills = [];
  for (let i = 0; i < BILL_COUNT; i++) {
    const geo = new THREE.PlaneGeometry(1.66, 0.80, 12, 2);
    const basePos = new Float32Array(geo.attributes.position.array);
    const mesh = new THREE.Mesh(geo, billMat);

    // Normalized position from left (-1) to right (+1)
    const u = BILL_COUNT > 1 ? (i / (BILL_COUNT - 1)) * 2 - 1 : 0;
    // Staggered smooth exit from center-out or left-to-right sweep
    const orderIdx = Math.abs(u);
    const delay = orderIdx * 0.28 + (i % 2) * 0.04;

    // Monotonic Z-layering prevents any z-fighting or intersection
    const slotZ = -0.02 + (i - (BILL_COUNT - 1) / 2) * 0.004;
    const fanZ = 0.16 + (i - (BILL_COUNT - 1) / 2) * 0.014;

    billsGroup.add(mesh);
    bills.push({
      mesh,
      geo,
      basePos,
      u,
      delay,
      slotZ,
      fanZ
    });
  }

  /* ------------------------------------------------------------------------
     Scroll & State Variables (--hero & --closing CSS custom properties)
     ------------------------------------------------------------------------ */
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let targetHeroT = reducedMotion ? 0.58 : 0;
  let targetAfterHeroT = 0;
  let targetClosingT = 0;
  let heroT = targetHeroT;
  let afterHeroT = 0;
  let closingT = 0;

  let pointerX = 0;
  let pointerY = 0;
  let smoothPtrX = 0;
  let smoothPtrY = 0;
  let rafId = null;

  const rootEl = document.documentElement;

  function updateScrollTargets() {
    if (reducedMotion) return;
    const hRect = heroTrack.getBoundingClientRect();
    const hScrollable = Math.max(1, hRect.height - window.innerHeight);
    targetHeroT = clamp(-hRect.top / hScrollable, 0, 1);

    // Only transition away to ambient mid-page backdrop AFTER hero-sticky unpins!
    targetAfterHeroT = clamp((window.innerHeight - hRect.bottom) / (window.innerHeight * 0.7), 0, 1);

    if (closingSection) {
      const cRect = closingSection.getBoundingClientRect();
      const totalSpan = Math.max(1, window.innerHeight * 0.92);
      targetClosingT = clamp((window.innerHeight - cRect.top) / totalSpan, 0, 1);
    }
  }

  function applyBillCamber(bill, openAmt, elapsed) {
    const pos = bill.geo.attributes.position;
    const arr = pos.array;
    const base = bill.basePos;
    const camber = 0.032 * openAmt;
    const breathe = reducedMotion ? 0 : Math.sin(elapsed * 1.6 + bill.u * 2.2) * 0.012 * openAmt;

    for (let v = 0; v < pos.count; v++) {
      const ix = v * 3;
      const bx = base[ix];
      const by = base[ix + 1];
      const bz = base[ix + 2];
      // Clean symmetrical arch camber across bill width
      const normX = bx / 0.83;
      const curve = (1 - normX * normX) * camber + breathe;
      arr[ix] = bx;
      arr[ix + 1] = by;
      arr[ix + 2] = bz + curve;
    }
    pos.needsUpdate = true;
    bill.geo.computeVertexNormals();
  }

  function resizeRenderer() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    // Scale camera distance gracefully on narrow mobile screens
    camera.position.z = w < 640 ? 8.8 : w < 1024 ? 7.4 : 6.4;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function renderFrame(nowMs) {
    const elapsed = nowMs * 0.001;

    if (!reducedMotion) {
      heroT += (targetHeroT - heroT) * 0.09;
      afterHeroT += (targetAfterHeroT - afterHeroT) * 0.09;
      closingT += (targetClosingT - closingT) * 0.09;
      smoothPtrX += (pointerX - smoothPtrX) * 0.07;
      smoothPtrY += (pointerY - smoothPtrY) * 0.07;
    }

    // Export smooth progress variables to CSS so hero text & closing CTA stay in sync
    rootEl.style.setProperty('--hero', heroT.toFixed(4));
    rootEl.style.setProperty('--closing', closingT.toFixed(4));
    rootEl.classList.toggle('hero-past-intro', heroT > 0.25);
    rootEl.classList.toggle('hero-in-outro', heroT > 0.54);

    const isMobile = window.innerWidth < 860;

    // 1. Wallet fold state:
    const heroUnfold = smoothstep(0.10, 0.45, heroT);
    const closeFold = smoothstep(0.15, 0.80, closingT);
    const openAmount = heroUnfold * (1 - closeFold);

    const closedAngle = -Math.PI + 0.04;
    const openRightAngle = -0.30;
    const openLeftAngle = 0.30;

    rightWingPivot.rotation.y = lerp(closedAngle, openRightAngle, openAmount);
    leftWingPivot.rotation.y = lerp(-0.03, openLeftAngle, openAmount);

    // Compensate horizontal center when closed (closed wallet spans x in [-wingW, 0])
    const closedCenterOffset = lerp(wingW * 0.5, 0, openAmount);
    spineMesh.visible = openAmount > 0.08;

    // 2. Neat fan eruption: emerges cleanly during hero, tucks softly after hero unpins, retracts on closing
    const heroBillsOut = smoothstep(0.18, 0.62, heroT);
    const midPageTuck = 1 - smoothstep(0.0, 0.85, afterHeroT) * 0.58;
    const closeBillsRetract = 1 - smoothstep(0.05, 0.64, closingT);
    const billsOut = heroBillsOut * midPageTuck * closeBillsRetract;

    // 3. Spatial choreography across the entire page (zero overlap with .hero-outro!)
    const heroMidStage = smoothstep(0.08, 0.38, heroT);
    const heroOutroStage = smoothstep(0.50, 0.82, heroT);
    const midPageFade = afterHeroT * (1 - smoothstep(0.0, 0.50, closingT));

    const heroStartX = isMobile ? 0.0 : 1.05;
    const heroStartY = isMobile ? 0.96 : 0.14;
    const heroCenterX = 0.0;
    const heroCenterY = isMobile ? 0.20 : -0.26;
    const heroEndX = isMobile ? 0.0 : -1.62;
    const heroEndY = isMobile ? 0.92 : -0.18;

    let posX = lerp(heroStartX, heroCenterX, heroMidStage);
    posX = lerp(posX, heroEndX, heroOutroStage);
    posX = lerp(posX, 2.55, midPageFade);
    posX = lerp(posX, 0.0, closingT);

    let posY = lerp(heroStartY, heroCenterY, heroMidStage);
    posY = lerp(posY, heroEndY, heroOutroStage);
    posY = lerp(posY, -0.25, midPageFade);
    posY = lerp(posY, isMobile ? 0.05 : -0.05, closingT);

    const posZ = lerp(0.0, -2.25, midPageFade) * (1 - closingT);
    const heroScale = lerp(isMobile ? 0.78 : 0.92, isMobile ? 0.66 : 0.70, heroOutroStage);
    const midScale = lerp(heroScale, 0.52, midPageFade);
    const finalScale = lerp(midScale, isMobile ? 0.78 : 0.88, closingT);

    const idleFloat = reducedMotion ? 0 : Math.sin(elapsed * 1.45) * 0.04;
    walletRoot.position.set(posX + closedCenterOffset * finalScale, posY + idleFloat, posZ);
    walletRoot.scale.setScalar(finalScale);

    // Subtle proud 3D viewing angles
    const rotYBase = lerp(-0.24, 0.0, heroMidStage);
    const rotYOutro = lerp(rotYBase, 0.20, heroOutroStage);
    walletRoot.rotation.y = lerp(rotYOutro, -0.20, closingT) + smoothPtrX * 0.14;

    const rotXBase = lerp(0.10, 0.16, openAmount);
    walletRoot.rotation.x = lerp(rotXBase, 0.08, closingT) + smoothPtrY * 0.10;
    walletRoot.rotation.z = lerp(-0.07, 0.0, heroMidStage) * (1 - closingT);

    // 4. Position every Rp 100.000 banknote in a crisp, symmetrical fan (no left clipping)
    const fanWidth = isMobile ? 1.55 : lerp(2.05, 1.72, heroOutroStage);
    const fanBaseY = 0.26;
    const fanApexLift = 1.48;

    for (let i = 0; i < bills.length; i++) {
      const b = bills[i];
      const p = smoothstep(b.delay, Math.min(1, b.delay + 0.52), billsOut);

      // Inside closed/opening cash slot vs fanned arch
      const startX = b.u * 0.28;
      const startY = 0.12;
      const endX = b.u * fanWidth;
      const endY = fanBaseY + fanApexLift * (1 - 0.24 * b.u * b.u);

      b.mesh.position.x = lerp(startX, endX, p);
      b.mesh.position.y = lerp(startY, endY, p);
      b.mesh.position.z = lerp(b.slotZ, b.fanZ, p);

      // Clean radial fan orientation (zero chaotic tumble)
      b.mesh.rotation.x = lerp(0.0, -0.14, p);
      b.mesh.rotation.y = lerp(0.0, b.u * 0.09, p);
      b.mesh.rotation.z = lerp(0.0, -b.u * 0.44, p);

      const bScale = lerp(0.76, 1.0, p);
      b.mesh.scale.setScalar(bScale);
      // Keep cleanly hidden inside closed wallet until bills begin emerging
      b.mesh.visible = p > 0.03;

      if (b.mesh.visible) {
        applyBillCamber(b, p, elapsed);
      }
    }

    renderer.render(scene, camera);

    if (!reducedMotion) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  window.addEventListener('pointermove', (e) => {
    pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  }, { passive: true });

  window.addEventListener('scroll', updateScrollTargets, { passive: true });
  window.addEventListener('resize', () => {
    resizeRenderer();
    updateScrollTargets();
    if (reducedMotion) renderFrame(performance.now());
  });

  resizeRenderer();
  updateScrollTargets();
  if (reducedMotion) {
    renderFrame(performance.now());
  } else {
    rafId = requestAnimationFrame(renderFrame);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initWallet3D);
} else {
  initWallet3D();
}
