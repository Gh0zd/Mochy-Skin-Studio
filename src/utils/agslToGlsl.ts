/**
 * Transpiles standalone Android AGSL shaders into WebGL2 (OpenGL ES 3.0 / GLSL 300 es)
 * following Mochy Music's documented compatibility mapping:
 * - float2..4 -> vec2..4
 * - half -> float, half2..4 -> vec2..4
 * - float2x2..4x4 / half2x2..4x4 -> mat2..4
 * - layout(color) removed
 * - saturate() / unpremul() helper functions provided
 * - sk_FragCoord / main(float2 p) mapped to top-left origin matching Skia/Android
 */

export interface AgslTranspileResult {
  ok: boolean;
  glsl: string;
  declaredUniforms: string[];
  error?: string;
}

const KNOWN_MOCHY_UNIFORMS = new Set([
  'size',
  'time',
  'progress',
  'level',
  'bass',
  'mid',
  'treble',
  'playing',
  'density',
  'played',
  'remaining',
  'cover',
  'accent',
  'line',
  'lineProgress',
  'wordProgress',
  'singing',
  'position',
]);

function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (match) => match.replace(/[^\n]/g, ' '))
    .replace(/\/\/[^\n]*/g, '');
}

export function isKnownMochyUniform(name: string): boolean {
  return KNOWN_MOCHY_UNIFORMS.has(name);
}

