import { AppLanguage } from './languages';
import { translateUiString } from './fullSitePhrases';

const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'TEXTAREA',
  'CODE',
  'PRE',
  'OPTION', // handled separately? Actually allow option text? Wait: option text is fine unless code
]);

const TRANSLATABLE_ATTRS = ['title', 'placeholder', 'aria-label'] as const;

const originalTextNodes = new WeakMap<Text, string>();
const lastAppliedText = new WeakMap<Text, string>();
const originalAttrs = new WeakMap<Element, Map<string, string>>();
const lastAppliedAttrs = new WeakMap<Element, Map<string, string>>();

let activeObserver: MutationObserver | null = null;
let currentLang: AppLanguage = 'es';
let isApplying = false;

function isInsideSkippedSubtree(node: Node | null): boolean {
  let el: Element | null =
    node instanceof Element ? node : node?.parentElement ?? null;
  while (el) {
    if (
      SKIP_TAGS.has(el.tagName) &&
      el.tagName !== 'OPTION'
    ) {
      return true;
    }
    if (el.getAttribute('data-no-translate') === 'true') {
      return true;
    }
    if (el.getAttribute('contenteditable') === 'true') {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

function shouldSkipTextNode(textNode: Text): boolean {
  const parent = textNode.parentElement;
  if (!parent) return true;
  if (parent.closest('svg')) return true;
  if (isInsideSkippedSubtree(parent)) return true;
  return false;
}

function processTextNode(textNode: Text, lang: AppLanguage): void {
  if (shouldSkipTextNode(textNode)) return;
  const currentVal = textNode.nodeValue ?? '';
  if (!currentVal.trim()) return;

  const prevApplied = lastAppliedText.get(textNode);
  // If React replaced the nodeValue with a brand new string, refresh our original Spanish baseline
  if (!originalTextNodes.has(textNode) || (prevApplied !== undefined && currentVal !== prevApplied)) {
    originalTextNodes.set(textNode, currentVal);
  }

  const source = originalTextNodes.get(textNode) ?? currentVal;
  const next = lang === 'es' ? source : translateUiString(source, lang);

  if (textNode.nodeValue !== next) {
    textNode.nodeValue = next;
  }
  lastAppliedText.set(textNode, next);
}

function processElementAttrs(el: Element, lang: AppLanguage): void {
  if (el.getAttribute('data-no-translate') === 'true') return;
  if (el.closest('[data-no-translate="true"]')) return;

  let origMap = originalAttrs.get(el);
  let lastMap = lastAppliedAttrs.get(el);

  for (const attr of TRANSLATABLE_ATTRS) {
    if (!el.hasAttribute(attr)) continue;
    const currentVal = el.getAttribute(attr) ?? '';
    if (!currentVal.trim()) continue;

    if (!origMap) {
      origMap = new Map();
      originalAttrs.set(el, origMap);
    }
    if (!lastMap) {
      lastMap = new Map();
      lastAppliedAttrs.set(el, lastMap);
    }

    const prevApplied = lastMap.get(attr);
    if (!origMap.has(attr) || (prevApplied !== undefined && currentVal !== prevApplied)) {
      origMap.set(attr, currentVal);
    }

    const source = origMap.get(attr) ?? currentVal;
    const next = lang === 'es' ? source : translateUiString(source, lang);
    if (currentVal !== next) {
      el.setAttribute(attr, next);
    }
    lastMap.set(attr, next);
  }
}

function translateSubtree(root: Node, lang: AppLanguage): void {
  if (isApplying) return;
  isApplying = true;
  try {
    if (root instanceof Text) {
      processTextNode(root, lang);
      return;
    }

    if (root instanceof Element) {
      processElementAttrs(root, lang);
    }

    const walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT
    );
    let node = walker.nextNode();
    while (node) {
      if (node instanceof Text) {
        processTextNode(node, lang);
      } else if (node instanceof Element) {
        processElementAttrs(node, lang);
      }
      node = walker.nextNode();
    }
  } finally {
    isApplying = false;
  }
}

export function startDomTranslator(lang: AppLanguage): void {
  if (typeof document === 'undefined' || !document.body) return;
  currentLang = lang;

  // Update HTML title metadata safely
  const docTitle =
    'Mochy Skin Studio — Editor Visual de Skins por Capas';
  document.title = lang === 'es' ? docTitle : translateUiString(docTitle, lang);

  translateSubtree(document.body, lang);

  if (!activeObserver && typeof MutationObserver !== 'undefined') {
    activeObserver = new MutationObserver((mutations) => {
      if (isApplying) return;
      for (const mut of mutations) {
        if (mut.type === 'characterData' && mut.target instanceof Text) {
          translateSubtree(mut.target, currentLang);
        } else if (mut.type === 'attributes' && mut.target instanceof Element) {
          isApplying = true;
          try {
            processElementAttrs(mut.target, currentLang);
          } finally {
            isApplying = false;
          }
        } else if (mut.type === 'childList') {
          mut.addedNodes.forEach((added) => {
            translateSubtree(added, currentLang);
          });
        }
      }
    });

    activeObserver.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...TRANSLATABLE_ATTRS],
    });
  }
}

export function stopDomTranslator(): void {
  if (activeObserver) {
    activeObserver.disconnect();
    activeObserver = null;
  }
}
