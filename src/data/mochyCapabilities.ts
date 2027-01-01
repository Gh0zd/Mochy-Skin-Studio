import type {
  LayerType,
  MochyCallerFields,
  MochyCallerType,
  MochyLookOverrideKey,
  MochyProject,
} from '../types/mochy';

export type ModuleContextKind =
  | 'player'
  | 'lyricsPage'
  | 'queuePage'
  | 'sheet'
  | 'mini'
  | 'bar'
  | 'actions'
  | 'menu'
  | 'menuStyle'
  | 'sheetStyle';

export interface ActionCatalogEntry {
  id: string;
  label: string;
  aliases?: string[];
  description: string;
}

export interface ActionCatalogGroup {
  id: string;
  label: string;
  entries: ActionCatalogEntry[];
}

/** Complete catalog of Mochy's 56 official playback/app actions organized across 6 groups */
export const MOCHY_ACTION_GROUPS: ActionCatalogGroup[] = [
  {
    id: 'playback',
    label: 'Reproducción',
    entries: [
      { id: 'playPause', label: 'Play / Pausa', description: 'Alterna reproducción o pausa' },
      { id: 'play', label: 'Reproducir', description: 'Inicia la reproducción' },
      { id: 'pause', label: 'Pausar', description: 'Pausa la canción actual' },
      { id: 'previous', label: 'Anterior', aliases: ['prev'], description: 'Pista anterior' },
      { id: 'next', label: 'Siguiente', description: 'Siguiente pista' },
      { id: 'shuffle', label: 'Aleatorio', description: 'Alterna modo aleatorio' },
      { id: 'repeat', label: 'Repetir', description: 'Alterna modo repetición' },
      { id: 'forward', label: 'Adelantar 10 s', aliases: ['forward10', 'seekForward'], description: 'Salta +10 segundos' },
      { id: 'rewind', label: 'Retroceder 10 s', aliases: ['back10', 'seekBack'], description: 'Retrocede 10 segundos' },
      { id: 'forward30', label: 'Adelantar 30 s', description: 'Salta +30 segundos' },
      { id: 'rewind30', label: 'Retroceder 30 s', description: 'Retrocede 30 segundos' },
      { id: 'restart', label: 'Reiniciar pista', description: 'Vuelve al segundo 0:00' },
    ],
  },
  {
    id: 'library',
    label: 'Biblioteca y canción',
    entries: [
      { id: 'like', label: 'Me gusta', description: 'Marca/desmarca favorita' },
      { id: 'library', label: 'Añadir a biblioteca', aliases: ['addToLibrary'], description: 'Guarda en tu biblioteca' },
      { id: 'download', label: 'Descargar offline', aliases: ['offline'], description: 'Descarga la canción' },
      { id: 'pin', label: 'Fijar (Speed Dial)', aliases: ['speedDial'], description: 'Fija en Speed Dial' },
      { id: 'radio', label: 'Iniciar radio', aliases: ['startRadio'], description: 'Genera radio de la canción' },
      { id: 'share', label: 'Compartir', description: 'Abre compartir canción' },
    ],
  },
  {
    id: 'audio',
    label: 'Audio y volumen',
    entries: [
      { id: 'volumeUp', label: 'Subir volumen', aliases: ['volUp'], description: 'Incrementa volumen media' },
      { id: 'volumeDown', label: 'Bajar volumen', aliases: ['volDown'], description: 'Reduce volumen media' },
      { id: 'mute', label: 'Silenciar', description: 'Alterna silencio' },
      { id: 'equalizer', label: 'Ecualizador', aliases: ['eq'], description: 'Abre el ecualizador' },
      { id: 'audioLab', label: 'Audio Lab', description: 'Abre Audio Lab completo' },
      { id: 'floatingLyrics', label: 'Letras flotantes', aliases: ['floating'], description: 'Activa/desactiva burbuja flotante' },
    ],
  },
  {
    id: 'playerViews',
    label: 'Vistas del reproductor',
    entries: [
      { id: 'lyrics', label: 'Abrir letras', description: 'Abre la vista de letras' },
      { id: 'queue', label: 'Abrir cola', description: 'Abre la cola de reproducción' },
      { id: 'openPlayer', label: 'Expandir reproductor', aliases: ['expandPlayer'], description: 'Abre el reproductor completo' },
      { id: 'close', label: 'Cerrar / Minimizar', aliases: ['dismiss'], description: 'Minimiza el reproductor o cierra hoja' },
      { id: 'menu', label: 'Menú burbuja', description: 'Abre el menú del chevron' },
      { id: 'otherMenu', label: 'Menú ••• completo', aliases: ['more'], description: 'Abre menú completo de canción' },
      { id: 'customise', label: 'Personalizar módulo', aliases: ['customize'], description: 'Abre hoja Customise' },
      { id: 'editor', label: 'Editor del estilo', description: 'Abre el editor visual del reproductor' },
      { id: 'editPlayer', label: 'Selector de estilos', description: 'Abre selector de reproductores' },
      { id: 'rotate', label: 'Rotar pantalla', description: 'Alterna modo horizontal' },
      { id: 'fullVideo', label: 'Video completo', aliases: ['video'], description: 'Abre video musical en pantalla completa' },
    ],
  },
  {
    id: 'navigation',
    label: 'Navegación rápida',
    entries: [
      { id: 'artist', label: 'Ir al artista', description: 'Abre página del artista actual' },
      { id: 'album', label: 'Ir al álbum', description: 'Abre página del álbum actual' },
      { id: 'home', label: 'Inicio', description: 'Va a Inicio' },
      { id: 'search', label: 'Buscar', description: 'Abre buscador de Mochy' },
      { id: 'settings', label: 'Ajustes', description: 'Abre Ajustes de Mochy' },
      { id: 'back', label: 'Atrás', description: 'Navega hacia atrás' },
    ],
  },
  {
    id: 'sheetShortcuts',
    label: 'Atajos de hojas',
    entries: [
      { id: 'sleepTimer', label: 'Temporizador', description: 'Temporizador de apagado' },
      { id: 'output', label: 'Salida de audio', description: 'Selector de Bluetooth / USB DAC' },
      { id: 'speed', label: 'Velocidad y tono', description: 'Control de velocidad y pitch' },
      { id: 'songDetails', label: 'Detalles de canción', description: 'Créditos y metadata' },
      { id: 'streamInfo', label: 'Info de stream', description: 'Códec, kHz y bitrate en vivo' },
      { id: 'addToPlaylist', label: 'Añadir a playlist', description: 'Elige una playlist' },
      { id: 'createPlaylist', label: 'Crear playlist', description: 'Crea una playlist nueva' },
      { id: 'lyricsProvider', label: 'Fuente de letras', description: 'Elige proveedor de letras' },
      { id: 'lyricsOffset', label: 'Sincronización de letras', description: 'Ajusta retardo de letras' },
      { id: 'lyricsTranslation', label: 'Traducción de letras', description: 'Opciones de traducción' },
      { id: 'lyricsEditor', label: 'Editor de letras', description: 'Editar líneas y tiempos' },
      { id: 'songEdit', label: 'Editar metadatos', description: 'Edita título, artista o álbum' },
      { id: 'videoQuality', label: 'Calidad de video', description: 'Selector de resolución de video' },
      { id: 'canvasQuality', label: 'Calidad de canvas', description: 'Calidad de portada animada' },
      { id: 'videoPicker', label: 'Selector de video', description: 'Elige video asociado' },
      { id: 'devices', label: 'Dispositivos / TV', description: 'Cast y dispositivos en red' },
    ],
  },
];

export const MOCHY_ACTIONS_SET: Set<string> = new Set(
  MOCHY_ACTION_GROUPS.flatMap((g) => g.entries.flatMap((e) => [e.id, ...(e.aliases || [])]))
);

export interface NativeSheetEntry {
  id: string;
  label: string;
  aliases?: string[];
  description: string;
}

