import * as THREE from 'three';

export interface AerionTextureSet {
  spinnerSpiral: THREE.CanvasTexture;
  brushedTitanium: THREE.CanvasTexture;
  titaniumBump: THREE.CanvasTexture;
  carbonWeave: THREE.CanvasTexture;
  acousticLiner: THREE.CanvasTexture;
  combustorLiner: THREE.CanvasTexture;
  inconelHeat: THREE.CanvasTexture;
  nacelleSkin: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configure(tex: THREE.CanvasTexture, repeatX = 1, repeatY = 1, srgb = true): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates crisp procedural PBR textures for PROJECT AERION.
 * Scaled cleanly so even mobile GPUs stay fast and sharp.
 */
export function createAerionTextures(isMobile = false): AerionTextureSet {
  const res = isMobile ? 256 : 512;

  // 1. Spinner Cone Safety Spiral (white/platinum stripe spiraling around matte charcoal nose)
  const [spC, sp] = makeCanvas(res, res);
  sp.fillStyle = '#18212C';
  sp.fillRect(0, 0, res, res);
  // Subtle machined bands
  for (let y = 0; y < res; y += 8) {
    sp.fillStyle = 'rgba(220,235,248,0.035)';
    sp.fillRect(0, y, res, 2);
  }
  // Crisp white Archimedean safety spiral wrapped cleanly along UV u (theta) vs v (axial)
  sp.strokeStyle = '#EEF4F9';
  sp.lineWidth = res * 0.085;
  sp.lineCap = 'round';
  for (let offset = -res; offset <= res * 2; offset += res) {
    sp.beginPath();
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const x = offset + t * res * 1.15;
      const y = t * res;
      if (i === 0) sp.moveTo(x, y);
      else sp.lineTo(x, y);
    }
    sp.stroke();
  }
  // Subtle nose tip metallic ring
  sp.fillStyle = '#C9D6E2';
  sp.fillRect(0, res - Math.round(res * 0.06), res, Math.round(res * 0.06));
  const spinnerSpiral = configure(new THREE.CanvasTexture(spC), 1, 1, true);

