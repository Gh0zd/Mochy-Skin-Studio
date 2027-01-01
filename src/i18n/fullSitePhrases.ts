import { AppLanguage } from './languages';
import {
  LOCALE_PHRASES,
  NON_ES_LANGS,
  NonEsLanguage,
} from './locales';

export { LOCALE_PHRASES, NON_ES_LANGS };
export type { NonEsLanguage };

const LOWER_PHRASES: Record<NonEsLanguage, Map<string, string>> = (() => {
  const result = {} as Record<NonEsLanguage, Map<string, string>>;
  for (const lang of NON_ES_LANGS) {
    const map = new Map<string, string>();
    for (const [k, v] of Object.entries(LOCALE_PHRASES[lang])) {
      map.set(k.toLowerCase(), v);
    }
    result[lang] = map;
  }
  return result;
})();

const SORTED_EXACT_KEYS = Object.keys(LOCALE_PHRASES.tl).sort(
  (a, b) => b.length - a.length
);

export function lookupPhrase(text: string, lang: AppLanguage): string | null {
  if (lang === 'es') return text;
  const dict = LOCALE_PHRASES[lang];
  const exact = dict[text];
  if (exact) return exact;
  return LOWER_PHRASES[lang].get(text.toLowerCase()) ?? null;
}

export function translateUiString(raw: string, lang: AppLanguage): string {
  if (lang === 'es' || !raw) return raw;

  // Preserve leading/trailing whitespace so inline spacing never shifts
  const leadMatch = raw.match(/^\s*/);
  const trailMatch = raw.match(/\s*$/);
  const leading = leadMatch ? leadMatch[0] : '';
  const trailing = trailMatch ? trailMatch[0] : '';
  const core = raw.slice(leading.length, raw.length - trailing.length);
  if (!core || core.length < 2) return raw;

  // 1. Direct exact / case-insensitive match
  const direct = lookupPhrase(core, lang);
  if (direct) return `${leading}${direct}${trailing}`;

  // 1a. Leading decorative symbol e.g. "● Actualización automática", "+ Icono", "✓ Listo"
  const symMatch = core.match(/^([●•▸►✓✔⚠+–—]\s*)(.+)$/);
  if (symMatch && symMatch[2].trim().length >= 2) {
    const restTrans = translateUiString(symMatch[2], lang);
    if (restTrans !== symMatch[2]) {
      return `${leading}${symMatch[1]}${restTrans}${trailing}`;
    }
  }

  // 1b. Numbered section prefix e.g. "3. Contenido", "4. Interacción y Condiciones"
  const numberedMatch = core.match(/^(\d+[.)]\s+)(.+)$/);
  if (numberedMatch) {
    const restTrans = translateUiString(numberedMatch[2], lang);
    if (restTrans !== numberedMatch[2]) {
      return `${leading}${numberedMatch[1]}${restTrans}${trailing}`;
    }
  }

  // 1c. Dynamic UI sentence templates
  const menuDescMatch = core.match(
    /^Diseño del menú desplegable y hasta\s+(\d+)\s+botones con cualquiera de los 12 callers\.$/
  );
  if (menuDescMatch) {
    const prefix = lookupPhrase('Diseño del menú desplegable y hasta', lang);
    const suffix = lookupPhrase('botones con cualquiera de los 12 callers.', lang);
    if (prefix && suffix) {
      return `${leading}${prefix} ${menuDescMatch[1]} ${suffix}${trailing}`;
    }
  }

  const autoMochyMatch = core.match(/^Auto Mochy \((.+)\)$/);
  if (autoMochyMatch) {
    const autoLabel = lookupPhrase('Auto Mochy', lang) ?? 'Auto Mochy';
    const inner = translateUiString(autoMochyMatch[1].trim(), lang);
    return `${leading}${autoLabel} (${inner})${trailing}`;
  }

  const columnsMatch = core.match(/^(\d+)\s+columnas$/);
  if (columnsMatch) {
    const word = lookupPhrase('columnas', lang);
    if (word) {
      return `${leading}${columnsMatch[1]} ${word}${trailing}`;
    }
  }

  const specNoteMatch = core.match(/^(.+?)\s*\((\w+)\s*—\s*(.+?)\)$/);
  if (specNoteMatch) {
    const baseTrans = lookupPhrase(specNoteMatch[1].trim(), lang);
    const noteTrans = translateUiString(specNoteMatch[3].trim(), lang);
    if (baseTrans) {
      return `${leading}${baseTrans} (${specNoteMatch[2]} — ${noteTrans})${trailing}`;
    }
  }

  const callerValidMatch = core.match(/^Caller válido para\s+(.+)$/);
  if (callerValidMatch) {
    const prefix = lookupPhrase('Caller válido para', lang);
    if (prefix) {
      const targetTrans = translateUiString(callerValidMatch[1], lang);
      return `${leading}${prefix} ${targetTrans}${trailing}`;
    }
  }

  const disabledPageMatch = core.match(/^(.+?)\s+desactivada$/);
  if (disabledPageMatch) {
    const baseTrans = lookupPhrase(disabledPageMatch[1].trim(), lang);
    const adjTrans = lookupPhrase('desactivada', lang);
    if (baseTrans && adjTrans) {
      return `${leading}${baseTrans} ${adjTrans}${trailing}`;
    }
  }

  const blurDimMatch = core.match(/^Con blur de fondo:\s*dim\s*×\s*([\d.]+)\s*\((.+)\)$/);
  if (blurDimMatch) {
    const prefix = lookupPhrase('Con blur de fondo', lang);
    if (prefix) {
      return `${leading}${prefix}: dim × ${blurDimMatch[1]} (${blurDimMatch[2]})${trailing}`;
    }
  }

  const layoutMetaMatch = core.match(/^([A-Z_]+)\s*·\s*(.+?)\s*·\s*lado\s+(\w+)$/);
  if (layoutMetaMatch) {
    const posTrans = translateUiString(layoutMetaMatch[2].trim(), lang);
    const sideWord = lookupPhrase('lado', lang) ?? 'lado';
    return `${leading}${layoutMetaMatch[1]} · ${posTrans} · ${sideWord} ${layoutMetaMatch[3]}${trailing}`;
  }

  const listWarnMatch = core.match(/^Listo\s*·\s*(\d+)\s+avisos?$/);
  if (listWarnMatch) {
    const readyWord = lookupPhrase('Listo', lang) ?? 'Listo';
    const warnWord = lookupPhrase('Avisos', lang) ?? 'avisos';
    return `${leading}${readyWord} · ${warnWord} (${listWarnMatch[1]})${trailing}`;
  }

  const errFixMatch = core.match(/^(\d+)\s+error(?:es)?\s+por corregir$/);
  if (errFixMatch) {
    const errWord = lookupPhrase('Errores', lang) ?? 'errores';
    return `${leading}${errWord}: ${errFixMatch[1]}${trailing}`;
  }

  const agslCompatMatch = core.match(/^Compatibilidad AGSL \(Mochy\)\s*·\s*(\d+)\s*bytes\s*\/\s*64 KB$/);
  if (agslCompatMatch) {
    const label = lookupPhrase('Compatibilidad AGSL (Mochy)', lang) ?? 'Compatibilidad AGSL (Mochy)';
    return `${leading}${label} · ${agslCompatMatch[1]} bytes / 64 KB${trailing}`;
  }

  const agslWarnMatch = core.match(/^(\d+)\s+aviso\(s\)\s+de compatibilidad AGSL$/);
  if (agslWarnMatch) {
    const label = lookupPhrase('aviso(s) de compatibilidad AGSL', lang);
    if (label) {
      return `${leading}${agslWarnMatch[1]} ${label}${trailing}`;
    }
  }

  const agslErrWarnMatch = core.match(/^(\d+)\s+error\(es\)\s+de sintaxis AGSL y\s+(\d+)\s+aviso\(s\)$/);
  if (agslErrWarnMatch) {
    const errLabel = lookupPhrase('error(es) de sintaxis AGSL y', lang);
    const warnLabel = lookupPhrase('aviso(s)', lang);
    if (errLabel && warnLabel) {
      return `${leading}${agslErrWarnMatch[1]} ${errLabel} ${agslErrWarnMatch[2]} ${warnLabel}${trailing}`;
    }
  }

  const copyUniformMatch = core.match(/^Copiar\s+([a-zA-Z0-9_.-]+)$/);
  if (copyUniformMatch) {
    const copyWord = lookupPhrase('Copiar', lang);
    if (copyWord) {
      return `${leading}${copyWord} ${copyUniformMatch[1]}${trailing}`;
    }
  }

  const statusSuffixMatch = core.match(/^(.+?)\s+(no compatible|no incluido|inválida)$/);
  if (statusSuffixMatch) {
    const leftTrans = translateUiString(statusSuffixMatch[1].trim(), lang);
    const rightTrans = lookupPhrase(statusSuffixMatch[2], lang);
    if (rightTrans) {
      return `${leading}${leftTrans} ${rightTrans}${trailing}`;
    }
  }

  // 1d. Arranque & Transiciones parameterized headers / descriptions / footers
  const bootHeaderSubMatch = core.match(
    /^(\d+)\s+estilos distintos\s*\+\s*(\d+)\s+capas animadas\s*\+\s*logo 20×20 en AGSL\.$/
  );
  if (bootHeaderSubMatch) {
    const p1 = lookupPhrase('estilos distintos +', lang);
    const p2 = lookupPhrase('capas animadas + logo 20×20 en AGSL.', lang);
    if (p1 && p2) {
      return `${leading}${bootHeaderSubMatch[1]} ${p1} ${bootHeaderSubMatch[2]} ${p2}${trailing}`;
    }
  }

  const transHeaderSubMatch = core.match(
    /^(\d+)\s+estilos rápidos\s*·\s*(\d+)\s+efectos GPU en barra\s*·\s*(\d+)\s+filtros de pantalla completa\.$/
  );
  if (transHeaderSubMatch) {
    const p1 = lookupPhrase('Estilos rápidos', lang);
    const p2 = lookupPhrase('efectos GPU en barra', lang);
    const p3 = lookupPhrase('filtros de pantalla completa.', lang);
    if (p1 && p2 && p3) {
      return `${leading}${transHeaderSubMatch[1]} ${p1} · ${transHeaderSubMatch[2]} ${p2} · ${transHeaderSubMatch[3]} ${p3}${trailing}`;
    }
  }

  const bootLayersIntroMatch = core.match(
    /^(\d+)\s+estilos distintos o crea el tuyo por capas en$/
  );
  if (bootLayersIntroMatch) {
    const tail = lookupPhrase('estilos distintos o crea el tuyo por capas en', lang);
    if (tail) {
      return `${leading}${bootLayersIntroMatch[1]} ${tail}${trailing}`;
    }
  }

  const bootDisabledHintMatch = core.match(
    /^Actívala para explorar los\s+(\d+)\s+estilos distintos o crear tu propia animación por capas\.$/
  );
  if (bootDisabledHintMatch) {
    const p1 = lookupPhrase('Actívala para explorar los', lang);
    const p2 = lookupPhrase('estilos distintos o crear tu propia animación por capas.', lang);
    if (p1 && p2) {
      return `${leading}${p1} ${bootDisabledHintMatch[1]} ${p2}${trailing}`;
    }
  }

  const bootFooterMatch = core.match(
    /^Arranque:\s*(.+?)\.\s*Android 13\+ ejecuta el AGSL en GPU\.$/
  );
  if (bootFooterMatch) {
    const label = lookupPhrase('Arranque', lang) ?? 'Arranque';
    const presetTrans = translateUiString(bootFooterMatch[1].trim(), lang);
    const gpuNote = lookupPhrase('Android 13+ ejecuta el AGSL en GPU.', lang);
    if (gpuNote) {
      return `${leading}${label}: ${presetTrans}. ${gpuNote}${trailing}`;
    }
  }

  const showingMatch = core.match(/^Mostrando:\s*(.+)\.$/);
  if (showingMatch) {
    const showLabel = lookupPhrase('Mostrando', lang);
    if (showLabel) {
      const parts = showingMatch[1].split(' · ').map((part) => translateUiString(part.trim(), lang));
      return `${leading}${showLabel}: ${parts.join(' · ')}.${trailing}`;
    }
  }

  // 1e. Leading "↻ " replay icon prefix
  const replaySymMatch = core.match(/^(↻\s*)(.+)$/);
  if (replaySymMatch && replaySymMatch[2].trim().length >= 2) {
    const restTrans = translateUiString(replaySymMatch[2], lang);
    if (restTrans !== replaySymMatch[2]) {
      return `${leading}${replaySymMatch[1]}${restTrans}${trailing}`;
    }
  }

  // 1f. Trailing "(N fps)" e.g. "Glitch de señal (12 fps)"
  const fpsMatch = core.match(/^(.+?)\s*\((\d+\s*fps)\)$/);
  if (fpsMatch && fpsMatch[1].trim().length >= 2) {
    const baseTrans = lookupPhrase(fpsMatch[1].trim(), lang);
    if (baseTrans) {
      return `${leading}${baseTrans} (${fpsMatch[2]})${trailing}`;
    }
  }

  // 1g. Trailing triangle arrows e.g. "Mostrar ▼", "Ocultar ▲"
  const arrowTrailMatch = core.match(/^(.+?)(\s*[▲▼▸►])$/);
  if (arrowTrailMatch && arrowTrailMatch[1].trim().length >= 2) {
    const baseTrans = lookupPhrase(arrowTrailMatch[1].trim(), lang);
    if (baseTrans) {
      return `${leading}${baseTrans}${arrowTrailMatch[2]}${trailing}`;
    }
  }

  // 1h. Export page disabled compiler warnings
  const pageNotExportedMatch = core.match(
    /^(Página Letras|Página Cola) tiene (\d+) capa\(s\), pero "Incluir en manifest \((player\.\w+)\)" está desactivado y NO se exportará\.$/
  );
  if (pageNotExportedMatch) {
    const tpl = lookupPhrase(
      '{page} tiene {count} capa(s), pero "Incluir en manifest ({key})" está desactivado y NO se exportará.',
      lang
    );
    const pageLabel = lookupPhrase(pageNotExportedMatch[1], lang) ?? pageNotExportedMatch[1];
    if (tpl) {
      const rendered = tpl
        .replace('{page}', pageLabel)
        .replace('{count}', pageNotExportedMatch[2])
        .replace('{key}', pageNotExportedMatch[3]);
      return `${leading}${rendered}${trailing}`;
    }
  }

  // 1i. BarSwitchesPanel menu button corner status
  const cornerVisMatch = core.match(/^Visible en esquina \((izquierda|derecha)\)$/);
  if (cornerVisMatch) {
    const label = lookupPhrase('Visible en esquina', lang);
    const side = lookupPhrase(cornerVisMatch[1], lang);
    if (label && side) {
      return `${leading}${label} (${side})${trailing}`;
    }
  }

  // 1j. MiniPlayer group chip "column: Título y Artista" / "row: ..."
  const groupModeMatch = core.match(/^(column|row):\s*(.+)$/);
  if (groupModeMatch) {
    const rightTrans = lookupPhrase(groupModeMatch[2].trim(), lang);
    if (rightTrans) {
      return `${leading}${groupModeMatch[1]}: ${rightTrans}${trailing}`;
    }
  }

  // 1k. MiniPlayer tall block warning
  const tallBlockMatch = core.match(
    /^Altura excesiva en (\d+) bloque\(s\) \((.+)\) — supera el alto de la píldora \((\d+\s*dp)\)\.$/
  );
  if (tallBlockMatch) {
    const tpl = lookupPhrase(
      'Altura excesiva en {count} bloque(s) ({items}) — supera el alto de la píldora ({max}).',
      lang
    );
    if (tpl) {
      const rendered = tpl
        .replace('{count}', tallBlockMatch[1])
        .replace('{items}', tallBlockMatch[2])
        .replace('{max}', tallBlockMatch[3]);
      return `${leading}${rendered}${trailing}`;
    }
  }

  // 2. Trailing punctuation match (":", "…", "...", ".", "?", "!")
  const punctMatch = core.match(/^(.*?)([:…?.!]+)$/);
  if (punctMatch && punctMatch[1].trim().length >= 2) {
    const baseTrans = lookupPhrase(punctMatch[1].trim(), lang);
    if (baseTrans) return `${leading}${baseTrans}${punctMatch[2]}${trailing}`;
  }

  // 3. Trailing numeric/count parens e.g. "Capas (5)", "Problemas (2)", "Añadir (3/10)"
  const countMatch = core.match(/^(.*?)\s*(\([\d\s/+.-]+\))$/);
  if (countMatch && countMatch[1].trim().length >= 2) {
    const baseTrans = lookupPhrase(countMatch[1].trim(), lang);
    if (baseTrans) return `${leading}${baseTrans} ${countMatch[2]}${trailing}`;
  }

  // 3b. Trailing standalone number e.g. "Simular 1", "Capa 2"
  const trailingNumMatch = core.match(/^(.+?)\s+(\d+)$/);
  if (trailingNumMatch && trailingNumMatch[1].trim().length >= 2) {
    const baseTrans = lookupPhrase(trailingNumMatch[1].trim(), lang);
    if (baseTrans) return `${leading}${baseTrans} ${trailingNumMatch[2]}${trailing}`;
  }

  // 4. "Label: value" split
  const colonIdx = core.indexOf(':');
  if (colonIdx > 1 && colonIdx < core.length - 1) {
    const left = core.slice(0, colonIdx).trim();
    const right = core.slice(colonIdx + 1).trim();
    const leftTrans = lookupPhrase(left, lang);
    if (leftTrans) {
      const rightTrans = lookupPhrase(right, lang) ?? right;
      return `${leading}${leftTrans}: ${rightTrans}${trailing}`;
    }
  }

  // 5. "Label (EnglishSpec)" pattern e.g. "Centro (center)", "Lista (stack)"
  const specMatch = core.match(/^(.*?)\s*(\([a-zA-Z0-9._\s/,:<>+-]+\))$/);
  if (specMatch && specMatch[1].trim().length >= 2) {
    const baseTrans = lookupPhrase(specMatch[1].trim(), lang);
    if (baseTrans) return `${leading}${baseTrans} ${specMatch[2]}${trailing}`;
  }

  // 6. Common leading Spanish UI verbs followed by a short parenthetical
  for (const key of SORTED_EXACT_KEYS) {
    if (key.length < 6) continue;
    if (core.startsWith(`${key} (`) && core.endsWith(')')) {
      const trans = lookupPhrase(key, lang);
      if (trans) return `${leading}${trans}${core.slice(key.length)}${trailing}`;
    }
  }

  return raw;
}