/** All 23 official native bottom sheets */
export const MOCHY_NATIVE_SHEETS: NativeSheetEntry[] = [
  { id: 'playerMenu', label: 'Menú completo (•••)', aliases: ['more'], description: 'Menú completo de acciones de Mochy' },
  { id: 'sleepTimer', label: 'Temporizador', aliases: ['sleep'], description: 'Apagar reproducción tras tiempo' },
  { id: 'output', label: 'Salida de audio', aliases: ['audioOutput'], description: 'Bluetooth, altavoz y USB DAC' },
  { id: 'speed', label: 'Velocidad y tono', aliases: ['tempo', 'pitch'], description: 'Velocidad de reproducción y pitch' },
  { id: 'songDetails', label: 'Detalles de canción', aliases: ['details', 'about'], description: 'Créditos e información del tema' },
  { id: 'streamInfo', label: 'Diagnóstico de stream', aliases: ['stats', 'codec'], description: 'Códec, kHz y bitrate real' },
  { id: 'share', label: 'Compartir', description: 'Hoja enriquecida para compartir' },
  { id: 'addToPlaylist', label: 'Añadir a playlist', aliases: ['playlist'], description: 'Guardar en playlists' },
  { id: 'createPlaylist', label: 'Nueva playlist', aliases: ['newPlaylist'], description: 'Diálogo para crear playlist' },
  { id: 'lyricsProvider', label: 'Proveedor de letras', description: 'Cambiar fuente de letras' },
  { id: 'lyricsOffset', label: 'Desfase de letras', description: 'Ajustar milisegundos de sincronía' },
  { id: 'lyricsTranslation', label: 'Traducción de letras', description: 'Configurar traducción/romanización' },
  { id: 'lyricsEditor', label: 'Editor de letras', description: 'Editar marcas LRC' },
  { id: 'songEdit', label: 'Editar metadatos', aliases: ['editMetadata'], description: 'Editar información de canción' },
  { id: 'videoQuality', label: 'Calidad de video', description: 'Resolución del reproductor de video' },
  { id: 'canvasQuality', label: 'Calidad de canvas', description: 'Calidad de portadas animadas' },
  { id: 'videoPicker', label: 'Elegir video', description: 'Seleccionar video musical o desactivar' },
  { id: 'devices', label: 'Dispositivos / Cast', aliases: ['link'], description: 'Chromecast, DLNA y control TV' },
  { id: 'customise', label: 'Personalizar módulo', description: 'Ajustes rápidos del reproductor' },
  { id: 'editPlayer', label: 'Estilos de reproductor', description: 'Selector de estilos y sub-estilos' },
  { id: 'songMenu', label: 'Menú contextual canción', description: 'Opciones de la pista actual' },
  { id: 'playlistMenu', label: 'Menú contextual playlist', description: 'Opciones de la playlist activa' },
  { id: 'artistMenu', label: 'Menú contextual artista', description: 'Opciones del artista activo' },
];

export const MOCHY_NATIVE_SHEETS_SET: Set<string> = new Set(
  MOCHY_NATIVE_SHEETS.flatMap((s) => [s.id, ...(s.aliases || [])])
);

export interface RouteCatalogEntry {
  id: string;
  label: string;
  group: 'browse' | 'smart' | 'entity' | 'settings';
  aliases?: string[];
}

export const MOCHY_SAFE_ROUTES: RouteCatalogEntry[] = [
  // Browse & library
  { id: 'home', label: 'Inicio', group: 'browse' },
  { id: 'search_input', label: 'Buscador', group: 'browse', aliases: ['search'] },
  { id: 'library', label: 'Biblioteca', group: 'browse' },
  { id: 'library/songs', label: 'Canciones', group: 'browse', aliases: ['songs'] },
  { id: 'library/playlists', label: 'Playlists', group: 'browse', aliases: ['playlists'] },
  { id: 'library/added', label: 'Añadido recientemente', group: 'browse' },
  { id: 'library/local/added', label: 'Local: Añadido', group: 'browse' },
  { id: 'library/local/albums', label: 'Local: Álbumes', group: 'browse' },
  { id: 'library/local/artists', label: 'Local: Artistas', group: 'browse' },
  { id: 'library/local/playlists', label: 'Local: Playlists', group: 'browse' },
  { id: 'library/cached/added', label: 'Caché: Añadido', group: 'browse' },
  { id: 'library/cached/albums', label: 'Caché: Álbumes', group: 'browse' },
  { id: 'library/cached/artists', label: 'Caché: Artistas', group: 'browse' },
  { id: 'library/cached/playlists', label: 'Caché: Playlists', group: 'browse' },
  { id: 'library/imported', label: 'Importados', group: 'browse' },
  { id: 'history', label: 'Historial', group: 'browse' },
  { id: 'stats', label: 'Estadísticas', group: 'browse' },
  { id: 'explore', label: 'Explorar', group: 'browse' },
  { id: 'mood_and_genres', label: 'Estados y géneros', group: 'browse' },
  { id: 'new_release', label: 'Nuevos lanzamientos', group: 'browse' },
  // Smart playlists
  { id: 'auto_playlist/liked', label: 'Me gusta', group: 'smart', aliases: ['liked'] },
  { id: 'auto_playlist/downloaded', label: 'Descargas', group: 'smart', aliases: ['downloaded'] },
  { id: 'auto_playlist/uploaded', label: 'Subidas', group: 'smart' },
  { id: 'top_playlist/50', label: 'Top 50', group: 'smart' },
  { id: 'cache_playlist/cached', label: 'En caché', group: 'smart' },
  // Entity templates
  { id: 'album/{id}', label: 'Álbum por ID', group: 'entity' },
  { id: 'artist/{id}', label: 'Artista por ID', group: 'entity' },
  { id: 'local_playlist/{id}', label: 'Playlist local por ID', group: 'entity' },
  { id: 'online_playlist/{id}', label: 'Playlist online por ID', group: 'entity' },
  // Safe settings
  { id: 'mochy_settings', label: 'Ajustes principales', group: 'settings', aliases: ['settings'] },
  { id: 'audio_lab', label: 'Audio Lab', group: 'settings' },
  { id: 'equalizer', label: 'Ecualizador', group: 'settings' },
  { id: 'audio_fx', label: 'Audio FX / Mixer', group: 'settings' },
  { id: 'audio_stage', label: 'Audio Stage 3D', group: 'settings' },
  { id: 'audio_quality', label: 'Calidad de audio', group: 'settings' },
  { id: 'audio_pass', label: 'Passthrough', group: 'settings' },
  { id: 'crossmix_settings', label: 'Crossmix / Crossfade', group: 'settings' },
  { id: 'playback_settings', label: 'Ajustes de reproducción', group: 'settings' },
  { id: 'now_playing_settings', label: 'Ajustes de Now Playing', group: 'settings' },
  { id: 'general_settings', label: 'Comportamiento', group: 'settings' },
  { id: 'customisation_settings', label: 'Personalización', group: 'settings' },
  { id: 'gesture_settings', label: 'Gestos', group: 'settings' },
  { id: 'storage_settings', label: 'Almacenamiento', group: 'settings' },
  { id: 'integrations', label: 'Integraciones', group: 'settings' },
  { id: 'modules', label: 'Módulos', group: 'settings' },
  { id: 'module_browser', label: 'Explorador de módulos', group: 'settings' },
];

export const MOCHY_SAFE_STATIC_ROUTES_SET: Set<string> = new Set(
  MOCHY_SAFE_ROUTES.filter((r) => !r.id.includes('{id}')).flatMap((r) => [r.id, ...(r.aliases || [])])
);

export const MOCHY_BLOCKED_ROUTES = [
  'youtube_login',
  'youtube_sync',
  'backup',
  'proxy_settings',
  'cipher_settings',
  'discord',
  'scrobble_service',
  'account_import',
  'experimental_settings',
  'playback_diagnostics',
] as const;

export const MOCHY_BLOCKED_ROUTES_SET = new Set<string>(MOCHY_BLOCKED_ROUTES);

export interface SafeSettingCatalogEntry {
  key: string;
  label: string;
  category:
    | 'blur'
    | 'customisation'
    | 'lyrics'
    | 'now_playing'
    | 'canvas'
    | 'video'
    | 'playback'
    | 'behaviour'
    | 'audio_lab';
  kind: 'toggle' | 'choice' | 'slider';
  choices?: string[];
  min?: number;
  max?: number;
  aliases?: string[];
}