export function transpileAgslToGlsl(agslSource: string): AgslTranspileResult {
  if (!agslSource || !agslSource.trim()) {
    return { ok: false, glsl: '', declaredUniforms: [], error: 'Shader vacío.' };
  }

  const normalized = agslSource.replace(/\r\n/g, '\n');
  const commentFree = stripComments(normalized);

  if (/\buniform\s+shader\b/.test(commentFree)) {
    return {
      ok: false,
      glsl: '',
      declaredUniforms: [],
      error: 'Los shaders con `uniform shader` (como glass/screen) requieren textura de fondo y no son independientes.',
    };
  }

  if (/#\s*(include|pragma|extension|version)\b/.test(commentFree)) {
    return {
      ok: false,
      glsl: '',
      declaredUniforms: [],
      error: 'Directiva de preprocesador no permitida en Mochy AGSL.',
    };
  }

  if (!/\b(half4|float4|vec4)\s+main\s*\(/.test(commentFree)) {
    return {
      ok: false,
      glsl: '',
      declaredUniforms: [],
      error: 'No se encontró la función principal `half4 main(float2 p)`.',
    };
  }

  // Strip comments safely before transforming tokens so comments never confuse regexes
  let body = commentFree;

  // Remove layout(color) qualifiers
  body = body.replace(/\blayout\s*\(\s*color\s*\)\s*/g, '');

  // Strip half float literal suffixes like 1.0h or 0.5H
  body = body.replace(/(\b\d+(?:\.\d+)?)[hH]\b/g, '$1');

  // Collect declared uniform names before type replacement
  const declaredUniforms: string[] = [];
  const uniformRegex = /\buniform\s+[A-Za-z0-9_]+\s+([A-Za-z_][A-Za-z0-9_]*)\s*;/g;
  let uMatch: RegExpExecArray | null;
  while ((uMatch = uniformRegex.exec(body)) !== null) {
    declaredUniforms.push(uMatch[1]);
  }

  // Replace AGSL matrix & vector & scalar types with GLSL ES 3.0 equivalents
  const typeReplacements: [RegExp, string][] = [
    [/\bfloat2x2\b/g, 'mat2'],
    [/\bfloat3x3\b/g, 'mat3'],
    [/\bfloat4x4\b/g, 'mat4'],
    [/\bhalf2x2\b/g, 'mat2'],
    [/\bhalf3x3\b/g, 'mat3'],
    [/\bhalf4x4\b/g, 'mat4'],
    [/\bfloat2\b/g, 'vec2'],
    [/\bfloat3\b/g, 'vec3'],
    [/\bfloat4\b/g, 'vec4'],
    [/\bhalf2\b/g, 'vec2'],
    [/\bhalf3\b/g, 'vec3'],
    [/\bhalf4\b/g, 'vec4'],
    [/\bhalf\b/g, 'float'],
    [/\bint2\b/g, 'ivec2'],
    [/\bint3\b/g, 'ivec3'],
    [/\bint4\b/g, 'ivec4'],
    [/\bbool2\b/g, 'bvec2'],
    [/\bbool3\b/g, 'bvec3'],
    [/\bbool4\b/g, 'bvec4'],
    [/\bsk_FragCoord\b/g, 'vec4(gl_FragCoord.x, _mochy_res.y - gl_FragCoord.y, gl_FragCoord.z, gl_FragCoord.w)'],
  ];

  for (const [pattern, replacement] of typeReplacements) {
    body = body.replace(pattern, replacement);
  }

  // Rename AGSL entry point `vec4 main(vec2 ...)` -> `vec4 _mochy_agsl_main(vec2 ...)`
  let hasMainArg = false;
  body = body.replace(
    /\bvec4\s+main\s*\(\s*vec2\s+([A-Za-z_][A-Za-z0-9_]*)\s*\)/,
    (_m, argName: string) => {
      hasMainArg = true;
      return `vec4 _mochy_agsl_main(vec2 ${argName})`;
    }
  );
  if (!hasMainArg) {
    body = body.replace(/\bvec4\s+main\s*\(\s*\)/, 'vec4 _mochy_agsl_main()');
  }

  // Replace smoothstep calls with a safe helper because GLSL ES 3.00 leaves
  // edge0 >= edge1 undefined (used in many AGSL fade/band shaders).
  const needsSafeSmoothstep = /\bsmoothstep\s*\(/.test(body);
  if (needsSafeSmoothstep) {
    body = body.replace(/\bsmoothstep\s*\(/g, '_mochy_smoothstep(');
  }

  // Inject helper built-ins matching AGSL / SkSL semantics only when not redefined by user
  const needsSaturate = /\bsaturate\s*\(/.test(body) && !/\bfunction\s+saturate\b|\b(?:float|vec[234])\s+saturate\s*\(/.test(body);
  const needsUnpremul = /\bunpremul\s*\(/.test(body) && !/\bvec4\s+unpremul\s*\(/.test(body);

  const helpers: string[] = [];
  if (needsSafeSmoothstep) {
    helpers.push(
      'float _mochy_smoothstep(float e0, float e1, float x) {',
      '  if (e0 <= e1) { float t = clamp((x - e0) / max(e1 - e0, 0.00001), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }',
      '  float t = clamp((e0 - x) / max(e0 - e1, 0.00001), 0.0, 1.0); return t * t * (3.0 - 2.0 * t);',
      '}'
    );
  }
  if (needsSaturate) {
    helpers.push(
      'float saturate(float x) { return clamp(x, 0.0, 1.0); }',
      'vec2 saturate(vec2 x) { return clamp(x, 0.0, 1.0); }',
      'vec3 saturate(vec3 x) { return clamp(x, 0.0, 1.0); }',
      'vec4 saturate(vec4 x) { return clamp(x, 0.0, 1.0); }'
    );
  }
  if (needsUnpremul) {
    helpers.push(
      'vec4 unpremul(vec4 c) { return vec4(c.rgb / max(c.a, 0.0001), c.a); }'
    );
  }

  const callExpr = hasMainArg
    ? '_mochy_agsl_main(vec2(gl_FragCoord.x, _mochy_res.y - gl_FragCoord.y))'
    : '_mochy_agsl_main()';

  const glsl = [
    '#version 300 es',
    'precision highp float;',
    'precision highp int;',
    'uniform vec2 _mochy_res;',
    'out vec4 _mochy_outColor;',
    ...helpers,
    body,
    'void main() {',
    `  _mochy_outColor = ${callExpr};`,
    '}',
    '',
  ].join('\n');

  return {
    ok: true,
    glsl,
    declaredUniforms,
  };
}
