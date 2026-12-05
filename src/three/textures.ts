import * as THREE from 'three';
import type { PalaceTheme } from '../types/palace';

export interface ThemePalette {
  floorBase: string;
  floorTileAlt: string;
  grout: string;
  stonePrimary: string;
  stoneSecondary: string;
  trimMetal: string;
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  keyLight: number;
  hemiSky: number;
  hemiGround: number;
  accentGlow: string;
}

export const THEME_PALETTES: Record<PalaceTheme, ThemePalette> = {
  observatory: {
    floorBase: '#2A2D36',
    floorTileAlt: '#323642',
    grout: '#8B734B',
    stonePrimary: '#D8CFC0',
    stoneSecondary: '#ABA190',
    trimMetal: '#D4A359',
    skyTop: '#0E1626',
    skyHorizon: '#2D3A4F',
    fogColor: '#1E2738',
    keyLight: 0xffe4b8,
    hemiSky: 0x8fb2d9,
    hemiGround: 0x3b332b,
    accentGlow: '#D4A359',
  },
  conservatory: {
    floorBase: '#242F2B',
    floorTileAlt: '#2C3A34',
    grout: '#6B7D6A',
    stonePrimary: '#C9C4B5',
    stoneSecondary: '#516358',
    trimMetal: '#B98B56',
    skyTop: '#0D1F1D',
    skyHorizon: '#28453E',
    fogColor: '#1B302B',
    keyLight: 0xfff0cc,
    hemiSky: 0x99d1c2,
    hemiGround: 0x2a3629,
    accentGlow: '#6EC5A0',
  },
  library: {
    floorBase: '#241B16',
    floorTileAlt: '#2E221B',
    grout: '#5C4430',
    stonePrimary: '#47362A',
    stoneSecondary: '#2C221C',
    trimMetal: '#D6A15C',
    skyTop: '#0C0E18',
    skyHorizon: '#241F2E',
    fogColor: '#181520',
    keyLight: 0xffd194,
    hemiSky: 0x7a89b5,
    hemiGround: 0x382518,
    accentGlow: '#E0A85B',
  },
  courtyard: {
    floorBase: '#2C3034',
    floorTileAlt: '#353A3F',
    grout: '#69727A',
    stonePrimary: '#8E6D53',
    stoneSecondary: '#5D4838',
    trimMetal: '#C9A46C',
    skyTop: '#121824',
    skyHorizon: '#3B4252',
    fogColor: '#252B36',
    keyLight: 0xffdfb8,
    hemiSky: 0xa2b6cc,
    hemiGround: 0x342f2a,
    accentGlow: '#E2B872',
  },
};