export const MOCHY_SAFE_SETTINGS_CATEGORIES: { id: SafeSettingCatalogEntry['category']; label: string }[] = [
  { id: 'blur', label: 'Desenfoque y cristal' },
  { id: 'customisation', label: 'Personalización' },
  { id: 'lyrics', label: 'Letras' },
  { id: 'now_playing', label: 'Reproduciendo ahora' },
  { id: 'canvas', label: 'Canvas animado' },
  { id: 'video', label: 'Video' },
  { id: 'playback', label: 'Reproducción' },
  { id: 'behaviour', label: 'Comportamiento' },
  { id: 'audio_lab', label: 'Audio Lab' },
];

export const MOCHY_SAFE_SETTINGS: SafeSettingCatalogEntry[] = [
  // blur (6)
  { key: 'blur', label: 'Activar desenfoque', category: 'blur', kind: 'toggle', aliases: ['disableBlur'] },
  { key: 'progressiveBlur', label: 'Desenfoque progresivo', category: 'blur', kind: 'toggle' },
  { key: 'blurQuality', label: 'Calidad del cristal', category: 'blur', kind: 'choice', choices: ['LOW', 'HIGH'] },
  { key: 'blurStrength', label: 'Fuerza de blur (px)', category: 'blur', kind: 'slider', min: 10, max: 50, aliases: ['blurStrengthPx'] },
  { key: 'elementBlur', label: 'Blur en elementos móviles', category: 'blur', kind: 'toggle' },
  { key: 'bottomBar', label: 'Estilo barra cristal', category: 'blur', kind: 'choice', choices: ['FROSTED', 'MODULE'] },
  // customisation (15)
  { key: 'pureBlack', label: 'Negro puro (AMOLED)', category: 'customisation', kind: 'toggle' },
  { key: 'dynamicTheme', label: 'Colores dinámicos de portada', category: 'customisation', kind: 'toggle' },
  { key: 'playerStyle', label: 'Estilo del reproductor', category: 'customisation', kind: 'choice', choices: ['FLAGSHIP', 'TURNTABLE', 'POSTER', 'TIMELINE', 'LYRICS', 'IPOD', 'BEDSIDE_TILES', 'MODULE'] },
  { key: 'homeStyle', label: 'Estilo de Inicio', category: 'customisation', kind: 'choice', choices: ['MOCHYY', 'LISTEN_NOW', 'HOP_IN'] },
  { key: 'playlistStyle', label: 'Estilo de playlists', category: 'customisation', kind: 'choice', choices: ['FLOW', 'CLASSIC', 'MINIMAL'] },
  { key: 'coverRounding', label: 'Redondeo de portadas (dp)', category: 'customisation', kind: 'slider', min: 0, max: 45, aliases: ['thumbnailCornerRadius'] },
  { key: 'playerBackground', label: 'Fondo reproductor clásico', category: 'customisation', kind: 'choice', choices: ['AMBIENT', 'APPLE_MUSIC', 'COVER_GRADIENT', 'DARK_GRADIENT', 'SOLID'] },
  { key: 'flagshipBackground', label: 'Fondo reproductor Flagship', category: 'customisation', kind: 'choice', choices: ['AMBIENT', 'APPLE_MUSIC', 'COVER_GRADIENT', 'DARK_GRADIENT', 'SOLID'] },
  { key: 'animations', label: 'Animaciones de interfaz', category: 'customisation', kind: 'toggle' },
  { key: 'animationSpeed', label: 'Velocidad de animaciones', category: 'customisation', kind: 'slider', min: 0.5, max: 2 },
  { key: 'slimNavBar', label: 'Barra de navegación compacta', category: 'customisation', kind: 'toggle' },
  { key: 'playerStatusBar', label: 'Barra de estado en reproductor', category: 'customisation', kind: 'toggle' },
  { key: 'playerNavBar', label: 'Barra de navegación en reproductor', category: 'customisation', kind: 'toggle' },
  { key: 'swipeDownAnywhere', label: 'Deslizar abajo para cerrar', category: 'customisation', kind: 'toggle' },
  { key: 'swipeUpFollows', label: 'Deslizar arriba sigue al dedo', category: 'customisation', kind: 'toggle' },
  { key: 'highRefreshRate', label: 'Alta tasa de refresco', category: 'customisation', kind: 'toggle' },
  // lyrics (13)
  { key: 'lyricsMotion', label: 'Animación de letras', category: 'lyrics', kind: 'choice', choices: ['MOTION', 'LEGACY', 'BORING', 'PLAIN'] },
  { key: 'lyricsBloom', label: 'Resplandor en letras', category: 'lyrics', kind: 'toggle' },
  { key: 'lyricsSoftLight', label: 'Luz suave en letras', category: 'lyrics', kind: 'toggle' },
  { key: 'lyricsGlow', label: 'Brillo de letras', category: 'lyrics', kind: 'toggle' },
  { key: 'lyricsTextSize', label: 'Tamaño de letras (sp)', category: 'lyrics', kind: 'slider', min: 14, max: 44 },
  { key: 'lyricsLineSpacing', label: 'Espaciado de líneas', category: 'lyrics', kind: 'slider', min: 0.8, max: 2 },
  { key: 'floatingLyrics', label: 'Letras flotantes', category: 'lyrics', kind: 'toggle' },
  { key: 'carLyrics', label: 'Letras en Android Auto', category: 'lyrics', kind: 'toggle' },
  { key: 'romanizeAsMain', label: 'Romanización como principal', category: 'lyrics', kind: 'toggle' },
  { key: 'translateLyrics', label: 'Traducir letras', category: 'lyrics', kind: 'toggle' },
  { key: 'youtubeCaptionTranslation', label: 'Subtítulos YouTube', category: 'lyrics', kind: 'toggle' },
  { key: 'syncLyricsToVideo', label: 'Sincronizar letras al video', category: 'lyrics', kind: 'toggle' },
  // now_playing (2)
  { key: 'formatBadge', label: 'Etiqueta de códec', category: 'now_playing', kind: 'toggle', aliases: ['showFormatBadge'] },
  { key: 'formatSampleRate', label: 'Mostrar kHz/bits', category: 'now_playing', kind: 'toggle' },
  // canvas (3)
  { key: 'animatedCanvas', label: 'Canvas animado', category: 'canvas', kind: 'toggle', aliases: ['canvas'] },
  { key: 'canvasWifiOnly', label: 'Canvas solo con Wi-Fi', category: 'canvas', kind: 'toggle' },
  { key: 'canvasBestQuality', label: 'Canvas máxima calidad', category: 'canvas', kind: 'toggle' },
  // video (4)
  { key: 'youtubeBackground', label: 'Video YouTube en fondo', category: 'video', kind: 'toggle', aliases: ['playVideoBackground'] },
  { key: 'disableVideoAutoplay', label: 'Desactivar autoplay video', category: 'video', kind: 'toggle' },
  { key: 'studioForVideos', label: 'Estudio en videos', category: 'video', kind: 'toggle' },
  { key: 'videoQuality', label: 'Calidad de video', category: 'video', kind: 'choice', choices: ['AUTO', 'Q2160', 'Q1440', 'Q1080', 'Q720', 'Q480', 'Q360'] },
  // playback (13)
  { key: 'skipSilence', label: 'Saltar silencios', category: 'playback', kind: 'toggle' },
  { key: 'audioNormalization', label: 'Normalización de volumen', category: 'playback', kind: 'toggle', aliases: ['normalization'] },
  { key: 'persistentQueue', label: 'Cola persistente', category: 'playback', kind: 'toggle' },
  { key: 'persistentShuffle', label: 'Aleatorio persistente', category: 'playback', kind: 'toggle' },
  { key: 'autoLoadMore', label: 'Cargar más automático', category: 'playback', kind: 'toggle' },
  { key: 'mixWithOtherApps', label: 'Mezclar con otras apps', category: 'playback', kind: 'toggle' },
  { key: 'resumeOnBluetooth', label: 'Reanudar al conectar BT', category: 'playback', kind: 'toggle' },
  { key: 'pauseOnMute', label: 'Pausar al silenciar', category: 'playback', kind: 'toggle' },
  { key: 'keepPlayingWhenClosed', label: 'Seguir sonando al cerrar', category: 'playback', kind: 'toggle' },
  { key: 'dontSkipOnFailure', label: 'No saltar si hay error', category: 'playback', kind: 'toggle' },
  { key: 'keepScreenOn', label: 'Mantener pantalla encendida', category: 'playback', kind: 'toggle' },
  { key: 'crossmixMode', label: 'Modo Crossmix', category: 'playback', kind: 'choice', choices: ['CROSSMIX', 'AUTO_CROSSFADE', 'MANUAL_CROSSFADE', 'OFF'] },
  { key: 'skipBlend', label: 'Fundido al saltar canción', category: 'playback', kind: 'toggle' },
  // behaviour (15)
  { key: 'offlineMode', label: 'Modo sin conexión', category: 'behaviour', kind: 'toggle' },
  { key: 'dataSaver', label: 'Ahorro de datos', category: 'behaviour', kind: 'toggle' },
  { key: 'dataSaverMobileOnly', label: 'Ahorro solo en datos móviles', category: 'behaviour', kind: 'toggle' },
  { key: 'hideExplicit', label: 'Ocultar contenido explícito', category: 'behaviour', kind: 'toggle' },
  { key: 'hideVideoSongs', label: 'Ocultar canciones de video', category: 'behaviour', kind: 'toggle' },
  { key: 'albumsFromLikedSongs', label: 'Álbumes de Me gusta', category: 'behaviour', kind: 'toggle' },
  { key: 'localAutoMetadata', label: 'Autometadatos locales', category: 'behaviour', kind: 'toggle' },
  { key: 'hideUpdateNotice', label: 'Ocultar avisos de actualización', category: 'behaviour', kind: 'toggle' },
  { key: 'pauseSearchHistory', label: 'Pausar historial búsqueda', category: 'behaviour', kind: 'toggle' },
  { key: 'pauseListenHistory', label: 'Pausar historial escucha', category: 'behaviour', kind: 'toggle' },
  { key: 'lyricsOrderOverride', label: 'Sobrescribir orden letras', category: 'behaviour', kind: 'toggle' },
  { key: 'showArtistDescription', label: 'Descripción del artista', category: 'behaviour', kind: 'toggle' },
  { key: 'showArtistSubscribers', label: 'Suscriptores del artista', category: 'behaviour', kind: 'toggle' },
  { key: 'showMonthlyListeners', label: 'Oyentes mensuales', category: 'behaviour', kind: 'toggle' },
  { key: 'showArtistVideo', label: 'Videos del artista', category: 'behaviour', kind: 'toggle' },
  // audio_lab (7)
  { key: 'audioQuality', label: 'Calidad de streaming', category: 'audio_lab', kind: 'choice', choices: ['AUTO', 'LOW', 'MEDIUM', 'HIGH', 'LOSSLESS', 'HI_RES_LOSSLESS', 'DOLBY_ATMOS'] },
  { key: 'downloadQuality', label: 'Calidad de descargas', category: 'audio_lab', kind: 'choice', choices: ['AUTO', 'LOW', 'MEDIUM', 'HIGH', 'LOSSLESS', 'HI_RES_LOSSLESS', 'DOLBY_ATMOS'] },
  { key: 'preferUsbDac', label: 'Preferir USB DAC', category: 'audio_lab', kind: 'toggle' },
  { key: 'hiResOutput', label: 'Salida Hi-Res', category: 'audio_lab', kind: 'toggle' },
  { key: 'hiFiResampler', label: 'Remuestreador Hi-Fi', category: 'audio_lab', kind: 'toggle' },
  { key: 'spatialAudio', label: 'Audio espacial', category: 'audio_lab', kind: 'toggle' },
  { key: 'musicHaptics', label: 'Háptica musical', category: 'audio_lab', kind: 'toggle' },
];

