import React, { useEffect, useRef } from 'react';
import type { BarShaderPreset } from '../types/mochy';
import { hexToRgbNorm, writeBarShaderPixel } from '../utils/barShaderGenerator';

interface BarShaderCanvasPreviewProps {
  preset: BarShaderPreset;
  primaryColor: string;
  secondaryColor: string;
  speed: number;
  selectedIndex: number; // 0..tabCount-1
  tabCount: number;
  pressed?: boolean;
  className?: string;
}

const BUF_W = 133;
const BUF_H = 28;
const FRAME_MS = 1000 / 30; // Match Mochy's 30fps shader cadence & cut studio CPU/RAM

export const BarShaderCanvasPreview: React.FC<BarShaderCanvasPreviewProps> = ({
  preset,
  primaryColor,
  secondaryColor,
  speed,
  selectedIndex,
  tabCount,
  pressed = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const smoothXRef = useRef<number>((selectedIndex + 0.5) / Math.max(1, tabCount));
  const targetXRef = useRef<number>((selectedIndex + 0.5) / Math.max(1, tabCount));
  const pressedRef = useRef<boolean>(pressed);
  const propsRef = useRef({
    preset,
    speed,
    pri: hexToRgbNorm(primaryColor, [1, 0.18, 0.52]),
    sec: hexToRgbNorm(secondaryColor, [0.22, 0.95, 1]),
  });

  useEffect(() => {
    targetXRef.current = (selectedIndex + 0.5) / Math.max(1, tabCount);
  }, [selectedIndex, tabCount]);

  useEffect(() => {
    pressedRef.current = pressed;
  }, [pressed]);

  useEffect(() => {
    propsRef.current = {
      preset,
      speed,
      pri: hexToRgbNorm(primaryColor, [1, 0.18, 0.52]),
      sec: hexToRgbNorm(secondaryColor, [0.22, 0.95, 1]),
    };
  }, [preset, primaryColor, secondaryColor, speed]);

  useEffect(() => {
    if (preset === 'none') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Single reused ImageData buffer — zero per-frame or per-pixel heap allocations
    const img = ctx.createImageData(BUF_W, BUF_H);
    const data = img.data;
    const aspect = BUF_W / BUF_H;

    let raf = 0;
    let lastTick = 0;
    const start = performance.now();

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (document.hidden || now - lastTick < FRAME_MS) return;
      lastTick = now;

      const { preset: p, speed: spd, pri, sec } = propsRef.current;
      const t = ((now - start) / 1000) * Math.max(0.4, Math.min(2.5, spd || 1));

      // Smooth spring interpolation mimicking Mochy's pill spring
      smoothXRef.current += (targetXRef.current - smoothXRef.current) * 0.24;
      const cx = smoothXRef.current;
      const lift = pressedRef.current ? 1.55 : 1.0;

      let idx = 0;
      for (let y = 0; y < BUF_H; y++) {
        const v = (y + 0.5) / BUF_H;
        for (let x = 0; x < BUF_W; x++) {
          const u = (x + 0.5) / BUF_W;
          writeBarShaderPixel(data, idx, p, u, v, aspect, cx, t, lift, pri, sec);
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

export const BarShaderMiniThumb: React.FC<{
  preset: BarShaderPreset;
  primary: string;
  secondary: string;
}> = ({ preset, primary, secondary }) => {
  if (preset === 'none') {
    return <span className="w-full h-3 rounded-[6px] bg-[var(--studio-raised)] border border-[var(--studio-hairline)] block" />;
  }
  if (preset === 'comet') {
    return (
      <span
        className="w-full h-3 rounded-[6px] block relative overflow-hidden"
        style={{
          background: `linear-gradient(90deg, transparent 5%, ${primary}88 45%, ${secondary} 62%, transparent 90%)`,
          boxShadow: `inset 0 1.5px 0 ${primary}, inset 0 -1.5px 0 ${secondary}`,
        }}
      />
    );
  }
  if (preset === 'liquid_wave') {
    return (
      <span
        className="w-full h-3 rounded-[6px] block"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${secondary}, transparent 42%, ${primary}99 58%, transparent 80%)`,
        }}
      />
    );
  }
  if (preset === 'prism_beam') {
    return (
      <span
        className="w-full h-3 rounded-[6px] block"
        style={{
          background: 'linear-gradient(90deg, #ff4fd8, #facc15, #34d399, #38bdf8, #a855f7)',
        }}
      />
    );
  }
  if (preset === 'electric_arc') {
    return (
      <span
        className="w-full h-3 rounded-[6px] block relative overflow-hidden bg-[#0a0f1c]"
        style={{
          backgroundImage: `linear-gradient(155deg, transparent 38%, ${primary} 48%, ${secondary} 50%, transparent 56%)`,
        }}
      />
    );
  }
  if (preset === 'sonar_sweep') {
    return (
      <span className="w-full h-3 rounded-[6px] bg-[#04120c] flex items-center justify-center">
        <span className="w-4 h-4 rounded-full border flex items-center justify-center" style={{ borderColor: primary }}>
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: secondary }} />
        </span>
      </span>
    );
  }
  if (preset === 'pixel_trail') {
    return (
      <span className="w-full h-3 rounded-[6px] bg-[#14070c] grid grid-cols-6 gap-0.5 p-0.5">
        <span style={{ backgroundColor: primary, opacity: 0.35 }} />
        <span style={{ backgroundColor: secondary, opacity: 0.75 }} />
        <span style={{ backgroundColor: primary }} />
        <span style={{ backgroundColor: secondary }} />
        <span style={{ backgroundColor: primary, opacity: 0.55 }} />
        <span style={{ backgroundColor: secondary, opacity: 0.2 }} />
      </span>
    );
  }
  return (
    <span
      className="w-full h-3 rounded-[6px] block"
      style={{
        background: `linear-gradient(115deg, #060914, ${primary}AA, ${secondary}BB, #060914)`,
      }}
    />
  );
};