export function createFloorTexture(
  theme: PalaceTheme,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const pal = THEME_PALETTES[theme];

  ctx.fillStyle = pal.floorBase;
  ctx.fillRect(0, 0, size, size);

  if (theme === 'observatory' || theme === 'conservatory') {
    const cells = 4;
    const step = size / cells;
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? pal.floorBase : pal.floorTileAlt;
        ctx.fillRect(x * step, y * step, step, step);

        // Subtle stone veining
        ctx.strokeStyle = 'rgba(255,255,255,0.04)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x * step + 10, y * step + step * 0.3);
        ctx.bezierCurveTo(
          x * step + step * 0.4,
          y * step + step * 0.5,
          x * step + step * 0.6,
          y * step + step * 0.15,
          x * step + step - 8,
          y * step + step * 0.72
        );
        ctx.stroke();

        // Hairline brass/mineral grout
        ctx.strokeStyle = pal.grout;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 2;
        ctx.strokeRect(x * step + 1, y * step + 1, step - 2, step - 2);
        ctx.globalAlpha = 1;
      }
    }
  } else if (theme === 'library') {
    // Parquet wood planks
    const plankW = 64;
    const plankH = 128;
    for (let y = 0; y < size; y += plankH / 2) {
      for (let x = 0; x < size; x += plankW) {
        const alt = ((x / plankW + y / (plankH / 2)) % 2) === 0;
        ctx.fillStyle = alt ? pal.floorBase : pal.floorTileAlt;
        ctx.fillRect(x, y, plankW - 2, plankH / 2 - 2);
        ctx.fillStyle = 'rgba(255, 220, 175, 0.03)';
        ctx.fillRect(x + 4, y + 6, plankW - 10, 3);
      }
    }
  } else {
    // Zen raked gravel grooves
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 3;
    for (let y = 8; y < size; y += 16) {
      ctx.beginPath();
      for (let x = 0; x <= size; x += 16) {
        const wave = Math.sin((x / size) * Math.PI * 4) * 2.5;
        if (x === 0) ctx.moveTo(x, y + wave);
        else ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }
    // Mineral grain flecks
    for (let i = 0; i < 650; i++) {
      const rx = (i * 97) % size;
      const ry = (i * 193) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.14)';
      ctx.fillRect(rx, ry, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createMedallionTexture(
  theme: PalaceTheme,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Outer brass ring
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.arc(cx, cy, 236, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.arc(cx, cy, 220, 0, Math.PI * 2);
  ctx.stroke();

  // Radial architectural compass spokes
  const spokes = theme === 'courtyard' ? 12 : 16;
  for (let i = 0; i < spokes; i++) {
    const angle = (i / spokes) * Math.PI * 2;
    const inner = i % 2 === 0 ? 52 : 135;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * 218, cy + Math.sin(angle) * 218);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = i % 4 === 0 ? 3 : 1.5;
    ctx.globalAlpha = i % 4 === 0 ? 0.6 : 0.28;
    ctx.stroke();
  }

  // Concentric geometric rings
  [170, 115, 52].forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = idx === 1 ? 3 : 1.5;
    ctx.globalAlpha = 0.45;
    ctx.stroke();
  });

  // Eight-pointed compass star in center
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const rad = i % 2 === 0 ? 48 : 18;
    const px = cx + Math.cos(angle) * rad;
    const py = cy + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createStoneTexture(
  baseHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural flutes / stone grain
  for (let x = 0; x < size; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, 0, 8, size);
  }
  for (let i = 0; i < 400; i++) {
    const x = (i * 73) % size;
    const y = (i * 131) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(x, y, 3, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyDomeTexture(
  topHex: string,
  horizonHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.52, horizonHex);
  grad.addColorStop(1, topHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);

  // Subtle stars in upper hemisphere
  ctx.fillStyle = 'rgba(245, 240, 225, 0.55)';
  for (let i = 0; i < 42; i++) {
    const sx = (i * 29) % 64;
    const sy = (i * 53) % 210;
    ctx.fillRect(sx, sy, 1.4, 1.4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLocusPlaqueTexture(
  index: number,
  label: string,
  mnemonicTitle: string,
  accentHex: string,
  recallHidden: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const width = 560;
  const height = 144;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, width, height);

  // Crisp architectural slate plate
  const r = 14;
  ctx.beginPath();
  ctx.moveTo(r + 6, 10);
  ctx.lineTo(width - r - 6, 10);
  ctx.quadraticCurveTo(width - 6, 10, width - 6, 10 + r);
  ctx.lineTo(width - 6, height - 10 - r);
  ctx.quadraticCurveTo(width - 6, height - 10, width - r - 6, height - 10);
  ctx.lineTo(r + 6, height - 10);
  ctx.quadraticCurveTo(6, height - 10, 6, height - 10 - r);
  ctx.lineTo(6, 10 + r);
  ctx.quadraticCurveTo(6, 10, r + 6, 10);
  ctx.closePath();

  ctx.fillStyle = 'rgba(13, 16, 23, 0.92)';
  ctx.fill();
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Locus numeral
  const numStr = String(index).padStart(2, '0');
  ctx.fillStyle = accentHex;
  ctx.font = '600 34px "IBM Plex Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(numStr, 28, height / 2);

  // Subtle vertical separator
  ctx.fillStyle = 'rgba(245, 242, 235, 0.22)';
  ctx.fillRect(88, 32, 1.5, height - 64);

  const primaryText = recallHidden
    ? mnemonicTitle.length > 28
      ? `${mnemonicTitle.slice(0, 27)}…`
      : mnemonicTitle
    : label.length > 27
      ? `${label.slice(0, 26)}…`
      : label;

  const secondaryText = recallHidden
    ? 'Recall Prompt — Click to Test'
    : mnemonicTitle.length > 34
      ? `${mnemonicTitle.slice(0, 33)}…`
      : mnemonicTitle;

  ctx.fillStyle = recallHidden ? '#D4A359' : '#F5F2EB';
  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(primaryText, 108, 52);

  ctx.fillStyle = recallHidden ? '#C6CCD6' : '#D4A359';
  ctx.font = '500 19px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(secondaryText, 108, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}