export const MOCHY_SAFE_SETTINGS_BY_KEY: Map<string, SafeSettingCatalogEntry> = new Map(
  MOCHY_SAFE_SETTINGS.flatMap((entry) => {
    const keys = [entry.key, ...(entry.aliases || [])];
    return keys.map((k) => [k.toLowerCase().replace(/[-_]/g, ''), entry] as [string, SafeSettingCatalogEntry]);
  })
);

export function findSafeSettingEntry(rawKey: string | undefined): SafeSettingCatalogEntry | undefined {
  if (!rawKey) return undefined;
  return MOCHY_SAFE_SETTINGS_BY_KEY.get(rawKey.trim().toLowerCase().replace(/[-_]/g, ''));
}

export const MOCHY_LOOK_SPEC = {
  keys: [
    'bottomBar',
    'playerStyle',
    'homeStyle',
    'playlistStyle',
    'thumbnailCornerRadius',
    'lyricsMotionStyle',
    'accentColor',
    'dynamicTheme',
    'pureBlack',
    'flagshipBackground',
    'playerBackground',
    'ipodTheme',
    'ipodWheelColor',
    'blur',
    'blurQuality',
    'blurStrengthPx',
    'enableProgressiveBlur',
    'elementBlur',
  ] as MochyLookOverrideKey[],
  enums: {
    bottomBar: ['FROSTED', 'MODULE'] as const,
    playerStyle: [
      'FLAGSHIP',
      'CLASSIC',
      'TURNTABLE',
      'VIDEO',
      'IPOD',
      'POSTER',
      'TIMELINE',
      'LYRICS',
      'BEDSIDE',
      'BEDSIDE_TILES',
      'MODULE',
    ] as const,
    homeStyle: ['MOCHYY', 'LISTEN_NOW', 'HOP_IN'] as const,
    playlistStyle: ['FLOW', 'CLASSIC', 'MINIMAL'] as const,
    lyricsMotionStyle: ['MOTION', 'LEGACY', 'BORING', 'PLAIN'] as const,
    flagshipBackground: ['AMBIENT', 'APPLE_MUSIC', 'COVER_GRADIENT', 'DARK_GRADIENT', 'SOLID'] as const,
    playerBackground: ['AMBIENT', 'APPLE_MUSIC', 'COVER_GRADIENT', 'DARK_GRADIENT', 'SOLID'] as const,
    ipodTheme: ['SILVER', 'BLACK', 'U2', 'TRUE_DARK'] as const,
    ipodWheelColor: ['THEME', 'WHITE', 'BLACK', 'RED'] as const,
    blurQuality: ['LOW', 'HIGH'] as const,
  },
  ranges: {
    thumbnailCornerRadius: { min: 0, max: 45 },
    blurStrengthPx: { min: 10, max: 50 },
  },
};

export interface ModuleCapabilitySpec {
  id: ModuleContextKind;
  label: string;
  allowedBlocks: readonly LayerType[];
  allowedCallers: readonly MochyCallerType[];
  maxBlocks?: number;
  maxDepth?: number;
  maxRowChildren?: number;
  supportsOpenSheet: boolean;
  supportsMenu: boolean;
  supportsHeader: boolean;
  supportsRootStackPositioning: boolean;
}

const ALL_PLAYER_CALLERS: readonly MochyCallerType[] = [
  'action',
  'sheet',
  'sheetPage',
  'openSheet',
  'route',
  'toggle',
  'set',
  'toggleSetting',
  'setSetting',
  'link',
  'page',
  'search',
];

const ALL_PAGE_SAFE_CALLERS: readonly MochyCallerType[] = [
  'action',
  'sheet',
  'route',
  'toggle',
  'set',
  'toggleSetting',
  'setSetting',
  'link',
  'search',
];

export const ALL_PLAYER_BLOCKS: readonly LayerType[] = [
  'cover',
  'title',
  'artist',
  'album',
  'lyrics',
  'time',
  'progress',
  'controls',
  'bottomBar',
  'queue',
  'volume',
  'button',
  'text',
  'raster',
  'shape',
  'path',
  'blur',
  'visualizer',
  'shader',
  'row',
  'column',
  'stack',
  'box',
  'scroll',
];

export const LYRICS_PAGE_ALLOWED_BLOCKS: readonly LayerType[] = [
  'row',
  'column',
  'stack',
  'box',
  'scroll',
  'lyrics',
  'text',
  'button',
  'raster',
  'shape',
  'path',
  'blur',
];

