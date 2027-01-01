import React, { useEffect, useRef } from 'react';
import {
  hexToScreenRgbNorm,
  writeScreenOverlayPixel,
  type ScreenShaderPreset,
} from '../utils/screenShaderGenerator';

interface ScreenShaderCanvasPreviewProps {
  preset: ScreenShaderPreset;
  primaryColor: string;
  secondaryColor: string;
  intensity: number; // 0.2..1.0
  speed: number; // 0.4..2.5
  className?: string;
}

const BUF_W = 133;
const BUF_H = 255;
const FRAME_MS = 1000 / 30; // Match Mochy's 30fps screen shader cadence & reduce studio RAM/CPU

export const ScreenShaderCanvasPreview: React.FC<ScreenShaderCanvasPreviewProps> = ({
  preset,
  primaryColor,
  secondaryColor,
  intensity,
  speed,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({
    preset,
    intensity,
    speed,
    pri: hexToScreenRgbNorm(primaryColor, [0.48, 0.87, 0.63]),
    sec: hexToScreenRgbNorm(secondaryColor, [0.87, 0.97, 0.91]),
  });

  useEffect(() => {
    propsRef.current = {
      preset,
      intensity,
      speed,
      pri: hexToScreenRgbNorm(primaryColor, [0.48, 0.87, 0.63]),
      sec: hexToScreenRgbNorm(secondaryColor, [0.87, 0.97, 0.91]),
    };
  }, [preset, primaryColor, secondaryColor, intensity, speed]);

  useEffect(() => {
    if (preset === 'none') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Single reused ImageData buffer — zero per-frame or per-pixel heap allocations
    const img = ctx.createImageData(BUF_W, BUF_H);
    const data = img.data;

    let raf = 0;
    let lastTick = 0;
    const start = performance.now();

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (document.hidden || now - lastTick < FRAME_MS) return;
      lastTick = now;

      const cfg = propsRef.current;
      const t = ((now - start) / 1000) * Math.max(0.4, Math.min(2.5, cfg.speed || 1));

      let idx = 0;
      for (let y = 0; y < BUF_H; y++) {
        const v = (y + 0.5) / BUF_H;
        const py = y * 2;
        for (let x = 0; x < BUF_W; x++) {
          const u = (x + 0.5) / BUF_W;
          writeScreenOverlayPixel(
            data,
            idx,
            cfg.preset,
            u,
            v,
            py,
            t,
            cfg.intensity,
            cfg.pri,
            cfg.sec
          );
          idx += 4;
        }
      }
      ctx.putImageData(img, 0, 0);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [preset]);

  if (preset === 'none') return null;

  return (
    <canvas
      ref={canvasRef}
      width={BUF_W}
      height={BUF_H}
      className={`pointer-events-none ${className}`}
    />
  );
};

export const ScreenShaderMiniThumb: React.FC<{
  preset: ScreenShaderPreset;
  primary: string;
  secondary: string;
}> = ({ preset, primary, secondary }) => {
  if (preset === 'none') {
    return <span className="w-full h-3.5 rounded-[6px] bg-[var(--studio-raised)] border border-[var(--studio-hairline)] block" />;
  }
  if (preset === 'crt_scanlines') {
    return (
      <span
        className="w-full h-3.5 rounded-[6px] block"
        style={{
          backgroundImage: `repeating-linear-gradient(0deg, ${primary}55 0px, ${primary}55 1px, #040d08 1px, #040d08 3px)`,
          boxShadow: `inset 0 0 8px ${primary}66`,
        }}
      />
    );
  }
  if (preset === 'chromatic_rgb') {
    return (
      <span
        className="w-full h-3.5 rounded-[6px] block"
        style={{
          background: `linear-gradient(90deg, ${primary}, #121218 42%, #121218 58%, ${secondary})`,
        }}
      />
    );
  }
  if (preset === 'vhs_tracking') {
    return (
      <span
        className="w-full h-3.5 rounded-[6px] block"
        style={{
          background: `linear-gradient(180deg, #10131c 0%, ${primary}88 45%, ${secondary}77 62%, #10131c 100%)`,
        }}
      />
    );
  }
  if (preset === 'cyber_vignette') {
    return (
      <span
        className="w-full h-3.5 rounded-[6px] block bg-[#080d14]"
        style={{
          boxShadow: `inset 0 0 0 2px ${primary}, inset 0 0 8px ${secondary}aa`,
        }}
      />
    );
  }
  if (preset === 'film_grain') {
    return (
      <span
        className="w-full h-3.5 rounded-[6px] block"
        style={{
          background: `radial-gradient(circle, ${secondary}66 0%, ${primary}55 45%, #1d1408 100%)`,
        }}
      />
    );
  }
  if (preset === 'thermal_vision') {
    return (
      <span
        className="w-full h-3.5 rounded-[6px] block"
        style={{
          background: `linear-gradient(90deg, ${secondary}, ${primary})`,
        }}
      />
    );
  }
  // tint_aura
  return (
    <span
      className="w-full h-3.5 rounded-[6px] block"
      style={{
        background: `radial-gradient(circle at 25% 35%, ${primary}aa, transparent 60%), radial-gradient(circle at 75% 65%, ${secondary}aa, transparent 65%), #0c0a16`,
      }}
    />
  );
};
