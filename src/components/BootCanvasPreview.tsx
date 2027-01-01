import React, { useEffect, useRef } from 'react';
import {
  BootPresetId,
  BootVisualConfig,
  DEFAULT_CUSTOM_RECIPE,
  presetToCustomRecipe,
} from '../utils/bootShaderGenerator';

interface BootCanvasPreviewProps {
  visual: BootVisualConfig;
  progress: number; // 0..1
  timeSec: number;
  logoRows?: number[] | null;
  className?: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = (hex || '#ffffff').trim().replace(/^#/, '');
  const rgb = clean.length === 8 ? clean.slice(2) : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(rgb)) return [255, 255, 255];
  return [
    parseInt(rgb.slice(0, 2), 16),
    parseInt(rgb.slice(2, 4), 16),
    parseInt(rgb.slice(4, 6), 16),
  ];
}

function rgba(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
}

function pseudo(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export const BootCanvasPreview: React.FC<BootCanvasPreviewProps> = ({
  visual,
  progress,
  timeSec,
  logoRows,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const ph = Math.max(0, Math.min(1, progress));
    const count = Math.max(2, Math.min(8, Math.round(visual.intensity || 5)));
    const glow = Math.max(0.3, Math.min(1.6, visual.glow || 1));
    const pri = visual.primaryColor || '#FF2E85';
    const sec = visual.secondaryColor || '#2EF5BD';
    const bg = visual.bgColor || '#050307';

    const recipe =
      visual.preset === 'custom'
        ? { ...DEFAULT_CUSTOM_RECIPE, ...(visual.custom || {}) }
        : visual.preset === 'logo'
        ? { ...DEFAULT_CUSTOM_RECIPE, bgLayer: 'radial_glow' as const, mainLayer: 'none' as const, overlayEffect: 'none' as const, exitStyle: 'fade' as const, grain: false, frameBorder: false }
        : presetToCustomRecipe(visual.preset);

    const t = timeSec * Math.max(0.4, Math.min(2.5, recipe.speed || 1));

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    // 1. Base Background
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    if (recipe.bgLayer === 'radial_glow') {
      const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, h * 0.52);
      g.addColorStop(0, rgba(pri, 0.34 * glow));
      g.addColorStop(1, rgba(bg, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (recipe.bgLayer === 'gradient_diag') {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, rgba(pri, 0.25 * glow));
      g.addColorStop(0.6, rgba(sec, 0.20 * glow));
      g.addColorStop(1, rgba(bg, 0.9));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (recipe.bgLayer === 'vignette') {
      const g = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.15, w * 0.5, h * 0.5, h * 0.65);
      g.addColorStop(0, rgba(pri, 0.18 * glow));
      g.addColorStop(1, 'rgba(0,0,0,0.65)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    // Moonrise special moon silhouette
    if (visual.preset === 'moonrise') {
      const a = Math.min(1, ph * 2.2);
      ctx.save();
      ctx.globalAlpha = a;
      const halo = ctx.createRadialGradient(w * 0.5, h * 0.46, 8, w * 0.5, h * 0.46, 95);
      halo.addColorStop(0, rgba(pri, 0.48 * glow));
      halo.addColorStop(1, rgba(pri, 0));
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = pri;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.46, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(w * 0.56, h * 0.42, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 1b. Baked 20x20 Logo silhouette
    if (visual.preset === 'logo' && logoRows && logoRows.length === 20) {
      const box = Math.min(w, h) * 0.62;
      const ox = (w - box) * 0.5;
      const oy = h * 0.44 - box * 0.5;
      const cell = box / 20;
      const pulse = 0.86 + 0.14 * Math.sin(timeSec * 5.0);
      for (let ry = 0; ry < 20; ry++) {
        const reveal = Math.max(0, Math.min(1, (ph - (ry / 20) * 0.52) / 0.14));
        if (reveal <= 0.01) continue;
        const rowVal = logoRows[ry] || 0;
        const mixT = 1 - ry / 19;
        const [pr, pg, pb] = hexToRgb(pri);
        const [sr, sg, sb] = hexToRgb(sec);
        const rr = Math.round(pr + (sr - pr) * mixT);
        const gg = Math.round(pg + (sg - pg) * mixT);
        const bb = Math.round(pb + (sb - pb) * mixT);
        ctx.fillStyle = `rgba(${rr},${gg},${bb},${Math.min(1, reveal * pulse * 0.95 * glow).toFixed(3)})`;
        for (let rx = 0; rx < 20; rx++) {
          if (((rowVal >> (19 - rx)) & 1) === 1) {
            ctx.fillRect(ox + rx * cell + 0.8, oy + ry * cell + 0.8, cell - 1.6, cell - 1.6);
          }
        }
      }
    }

    // 2. Main Animated Layer
    const main = recipe.mainLayer;
    if (main === 'windows') {
      for (let i = 0; i < count; i++) {
        const appear = Math.max(0, Math.min(1, (ph - i * 0.08) / 0.16));
        if (appear <= 0.01) continue;
        const ww = w * (0.58 + 0.08 * Math.sin(i * 2.1));
        const wh = h * 0.135;
        const wx = w * (0.04 + pseudo(i * 3.7 + 1.1) * 0.34);
        const wy = h * (0.07 + i * (0.74 / count));
        const accent = i % 2 === 0 ? pri : sec;
        const barC = i % 2 === 0 ? sec : pri;
        ctx.save();
        ctx.globalAlpha = appear * Math.min(1, 0.92 * glow);
        ctx.fillStyle = rgba(bg, 0.92);
        ctx.fillRect(wx, wy, ww, wh);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(wx, wy, ww, wh);
        // Header stripe
        const hh = wh * 0.24;
        ctx.fillStyle = accent;
        ctx.fillRect(wx, wy, ww, hh);
        ctx.fillStyle = bg;
        for (let sx = -hh; sx < ww; sx += 8) {
          ctx.beginPath();
          ctx.moveTo(wx + sx, wy + hh);
          ctx.lineTo(wx + sx + 4, wy + hh);
          ctx.lineTo(wx + sx + 9, wy);
          ctx.lineTo(wx + sx + 5, wy);
          ctx.closePath();
          ctx.fill();
        }
        // Icon box & bars
        ctx.fillStyle = accent;
        ctx.fillRect(wx + 8, wy + hh + 9, 16, 16);
        ctx.fillStyle = bg;
        ctx.font = 'bold 11px monospace';
        ctx.fillText('!', wx + 13, wy + hh + 21);
        ctx.fillStyle = accent;
        ctx.fillRect(wx + 32, wy + hh + 11, ww - 44, 5);
        ctx.fillStyle = barC;
        ctx.fillRect(wx + 32, wy + hh + 21, (ww - 44) * 0.62, 5);
        ctx.restore();
      }
    } else if (main === 'grid') {
      const midY = h * 0.52;
      // Retro sun above midpoint
      const sunR = 46;
      const sunY = midY - 40;
      const sg = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
      sg.addColorStop(0, sec);
      sg.addColorStop(1, pri);
      ctx.save();
      ctx.beginPath();
      ctx.arc(w * 0.5, sunY, sunR, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = sg;
      ctx.fillRect(w * 0.5 - sunR, sunY - sunR, sunR * 2, sunR * 2);
      ctx.fillStyle = bg;
      for (let sy = sunY - 8; sy < sunY + sunR; sy += 9) {
        ctx.fillRect(w * 0.5 - sunR, sy, sunR * 2, 2.8);
      }
      ctx.restore();
      // Midline glow
      ctx.fillStyle = sec;
      ctx.shadowColor = sec;
      ctx.shadowBlur = 10 * glow;
      ctx.fillRect(0, midY - 1, w, 2);
      ctx.shadowBlur = 0;
      // Horizontal scrolling lines
      const rows = 4 + count * 2;
      ctx.strokeStyle = rgba(pri, 0.78 * glow);
      ctx.lineWidth = 1.2;
      for (let i = 0; i < rows; i++) {
        const z = ((i / rows) + (t * 0.45) % 1) % 1;
        const y = midY + Math.pow(z, 2.2) * (h - midY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // Perspective rays
      ctx.strokeStyle = rgba(sec, 0.58 * glow);
      const rays = 6 + count;
      for (let i = -rays; i <= rays; i++) {
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + i * 7, midY);
        ctx.lineTo(w * 0.5 + i * 56, h);
        ctx.stroke();
      }
    } else if (main === 'rings') {
      ctx.save();
      for (let i = 0; i < count; i++) {
        const p = (ph * 0.85 + t * 0.32 + i / count) % 1;
        const r = 10 + p * h * 0.46;
        ctx.strokeStyle = rgba(i % 2 === 0 ? pri : sec, (1 - p) * 0.82 * glow);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (main === 'rain') {
      const cols = 10 + count * 3;
      const cw = w / cols;
      for (let i = 0; i < cols; i++) {
        const spd = 0.45 + pseudo(i * 4.1) * 0.85;
        const head = ((t * spd * 0.55 + pseudo(i * 9.3)) % 1.25) - 0.1;
        const hy = head * h;
        const tailLen = 90 + pseudo(i * 2.3) * 80;
        const g = ctx.createLinearGradient(0, hy - tailLen, 0, hy);
        g.addColorStop(0, rgba(pri, 0));
        g.addColorStop(0.85, rgba(pri, 0.72 * glow));
        g.addColorStop(1, rgba(sec, 0.95));
        ctx.fillStyle = g;
        for (let dy = 0; dy < tailLen; dy += 8) {
          ctx.fillRect(i * cw + cw * 0.2, hy - dy, cw * 0.6, 5);
        }
      }
    } else if (main === 'radar') {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.min(w, h) * 0.42;
      ctx.save();
      ctx.strokeStyle = rgba(pri, 0.38 * glow);
      ctx.lineWidth = 1;
      for (let i = 1; i <= Math.min(5, count); i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (maxR * i) / Math.min(5, count), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - maxR, cy);
      ctx.lineTo(cx + maxR, cy);
      ctx.moveTo(cx, cy - maxR);
      ctx.lineTo(cx, cy + maxR);
      ctx.stroke();
      ctx.strokeStyle = rgba(pri, 0.9);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
      ctx.stroke();
      // Sweep wedge
      const ang = (t * 2.6) % (Math.PI * 2);
      for (let s = 0; s < 14; s++) {
        ctx.strokeStyle = rgba(pri, ((14 - s) / 14) * 0.42 * glow);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang - s * 0.055) * maxR, cy + Math.sin(ang - s * 0.055) * maxR);
        ctx.stroke();
      }
      // Blips
      const blipAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 4));
      ctx.fillStyle = rgba(sec, blipAlpha);
      ctx.beginPath();
      ctx.arc(cx + maxR * 0.42, cy - maxR * 0.32, 3.5, 0, Math.PI * 2);
      ctx.arc(cx - maxR * 0.48, cy + maxR * 0.38, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (main === 'eq') {
      const bars = 8 + count * 2;
      const bw = w / bars;
      for (let i = 0; i < bars; i++) {
        const wave = 0.5 + 0.5 * Math.sin(t * 5.4 + i * 0.85) * Math.cos(t * 2.1 + i * 0.4);
        const lvl = (0.14 + 0.66 * wave) * Math.min(1, ph * 2.4 + 0.25);
        const bh = lvl * h * 0.82;
        const g = ctx.createLinearGradient(0, h - bh, 0, h);
        g.addColorStop(0, sec);
        g.addColorStop(1, pri);
        ctx.fillStyle = g;
        for (let y = h - 6; y > h - bh; y -= 7) {
          ctx.fillRect(i * bw + 2, y - 4, bw - 4, 4.5);
        }
      }
    } else if (main === 'stars') {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const num = 24 + count * 8;
      for (let i = 0; i < num; i++) {
        const ang = pseudo(i * 5.3) * Math.PI * 2;
        const rnd = pseudo(i * 9.7);
        const p = (t * (0.45 + rnd * 0.8) + rnd) % 1;
        const r1 = p * p * Math.max(w, h) * 0.68;
        const r2 = Math.min(Math.max(w, h) * 0.72, r1 + 10 + p * 34);
        ctx.strokeStyle = rgba(i % 2 === 0 ? pri : sec, Math.min(1, p * 1.4) * glow);
        ctx.lineWidth = visual.preset === 'moonrise' ? 1.8 : 1.1 + p * 1.4;
        if (visual.preset === 'moonrise') {
          ctx.fillStyle = rgba(sec, 0.35 + 0.65 * Math.abs(Math.sin(t * 3 + i)));
          ctx.fillRect(pseudo(i * 3.1) * w, pseudo(i * 7.2) * h, 2, 2);
        } else {
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
          ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
          ctx.stroke();
        }
      }
    } else if (main === 'aurora') {
      for (let layer = 0; layer < 2; layer++) {
        const col = layer === 0 ? pri : sec;
        const baseY = layer === 0 ? h * 0.38 : h * 0.56;
        const g = ctx.createLinearGradient(0, baseY - 65, 0, baseY + 65);
        g.addColorStop(0, rgba(col, 0));
        g.addColorStop(0.5, rgba(col, 0.42 * glow));
        g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, baseY + 65);
        for (let x = 0; x <= w; x += 10) {
          const u = x / w;
          const yOff =
            layer === 0
              ? Math.sin(u * 4.5 + t * 1.1) * 32 + Math.sin(u * 9 - t * 0.7) * 12
              : Math.cos(u * 3.6 - t * 0.9) * 38;
          ctx.lineTo(x, baseY + yOff - 32);
        }
        ctx.lineTo(w, baseY + 80);
        ctx.closePath();
        ctx.fill();
      }
    } else if (main === 'mosaic') {
      const cols = 6 + count * 2;
      const cellW = w / cols;
      const rows = Math.ceil(h / cellW);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const wave = Math.sin((c + r) * 0.45 - t * 3.5 + ph * 4.0);
          if (wave <= 0) continue;
          const rnd = pseudo(c * 13.7 + r * 29.1);
          ctx.fillStyle = rgba(rnd > 0.5 ? pri : sec, wave * 0.55 * glow);
          ctx.fillRect(c * cellW + 1.5, r * cellW + 1.5, cellW - 3, cellW - 3);
        }
      }
    } else if (main === 'vinyl') {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.min(w, h) * 0.42;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 1.5);
      ctx.fillStyle = '#0D0C0F';
      ctx.beginPath();
      ctx.arc(0, 0, maxR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgba(pri, 0.25 * glow);
      ctx.lineWidth = 1;
      for (let r = maxR * 0.38; r < maxR; r += 5) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Rotating sheen wedge
      ctx.fillStyle = rgba(pri, 0.28 * glow);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, maxR, -0.35, 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, maxR, Math.PI - 0.35, Math.PI + 0.35);
      ctx.closePath();
      ctx.fill();
      // Center label
      ctx.fillStyle = sec;
      ctx.beginPath();
      ctx.arc(0, 0, maxR * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(0, 0, maxR * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (main === 'dna') {
      const steps = 16 + count * 3;
      const amp = w * 0.24;
      for (let i = 0; i < steps; i++) {
        const fy = (i / (steps - 1)) * 0.84 + 0.08;
        const y = fy * h;
        const phase = (fy - 0.5) * 14 + t * 2.6;
        const x1 = w * 0.5 + Math.sin(phase) * amp;
        const x2 = w * 0.5 - Math.sin(phase) * amp;
        if (i % 2 === 0) {
          ctx.strokeStyle = rgba(pri, 0.38 * glow);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x1, y);
          ctx.lineTo(x2, y);
          ctx.stroke();
        }
        ctx.fillStyle = rgba(pri, 0.92 * glow);
        ctx.beginPath();
        ctx.arc(x1, y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rgba(sec, 0.92 * glow);
        ctx.beginPath();
        ctx.arc(x2, y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (main === 'cassette') {
      const cw = w * 0.78;
      const ch = cw * 0.62;
      const cx = (w - cw) * 0.5;
      const cy = (h - ch) * 0.5;
      ctx.save();
      ctx.fillStyle = rgba(pri, 0.12);
      ctx.strokeStyle = rgba(pri, 0.95 * glow);
      ctx.lineWidth = 2.2;
      ctx.fillRect(cx, cy, cw, ch);
      ctx.strokeRect(cx, cy, cw, ch);
      // Label strip
      ctx.fillStyle = rgba(sec, 0.2);
      ctx.fillRect(cx + 12, cy + 12, cw - 24, ch * 0.22);
      // Tape window
      const wx = cx + cw * 0.16;
      const wy = cy + ch * 0.36;
      const ww = cw * 0.68;
      const wh = ch * 0.3;
      ctx.fillStyle = rgba(bg, 0.9);
      ctx.fillRect(wx, wy, ww, wh);
      ctx.strokeStyle = rgba(pri, 0.6);
      ctx.strokeRect(wx, wy, ww, wh);
      // Dual spinning reels
      const reels = [wx + ww * 0.26, wx + ww * 0.74];
      const ry = wy + wh * 0.5;
      reels.forEach((rx) => {
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(t * 2.2);
        ctx.strokeStyle = rgba(sec, 0.95 * glow);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 3; k++) {
          const a = (k * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 4, Math.sin(a) * 4);
          ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
          ctx.stroke();
        }
        ctx.restore();
      });
      ctx.restore();
    } else if (main === 'prism') {
      const cx = w * 0.5;
      const cy = h * 0.52;
      ctx.save();
      // Incoming beam
      ctx.strokeStyle = rgba(sec, 0.9 * glow);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, cy - 18);
      ctx.lineTo(cx - 26, cy - 6);
      ctx.stroke();
      // Refracted fan
      const fanCols = [pri, '#FBBF24', '#34D399', sec];
      fanCols.forEach((fc, idx) => {
        const wobble = Math.sin(t * 2 + idx) * 6;
        ctx.strokeStyle = rgba(fc, 0.85 * glow);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx + 22, cy - 6 + idx * 4);
        ctx.lineTo(w, cy - 18 + idx * 24 + wobble);
        ctx.stroke();
      });
      // Prism triangle
      ctx.fillStyle = rgba(pri, 0.14);
      ctx.strokeStyle = rgba(sec, 0.98 * glow);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 58);
      ctx.lineTo(cx + 58, cy + 42);
      ctx.lineTo(cx - 58, cy + 42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (main === 'hex') {
      const r = Math.max(14, 34 - count * 2.5);
      const dx = r * 1.5;
      const dy = r * Math.sqrt(3);
      ctx.save();
      for (let gx = -1; gx <= Math.ceil(w / dx) + 1; gx++) {
        for (let gy = -1; gy <= Math.ceil(h / dy) + 1; gy++) {
          const cx = gx * dx;
          const cy = gy * dy + (gx % 2 === 0 ? 0 : dy * 0.5);
          const dist = Math.hypot(cx - w * 0.5, cy - h * 0.5);
          const pulse = 0.5 + 0.5 * Math.sin(dist * 0.045 - t * 3.8 + ph * 3.0);
          ctx.strokeStyle = rgba(pulse > 0.5 ? sec : pri, (0.2 + 0.65 * pulse) * glow);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let s = 0; s < 6; s++) {
            const a = (Math.PI / 3) * s;
            const px = cx + Math.cos(a) * (r * 0.92);
            const py = cy + Math.sin(a) * (r * 0.92);
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
      }
      ctx.restore();
    } else if (main === 'scope') {
      ctx.save();
      ctx.strokeStyle = rgba(pri, 0.16);
      ctx.lineWidth = 1;
      for (let x = 0; x <= w; x += w / 8) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h; y += h / 12) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // Secondary wave
      ctx.strokeStyle = rgba(sec, 0.65 * glow);
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 3) {
        const u = x / w;
        const y = h * 0.5 + Math.cos(u * 6.5 - t * 4.2) * h * 0.10;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      // Main phosphor wave
      ctx.strokeStyle = rgba(pri, 0.96);
      ctx.shadowColor = pri;
      ctx.shadowBlur = 10 * glow;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 2) {
        const u = x / w;
        const amp = h * 0.16 * (0.55 + 0.45 * Math.sin(t * 2.3));
        const y = h * 0.5 + Math.sin(u * (10 + count * 2) + t * 6.0) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    } else if (main === 'tunnel') {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const rings = 6 + count;
      ctx.save();
      for (let i = 0; i < rings; i++) {
        const p = (i / rings + t * 0.45) % 1;
        const rad = 10 + Math.pow(p, 2.0) * Math.hypot(w, h) * 0.55;
        ctx.strokeStyle = rgba(i % 2 === 0 ? pri : sec, Math.min(1, p * 1.3) * glow);
        ctx.lineWidth = 1.4 + p * 2.2;
        ctx.beginPath();
        for (let s = 0; s < 6; s++) {
          const a = (Math.PI / 3) * s + t * 0.65 + p * 0.8;
          const px = cx + Math.cos(a) * rad;
          const py = cy + Math.sin(a) * rad;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Overlay Effect
    const fx = recipe.overlayEffect;
    if (fx === 'scan_sweep') {
      const sy = (-0.1 + ph * 1.2) * h;
      const g = ctx.createLinearGradient(0, sy - 38, 0, sy + 38);
      g.addColorStop(0, rgba(pri, 0));
      g.addColorStop(0.5, rgba(pri, 0.48 * glow));
      g.addColorStop(1, rgba(pri, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, sy - 38, w, 76);
      ctx.fillStyle = sec;
      ctx.fillRect(0, sy - 1.5, w, 3);
    } else if (fx === 'vhs_tear') {
      const barY = ((t * 0.42) % 1) * h;
      const g = ctx.createLinearGradient(0, barY - 22, 0, barY + 22);
      g.addColorStop(0, rgba(sec, 0));
      g.addColorStop(0.5, rgba(sec, 0.38 * glow));
      g.addColorStop(1, rgba(sec, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, barY - 22, w, 44);
      const stepT = Math.floor(t * 12);
      for (let s = 0; s < 3; s++) {
        if (pseudo(stepT * 5 + s) > 0.58) {
          const sy = pseudo(stepT * 11 + s * 3) * h;
          ctx.fillStyle = rgba(s % 2 === 0 ? pri : sec, 0.35 * glow);
          ctx.fillRect(0, sy, w, 3 + pseudo(stepT + s) * 8);
        }
      }
    } else if (fx === 'chromatic_pulse') {
      const cp = 0.5 + 0.5 * Math.sin(t * 7);
      const g = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.25, w * 0.5, h * 0.5, h * 0.62);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, rgba(cp > 0.5 ? pri : sec, 0.35 * glow));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (fx === 'crt_open' && ph < 0.48) {
      const open = Math.min(1, ph / 0.42);
      const gap = (h * (1 - open)) * 0.5;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, gap);
      ctx.fillRect(0, h - gap, w, gap);
      ctx.fillStyle = rgba(sec, 1 - open * 0.8);
      ctx.fillRect(0, h * 0.5 - 1.5, w, 3);
    }

    // 4. Grain
    if (recipe.grain) {
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      const step = Math.floor(t * 15);
      for (let i = 0; i < 65; i++) {
        ctx.fillRect(pseudo(step * 17 + i) * w, pseudo(step * 31 + i * 3) * h, 2, 2);
      }
    }

    // 5. Frame border
    if (recipe.frameBorder) {
      ctx.strokeStyle = rgba(pri, 0.85 * glow);
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, w - 4, h - 4);
    }

    // 6. Optional scanlines
    if (visual.scanlines) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      for (let y = 0; y < h; y += 3) {
        ctx.fillRect(0, y, w, 1);
      }
    }

    // 7. Optional bottom progress bar
    if (visual.showProgressBar) {
      const bx = w * 0.06;
      const bw = w * 0.88;
      const by = h * 0.915;
      const bh = 8;
      ctx.fillStyle = rgba(bg, 0.85);
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = rgba(pri, 0.65);
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = pri;
      ctx.fillRect(bx, by, bw * ph, bh);
    }

    // 8. Exit Effect (last 18% of boot)
    if (ph > 0.82) {
      const ep = (ph - 0.82) / 0.18;
      if (recipe.exitStyle === 'crt_collapse') {
        const cover = ep * h * 0.5;
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, w, cover);
        ctx.fillRect(0, h - cover, w, cover);
        ctx.fillStyle = rgba(sec, 1 - ep * 0.5);
        ctx.fillRect(0, h * 0.5 - 2, w, 4);
      } else if (recipe.exitStyle === 'iris') {
        ctx.save();
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.rect(0, 0, w, h);
        const r = Math.max(0, (1 - ep) * Math.hypot(w, h) * 0.55);
        ctx.arc(w * 0.5, h * 0.5, r, 0, Math.PI * 2, true);
        ctx.fill();
        ctx.restore();
      } else if (recipe.exitStyle === 'flicker_out') {
        const blink = Math.floor(ph * 26) % 2 === 0;
        ctx.fillStyle = rgba('#000000', blink ? 0.85 : ep * 0.65);
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.fillStyle = rgba('#000000', ep * 0.82);
        ctx.fillRect(0, 0, w, h);
      }
    }

    ctx.restore();
  }, [visual, progress, timeSec, logoRows]);

  return (
    <canvas
      ref={canvasRef}
      width={276}
      height={520}
      className={className}
    />
  );
};

export const BootPresetMiniThumb: React.FC<{
  preset: BootPresetId;
  primary: string;
  secondary: string;
  bg: string;
}> = ({ preset, primary, secondary, bg }) => {
  return (
    <span
      className="w-7 h-7 rounded-[6px] shrink-0 border border-[var(--studio-hairline)] flex items-center justify-center relative overflow-hidden"
      style={{ backgroundColor: bg }}
    >
      {preset === 'glitch_popup' && (
        <span
          className="w-5 h-3.5 border block"
          style={{
            borderColor: primary,
            background: `linear-gradient(180deg, ${primary} 0% 32%, #140810 32% 68%, ${secondary} 68% 82%, #140810 82%)`,
          }}
        />
      )}
      {preset === 'crt_bios' && (
        <span className="w-5 h-0.5" style={{ backgroundColor: primary }} />
      )}
      {preset === 'moonrise' && (
        <span
          className="w-3.5 h-3.5 rounded-full border-l-[3px] border-b border-transparent -rotate-12"
          style={{ borderLeftColor: primary, borderBottomColor: primary }}
        />
      )}
      {preset === 'neon_scan' && (
        <span className="w-full h-1" style={{ backgroundColor: primary, boxShadow: `0 0 6px ${primary}` }} />
      )}
      {preset === 'matrix_rain' && (
        <span className="flex gap-0.5 items-end h-4">
          <span className="w-0.5 h-3" style={{ backgroundColor: primary }} />
          <span className="w-0.5 h-4" style={{ backgroundColor: secondary }} />
          <span className="w-0.5 h-2" style={{ backgroundColor: primary }} />
        </span>
      )}
      {preset === 'audio_rings' && (
        <span className="w-4 h-4 rounded-full border-2" style={{ borderColor: primary }} />
      )}
      {preset === 'cyber_grid' && (
        <span
          className="w-full h-full block"
          style={{
            background: `linear-gradient(180deg, ${bg} 0% 45%, ${secondary} 48%, ${primary} 52%, ${bg} 100%)`,
          }}
        />
      )}
      {preset === 'vhs_tracking' && (
        <span className="w-full h-full flex flex-col justify-center gap-0.5">
          <span className="w-full h-1 opacity-70" style={{ backgroundColor: primary }} />
          <span className="w-3/4 h-0.5 self-end" style={{ backgroundColor: secondary }} />
        </span>
      )}
      {preset === 'radar_sweep' && (
        <span
          className="w-4.5 h-4.5 rounded-full border relative"
          style={{
            borderColor: primary,
            background: `conic-gradient(from 0deg, ${primary}AA 0deg 65deg, transparent 65deg 360deg)`,
          }}
        />
      )}
      {preset === 'star_warp' && (
        <span
          className="w-full h-full block"
          style={{
            background: `repeating-conic-gradient(from 0deg, ${secondary} 0deg 5deg, transparent 5deg 30deg)`,
            opacity: 0.75,
          }}
        />
      )}
      {preset === 'aurora_wave' && (
        <span
          className="w-full h-full block"
          style={{
            background: `linear-gradient(135deg, ${bg}, ${primary}, ${secondary}, ${bg})`,
          }}
        />
      )}
      {preset === 'vinyl_spin' && (
        <span
          className="w-5 h-5 rounded-full border-2 flex items-center justify-center"
          style={{ borderColor: primary }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: secondary }} />
        </span>
      )}
      {preset === 'equalizer_bars' && (
        <span className="flex gap-0.5 items-end h-4">
          <span className="w-1 h-2" style={{ backgroundColor: primary }} />
          <span className="w-1 h-4" style={{ backgroundColor: secondary }} />
          <span className="w-1 h-3" style={{ backgroundColor: primary }} />
          <span className="w-1 h-2.5" style={{ backgroundColor: secondary }} />
        </span>
      )}
      {preset === 'pixel_mosaic' && (
        <span className="grid grid-cols-2 gap-0.5 w-4 h-4">
          <span style={{ backgroundColor: primary }} />
          <span style={{ backgroundColor: secondary }} />
          <span style={{ backgroundColor: secondary }} />
          <span style={{ backgroundColor: primary }} />
        </span>
      )}
      {preset === 'dna_helix' && (
        <span className="flex flex-col gap-0.5 items-center">
          <span className="w-3.5 h-1 rounded-full -rotate-12" style={{ backgroundColor: primary }} />
          <span className="w-3.5 h-1 rounded-full rotate-12" style={{ backgroundColor: secondary }} />
          <span className="w-3.5 h-1 rounded-full -rotate-12" style={{ backgroundColor: primary }} />
        </span>
      )}
      {preset === 'cassette_tape' && (
        <span
          className="w-5 h-3.5 border rounded-[1px] flex items-center justify-around px-0.5"
          style={{ borderColor: primary }}
        >
          <span className="w-1.5 h-1.5 rounded-full border" style={{ borderColor: secondary }} />
          <span className="w-1.5 h-1.5 rounded-full border" style={{ borderColor: secondary }} />
        </span>
      )}
      {preset === 'prism_laser' && (
        <span
          className="w-0 h-0 block"
          style={{
            borderLeft: '7px solid transparent',
            borderRight: '7px solid transparent',
            borderBottom: `12px solid ${secondary}`,
            filter: `drop-shadow(0 0 3px ${primary})`,
          }}
        />
      )}
      {preset === 'hex_shield' && (
        <span
          className="w-4 h-4 border-2 rotate-45 block"
          style={{ borderColor: primary, boxShadow: `inset 0 0 4px ${secondary}` }}
        />
      )}
      {preset === 'oscilloscope' && (
        <span className="flex items-center gap-0.5">
          <span className="w-1 h-2 rounded-full" style={{ backgroundColor: primary }} />
          <span className="w-1 h-4 rounded-full" style={{ backgroundColor: secondary }} />
          <span className="w-1 h-1.5 rounded-full" style={{ backgroundColor: primary }} />
          <span className="w-1 h-3 rounded-full" style={{ backgroundColor: secondary }} />
        </span>
      )}
      {preset === 'tunnel_portal' && (
        <span
          className="w-5 h-5 rounded-full border-2 flex items-center justify-center"
          style={{ borderColor: primary }}
        >
          <span className="w-2.5 h-2.5 rounded-full border" style={{ borderColor: secondary }} />
        </span>
      )}
      {preset === 'logo' && (
        <span className="grid grid-cols-3 gap-px w-4 h-4">
          <span style={{ backgroundColor: primary }} />
          <span style={{ backgroundColor: secondary }} />
          <span style={{ backgroundColor: primary }} />
          <span style={{ backgroundColor: secondary }} />
          <span style={{ backgroundColor: secondary }} />
          <span style={{ backgroundColor: secondary }} />
          <span style={{ backgroundColor: primary }} />
          <span className="opacity-20" style={{ backgroundColor: primary }} />
          <span style={{ backgroundColor: primary }} />
        </span>
      )}
      {preset === 'custom' && (
        <span
          className="w-4 h-4 rounded-[6px] border"
          style={{
            borderColor: secondary,
            background: `linear-gradient(135deg, ${primary}, ${secondary})`,
          }}
        />
      )}
    </span>
  );
};