export const QUEUE_PAGE_ALLOWED_BLOCKS: readonly LayerType[] = [
  'row',
  'column',
  'stack',
  'box',
  'scroll',
  'queue',
  'text',
  'button',
  'raster',
  'shape',
  'path',
  'blur',
];

export const MINI_ALLOWED_BLOCKS: readonly LayerType[] = [
  'title',
  'artist',
  'album',
  'text',
  'time',
  'button',
  'controls',
  'progress',
  'volume',
  'visualizer',
  'cover',
  'lyrics',
  'queue',
  'raster',
  'shape',
  'path',
  'box',
  'row',
  'column',
  'stack',
  'scroll',
  'blur',
  'shader',
];

export const MODULE_CAPABILITIES: Record<ModuleContextKind, ModuleCapabilitySpec> = {
  player: {
    id: 'player',
    label: 'Reproductor principal',
    allowedBlocks: ALL_PLAYER_BLOCKS,
    allowedCallers: ALL_PLAYER_CALLERS,
    maxBlocks: 40,
    maxDepth: 4,
    supportsOpenSheet: true,
    supportsMenu: true,
    supportsHeader: true,
    supportsRootStackPositioning: true,
  },
  lyricsPage: {
    id: 'lyricsPage',
    label: 'Página de Letras (lyricsPage)',
    allowedBlocks: LYRICS_PAGE_ALLOWED_BLOCKS,
    allowedCallers: ALL_PAGE_SAFE_CALLERS,
    maxBlocks: 40,
    maxDepth: 4,
    supportsOpenSheet: false,
    supportsMenu: false,
    supportsHeader: false,
    supportsRootStackPositioning: true,
  },
  queuePage: {
    id: 'queuePage',
    label: 'Página de Cola (queuePage)',
    allowedBlocks: QUEUE_PAGE_ALLOWED_BLOCKS,
    allowedCallers: ALL_PAGE_SAFE_CALLERS,
    maxBlocks: 40,
    maxDepth: 4,
    supportsOpenSheet: false,
    supportsMenu: false,
    supportsHeader: false,
    supportsRootStackPositioning: true,
  },
  sheet: {
    id: 'sheet',
    label: 'Hoja propia (sheets)',
    allowedBlocks: ALL_PLAYER_BLOCKS,
    allowedCallers: ALL_PLAYER_CALLERS,
    maxBlocks: 40,
    maxDepth: 4,
    supportsOpenSheet: true,
    supportsMenu: false,
    supportsHeader: false,
    supportsRootStackPositioning: true,
  },
  mini: {
    id: 'mini',
    label: 'Mini Reproductor (mini)',
    allowedBlocks: MINI_ALLOWED_BLOCKS,
    allowedCallers: ALL_PLAYER_CALLERS,
    maxBlocks: 40,
    maxDepth: 4,
    supportsOpenSheet: true,
    supportsMenu: false,
    supportsHeader: false,
    supportsRootStackPositioning: false,
  },
  bar: {
    id: 'bar',
    label: 'Barra de navegación (bar)',
    allowedBlocks: [],
    allowedCallers: ['route', 'page'],
    maxBlocks: 6,
    supportsOpenSheet: false,
    supportsMenu: false,
    supportsHeader: false,
    supportsRootStackPositioning: false,
  },
  actions: {
    id: 'actions',
    label: 'Filas en menú ••• (actions)',
    allowedBlocks: [],
    allowedCallers: ALL_PLAYER_CALLERS,
    maxBlocks: 12,
    supportsOpenSheet: true,
    supportsMenu: false,
    supportsHeader: false,
    supportsRootStackPositioning: false,
  },
  menu: {
    id: 'menu',
    label: 'Menú burbuja (player.menu)',
    allowedBlocks: [],
    allowedCallers: ALL_PLAYER_CALLERS,
    maxBlocks: 10,
    supportsOpenSheet: true,
    supportsMenu: false,
    supportsHeader: false,
    supportsRootStackPositioning: false,
  },
  menuStyle: {
    id: 'menuStyle',
    label: 'Estilo del Menú Burbuja',
    allowedBlocks: [],
    allowedCallers: [],
    supportsOpenSheet: false,
    supportsMenu: false,
    supportsHeader: false,
    supportsRootStackPositioning: false,
  },
  sheetStyle: {
    id: 'sheetStyle',
    label: 'Hojas Nativas (sheet)',
    allowedBlocks: [],
    allowedCallers: [],
    supportsOpenSheet: false,
    supportsMenu: false,
    supportsHeader: false,
    supportsRootStackPositioning: false,
  },
};

export type InspectorSectionId = 'position' | 'appearance' | 'content' | 'behavior' | 'action';

export interface FieldSchemaSpec {
  id: string;
  label: string;
  section: InspectorSectionId;
  kind: 'number' | 'color' | 'select' | 'text' | 'toggle' | 'caller' | 'shader' | 'gradient' | 'media';
  unit?: 'dp' | 'sp' | '°' | 'ms' | 'em' | '%' | '0–1' | 'ratio' | '×';
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: number | string | boolean;
  hint?: string;
}

export interface BlockInspectorSchema {
  type: LayerType;
  label: string;
  sections: Record<InspectorSectionId, boolean>;
  positionFields: {
    x: boolean;
    y: boolean;
    width?: { min: number; max: number; unit: 'dp'; defaultValue?: number };
    height?: { min: number; max: number; unit: 'dp'; defaultValue?: number };
    rotate: boolean;
    scale: boolean;
    origin: boolean;
  };
  appearanceFields: {
    opacity: boolean;
    blur: boolean;
    corner?: { min: number; max: number; defaultValue: number };
    fill: boolean;
    gradient: boolean;
    glass: boolean;
    stroke?: { min: number; max: number };
    shadow: boolean;
  };
  contentFields: string[];
  hasActionSection: boolean;
}

