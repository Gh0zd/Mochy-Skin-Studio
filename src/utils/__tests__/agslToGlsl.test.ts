import { describe, expect, it } from 'vitest';
import { transpileAgslToGlsl } from '../agslToGlsl';
import {
  DEFAULT_BG_SHADER_CONFIGS,
  generateBgShaderAgsl,
} from '../bgShaderGenerator';
import {
  COMMUNITY_AGSL_PRESETS,
  DEFAULT_AURORA_AGSL,
} from '../../data/presets';

describe('transpileAgslToGlsl (WebGL2 preview compatibility)', () => {
  it('transpiles every built-in background shader generator output cleanly', () => {
    for (const [kind, cfg] of Object.entries(DEFAULT_BG_SHADER_CONFIGS)) {
      const agsl = generateBgShaderAgsl(cfg);
      const res = transpileAgslToGlsl(agsl);
      expect(res.ok, `${kind} failed: ${res.error}`).toBe(true);
      expect(res.glsl).toContain('#version 300 es');
      expect(res.glsl).toContain('void main()');
      expect(res.glsl).not.toMatch(/\b(float[234]|half[234]?|layout\s*\(\s*color\s*\))\b/);
    }
  });

  it('transpiles DEFAULT_AURORA_AGSL and extracts softness uniform', () => {
    const res = transpileAgslToGlsl(DEFAULT_AURORA_AGSL);
    expect(res.ok, res.error).toBe(true);
    expect(res.declaredUniforms).toContain('softness');
    expect(res.declaredUniforms).toContain('played');
    expect(res.declaredUniforms).toContain('cover');
    expect(res.glsl).toContain('uniform vec4 played;');
    expect(res.glsl).toContain('uniform vec4 cover;');
    expect(res.glsl).not.toMatch(/\blayout\s*\(\s*color\s*\)/);
  });

  it('transpiles all standalone community background shader presets', () => {
    for (const preset of COMMUNITY_AGSL_PRESETS) {
      if (/\buniform\s+shader\b/.test(preset.code)) continue;
      const res = transpileAgslToGlsl(preset.code);
      expect(res.ok, `${preset.id} failed: ${res.error}`).toBe(true);
      expect(res.glsl).not.toMatch(/\b(float[234]|half[234]?)\b/);
    }
  });

  it('rejects shaders that require uniform shader content sampler', () => {
    const res = transpileAgslToGlsl('uniform shader content; half4 main(float2 p) { return content.eval(p); }');
    expect(res.ok).toBe(false);
    expect(res.error).toBeTruthy();
  });

  it('provides saturate() and unpremul() helpers when used', () => {
    const agsl = `uniform float2 size;
half4 main(float2 p) {
  float v = saturate(p.x / max(size.x, 1.0));
  return unpremul(half4(v, v, v, 1.0h));
}`;
    const res = transpileAgslToGlsl(agsl);
    expect(res.ok, res.error).toBe(true);
    expect(res.glsl).toContain('float saturate(float x)');
    expect(res.glsl).toContain('vec4 unpremul(vec4 c)');
  });

  it('safely handles inverted smoothstep() edges in WebGL2 GLSL', () => {
    const agsl = `uniform float2 size;
half4 main(float2 p) {
  float b = smoothstep(0.025, 0.004, abs(p.y / max(size.y, 1.0) - 0.5));
  return half4(b, b, b, 1.0);
}`;
    const res = transpileAgslToGlsl(agsl);
    expect(res.ok, res.error).toBe(true);
    expect(res.glsl).toContain('float _mochy_smoothstep(float e0, float e1, float x)');
    expect(res.glsl).not.toMatch(/(?<!_mochy_)smoothstep\s*\(/);

    const liquid = generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.liquid_waves);
    expect(liquid).toContain('1.0 - smoothstep(0.004, 0.025');
  });
});
