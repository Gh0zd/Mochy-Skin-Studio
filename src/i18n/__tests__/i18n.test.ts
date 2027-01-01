import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LANGUAGE,
  detectBrowserLanguage,
  HISPANIC_FLAG_PATH,
  LANGUAGE_OPTIONS,
} from '../languages';
import { TRANSLATIONS } from '../translations';

import { LOCALE_PHRASES, NON_ES_LANGS, translateUiString } from '../fullSitePhrases';

describe('i18n full-site phrases & dynamic translator', () => {
  it('provides identical non-empty key sets across all 29 non-Spanish locale files', () => {
    const baseKeys = Object.keys(LOCALE_PHRASES.tl).sort();
    expect(NON_ES_LANGS.length).toBe(29);
    expect(baseKeys.length).toBeGreaterThan(600);
    for (const lang of NON_ES_LANGS) {
      const dict = LOCALE_PHRASES[lang];
      expect(dict, lang).toBeDefined();
      expect(Object.keys(dict).sort(), `key mismatch in ${lang}.ts`).toEqual(baseKeys);
      for (const [esKey, val] of Object.entries(dict)) {
        expect(typeof val, `${esKey} [${lang}]`).toBe('string');
        expect(val.trim().length, `${esKey} [${lang}]`).toBeGreaterThan(0);
      }
    }
  });

  it('translates exact matches, counts, specs, numbered headings, trailing numbers, and colon pairs while preserving Spanish', () => {
    expect(translateUiString('Capas', 'es')).toBe('Capas');
    expect(translateUiString('Capas', 'en')).toBe('Layers');
    expect(translateUiString('Capas (5)', 'en')).toBe('Layers (5)');
    expect(translateUiString('Exportar ZIP', 'en')).toBe('Export ZIP');
    expect(translateUiString('Nuevo lienzo', 'en')).toBe('New canvas');
    expect(translateUiString('Capas', 'ja')).toBe('レイヤー');
    expect(translateUiString('Capas (5)', 'de')).toBe('Ebenen (5)');
    expect(translateUiString('Editando vista: Página Letras', 'zh-TW')).toBe('正在編輯檢視: 歌詞頁面');
    expect(translateUiString('Centro (center)', 'ru')).toBe('Центр (center)');
    expect(translateUiString('Opacidad:', 'tr')).toBe('Opaklık:');
    expect(translateUiString('3. Contenido', 'ja')).toBe('3. コンテンツ');
    expect(translateUiString('4. Interacción y Condiciones', 'ja')).toBe('4. 操作と条件');
    expect(translateUiString('Simular 1', 'ja')).toBe('シミュレート 1');
    expect(translateUiString('Plantillas rápidas (5)', 'ja')).toBe('クイックテンプレート (5)');
    expect(translateUiString('Opciones de Portada (cover)', 'ja')).toBe('カバー設定 (cover)');
    expect(translateUiString('Pers.', 'ja')).toBe('個別');
    expect(translateUiString('Herencia de tema global', 'ja')).toBe('グローバルテーマ継承');
    expect(translateUiString('Acción del reproductor (action)', 'ja')).toBe('プレーヤー操作 (action)');
    expect(translateUiString('Hoja nativa / page:<id> (sheet)', 'ja')).toBe('標準シート / page:<id> (sheet)');
    expect(translateUiString('Traducción de letras (lyricsTranslation)', 'ja')).toBe('歌詞翻訳 (lyricsTranslation)');
    expect(translateUiString('Caller válido para Menú burbuja (player.menu)', 'ja')).toBe('有効な呼び出し先: バブルメニュー (player.menu)');
    expect(translateUiString('● Actualización automática', 'ja')).toBe('● 自動更新');
    expect(translateUiString('+ Icono', 'ja')).toBe('+ アイコン');
    expect(translateUiString('Botón: Cerrado', 'ja')).toBe('ボタン: 閉じる');
    expect(translateUiString('Con blur de fondo: dim × 0.55 (0.45 → 0.25)', 'ja')).toBe('背景ぼかしあり: dim × 0.55 (0.45 → 0.25)');
    expect(translateUiString('PILL · Arriba · lado end', 'ja')).toBe('PILL · 上 · 側 end');
    expect(translateUiString('Página Letras desactivada', 'ja')).toBe('歌詞ページが無効');
    expect(translateUiString('Página Cola desactivada', 'ja')).toBe('キューページが無効');
    expect(translateUiString('Activar exportación', 'ja')).toBe('書き出しを有効化');
    expect(translateUiString('Ignorar', 'ja')).toBe('無視');
    expect(translateUiString('Tiene capas creadas, pero no se incluirá en el archivo exportado hasta que la actives.', 'ja')).toBe('レイヤーは作成済みですが、有効にするまで書き出しファイルには含まれません。');
    expect(translateUiString('Posición, tamaño, colores e imagen propia (el chevron personalizado anula ', 'ja')).toBe('位置・サイズ・色・独自画像（カスタムボタンは次の設定を上書き: ');
    expect(translateUiString('Atajos de teclado de Mochy Skin Studio', 'ru')).toBe('Горячие клавиши Mochy Skin Studio');
    expect(translateUiString('Navegación y Lienzo', 'ru')).toBe('Навигация и холст');
    expect(translateUiString('Siempre visible', 'ru')).toBe('Всегда виден');
    expect(translateUiString('Voz cantando ahora', 'ru')).toBe('Сейчас поёт вокал');
    expect(translateUiString('Si tiene Me gusta', 'ru')).toBe('Если стоит лайк');
    expect(translateUiString('Reloj (clock)', 'ru')).toBe('Источник (clock)');
    expect(translateUiString('Entrada Limpia', 'ru')).toBe('Чистое появление');
    expect(translateUiString('Animaciones personalizadas', 'ru')).toBe('Свои анимации');
    expect(translateUiString('Elástica natural', 'ru')).toBe('Естественная пружина');
    expect(translateUiString('time (tiempo)', 'ru')).toBe('time (время)');
    expect(translateUiString('Desactívalo si solo deseas editar y exportar el reproductor.', 'zh-TW')).toBe('如果只想編輯並匯出播放器，請關閉此項。');
    expect(translateUiString('Diseño del menú desplegable y hasta 10 botones con cualquiera de los 12 callers.', 'zh-TW')).toBe('下拉選單樣式，最多支援 10 個按鈕（支援全部 12 種 caller）。');
    expect(translateUiString('Añadir (3/10)', 'zh-TW')).toBe('新增 (3/10)');
    expect(translateUiString('Estilos rápidos de menú (1 clic)', 'zh-TW')).toBe('快速選單樣式（一鍵套用）');
    expect(translateUiString('Píldoras Cristal', 'zh-TW')).toBe('玻璃膠囊');
    expect(translateUiString('Lista (stack)', 'zh-TW')).toBe('清單 (stack)');
    expect(translateUiString('2 columnas', 'zh-TW')).toBe('2 欄');
    expect(translateUiString('Velo dim', 'zh-TW')).toBe('暗幕遮罩');
    expect(translateUiString('0.72 = por defecto Mochy (se omite)', 'zh-TW')).toBe('0.72 = Mochy 預設值（匯出時省略）');
    expect(translateUiString('Auto Mochy (círculo)', 'zh-TW')).toBe('Mochy 自動 (圓形)');
    expect(translateUiString('Anclar abajo (atBottom)', 'zh-TW')).toBe('固定於底部 (atBottom)');
    expect(translateUiString('Fondo burbujas (fill)', 'zh-TW')).toBe('氣泡背景 (fill)');
    expect(translateUiString('Fondo etiqueta (labelFill — solo stack)', 'zh-TW')).toBe('標籤背景 (labelFill — 僅限 stack)');
    expect(translateUiString('STACK · Arriba · lado end', 'zh-TW')).toBe('STACK · 頂部 · 側 end');
    expect(translateUiString('glass.agsl (Lente)', 'zh-TW')).toBe('glass.agsl (折射透鏡)');
    expect(translateUiString('Shader de Cristal AGSL (glass.agsl)', 'zh-TW')).toBe('AGSL 玻璃著色器 (glass.agsl)');
    expect(translateUiString('Cristal Líquido', 'zh-TW')).toBe('液態玻璃');
    expect(translateUiString('Desactivado', 'zh-TW')).toBe('已停用');
    expect(translateUiString('Parámetros del Lente (uniforms)', 'zh-TW')).toBe('透鏡參數 (uniforms)');
    expect(translateUiString('Compatibilidad AGSL (Mochy) · 1842 bytes / 64 KB', 'zh-TW')).toBe('AGSL 相容性 (Mochy) · 1842 bytes / 64 KB');
    expect(translateUiString('Evita sintaxis GLSL/Shadertoy (', 'zh-TW')).toBe('請避免 GLSL/Shadertoy 語法（');
    expect(translateUiString('Reproductor', 'fr')).toBe('Lecteur');
    expect(translateUiString('Reproductor', 'it')).toBe('Lettore');
    expect(translateUiString('Reproductor', 'is')).toBe('Spilari');
    expect(translateUiString('Reproductor', 'da')).toBe('Afspiller');
    expect(translateUiString('Reproductor', 'no')).toBe('Spiller');
    expect(translateUiString('Reproductor', 'pt')).toBe('Reprodutor');
    expect(translateUiString('Reproductor', 'bn')).toBe('প্লেয়ার');
    expect(translateUiString('Activar ahora', 'ja')).toBe('今すぐ有効化');
    expect(translateUiString('Arranque desactivado', 'ja')).toBe('起動画面は無効です');
    expect(translateUiString('De tus listas', 'ja')).toBe('プレイリストから');
    expect(translateUiString('20 estilos distintos + 16 capas animadas + logo 20×20 en AGSL.', 'ja')).toBe('20 種類のスタイル + 16 種のアニメ層 + 20×20 AGSL ロゴ。');
    expect(translateUiString('20 estilos distintos o crea el tuyo por capas en', 'ja')).toBe('20 種類のスタイル、またはレイヤーで自作：');
    expect(translateUiString('Actívala para explorar los 20 estilos distintos o crear tu propia animación por capas.', 'ja')).toBe('有効にして探索： 20 種類のスタイルや独自レイヤーアニメを作成できます。');
    expect(translateUiString('Arranque: CRT Fósforo BIOS. Android 13+ ejecuta el AGSL en GPU.', 'ja')).toBe('起動画面: CRT 蛍光 BIOS. Android 13+ では GPU 上で AGSL を実行します。');
    expect(translateUiString('Estilos (20)', 'ja')).toBe('スタイル (20)');
    expect(translateUiString('Identidad de la Skin', 'fr')).toBe('Identité du skin');
    expect(translateUiString('Verificación previa', 'pt')).toBe('Verificação prévia');
    expect(translateUiString('Mostrando: Glitch de señal (12 fps) · Toque: Parpadeo.', 'de')).toBe('Anzeige: Signal-Glitch (12 fps) · Tipp: Flackern.');
    expect(
      translateUiString(
        'Página Letras tiene 4 capa(s), pero "Incluir en manifest (player.lyricsPage)" está desactivado y NO se exportará.',
        'zh'
      )
    ).toBe('歌词页面有 4 个图层，但“包含在 manifest (player.lyricsPage) 中”已关闭，因此不会被导出。');
    expect(translateUiString('Barra de Navegación (Inicio / Buscar / Biblioteca)', 'zh')).toBe('导航栏（首页 / 搜索 / 资料库）');
    expect(translateUiString('Barra del Reproductor (Botones Letras / Cola)', 'zh')).toBe('播放器底栏（歌词 / 队列按钮）');
    expect(translateUiString('Línea blanca superior visible (handle: true)', 'zh')).toBe('顶部白色横条可见 (handle: true)');
    expect(translateUiString('Visible en esquina (derecha)', 'zh')).toBe('显示在角落 (右侧)');
    expect(translateUiString('Vista previa de barras (haz clic para quitar/poner)', 'zh')).toBe('栏位预览（点击移除/添加）');
    expect(translateUiString('Activa', 'zh')).toBe('启用');
    expect(translateUiString('Tirador arriba', 'zh')).toBe('顶部拉条');
    expect(translateUiString('Nav ON', 'zh')).toBe('导航开');
    expect(translateUiString('Mini Reproductor (mini)', 'zh')).toBe('迷你播放器 (mini)');
    expect(translateUiString('Simple + círculos', 'zh')).toBe('简洁 + 圆形按钮');
    expect(translateUiString('2. Ajustes rápidos', 'zh')).toBe('2. 快速设置');
    expect(translateUiString('Automático', 'zh')).toBe('自动');
    expect(translateUiString('Personalización avanzada (alineación, escala y todos los bloques)', 'zh')).toBe('高级自定义（对齐、缩放与全部组件）');
    expect(translateUiString('Mostrar ▼', 'zh')).toBe('展开 ▼');
    expect(translateUiString('Ocultar ▲', 'zh')).toBe('收起 ▲');
    expect(translateUiString('column: Título y Artista', 'zh')).toBe('column: 标题与歌手');
    expect(translateUiString('Artista / Letra', 'zh')).toBe('歌手 / 歌词');
    expect(translateUiString('Editando bloque:', 'zh')).toBe('正在编辑组件:');
    expect(translateUiString('Escuchado recientemente', 'zh')).toBe('最近播放');
    expect(translateUiString('Abrir player: 0%', 'zh')).toBe('展开播放器: 0%');
    expect(translateUiString('Abrir player: 45%', 'de')).toBe('Player öffnen: 45%');
    expect(translateUiString('Gracias', 'ja')).toBe('ありがとう');
    expect(translateUiString('Gracias', 'fr')).toBe('Merci');
    expect(translateUiString('Gracias por usar Mochy Skin Studio', 'pt')).toBe('Obrigado por usar o Mochy Skin Studio');
    expect(
      translateUiString(
        'Hecho para la comunidad con mucho amor. Si te es útil, ¡invítame un taco!',
        'zh'
      )
    ).toBe('为社区倾注热爱打造。如果对你有帮助，请我吃个塔可吧！');
    expect(translateUiString('Se abre en Ko-fi en una pestaña nueva.', 'de')).toBe('Wird in einem neuen Tab auf Ko-fi geöffnet.');
    expect(translateUiString('Secciones', 'ja')).toBe('セクション');
    expect(translateUiString('Ajustar a pantalla', 'fr')).toBe('Ajuster à l’écran');
    expect(translateUiString('Subir capa', 'pt')).toBe('Subir camada');
    expect(translateUiString('Colores rápidos', 'is')).toBe('Flýtilitir');
    expect(translateUiString('Modo de portada', 'nl')).toBe('Hoesmodus');
    expect(translateUiString('Modo de portada', 'ko')).toBe('커버 모드');
    expect(translateUiString('Modo de portada', 'ms')).toBe('Mod kulit album');
    expect(translateUiString('Modo de portada', 'ca')).toBe('Mode de portada');
    expect(translateUiString('Modo de portada', 'ar')).toBe('وضع الغلاف');
    expect(translateUiString('Modo de portada', 'lb')).toBe('Covermodus');
    expect(translateUiString('Nuevo lienzo', 'nl')).toBe('Nieuw canvas');
    expect(translateUiString('Nuevo lienzo', 'ko')).toBe('새 캔버스');
    expect(translateUiString('Nuevo lienzo', 'ms')).toBe('Kanvas baharu');
    expect(translateUiString('Nuevo lienzo', 'ca')).toBe('Nou llenç');
    expect(translateUiString('Nuevo lienzo', 'ar')).toBe('لوحة جديدة');
    expect(translateUiString('Nuevo lienzo', 'lb')).toBe('Neie Leinwand');
  });
});