export const BLOCK_INSPECTOR_SCHEMAS: Record<LayerType, BlockInspectorSchema> = {
  cover: {
    type: 'cover',
    label: 'Portada',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      width: { min: 8, max: 600, unit: 'dp', defaultValue: 260 },
      height: { min: 8, max: 800, unit: 'dp', defaultValue: 260 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: {
      opacity: true,
      blur: true,
      corner: { min: 0, max: 80, defaultValue: 18 },
      fill: false,
      gradient: false,
      glass: false,
      shadow: true,
    },
    contentFields: ['coverShape', 'coverAspect', 'coverFit', 'spin', 'spinSpeed', 'media', 'coverFrameDataUrl'],
    hasActionSection: false,
  },
  title: {
    type: 'title',
    label: 'Título',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      width: { min: 8, max: 600, unit: 'dp', defaultValue: 326 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: { opacity: true, blur: true, fill: false, gradient: false, glass: false, shadow: false },
    contentFields: ['fontSize', 'fontWeight', 'color', 'align', 'lines', 'upper', 'letterSpacing'],
    hasActionSection: false,
  },
  artist: {
    type: 'artist',
    label: 'Artista',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      width: { min: 8, max: 600, unit: 'dp', defaultValue: 326 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: { opacity: true, blur: true, fill: false, gradient: false, glass: false, shadow: false },
    contentFields: ['fontSize', 'fontWeight', 'color', 'align', 'lines', 'upper', 'letterSpacing'],
    hasActionSection: false,
  },
  album: {
    type: 'album',
    label: 'Álbum',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      width: { min: 8, max: 600, unit: 'dp', defaultValue: 326 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: { opacity: true, blur: true, fill: false, gradient: false, glass: false, shadow: false },
    contentFields: ['fontSize', 'fontWeight', 'color', 'align', 'lines', 'upper', 'letterSpacing'],
    hasActionSection: false,
  },
  text: {
    type: 'text',
    label: 'Texto dinámico',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      width: { min: 8, max: 600, unit: 'dp', defaultValue: 310 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: { opacity: true, blur: true, fill: false, gradient: false, glass: false, shadow: false },
    contentFields: ['text', 'fontSize', 'fontWeight', 'color', 'align', 'lines', 'upper', 'letterSpacing'],
    hasActionSection: false,
  },
  time: {
    type: 'time',
    label: 'Tiempo',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      width: { min: 8, max: 600, unit: 'dp', defaultValue: 80 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: { opacity: true, blur: true, fill: false, gradient: false, glass: false, shadow: false },
    contentFields: ['timeShow', 'fontSize', 'fontWeight', 'color', 'align'],
    hasActionSection: false,
  },
  lyrics: {
    type: 'lyrics',
    label: 'Letras',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      width: { min: 8, max: 600, unit: 'dp', defaultValue: 334 },
      height: { min: 8, max: 800, unit: 'dp', defaultValue: 160 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: { opacity: true, blur: true, fill: false, gradient: false, glass: false, shadow: false },
    contentFields: [
      'lyricsStyle',
      'fontSize',
      'fontWeight',
      'color',
      'activeColor',
      'align',
      'lyricsPrefix',
      'sweep',
      'edgeFade',
      'lyricsBlur',
      'pastBlur',
      'nextBlur',
      'header',
      'lyricsFillShader',
      'lyricsEffectShader',
    ],
    hasActionSection: false,
  },
  progress: {
    type: 'progress',
    label: 'Barra de progreso',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      width: { min: 8, max: 600, unit: 'dp', defaultValue: 326 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: { opacity: true, blur: true, fill: false, gradient: false, glass: false, shadow: false },
    contentFields: ['barStyle', 'color', 'trackColor', 'showTimes'],
    hasActionSection: false,
  },
  volume: {
    type: 'volume',
    label: 'Volumen',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      width: { min: 8, max: 600, unit: 'dp', defaultValue: 326 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: { opacity: true, blur: true, fill: false, gradient: false, glass: false, shadow: false },
    contentFields: ['barStyle', 'color', 'trackColor', 'volumeIcons'],
    hasActionSection: false,
  },
  controls: {
    type: 'controls',
    label: 'Controles',
    sections: { position: true, appearance: true, content: true, behavior: true, action: true },
    positionFields: {
      x: true,
      y: true,
      width: { min: 8, max: 600, unit: 'dp', defaultValue: 260 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: { opacity: true, blur: true, fill: false, gradient: false, glass: false, shadow: false },
    contentFields: ['controlsStyle', 'color', 'iconColor'],
    hasActionSection: true,
  },
  bottomBar: {
    type: 'bottomBar',
    label: 'Barra inferior',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      width: { min: 8, max: 600, unit: 'dp', defaultValue: 346 },
      height: { min: 36, max: 160, unit: 'dp', defaultValue: 76 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: {
      opacity: true,
      blur: true,
      corner: { min: 0, max: 80, defaultValue: 22 },
      fill: true,
      gradient: false,
      glass: true,
      shadow: false,
    },
    contentFields: ['bottomBarStyle', 'color', 'gap'],
    hasActionSection: false,
  },
  queue: {
    type: 'queue',
    label: 'Cola de reproducción',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      width: { min: 8, max: 600, unit: 'dp', defaultValue: 342 },
      height: { min: 60, max: 600, unit: 'dp', defaultValue: 220 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: {
      opacity: true,
      blur: true,
      corner: { min: 0, max: 36, defaultValue: 10 },
      fill: false,
      gradient: false,
      glass: false,
      shadow: false,
    },
    contentFields: [
      'queueStyle',
      'queueLimit',
      'queueCoverSize',
      'queueGap',
      'queueCovers',
      'queueNumbers',
      'queueTimes',
      'queueTap',
      'color',
      'queueArtistColor',
      'queueEmpty',
      'header',
    ],
    hasActionSection: false,
  },
  button: {
    type: 'button',
    label: 'Botón',
    sections: { position: true, appearance: true, content: true, behavior: true, action: true },
    positionFields: {
      x: true,
      y: true,
      width: { min: 24, max: 600, unit: 'dp', defaultValue: 44 },
      height: { min: 24, max: 240, unit: 'dp', defaultValue: 44 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: {
      opacity: true,
      blur: true,
      corner: { min: 0, max: 120, defaultValue: 22 },
      fill: true,
      gradient: true,
      glass: true,
      stroke: { min: 0, max: 20 },
      shadow: true,
    },
    contentFields: ['color', 'buttonImage', 'buttonImageOn'],
    hasActionSection: true,
  },
  visualizer: {
    type: 'visualizer',
    label: 'Visualizador',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      width: { min: 8, max: 600, unit: 'dp', defaultValue: 310 },
      height: { min: 16, max: 400, unit: 'dp', defaultValue: 64 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: { opacity: true, blur: true, fill: false, gradient: false, glass: false, shadow: false },
    contentFields: ['vizStyle', 'vizCount', 'color', 'vizFill', 'vizRound'],
    hasActionSection: false,
  },
  box: {
    type: 'box',
    label: 'Caja / Panel',
    sections: { position: true, appearance: true, content: true, behavior: true, action: true },
    positionFields: {
      x: true,
      y: true,
      width: { min: 8, max: 600, unit: 'dp', defaultValue: 342 },
      height: { min: 8, max: 800, unit: 'dp', defaultValue: 260 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: {
      opacity: true,
      blur: true,
      corner: { min: 0, max: 300, defaultValue: 22 },
      fill: true,
      gradient: true,
      glass: true,
      stroke: { min: 0, max: 20 },
      shadow: true,
    },
    contentFields: ['layoutGap', 'layoutPadding'],
    hasActionSection: true,
  },
  row: {
    type: 'row',
    label: 'Fila (row)',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: { x: true, y: true, rotate: true, scale: true, origin: true },
    appearanceFields: { opacity: true, blur: true, fill: false, gradient: false, glass: false, shadow: false },
    contentFields: ['layoutGap'],
    hasActionSection: false,
  },
  column: {
    type: 'column',
    label: 'Columna (column)',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: { x: true, y: true, rotate: true, scale: true, origin: true },
    appearanceFields: { opacity: true, blur: true, fill: false, gradient: false, glass: false, shadow: false },
    contentFields: ['layoutGap'],
    hasActionSection: false,
  },
  stack: {
    type: 'stack',
    label: 'Pila (stack)',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      height: { min: 8, max: 800, unit: 'dp', defaultValue: 180 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: { opacity: true, blur: true, fill: false, gradient: false, glass: false, shadow: false },
    contentFields: ['layoutAlign'],
    hasActionSection: false,
  },
  scroll: {
    type: 'scroll',
    label: 'Contenedor scroll',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      height: { min: 40, max: 1200, unit: 'dp', defaultValue: 220 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: { opacity: true, blur: true, fill: false, gradient: false, glass: false, shadow: false },
    contentFields: ['layoutGap'],
    hasActionSection: false,
  },
  shape: {
    type: 'shape',
    label: 'Forma geométrica',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      width: { min: 4, max: 600, unit: 'dp', defaultValue: 180 },
      height: { min: 1, max: 600, unit: 'dp', defaultValue: 180 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: {
      opacity: true,
      blur: true,
      corner: { min: 0, max: 300, defaultValue: 0 },
      fill: true,
      gradient: true,
      glass: false,
      stroke: { min: 0, max: 40 },
      shadow: false,
    },
    contentFields: ['shapeKind'],
    hasActionSection: false,
  },
  path: {
    type: 'path',
    label: 'Vector SVG (path)',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      width: { min: 4, max: 600, unit: 'dp', defaultValue: 48 },
      height: { min: 4, max: 600, unit: 'dp', defaultValue: 48 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: {
      opacity: true,
      blur: true,
      fill: true,
      gradient: true,
      glass: false,
      stroke: { min: 0, max: 40 },
      shadow: false,
    },
    contentFields: ['svgPathD', 'viewBox'],
    hasActionSection: false,
  },
  blur: {
    type: 'blur',
    label: 'Banda de desenfoque',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      width: { min: 8, max: 600, unit: 'dp', defaultValue: 342 },
      height: { min: 8, max: 800, unit: 'dp', defaultValue: 96 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: {
      opacity: true,
      blur: false,
      corner: { min: 0, max: 300, defaultValue: 0 },
      fill: true,
      gradient: true,
      glass: false,
      shadow: false,
    },
    contentFields: ['progressiveBlurRadius', 'blurDirection', 'blurRamp', 'blurSteps'],
    hasActionSection: false,
  },
  shader: {
    type: 'shader',
    label: 'Shader AGSL',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      width: { min: 8, max: 600, unit: 'dp', defaultValue: 342 },
      height: { min: 8, max: 800, unit: 'dp', defaultValue: 120 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: {
      opacity: true,
      blur: true,
      corner: { min: 0, max: 300, defaultValue: 0 },
      fill: false,
      gradient: false,
      glass: false,
      shadow: false,
    },
    contentFields: ['shaderFile', 'shaderFallback', 'shaderCode'],
    hasActionSection: false,
  },
  raster: {
    type: 'raster',
    label: 'Imagen / Raster (exporta a image PNG)',
    sections: { position: true, appearance: true, content: true, behavior: true, action: false },
    positionFields: {
      x: true,
      y: true,
      width: { min: 8, max: 600, unit: 'dp', defaultValue: 160 },
      height: { min: 8, max: 600, unit: 'dp', defaultValue: 120 },
      rotate: true,
      scale: true,
      origin: true,
    },
    appearanceFields: {
      opacity: true,
      blur: true,
      corner: { min: 0, max: 80, defaultValue: 12 },
      fill: false,
      gradient: false,
      glass: false,
      shadow: false,
    },
    contentFields: ['coverFit', 'color', 'assetFilename'],
    hasActionSection: false,
  },
};

export const HEX6_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
export const HEX_COLOR_REGEX = /^#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
export const MOCHY_NAMED_COLORS = new Set([
  'ink',
  'inkSoft',
  'played',
  'remaining',
  'chip',
  'cover',
  'accent',
  'none',
]);
export const MOCHY_SETTING_COLOR_REGEX = /^\$[a-zA-Z0-9_-]+(?:\|#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{8}))?$/;

export function isHex6Color(value: string): boolean {
  return HEX6_COLOR_REGEX.test(value.trim());
}

export function isHexColor(value: string): boolean {
  return HEX_COLOR_REGEX.test(value.trim());
}

export function isValidColorOrToken(value: string | undefined): boolean {
  if (!value) return true;
  const v = value.trim();
  if (!v) return true;
  if (HEX_COLOR_REGEX.test(v)) return true;
  if (MOCHY_NAMED_COLORS.has(v)) return true;
  if (MOCHY_SETTING_COLOR_REGEX.test(v)) return true;
  return false;
}

export function isBlockedRoute(rawRoute: string | undefined): boolean {
  if (!rawRoute) return false;
  const clean = rawRoute.trim().toLowerCase().split('?')[0].split('/')[0];
  if (MOCHY_BLOCKED_ROUTES_SET.has(clean)) return true;
  if (rawRoute.includes('..') || rawRoute.includes('?') || rawRoute.includes('://')) return true;
  return false;
}

export function isSafeRoute(rawRoute: string | undefined): { valid: boolean; reason?: string } {
  if (!rawRoute || !rawRoute.trim()) {
    return { valid: false, reason: 'La ruta no puede estar vacía.' };
  }
  const route = rawRoute.trim();
  if (route.includes('..')) {
    return { valid: false, reason: 'La ruta no puede contener "..".' };
  }
  if (route.includes('?')) {
    return { valid: false, reason: 'Las rutas de Mochy no permiten query strings ("?").' };
  }
  if (route.includes('://')) {
    return { valid: false, reason: 'Las rutas de Mochy no permiten esquemas URI externos.' };
  }
  if (isBlockedRoute(route)) {
    return {
      valid: false,
      reason: `La ruta "${route}" está bloqueada por el sandbox de Mochy (cuenta, backup, proxy o diagnóstico).`,
    };
  }
  if (MOCHY_SAFE_STATIC_ROUTES_SET.has(route)) return { valid: true };
  if (/^(album|artist|local_playlist|online_playlist)\/[a-zA-Z0-9_-]+$/.test(route)) {
    return { valid: true };
  }
  if (/^top_playlist\/(\d+)$/.test(route)) {
    const n = Number(route.split('/')[1]);
    if (n >= 10 && n <= 500) return { valid: true };
    return { valid: false, reason: 'top_playlist/<N> debe tener un número entre 10 y 500.' };
  }
  if (/^library\/(local|cached|imported)\/[a-zA-Z0-9_-]+$/.test(route)) {
    return { valid: true };
  }
  return { valid: false, reason: `La ruta "${route}" no está en la lista blanca oficial de Mochy.` };
}

export function validateSafeHttpsUrl(rawUrl: string | undefined): { valid: boolean; reason?: string } {
  if (!rawUrl || !rawUrl.trim()) {
    return { valid: false, reason: 'El enlace HTTPS no puede estar vacío.' };
  }
  const trimmed = rawUrl.trim();
  if (!/^https:\/\//i.test(trimmed)) {
    return { valid: false, reason: 'Mochy exige enlaces con protocolo "https://" explícito (no se acepta http:// ni rutas sin esquema).' };
  }
  let parsed: URL;
  try {
    // Allow Mochy placeholders like {artist} during URL parsing by normalizing braces temporarily
    const normalizedForParse = trimmed.replace(/\{[^}]+\}/g, 'placeholder');
    parsed = new URL(normalizedForParse);
  } catch {
    return { valid: false, reason: 'Formato de URL HTTPS inválido.' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Solo se permite el protocolo https://.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (!host) {
    return { valid: false, reason: 'Falta el dominio en el enlace.' };
  }
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    return { valid: false, reason: `Host bloqueado por protección SSRF (${host}).` };
  }
  // Private IPv4 ranges
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, a, b] = ipv4Match.map(Number);
    if (
      a === 10 ||
      a === 127 ||
      (a === 192 && b === 168) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 169 && b === 254)
    ) {
      return { valid: false, reason: `IP privada/metadata bloqueada por SSRF (${host}).` };
    }
  }
  return { valid: true };
}

export function isSecretLookingKey(key: string): boolean {
  const lower = key.toLowerCase();
  return (
    key.startsWith('$') ||
    lower.includes('token') ||
    lower.includes('secret') ||
    lower.includes('password') ||
    lower.includes('cookie') ||
    lower.includes('apikey') ||
    lower.includes('api_key')
  );
}

export function validateCallerFields(
  fields: MochyCallerFields,
  context: ModuleContextKind,
  project?: MochyProject
): { valid: boolean; reason?: string; callerKind?: MochyCallerType } {
  const spec = MODULE_CAPABILITIES[context];
  const callerTypes: MochyCallerType[] = [
    'action',
    'sheet',
    'sheetPage',
    'openSheet',
    'route',
    'toggle',
    'set',
    'toggleSetting',
    'setSetting',
    'link',
    'page',
    'search',
  ];

  // Determine active caller from explicit callerType or populated field
  let activeKind: MochyCallerType | undefined = fields.callerType;
  if (!activeKind) {
    for (const kind of callerTypes) {
      if (kind === 'set' && fields.setKey?.trim()) {
        activeKind = 'set';
        break;
      }
      if (kind === 'setSetting' && fields.setSettingKey?.trim()) {
        activeKind = 'setSetting';
        break;
      }
      const val = (fields as Record<string, unknown>)[kind];
      if (typeof val === 'string' && val.trim().length > 0) {
        activeKind = kind;
        break;
      }
    }
  }

  if (!activeKind) {
    return { valid: false, reason: 'Falta un caller válido (action, sheet, route, etc.).' };
  }

  if (!spec.allowedCallers.includes(activeKind)) {
    return {
      valid: false,
      callerKind: activeKind,
      reason: `El caller "${activeKind}" no está permitido en el contexto "${spec.label}".`,
    };
  }

  const projectSettingKeys = new Set((project?.settings || []).map((s) => s.key));
  const projectSheetIds = new Set((project?.customSheets || []).map((s) => s.id));

  switch (activeKind) {
    case 'action': {
      const val = fields.action?.trim();
      if (!val) return { valid: false, callerKind: 'action', reason: 'Selecciona una acción válida.' };
      if (!MOCHY_ACTIONS_SET.has(val)) {
        return { valid: false, callerKind: 'action', reason: `La acción "${val}" no existe en Mochy.` };
      }
      return { valid: true, callerKind: 'action' };
    }
    case 'sheet': {
      const val = fields.sheet?.trim();
      if (!val) return { valid: false, callerKind: 'sheet', reason: 'Selecciona una hoja nativa o page:<id>.' };
      if (val.startsWith('page:')) {
        const pageId = val.slice(5).trim();
        if (!pageId) return { valid: false, callerKind: 'sheet', reason: 'Falta el id tras "page:".' };
        if (context === 'lyricsPage' || context === 'queuePage') {
          return { valid: false, callerKind: 'sheet', reason: 'No se pueden abrir páginas modales desde lyricsPage o queuePage.' };
        }
        return { valid: true, callerKind: 'sheet' };
      }
      if (!MOCHY_NATIVE_SHEETS_SET.has(val)) {
        return { valid: false, callerKind: 'sheet', reason: `La hoja nativa "${val}" no existe en Mochy.` };
      }
      return { valid: true, callerKind: 'sheet' };
    }
    case 'sheetPage': {
      if (context === 'lyricsPage' || context === 'queuePage') {
        return { valid: false, callerKind: 'sheetPage', reason: 'No se puede usar "sheetPage" dentro de lyricsPage o queuePage.' };
      }
      if (!fields.sheetPage?.trim()) {
        return { valid: false, callerKind: 'sheetPage', reason: 'Indica el ID de la página para "sheetPage".' };
      }
      return { valid: true, callerKind: 'sheetPage' };
    }
    case 'openSheet': {
      const val = fields.openSheet?.trim();
      if (!val) return { valid: false, callerKind: 'openSheet', reason: 'Indica el ID de la hoja en "sheets".' };
      if (project && !projectSheetIds.has(val)) {
        return { valid: false, callerKind: 'openSheet', reason: `La hoja "${val}" no existe en top-level "sheets".` };
      }
      return { valid: true, callerKind: 'openSheet' };
    }
    case 'route': {
      const check = isSafeRoute(fields.route);
      if (!check.valid) return { valid: false, callerKind: 'route', reason: check.reason };
      return { valid: true, callerKind: 'route' };
    }
    case 'toggle': {
      const key = fields.toggle?.trim();
      if (!key) return { valid: false, callerKind: 'toggle', reason: 'Indica el nombre del setting del módulo.' };
      if (key.startsWith('$')) {
        return { valid: false, callerKind: 'toggle', reason: 'No incluyas "$" en toggle; escribe el key directo.' };
      }
      if (project && projectSettingKeys.size > 0 && !projectSettingKeys.has(key)) {
        return { valid: false, callerKind: 'toggle', reason: `El setting "${key}" no está definido en el módulo.` };
      }
      return { valid: true, callerKind: 'toggle' };
    }
    case 'set': {
      const key = fields.setKey?.trim();
      if (!key) return { valid: false, callerKind: 'set', reason: 'Indica el key del setting del módulo.' };
      if (key.startsWith('$')) {
        return { valid: false, callerKind: 'set', reason: 'No incluyas "$" en set.key; escribe el key directo.' };
      }
      if (project && projectSettingKeys.size > 0 && !projectSettingKeys.has(key)) {
        return { valid: false, callerKind: 'set', reason: `El setting "${key}" no está definido en el módulo.` };
      }
      return { valid: true, callerKind: 'set' };
    }
    case 'toggleSetting': {
      const key = fields.toggleSetting?.trim();
      if (!key) return { valid: false, callerKind: 'toggleSetting', reason: 'Selecciona una preferencia segura de Mochy.' };
      if (!findSafeSettingEntry(key)) {
        return { valid: false, callerKind: 'toggleSetting', reason: `"${key}" no es una preferencia segura permitida en Mochy.` };
      }
      return { valid: true, callerKind: 'toggleSetting' };
    }
    case 'setSetting': {
      const key = fields.setSettingKey?.trim();
      if (!key) return { valid: false, callerKind: 'setSetting', reason: 'Selecciona una preferencia segura de Mochy.' };
      const entry = findSafeSettingEntry(key);
      if (!entry) {
        return { valid: false, callerKind: 'setSetting', reason: `"${key}" no es una preferencia segura permitida en Mochy.` };
      }
      const val = fields.setSettingValue?.trim() ?? '';
      if (!val) {
        return { valid: false, callerKind: 'setSetting', reason: 'Falta el valor para setSetting.' };
      }
      if (entry.kind === 'choice' && entry.choices && !entry.choices.includes(val.toUpperCase()) && !entry.choices.includes(val)) {
        return {
          valid: false,
          callerKind: 'setSetting',
          reason: `Valor "${val}" inválido para ${entry.key}. Opciones: ${entry.choices.join(', ')}.`,
        };
      }
      if (entry.kind === 'slider') {
        const num = Number(val);
        if (Number.isNaN(num) || (entry.min !== undefined && num < entry.min) || (entry.max !== undefined && num > entry.max)) {
          return {
            valid: false,
            callerKind: 'setSetting',
            reason: `Valor "${val}" fuera de rango (${entry.min}..${entry.max}) para ${entry.key}.`,
          };
        }
      }
      return { valid: true, callerKind: 'setSetting' };
    }
    case 'link': {
      const check = validateSafeHttpsUrl(fields.link);
      if (!check.valid) return { valid: false, callerKind: 'link', reason: check.reason };
      return { valid: true, callerKind: 'link' };
    }
    case 'page': {
      if (context === 'lyricsPage' || context === 'queuePage') {
        return { valid: false, callerKind: 'page', reason: 'No se pueden abrir páginas desde lyricsPage o queuePage.' };
      }
      if (!fields.page?.trim()) {
        return { valid: false, callerKind: 'page', reason: 'Indica el ID de la página a abrir.' };
      }
      return { valid: true, callerKind: 'page' };
    }
    case 'search': {
      if (!fields.search?.trim()) {
        return { valid: false, callerKind: 'search', reason: 'Indica la consulta de búsqueda.' };
      }
      return { valid: true, callerKind: 'search' };
    }
    default:
      return { valid: false, reason: 'Caller desconocido.' };
  }
}

export function validateLookObject(look: Record<string, unknown>): string[] {
  const errors: string[] = [];
  const allowedKeys = new Set<string>(MOCHY_LOOK_SPEC.keys);

  for (const [key, rawVal] of Object.entries(look)) {
    if (!allowedKeys.has(key)) {
      errors.push(`Clave desconocida en "look": "${key}".`);
      continue;
    }
    const val = String(rawVal ?? '').trim();
    if (key === 'accentColor') {
      if (val && !HEX6_COLOR_REGEX.test(val)) {
        errors.push(`look.accentColor debe ser "#RRGGBB" de 6 dígitos (sin canal alfa), recibido "${val}".`);
      }
      continue;
    }
    if (key === 'thumbnailCornerRadius') {
      const num = Number(val);
      if (Number.isNaN(num) || num < 0 || num > 45) {
        errors.push(`look.thumbnailCornerRadius debe estar entre 0 y 45 dp, recibido "${val}".`);
      }
      continue;
    }
    if (key === 'blurStrengthPx') {
      const num = Number(val);
      if (Number.isNaN(num) || num < 10 || num > 50) {
        errors.push(`look.blurStrengthPx debe estar entre 10 y 50 px, recibido "${val}".`);
      }
      continue;
    }
    if (
      key === 'dynamicTheme' ||
      key === 'pureBlack' ||
      key === 'blur' ||
      key === 'enableProgressiveBlur' ||
      key === 'elementBlur'
    ) {
      if (val !== 'true' && val !== 'false') {
        errors.push(`look.${key} debe ser "true" o "false", recibido "${val}".`);
      }
      continue;
    }
    const enumList = (MOCHY_LOOK_SPEC.enums as Record<string, readonly string[]>)[key];
    if (enumList && !enumList.includes(val.toUpperCase())) {
      errors.push(`look.${key} tiene un valor inválido "${val}". Permitidos: ${enumList.join(', ')}.`);
    }
  }
  return errors;
}
