import * as THREE from 'three';
import type { VariableType } from '../types/ocean';

/**
 * Maps a numerical value to an RGB color tuple using scientific palettes.
 */
export function getVariableColor(
  value: number,
  min: number,
  max: number,
  variable: VariableType = 'sst'
): [number, number, number] {
  const norm = Math.max(0, Math.min(1, (value - min) / (max - min || 1)));

  switch (variable) {
    case 'sst': {
      // Thermal Palette: Deep Blue -> Cyan -> Yellow -> Orange -> Crimson
      if (norm < 0.25) {
        const t = norm / 0.25;
        return [0.05 + 0.1 * t, 0.2 + 0.6 * t, 0.7 + 0.25 * t];
      } else if (norm < 0.5) {
        const t = (norm - 0.25) / 0.25;
        return [0.15 + 0.1 * t, 0.8 + 0.2 * t, 0.95 - 0.4 * t];
      } else if (norm < 0.75) {
        const t = (norm - 0.5) / 0.25;
        return [0.25 + 0.7 * t, 1.0 - 0.3 * t, 0.55 - 0.5 * t];
      } else {
        const t = (norm - 0.75) / 0.25;
        return [0.95 + 0.05 * t, 0.7 - 0.5 * t, 0.05];
      }
    }

    case 'salinity': {
      // Haline Palette: Light Aqua -> Teal -> Deep Cobalt Blue -> Navy
      if (norm < 0.33) {
        const t = norm / 0.33;
        return [0.4 - 0.3 * t, 0.85 - 0.15 * t, 0.95];
      } else if (norm < 0.66) {
        const t = (norm - 0.33) / 0.33;
        return [0.1 + 0.1 * t, 0.7 - 0.4 * t, 0.95 - 0.2 * t];
      } else {
        const t = (norm - 0.66) / 0.34;
        return [0.2 - 0.1 * t, 0.3 - 0.2 * t, 0.75 - 0.35 * t];
      }
    }

    case 'chlorophyll': {
      // Algal Productivity Palette: Deep Violet -> Cyan -> Emerald Green -> Lime -> Gold
      if (norm < 0.25) {
        const t = norm / 0.25;
        return [0.1 + 0.05 * t, 0.15 + 0.55 * t, 0.4 + 0.4 * t];
      } else if (norm < 0.5) {
        const t = (norm - 0.25) / 0.25;
        return [0.15 - 0.05 * t, 0.7 + 0.25 * t, 0.8 - 0.6 * t];
      } else if (norm < 0.75) {
        const t = (norm - 0.5) / 0.25;
        return [0.1 + 0.6 * t, 0.95 + 0.05 * t, 0.2 - 0.15 * t];
      } else {
        const t = (norm - 0.75) / 0.25;
        return [0.7 + 0.3 * t, 1.0 - 0.2 * t, 0.05];
      }
    }

    case 'currents': {
      // Velocity Palette: Dark Indigo -> Cyan -> Magenta -> Yellow
      if (norm < 0.33) {
        const t = norm / 0.33;
        return [0.1 + 0.1 * t, 0.2 + 0.7 * t, 0.6 + 0.4 * t];
      } else if (norm < 0.66) {
        const t = (norm - 0.33) / 0.33;
        return [0.2 + 0.7 * t, 0.9 - 0.7 * t, 1.0 - 0.3 * t];
      } else {
        const t = (norm - 0.66) / 0.34;
        return [0.9 + 0.1 * t, 0.2 + 0.7 * t, 0.7 - 0.6 * t];
      }
    }
  }
}

/**
 * Returns hex color string for CSS rendering.
 */
export function valueToHex(
  value: number,
  min: number,
  max: number,
  variable: VariableType = 'sst'
): string {
  const [r, g, b] = getVariableColor(value, min, max, variable);
  const toHex = (c: number) => {
    const hex = Math.round(c * 255).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function sstToHex(sst: number, min: number = 25.0, max: number = 31.0): string {
  return valueToHex(sst, min, max, 'sst');
}

export interface GenericGridPoint {
  lat: number;
  lon: number;
  val: number;
}

/**
 * Creates a dynamic HTML Canvas Texture from gridded ocean points.
 */
export function generateCanvasTexture(
  points: GenericGridPoint[],
  minLat: number,
  maxLat: number,
  minLon: number,
  maxLon: number,
  minVal: number,
  maxVal: number,
  variable: VariableType = 'sst',
  canvasWidth: number = 512,
  canvasHeight: number = 512
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  // Deep oceanic backdrop
  ctx.fillStyle = '#061325';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  if (points.length === 0) {
    return new THREE.CanvasTexture(canvas);
  }

  const latSpan = maxLat - minLat || 1;
  const lonSpan = maxLon - minLon || 1;
  const radius = Math.max(14, Math.floor(canvasWidth / 28));

  // Draw smooth radial blurred splats for continuous thermal field
  for (const pt of points) {
    const normX = (pt.lon - minLon) / lonSpan;
    const normY = (maxLat - pt.lat) / latSpan; // Canvas Y goes top to bottom

    const px = Math.floor(normX * canvasWidth);
    const py = Math.floor(normY * canvasHeight);

    const [r, g, b] = getVariableColor(pt.val, minVal, maxVal, variable);
    const rgbStr = `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;

    const radGrad = ctx.createRadialGradient(px, py, 1, px, py, radius);
    radGrad.addColorStop(0, rgbStr);
    radGrad.addColorStop(0.7, rgbStr);
    radGrad.addColorStop(1, 'rgba(6, 19, 37, 0)');

    ctx.fillStyle = radGrad;
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  return texture;
}

export function generateSSTCanvasTexture(
  points: { lat: number; lon: number; sst: number }[],
  minLat: number,
  maxLat: number,
  minLon: number,
  maxLon: number,
  minSST?: number | null,
  maxSST?: number | null,
  canvasWidth: number = 512,
  canvasHeight: number = 512
): THREE.CanvasTexture {
  const generic = points.map((p) => ({ lat: p.lat, lon: p.lon, val: p.sst }));
  return generateCanvasTexture(
    generic,
    minLat,
    maxLat,
    minLon,
    maxLon,
    minSST ?? 25.0,
    maxSST ?? 31.0,
    'sst',
    canvasWidth,
    canvasHeight
  );
}
