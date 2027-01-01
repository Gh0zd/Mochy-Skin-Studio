import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  FileText,
  Heart,
  History,
  ImagePlus,
  Layers,
  ListMusic,
  MessageSquareQuote,
  Moon,
  Music2,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import {
  AndroidPreviewVersion,
  DemoTrack,
  DEVICE_PRESETS,
  DevicePresetId,
  MochySettingDef,
} from '../types/mochy';
import { getCoverSettingModes } from '../utils/coverMediaSetting';

export interface HistoryTrackItem {
  historyOffset: number;
  trackIdx: number;
  track: DemoTrack;
}

interface LiveSimulatorBarProps {
  liveMode: boolean;
  onToggleLiveMode: () => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  isLiked: boolean;
  onToggleLike: () => void;
  isShuffle?: boolean;
  onToggleShuffle?: () => void;
  isRepeat?: boolean;
  onToggleRepeat?: () => void;
  isDarkTheme?: boolean;
  onToggleDarkTheme?: () => void;
  devicePreset?: DevicePresetId;
  onChangeDevicePreset?: (preset: DevicePresetId) => void;
  hasLyrics: boolean;
  onToggleLyrics: () => void;
  isLandscape: boolean;
  onToggleLandscape: () => void;
  androidPreviewVersion?: AndroidPreviewVersion;
  onChangeAndroidVersion?: (v: AndroidPreviewVersion) => void;
  tracks: DemoTrack[];
  activeTrackIndex: number;
  currentTrack: DemoTrack;
  onSelectTrack: (idx: number) => void;
  recentHistoryTracks?: HistoryTrackItem[];
  onSelectPrevHeard?: (historyOffset?: number) => void;
  simTime: number;
  simDuration?: number;
  onSeek: (sec: number) => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  localAudioName?: string | null;
  localPlaylistCount?: number;
  onLoadLocalAudio?: (file: File) => void;
  onLoadLocalFiles?: (files: FileList) => void;
  onClearLocalAudio?: () => void;
  onLoadLocalLyrics?: (file: File) => void;
  onLoadLocalCover?: (file: File) => void;
  projectSettings?: MochySettingDef[];
  simSettings?: Record<string, string>;
  onChangeSimSetting?: (key: string, value: string) => void;
}

type PopoverKind = 'queue' | 'audio' | 'sim' | 'screen' | null;

