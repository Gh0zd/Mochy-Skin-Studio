import React, { useEffect, useRef } from 'react';
import { transpileAgslToGlsl } from '../utils/agslToGlsl';

export interface AgslShaderCanvasProps {
  shaderCode: string;
  width: number;
  height: number;
  time: number;
  progress: number;
  audioEnergy: { bass: number; mid: number; treble: number; level: number };
  playing: boolean;
  density?: number;
  playedColor: string;
  remainingColor: string;
  coverColor: string;
  accentColor: string;
  uniforms?: Record<string, number>;
  className?: string;
  style?: React.CSSProperties;
  onCompileError?: (error: string | null) => void;
}

const VERT_SRC = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2(3.0, -1.0),
  vec2(-1.0, 3.0)
);
void main() {
  gl_Position = vec4(POS[gl_VertexID], 0.0, 1.0);
}
`;

function parseColorToRgba(input: string, fallback: [number, number, number, number]): [number, number, number, number] {
  if (!input) return fallback;
  const trimmed = input.trim();

  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1);
    if (hex.length === 3) {
      const r = parseInt(hex[0] + hex[0], 16) / 255;
      const g = parseInt(hex[1] + hex[1], 16) / 255;
      const b = parseInt(hex[2] + hex[2], 16) / 255;
      return [r, g, b, 1];
    }
    if (hex.length === 6) {
      const r = parseInt(hex.slice(0, 2), 16) / 255;
      const g = parseInt(hex.slice(2, 4), 16) / 255;
      const b = parseInt(hex.slice(4, 6), 16) / 255;
      return [r, g, b, 1];
    }
    if (hex.length === 8) {
      // Mochy hex format is #AARRGGBB
      const a = parseInt(hex.slice(0, 2), 16) / 255;
      const r = parseInt(hex.slice(2, 4), 16) / 255;
      const g = parseInt(hex.slice(4, 6), 16) / 255;
      const b = parseInt(hex.slice(6, 8), 16) / 255;
      return [r, g, b, a];
    }
  }

  const rgbaMatch = trimmed.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (rgbaMatch) {
    return [
      Math.max(0, Math.min(1, Number(rgbaMatch[1]) / 255)),
      Math.max(0, Math.min(1, Number(rgbaMatch[2]) / 255)),
      Math.max(0, Math.min(1, Number(rgbaMatch[3]) / 255)),
      rgbaMatch[4] !== undefined ? Math.max(0, Math.min(1, Number(rgbaMatch[4]))) : 1,
    ];
  }

  return fallback;
}

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | string {
  const shader = gl.createShader(type);
  if (!shader) return 'No se pudo crear el shader WebGL2.';
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || 'Error de compilación GLSL.';
    gl.deleteShader(shader);
    return info;
  }
  return shader;
}

interface GlProgramBundle {
  gl: WebGL2RenderingContext;
  program: WebGLProgram;
  vao: WebGLVertexArrayObject | null;
  locations: Map<string, WebGLUniformLocation | null>;
  declaredUniforms: string[];
}

export const AgslShaderCanvas: React.FC<AgslShaderCanvasProps> = ({
  shaderCode,
  width,
  height,
  time,
  progress,
  audioEnergy,
  playing,
  density,
  playedColor,
  remainingColor,
  coverColor,
  accentColor,
  uniforms,
  className,
  style,
  onCompileError,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bundleRef = useRef<GlProgramBundle | null>(null);
  const onCompileErrorRef = useRef(onCompileError);
  onCompileErrorRef.current = onCompileError;

  // Compile shader program whenever shaderCode changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const cleanupBundle = () => {
      const prev = bundleRef.current;
      if (prev) {
        if (prev.vao) prev.gl.deleteVertexArray(prev.vao);
        prev.gl.deleteProgram(prev.program);
        bundleRef.current = null;
      }
    };

    const transpiled = transpileAgslToGlsl(shaderCode);
    if (!transpiled.ok) {
      cleanupBundle();
      onCompileErrorRef.current?.(transpiled.error || 'No se pudo transpilar el shader AGSL.');
      return;
    }

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
    });
    if (!gl) {
      cleanupBundle();
      onCompileErrorRef.current?.('WebGL2 no disponible en este navegador.');
      return;
    }

    const vert = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    if (typeof vert === 'string') {
      cleanupBundle();
      onCompileErrorRef.current?.(vert);
      return;
    }

    const frag = compileShader(gl, gl.FRAGMENT_SHADER, transpiled.glsl);
    if (typeof frag === 'string') {
      gl.deleteShader(vert);
      cleanupBundle();
      onCompileErrorRef.current?.(frag);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      cleanupBundle();
      onCompileErrorRef.current?.('No se pudo enlazar el programa WebGL2.');
      return;
    }

    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    gl.deleteShader(vert);
    gl.deleteShader(frag);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const linkLog = gl.getProgramInfoLog(program) || 'Error enlazando programa WebGL2.';
      gl.deleteProgram(program);
      cleanupBundle();
      onCompileErrorRef.current?.(linkLog);
      return;
    }

    cleanupBundle();
    const vao = gl.createVertexArray();
    const locations = new Map<string, WebGLUniformLocation | null>();
    locations.set('_mochy_res', gl.getUniformLocation(program, '_mochy_res'));
    for (const uName of transpiled.declaredUniforms) {
      locations.set(uName, gl.getUniformLocation(program, uName));
    }

    bundleRef.current = {
      gl,
      program,
      vao,
      locations,
      declaredUniforms: transpiled.declaredUniforms,
    };
    onCompileErrorRef.current?.(null);

    return cleanupBundle;
  }, [shaderCode]);

  // Draw frame whenever uniforms/size/state change
  useEffect(() => {
    const canvas = canvasRef.current;
    const bundle = bundleRef.current;
    if (!canvas || !bundle) return;

    const { gl, program, vao, locations, declaredUniforms } = bundle;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxW = Math.max(1, Math.round(width * dpr));
    const pxH = Math.max(1, Math.round(height * dpr));

    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
    }

    gl.viewport(0, 0, pxW, pxH);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(program);

    const set1f = (name: string, val: number) => {
      const loc = locations.get(name);
      if (loc) gl.uniform1f(loc, val);
    };
    const set2f = (name: string, x: number, y: number) => {
      const loc = locations.get(name);
      if (loc) gl.uniform2f(loc, x, y);
    };
    const set4f = (name: string, rgba: [number, number, number, number]) => {
      const loc = locations.get(name);
      if (loc) gl.uniform4f(loc, rgba[0], rgba[1], rgba[2], rgba[3]);
    };

    set2f('_mochy_res', pxW, pxH);
    set2f('size', pxW, pxH);
    set1f('time', time);
    set1f('progress', Math.max(0, Math.min(1, progress)));
    set1f('level', Math.max(0, Math.min(1, audioEnergy.level)));
    set1f('bass', Math.max(0, Math.min(1, audioEnergy.bass)));
    set1f('mid', Math.max(0, Math.min(1, audioEnergy.mid)));
    set1f('treble', Math.max(0, Math.min(1, audioEnergy.treble)));
    set1f('playing', playing ? 1 : 0);
    set1f('density', density ?? dpr * 2.5);
    set4f('played', parseColorToRgba(playedColor, [0.49, 0.23, 0.93, 1]));
    set4f('remaining', parseColorToRgba(remainingColor, [0.06, 0.08, 0.14, 1]));
    set4f('cover', parseColorToRgba(coverColor, [0.13, 0.83, 0.93, 1]));
    set4f('accent', parseColorToRgba(accentColor, [0.96, 0.45, 0.71, 1]));

    // Sensible defaults for common custom uniforms not explicitly supplied
    for (const uName of declaredUniforms) {
      if (uniforms && typeof uniforms[uName] === 'number' && Number.isFinite(uniforms[uName])) {
        set1f(uName, uniforms[uName]);
      } else if (uName === 'softness') {
        set1f('softness', 0.6);
      }
    }

    if (vao) gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (vao) gl.bindVertexArray(null);
  }, [
    shaderCode,
    width,
    height,
    time,
    progress,
    audioEnergy.bass,
    audioEnergy.mid,
    audioEnergy.treble,
    audioEnergy.level,
    playing,
    density,
    playedColor,
    remainingColor,
    coverColor,
    accentColor,
    uniforms,
  ]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        ...style,
      }}
    />
  );
};

export interface AgslShaderLayerProps extends Omit<AgslShaderCanvasProps, 'onCompileError'> {
  renderFallback: () => React.ReactNode;
  containerStyle?: React.CSSProperties;
}

export const AgslShaderLayer: React.FC<AgslShaderLayerProps> = ({
  renderFallback,
  containerStyle,
  shaderCode,
  ...canvasProps
}) => {
  const [failedCode, setFailedCode] = React.useState<string | null>(null);
  const handleError = React.useCallback(
    (err: string | null) => {
      setFailedCode(err ? shaderCode : null);
    },
    [shaderCode]
  );

  if (!shaderCode || failedCode === shaderCode) {
    return <>{renderFallback()}</>;
  }

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" style={containerStyle}>
      <AgslShaderCanvas
        {...canvasProps}
        shaderCode={shaderCode}
        onCompileError={handleError}
      />
    </div>
  );
};