describe('i18n configuration & browser detection', () => {
  it('keeps the exact requested order of 30 unique languages with native autonyms', () => {
    expect(LANGUAGE_OPTIONS.map((o) => o.label)).toEqual([
      'Español',
      'English',
      'Nederlands',
      '한국어',
      'Bahasa Melayu',
      'Català',
      'العربية',
      'Lëtzebuergesch',
      'Filipino',
      'Português',
      'Deutsch',
      'हिन्दी',
      'اردو',
      '简体中文',
      '繁體中文',
      'Türkçe',
      '日本語',
      'Русский',
      'Українська',
      'Ελληνικά',
      'Հայերեն',
      'Azərbaycan',
      'Tiếng Việt',
      'Bahasa Indonesia',
      'Français',
      'Italiano',
      'Íslenska',
      'Dansk',
      'Norsk',
      'বাংলা',
    ]);
    expect(LANGUAGE_OPTIONS[0].flagImageSrc).toBe(HISPANIC_FLAG_PATH);
    expect(HISPANIC_FLAG_PATH).toBe('/brand/bandera.png');
  });

  it('detects browser languages and falls back to Spanish when unsupported', () => {
    expect(detectBrowserLanguage(['es-MX'])).toBe('es');
    expect(detectBrowserLanguage(['en-US'])).toBe('en');
    expect(detectBrowserLanguage(['en-GB'])).toBe('en');
    expect(detectBrowserLanguage(['nl-NL'])).toBe('nl');
    expect(detectBrowserLanguage(['nl-BE'])).toBe('nl');
    expect(detectBrowserLanguage(['ko-KR'])).toBe('ko');
    expect(detectBrowserLanguage(['ms-MY'])).toBe('ms');
    expect(detectBrowserLanguage(['ca-ES'])).toBe('ca');
    expect(detectBrowserLanguage(['ar-SA'])).toBe('ar');
    expect(detectBrowserLanguage(['ar-EG'])).toBe('ar');
    expect(detectBrowserLanguage(['ar-MA'])).toBe('ar');
    expect(detectBrowserLanguage(['lb-LU'])).toBe('lb');
    expect(detectBrowserLanguage(['fil-PH'])).toBe('tl');
    expect(detectBrowserLanguage(['tl'])).toBe('tl');
    expect(detectBrowserLanguage(['pt-BR'])).toBe('pt');
    expect(detectBrowserLanguage(['pt-PT'])).toBe('pt');
    expect(detectBrowserLanguage(['de-AT'])).toBe('de');
    expect(detectBrowserLanguage(['hi-IN'])).toBe('hi');
    expect(detectBrowserLanguage(['ur-PK'])).toBe('ur');
    expect(detectBrowserLanguage(['zh-CN'])).toBe('zh');
    expect(detectBrowserLanguage(['zh-Hans'])).toBe('zh');
    expect(detectBrowserLanguage(['zh-TW'])).toBe('zh-TW');
    expect(detectBrowserLanguage(['zh-Hant-TW'])).toBe('zh-TW');
    expect(detectBrowserLanguage(['zh-HK'])).toBe('zh-TW');
    expect(detectBrowserLanguage(['tr-TR'])).toBe('tr');
    expect(detectBrowserLanguage(['ja-JP'])).toBe('ja');
    expect(detectBrowserLanguage(['ru-RU'])).toBe('ru');
    expect(detectBrowserLanguage(['uk-UA'])).toBe('uk');
    expect(detectBrowserLanguage(['el-GR'])).toBe('el');
    expect(detectBrowserLanguage(['hy-AM'])).toBe('hy');
    expect(detectBrowserLanguage(['az-AZ'])).toBe('az');
    expect(detectBrowserLanguage(['vi-VN'])).toBe('vi');
    expect(detectBrowserLanguage(['id-ID'])).toBe('id');
    expect(detectBrowserLanguage(['in-ID'])).toBe('id');
    expect(detectBrowserLanguage(['fr-FR'])).toBe('fr');
    expect(detectBrowserLanguage(['it-IT'])).toBe('it');
    expect(detectBrowserLanguage(['is-IS'])).toBe('is');
    expect(detectBrowserLanguage(['da-DK'])).toBe('da');
    expect(detectBrowserLanguage(['no-NO'])).toBe('no');
    expect(detectBrowserLanguage(['nb-NO'])).toBe('no');
    expect(detectBrowserLanguage(['nn-NO'])).toBe('no');
    expect(detectBrowserLanguage(['bn-BD'])).toBe('bn');
    expect(detectBrowserLanguage(['bn-IN'])).toBe('bn');

    // Picks first supported language in preference list
    expect(detectBrowserLanguage(['sv-SE', 'ja-JP', 'de-DE'])).toBe('ja');

    // Falls back to Spanish for unsupported locales or empty lists
    expect(detectBrowserLanguage(['sv-SE', 'fi-FI'])).toBe(DEFAULT_LANGUAGE);
    expect(detectBrowserLanguage([])).toBe('es');
  });

  it('has complete non-empty translation dictionaries for all 30 languages', () => {
    const baseKeys = Object.keys(TRANSLATIONS.es);
    for (const option of LANGUAGE_OPTIONS) {
      const dict = TRANSLATIONS[option.code];
      expect(dict).toBeDefined();
      for (const key of baseKeys) {
        const val = dict[key as keyof typeof dict];
        expect(typeof val).toBe('string');
        expect(val.trim().length).toBeGreaterThan(0);
      }
    }
  });
});