  // 2. Brushed Titanium (color + subtle directional micro-streak bump)
  const [tiC, ti] = makeCanvas(res, res);
  const [tbC, tb] = makeCanvas(res, res);
  ti.fillStyle = '#B8C5D1';
  ti.fillRect(0, 0, res, res);
  tb.fillStyle = '#808080';
  tb.fillRect(0, 0, res, res);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let y = 0; y < res; y++) {
    const shade = 165 + Math.floor((rand() - 0.5) * 44);
    ti.fillStyle = `rgb(${shade - 4},${shade + 2},${shade + 10})`;
    ti.fillRect(0, y, res, 1);
    const bVal = 112 + Math.floor(rand() * 34);
    tb.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    tb.fillRect(0, y, res, 1);
  }
  const brushedTitanium = configure(new THREE.CanvasTexture(tiC), 2, 2, true);
  const titaniumBump = configure(new THREE.CanvasTexture(tbC), 2, 2, false);

  // 3. Woven Carbon Fiber Composite (CFRP twill for fan blades & nacelle accents)
  const [cfC, cf] = makeCanvas(256, 256);
  cf.fillStyle = '#1E2833';
  cf.fillRect(0, 0, 256, 256);
  const cell = 16;
  for (let y = 0; y < 256; y += cell) {
    for (let x = 0; x < 256; x += cell) {
      const diag = ((x + y) / cell) % 2 === 0;
      const g = cf.createLinearGradient(x, y, x + cell, y + cell);
      if (diag) {
        g.addColorStop(0, '#2C3A4A');
        g.addColorStop(0.5, '#46586C');
        g.addColorStop(1, '#1B2530');
      } else {
        g.addColorStop(0, '#19222C');
        g.addColorStop(0.5, '#2E3D4D');
        g.addColorStop(1, '#141C24');
      }
      cf.fillStyle = g;
      cf.fillRect(x, y, cell - 1, cell - 1);
    }
  }
  const carbonWeave = configure(new THREE.CanvasTexture(cfC), 5, 5, true);

  // 4. Acoustic Perforated Honeycomb Liner (inlet inner barrel)
  const [acC, ac] = makeCanvas(256, 256);
  ac.fillStyle = '#2B3948';
  ac.fillRect(0, 0, 256, 256);
  const step = 12;
  for (let row = 0; row < 256 / step + 1; row++) {
    for (let col = 0; col < 256 / step + 1; col++) {
      const cx = col * step + (row % 2 === 0 ? 0 : step * 0.5);
      const cy = row * step;
      ac.fillStyle = '#0A1118';
      ac.beginPath();
      ac.arc(cx, cy, 2.7, 0, Math.PI * 2);
      ac.fill();
      ac.strokeStyle = 'rgba(160,185,210,0.22)';
      ac.lineWidth = 0.7;
      ac.stroke();
    }
  }
  const acousticLiner = configure(new THREE.CanvasTexture(acC), 6, 3, true);

  // 5. Annular Combustor Ceramic TBC + Effusion Cooling Holes
  const [cbC, cb] = makeCanvas(256, 256);
  const cg = cb.createLinearGradient(0, 0, 0, 256);
  cg.addColorStop(0, '#5E4B42');
  cg.addColorStop(0.5, '#7A543E');
  cg.addColorStop(1, '#4C3B34');
  cb.fillStyle = cg;
  cb.fillRect(0, 0, 256, 256);
  for (let row = 20; row < 240; row += 28) {
    for (let col = 8; col < 256; col += 22) {
      const big = row > 90 && row < 180 && (col / 22) % 2 < 1;
      cb.fillStyle = big ? '#FF9A47' : '#241712';
      cb.beginPath();
      cb.arc(col, row, big ? 4.2 : 2.1, 0, Math.PI * 2);
      cb.fill();
    }
  }
  const combustorLiner = configure(new THREE.CanvasTexture(cbC), 5, 1, true);

  // 6. Heat-Tinted Inconel Superalloy (straw-bronze-violet turbine metallic sheen)
  const [inC, inc] = makeCanvas(256, 256);
  const ig = inc.createLinearGradient(0, 0, 256, 0);
  ig.addColorStop(0, '#A58E74');
  ig.addColorStop(0.35, '#8F7D6E');
  ig.addColorStop(0.65, '#6F7286');
  ig.addColorStop(1, '#8C8175');
  inc.fillStyle = ig;
  inc.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const a = 0.04 + rand() * 0.07;
    inc.fillStyle = `rgba(255,236,210,${a.toFixed(3)})`;
    inc.fillRect(0, y, 256, 1);
  }
  const inconelHeat = configure(new THREE.CanvasTexture(inC), 2, 2, true);

  // 7. Outer Nacelle Aerospace Panel Skin (clean satin graphite-silver + panel seams & rivets)
  const [ncC, nc] = makeCanvas(res, res);
  const ng = nc.createLinearGradient(0, 0, 0, res);
  ng.addColorStop(0, '#586A7D');
  ng.addColorStop(0.28, '#6B7F94');
  ng.addColorStop(0.7, '#4F6174');
  ng.addColorStop(1, '#3D4D5E');
  nc.fillStyle = ng;
  nc.fillRect(0, 0, res, res);

  // Subtle accent livery stripe (electric cyan + brushed white)
  nc.fillStyle = 'rgba(0, 213, 255, 0.85)';
  nc.fillRect(0, Math.round(res * 0.14), res, Math.round(res * 0.024));
  nc.fillStyle = 'rgba(232, 240, 246, 0.72)';
  nc.fillRect(0, Math.round(res * 0.175), res, Math.round(res * 0.01));

  // Access panel seams
  nc.strokeStyle = 'rgba(10, 17, 26, 0.55)';
  nc.lineWidth = Math.max(1, Math.round(res * 0.005));
  for (const frac of [0.28, 0.56, 0.82]) {
    const y = Math.round(res * frac);
    nc.beginPath();
    nc.moveTo(0, y);
    nc.lineTo(res, y);
    nc.stroke();
  }
  for (const frac of [0.25, 0.5, 0.75]) {
    const x = Math.round(res * frac);
    nc.beginPath();
    nc.moveTo(x, Math.round(res * 0.28));
    nc.lineTo(x, res);
    nc.stroke();
  }
  // Tiny rivet dots along main seams
  nc.fillStyle = 'rgba(220, 232, 244, 0.36)';
  for (let x = 8; x < res; x += 18) {
    nc.fillRect(x, Math.round(res * 0.28) + 4, 2, 2);
    nc.fillRect(x, Math.round(res * 0.56) + 4, 2, 2);
  }
  const nacelleSkin = configure(new THREE.CanvasTexture(ncC), 1, 1, true);

  return {
    spinnerSpiral,
    brushedTitanium,
    titaniumBump,
    carbonWeave,
    acousticLiner,
    combustorLiner,
    inconelHeat,
    nacelleSkin,
    dispose: () => {
      spinnerSpiral.dispose();
      brushedTitanium.dispose();
      titaniumBump.dispose();
      carbonWeave.dispose();
      acousticLiner.dispose();
      combustorLiner.dispose();
      inconelHeat.dispose();
      nacelleSkin.dispose();
    },
  };
}