export const LiveSimulatorBar: React.FC<LiveSimulatorBarProps> = ({
  liveMode,
  onToggleLiveMode,
  isPlaying,
  onTogglePlay,
  isLiked,
  onToggleLike,
  isShuffle = false,
  onToggleShuffle,
  isRepeat = false,
  onToggleRepeat,
  isDarkTheme = true,
  onToggleDarkTheme,
  devicePreset = '390x844',
  onChangeDevicePreset,
  hasLyrics,
  onToggleLyrics,
  isLandscape,
  onToggleLandscape,
  androidPreviewVersion = '14+',
  onChangeAndroidVersion,
  tracks,
  activeTrackIndex,
  currentTrack,
  onSelectTrack,
  recentHistoryTracks = [],
  onSelectPrevHeard,
  simTime,
  simDuration,
  onSeek,
  onPrevTrack,
  onNextTrack,
  localAudioName,
  localPlaylistCount = 0,
  onLoadLocalAudio,
  onLoadLocalFiles,
  onClearLocalAudio,
  onLoadLocalLyrics,
  onLoadLocalCover,
  projectSettings = [],
  simSettings = {},
  onChangeSimSetting,
}) => {
  const [openPopover, setOpenPopover] = useState<PopoverKind>(null);
  const [popoverCoords, setPopoverCoords] = useState<{ left: number; bottom: number }>({
    left: 16,
    bottom: 52,
  });

  const queueBtnRef = useRef<HTMLButtonElement>(null);
  const audioBtnRef = useRef<HTMLButtonElement>(null);
  const simBtnRef = useRef<HTMLButtonElement>(null);
  const screenBtnRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const localAudioInputRef = useRef<HTMLInputElement>(null);
  const localLyricsInputRef = useRef<HTMLInputElement>(null);
  const localCoverInputRef = useRef<HTMLInputElement>(null);

  const duration = Math.max(1, simDuration ?? currentTrack.duration);

  const upcomingTracks = React.useMemo(() => {
    if (tracks.length <= 1) return [];
    return Array.from({ length: tracks.length - 1 }, (_, offset) => {
      const idx = (activeTrackIndex + 1 + offset) % tracks.length;
      return { idx, track: tracks[idx] };
    });
  }, [tracks, activeTrackIndex]);

  const latestHeard = recentHistoryTracks[0] || null;
  const fallbackPrevIdx = tracks.length > 1 ? (activeTrackIndex - 1 + tracks.length) % tracks.length : -1;
  const fallbackPrevTrack = fallbackPrevIdx >= 0 ? tracks[fallbackPrevIdx] : null;
  const nextImmediate = upcomingTracks[0] || null;

  const activeSimCount =
    (isLiked ? 1 : 0) +
    (hasLyrics ? 1 : 0) +
    (isLandscape ? 1 : 0) +
    (isShuffle ? 1 : 0) +
    (isRepeat ? 1 : 0) +
    (!isDarkTheme ? 1 : 0);

  const updatePopoverPosition = useCallback((kind: PopoverKind) => {
    if (!kind) return;
    const anchor =
      kind === 'queue'
        ? queueBtnRef.current
        : kind === 'audio'
        ? audioBtnRef.current
        : kind === 'sim'
        ? simBtnRef.current
        : screenBtnRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const popW = kind === 'queue' ? 292 : 256;
    const margin = 8;
    let left = kind === 'sim' || kind === 'screen' ? rect.right - popW : rect.left;
    if (left < margin) left = margin;
    if (left + popW > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - popW - margin);
    }
    const bottom = Math.max(48, window.innerHeight - rect.top + 8);
    setPopoverCoords({ left: Math.round(left), bottom: Math.round(bottom) });
  }, []);

  useLayoutEffect(() => {
    if (!openPopover) return;
    updatePopoverPosition(openPopover);
  }, [openPopover, updatePopoverPosition]);

  useEffect(() => {
    if (!openPopover) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current?.contains(target) ||
        queueBtnRef.current?.contains(target) ||
        audioBtnRef.current?.contains(target) ||
        simBtnRef.current?.contains(target) ||
        screenBtnRef.current?.contains(target)
      ) {
        return;
      }
      setOpenPopover(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPopover(null);
    };
    const onResize = () => updatePopoverPosition(openPopover);
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [openPopover, updatePopoverPosition]);

  const togglePopover = (kind: Exclude<PopoverKind, null>) => {
    setOpenPopover((prev) => (prev === kind ? null : kind));
  };

  return (
    <div className="h-11 min-h-11 py-0 px-2 min-[1281px]:px-3 shrink-0 bg-[#262626] border-t border-[var(--studio-hairline)] flex flex-nowrap items-center justify-between gap-2 text-[12px] text-[var(--studio-text)] overflow-x-auto min-[1281px]:overflow-visible no-scrollbar">
      {/* Hidden file inputs for local audio / lyrics / cover */}
      <input
        ref={localAudioInputRef}
        type="file"
        accept="audio/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = e.target.files;
          if (files && files.length > 0) {
            if (onLoadLocalFiles) onLoadLocalFiles(files);
            else onLoadLocalAudio?.(files[0]);
          }
          e.target.value = '';
          setOpenPopover(null);
        }}
      />
      <input
        ref={localLyricsInputRef}
        type="file"
        accept=".lrc,.txt"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && onLoadLocalLyrics) onLoadLocalLyrics(file);
          e.target.value = '';
          setOpenPopover(null);
        }}
      />
      <input
        ref={localCoverInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && onLoadLocalCover) onLoadLocalCover(file);
          e.target.value = '';
          setOpenPopover(null);
        }}
      />

      {/* Zone 1: Mode Switch */}
      <div className="flex items-center p-0.5 bg-[var(--studio-card)] rounded-[8px] border border-[var(--studio-hairline)] shrink-0">
        <button
          type="button"
          onClick={() => liveMode && onToggleLiveMode()}
          title="Edición interactiva de capas en el lienzo"
          className={`flex items-center gap-1.5 h-7 px-2.5 rounded-[6px] text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
            !liveMode
              ? 'bg-[var(--studio-accent)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
              : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
          }`}
        >
          <Layers className="w-3.5 h-3.5 shrink-0" />
          <span>Edición</span>
        </button>
        <button
          type="button"
          onClick={() => !liveMode && onToggleLiveMode()}
          title="Simulador real de interacción y animaciones"
          className={`flex items-center gap-1.5 h-7 px-2.5 rounded-[6px] text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
            liveMode
              ? 'bg-[var(--studio-accent)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
              : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]'
          }`}
        >
          <Play className="w-3.5 h-3.5 shrink-0" />
          <span>Simulador</span>
        </button>
      </div>

      {/* Zone 2: Transport, Track Selector, Queue Popover & Audio */}
      <div className="flex flex-nowrap items-center gap-1.5 shrink-0 min-w-0">
        <button
          type="button"
          onClick={onPrevTrack}
          title={latestHeard ? `Anterior escuchada: ${latestHeard.track.title}` : 'Canción anterior'}
          className="w-7 h-7 rounded-[7px] hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] flex items-center justify-center shrink-0 transition-colors"
        >
          <SkipBack className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onTogglePlay}
          title={isPlaying ? 'Pausar (@paused)' : 'Reproducir (@playing)'}
          className="w-8 h-8 rounded-full bg-[var(--studio-primary-bg)] hover:bg-[var(--studio-primary-hover)] flex items-center justify-center text-[var(--studio-primary-fg)] shrink-0 transition-colors active:scale-95"
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
        </button>
        <button
          type="button"
          onClick={onNextTrack}
          title={nextImmediate ? `Siguiente: ${nextImmediate.track.title}` : 'Siguiente canción'}
          className="w-7 h-7 rounded-[7px] hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] flex items-center justify-center shrink-0 transition-colors"
        >
          <SkipForward className="w-3.5 h-3.5" />
        </button>

        {/* Active track mini cover + selector */}
        <div
          className="w-6 h-6 rounded-[6px] overflow-hidden border border-[var(--studio-hairline)] shrink-0 flex items-center justify-center ml-0.5"
          style={{
            background: `linear-gradient(135deg, ${currentTrack.coverColors[0]}, ${currentTrack.coverColors[1]})`,
          }}
        >
          {currentTrack.coverDataUrl ? (
            <img src={currentTrack.coverDataUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            <Music2 className="w-3 h-3 text-white/75" />
          )}
        </div>

        <select
          value={activeTrackIndex}
          onChange={(e) => onSelectTrack(Number(e.target.value))}
          aria-label="Canción actual"
          title="Canción en reproducción"
          className="h-7 bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[7px] px-2 text-[12px] text-[var(--studio-text)] max-w-[100px] min-[1140px]:max-w-[126px] min-[1281px]:max-w-[144px] truncate"
        >
          {tracks.map((t, idx) => (
            <option key={`${t.id}-${idx}`} value={idx}>
              {t.title} ({t.codec})
            </option>
          ))}
        </select>

        <input
          type="range"
          min={0}
          max={Math.floor(duration)}
          value={Math.min(Math.floor(duration), Math.floor(simTime))}
          onChange={(e) => onSeek(Number(e.target.value))}
          className="studio-slider w-16 min-[1281px]:w-20 hidden lg:block shrink-0 mx-1"
          title="Posición de reproducción"
        />

        {/* Anterior escuchada / Siguiente para escoger popover */}
        {(latestHeard || fallbackPrevTrack || upcomingTracks.length > 0) && (
          <button
            ref={queueBtnRef}
            type="button"
            onClick={() => togglePopover('queue')}
            title="Elegir anterior escuchada o siguiente canción"
            aria-label="Cola"
            className={`flex items-center gap-1.5 h-7 px-2.5 rounded-[7px] border text-[12px] transition-colors whitespace-nowrap shrink-0 ${
              openPopover === 'queue'
                ? 'bg-[var(--studio-raised)] border-[var(--studio-hairline-strong)] text-[var(--studio-text)]'
                : 'bg-[var(--studio-card)] border-[var(--studio-hairline)] hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
            }`}
          >
            <ListMusic className="w-3.5 h-3.5 shrink-0 text-[var(--studio-text-muted)]" />
            <span className="hidden min-[900px]:inline">Cola</span>
            <ChevronDown className="w-3 h-3 opacity-70 shrink-0 hidden min-[900px]:inline" />
          </button>
        )}

        {/* Local Audio quick loader / manager */}
        {(onLoadLocalFiles || onLoadLocalAudio) && (
          localAudioName ? (
            <button
              ref={audioBtnRef}
              type="button"
              onClick={() => togglePopover('audio')}
              title={`Audio local activo: ${localAudioName}`}
              aria-label="Audio local"
              className={`flex items-center gap-1.5 h-7 px-2.5 rounded-[7px] border text-[12px] transition-colors whitespace-nowrap shrink-0 ${
                openPopover === 'audio'
                  ? 'bg-[#4cc38a]/20 border-[#4cc38a]/50 text-[var(--studio-text)]'
                  : 'bg-[#4cc38a]/12 border-[#4cc38a]/30 hover:bg-[#4cc38a]/20 text-[#9be4bf]'
              }`}
            >
              <Music2 className="w-3.5 h-3.5 shrink-0" />
              <span className="tabular-nums hidden min-[900px]:inline">
                Local{localPlaylistCount > 1 ? ` (${localPlaylistCount})` : ''}
              </span>
              <ChevronDown className="w-3 h-3 opacity-75 shrink-0 hidden min-[900px]:inline" />
            </button>
          ) : (
            <button
              ref={audioBtnRef}
              type="button"
              onClick={() => localAudioInputRef.current?.click()}
              title="Cargar MP3, FLAC, M4A o WAV reales con su portada y letras"
              aria-label="Audio"
              className="flex items-center gap-1.5 h-7 px-2.5 rounded-[7px] bg-[var(--studio-card)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[12px] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] whitespace-nowrap shrink-0 transition-colors"
            >
              <Music2 className="w-3.5 h-3.5 text-[var(--studio-text-muted)] shrink-0" />
              <span className="hidden min-[900px]:inline">Audio</span>
            </button>
          )
        )}
      </div>

      {/* Zone 3: Quick Like + Simular Popover + Pantalla Popover */}
      <div className="ml-auto flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleLike}
          title={isLiked ? 'Me gusta activo (@liked)' : 'Simular Me gusta (@liked)'}
          className={`w-7 h-7 rounded-[7px] border flex items-center justify-center transition-colors shrink-0 ${
            isLiked
              ? 'bg-[#e5484d]/15 text-[#b91c1c] dark:text-[#f2a3a6] border-[#e5484d]/35'
              : 'bg-[var(--studio-card)] border-[var(--studio-hairline)] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
        </button>

        <button
          ref={simBtnRef}
          type="button"
          onClick={() => togglePopover('sim')}
          title="Simular estados de reproducción Mochy (@lyrics, @landscape, @shuffle, @repeat, @dark/@light)"
          className={`flex items-center gap-1.5 h-7 px-2.5 rounded-[7px] border text-[12px] transition-colors whitespace-nowrap shrink-0 ${
            openPopover === 'sim' || activeSimCount > 0
              ? 'bg-[#304257] border-[#4A6A8C] text-[#DCEBFF]'
              : 'bg-[var(--studio-card)] border-[var(--studio-hairline-strong)]/60 hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 shrink-0 text-[var(--studio-text-muted)]" />
          <span className="hidden sm:inline">Simular</span>
          {activeSimCount > 0 && (
            <span className="font-mono tabular-nums text-[11px] text-[var(--studio-accent)]">
              {activeSimCount}
            </span>
          )}
          <ChevronDown className="w-3 h-3 opacity-70 shrink-0" />
        </button>

        <button
          ref={screenBtnRef}
          type="button"
          onClick={() => togglePopover('screen')}
          title="Resolución del teléfono y versión de Android (Glass / Blur)"
          className={`flex items-center gap-1.5 h-7 px-2.5 rounded-[7px] border text-[12px] transition-colors whitespace-nowrap shrink-0 ${
            openPopover === 'screen'
              ? 'bg-[var(--studio-raised)] border-[var(--studio-hairline-strong)] text-[var(--studio-text)]'
              : 'bg-[var(--studio-card)] border-[var(--studio-hairline)] hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0 text-[var(--studio-text-muted)]" />
          <span className="font-mono tabular-nums text-[11px]">
            {devicePreset}
            <span className="hidden min-[1180px]:inline text-[var(--studio-text-muted)]"> · A{androidPreviewVersion}</span>
          </span>
          <ChevronDown className="w-3 h-3 opacity-70 shrink-0" />
        </button>
      </div>

      {/* Unclipped Portaled Popovers */}
      {openPopover &&
        createPortal(
          <div
            ref={popoverRef}
            style={{ left: popoverCoords.left, bottom: popoverCoords.bottom }}
            onMouseDown={(e) => e.stopPropagation()}
            className={`fixed z-[190] max-w-[calc(100vw-16px)] max-h-[70dvh] overflow-y-auto rounded-[6px] bg-[var(--studio-card)] border border-[var(--studio-hairline-strong)] shadow-[0_16px_40px_rgba(0,0,0,0.55)] p-3 text-[12px] text-[var(--studio-text)] ${
              openPopover === 'queue' ? 'w-[292px]' : 'w-[256px]'
            }`}
          >
            {openPopover === 'queue' && (
              <div className="space-y-3">
                {(latestHeard || fallbackPrevTrack) && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-[var(--studio-text-muted)]">
                      Anterior escuchada
                    </div>
                    {recentHistoryTracks.length > 0 ? (
                      <div className="max-h-28 overflow-y-auto space-y-1">
                        {recentHistoryTracks.map((item) => (
                          <button
                            key={`${item.historyOffset}-${item.track.id}`}
                            type="button"
                            onClick={() => {
                              onSelectPrevHeard?.(item.historyOffset);
                              setOpenPopover(null);
                            }}
                            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-[8px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] text-left transition-colors"
                          >
                            <History className="w-3.5 h-3.5 text-[var(--studio-text-muted)] shrink-0" />
                            <div className="min-w-0 flex-1">
                              <div className="text-[12px] font-medium text-[var(--studio-text)] truncate">
                                {item.track.title}
                              </div>
                              <div className="text-[11px] text-[var(--studio-text-muted)] truncate">
                                {item.track.artist}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onPrevTrack();
                          setOpenPopover(null);
                        }}
                        className="w-full flex items-center gap-2 px-2 py-1.5 rounded-[8px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] text-left transition-colors"
                      >
                        <History className="w-3.5 h-3.5 text-[var(--studio-text-muted)] shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[12px] font-medium text-[var(--studio-text)] truncate">
                            {fallbackPrevTrack?.title}
                          </div>
                          <div className="text-[11px] text-[var(--studio-text-muted)] truncate">
                            {fallbackPrevTrack?.artist}
                          </div>
                        </div>
                      </button>
                    )}
                  </div>
                )}

                {upcomingTracks.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-[var(--studio-hairline)]">
                    <div className="text-[11px] font-medium text-[var(--studio-text-muted)]">
                      Siguiente para escoger
                    </div>
                    <div className="max-h-40 overflow-y-auto space-y-1">
                      {upcomingTracks.map(({ idx, track }, pos) => (
                        <button
                          key={`${track.id}-${idx}`}
                          type="button"
                          onClick={() => {
                            onSelectTrack(idx);
                            setOpenPopover(null);
                          }}
                          className="w-full flex items-center gap-2 px-2 py-1.5 rounded-[8px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] text-left transition-colors"
                        >
                          <div
                            className="w-6 h-6 rounded-[6px] shrink-0 flex items-center justify-center text-[10px] font-mono tabular-nums text-white/85 border border-[var(--studio-hairline)]"
                            style={{
                              background: `linear-gradient(135deg, ${track.coverColors[0]}, ${track.coverColors[1]})`,
                            }}
                          >
                            {pos + 1}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[12px] font-medium text-[var(--studio-text)] truncate">
                              {track.title}
                            </div>
                            <div className="text-[11px] text-[var(--studio-text-muted)] truncate">
                              {track.artist} · {track.codec}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {openPopover === 'audio' && (
              <div className="space-y-2.5">
                <div className="space-y-0.5">
                  <div className="text-[11px] font-medium text-[var(--studio-text-muted)]">
                    Audio local cargado
                  </div>
                  <div className="text-[12px] text-[#4cc38a] truncate font-medium">
                    {localAudioName}
                  </div>
                </div>
                <div className="space-y-1 pt-2 border-t border-[var(--studio-hairline)]">
                  <button
                    type="button"
                    onClick={() => localAudioInputRef.current?.click()}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-[8px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] text-left text-[12px] text-[var(--studio-text)] transition-colors"
                  >
                    <Music2 className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
                    <span>Cargar otros audios</span>
                  </button>
                  {onLoadLocalLyrics && (
                    <button
                      type="button"
                      onClick={() => localLyricsInputRef.current?.click()}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-[8px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] text-left text-[12px] text-[var(--studio-text)] transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
                      <span>Cargar letras (.lrc / .txt)</span>
                    </button>
                  )}
                  {onLoadLocalCover && (
                    <button
                      type="button"
                      onClick={() => localCoverInputRef.current?.click()}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-[8px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] text-left text-[12px] text-[var(--studio-text)] transition-colors"
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
                      <span>Cambiar portada manual</span>
                    </button>
                  )}
                  {onClearLocalAudio && (
                    <button
                      type="button"
                      onClick={() => {
                        onClearLocalAudio();
                        setOpenPopover(null);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-[8px] bg-[#e5484d]/10 hover:bg-[#e5484d]/20 text-left text-[12px] text-[#b91c1c] dark:text-[#f2a3a6] transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Volver a pistas demo</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {openPopover === 'sim' && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-[var(--studio-text-muted)] pb-1">
                  Estados de reproducción Mochy
                </div>
                {(
                  [
                    {
                      label: 'Me gusta',
                      token: '@liked',
                      active: isLiked,
                      onClick: onToggleLike,
                      icon: Heart,
                    },
                    {
                      label: 'Con letra',
                      token: '@lyrics',
                      active: hasLyrics,
                      onClick: onToggleLyrics,
                      icon: MessageSquareQuote,
                    },
                    {
                      label: 'Horizontal',
                      token: '@landscape',
                      active: isLandscape,
                      onClick: onToggleLandscape,
                      icon: Smartphone,
                    },
                    ...(onToggleShuffle
                      ? [
                          {
                            label: 'Aleatorio',
                            token: '@shuffle',
                            active: isShuffle,
                            onClick: onToggleShuffle,
                            icon: Shuffle,
                          },
                        ]
                      : []),
                    ...(onToggleRepeat
                      ? [
                          {
                            label: 'Repetir',
                            token: '@repeat',
                            active: isRepeat,
                            onClick: onToggleRepeat,
                            icon: Repeat,
                          },
                        ]
                      : []),
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.token}
                      type="button"
                      onClick={item.onClick}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-[8px] border text-[12px] transition-colors ${
                        item.active
                          ? 'bg-[var(--studio-raised)] border-[#2680eb]/60 text-[var(--studio-text)]'
                          : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:bg-[var(--studio-raised)] hover:text-[var(--studio-text)]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Icon className={`w-3.5 h-3.5 ${item.active ? 'text-[var(--studio-accent)]' : 'text-[var(--studio-text-muted)]'}`} />
                        <span>{item.label}</span>
                      </span>
                      <span className="font-mono text-[11px] text-[var(--studio-text-muted)]">{item.token}</span>
                    </button>
                  );
                })}

                {onToggleDarkTheme && (
                  <div className="pt-2 border-t border-[var(--studio-hairline)] space-y-1.5">
                    <div className="text-[11px] text-[var(--studio-text-muted)]">Tema del sistema</div>
                    <div className="grid grid-cols-2 gap-1 bg-[var(--studio-bg)] p-0.5 rounded-[8px] border border-[var(--studio-hairline)]">
                      <button
                        type="button"
                        onClick={() => !isDarkTheme && onToggleDarkTheme()}
                        className={`flex items-center justify-center gap-1.5 py-1 rounded-[6px] text-[12px] transition-colors ${
                          isDarkTheme ? 'bg-[var(--studio-raised)] text-[var(--studio-text)] font-medium' : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]'
                        }`}
                      >
                        <Moon className="w-3.5 h-3.5" />
                        <span>Oscuro</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => isDarkTheme && onToggleDarkTheme()}
                        className={`flex items-center justify-center gap-1.5 py-1 rounded-[6px] text-[12px] transition-colors ${
                          !isDarkTheme ? 'bg-[var(--studio-raised)] text-[var(--studio-text)] font-medium' : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]'
                        }`}
                      >
                        <Sun className="w-3.5 h-3.5" />
                        <span>Claro</span>
                      </button>
                    </div>
                  </div>
                )}

                {onChangeSimSetting &&
                  projectSettings
                    .filter((s) => s.type === 'select' && getCoverSettingModes(s).length >= 2)
                    .map((s) => {
                      const curVal = simSettings[s.key] ?? s.defaultValue ?? '';
                      return (
                        <div key={s.key} className="pt-2 border-t border-[var(--studio-hairline)] space-y-1.5">
                          <div className="text-[11px] text-[var(--studio-text-muted)] truncate">
                            {s.label || 'Modo de portada'}
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {(s.options || []).map((opt) => {
                              const active = curVal === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => onChangeSimSetting(s.key, opt.value)}
                                  className={`flex-1 min-w-[64px] px-2 py-1 rounded-[6px] border text-[11px] truncate transition-colors ${
                                    active
                                      ? 'bg-[var(--studio-raised)] border-[#2680eb]/60 text-[var(--studio-text)] font-medium'
                                      : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:bg-[var(--studio-raised)]'
                                  }`}
                                >
                                  {opt.label || opt.value}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
              </div>
            )}

            {openPopover === 'screen' && (
              <div className="space-y-3">
                {onChangeDevicePreset && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-[var(--studio-text-muted)]">
                      Tamaño de pantalla
                    </div>
                    <div className="space-y-1">
                      {DEVICE_PRESETS.map((dp) => {
                        const selected = devicePreset === dp.id;
                        return (
                          <button
                            key={dp.id}
                            type="button"
                            onClick={() => onChangeDevicePreset(dp.id)}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-[8px] border text-[12px] font-mono tabular-nums transition-colors ${
                              selected
                                ? 'bg-[var(--studio-raised)] border-[#2680eb]/60 text-[var(--studio-text)]'
                                : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:bg-[var(--studio-raised)] hover:text-[var(--studio-text)]'
                            }`}
                          >
                            <span>{dp.label}</span>
                            {selected && <Check className="w-3.5 h-3.5 text-[var(--studio-accent)]" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {onChangeAndroidVersion && (
                  <div className="pt-2 border-t border-[var(--studio-hairline)] space-y-1.5">
                    <div className="text-[11px] font-medium text-[var(--studio-text-muted)]">
                      Vista previa Android (Glass / Blur)
                    </div>
                    <div className="grid grid-cols-3 gap-1 bg-[var(--studio-bg)] p-0.5 rounded-[8px] border border-[var(--studio-hairline)]">
                      {(
                        [
                          { id: '14+', label: 'A14+' },
                          { id: '11', label: 'A11' },
                          { id: '8', label: 'A8' },
                        ] as const
                      ).map((ver) => (
                        <button
                          key={ver.id}
                          type="button"
                          onClick={() => onChangeAndroidVersion(ver.id)}
                          className={`py-1 rounded-[6px] text-[11px] font-mono transition-colors ${
                            androidPreviewVersion === ver.id
                              ? 'bg-[var(--studio-raised)] text-[var(--studio-text)] font-medium'
                              : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]'
                          }`}
                        >
                          {ver.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
};
