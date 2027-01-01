import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Album,
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  AudioLines,
  Blend,
  ChevronLeft,
  ClipboardCopy,
  ClipboardPaste,
  Clock,
  Code2,
  Columns2,
  Copy,
  Disc3,
  Eye,
  FilePlus2,
  FolderInput,
  FolderMinus,
  FolderOutput,
  FolderPlus,
  Heart,
  History,
  Image as ImageIcon,
  Info,
  Layers,
  LayoutTemplate,
  ListMusic,
  Lock,
  Merge,
  MessageSquareQuote,
  MoreVertical,
  MousePointerClick,
  PanelBottom,
  Play,
  PlayCircle,
  Repeat,
  Rows2,
  ScrollText,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Spline,
  Split,
  Square,
  Trash2,
  Type,
  Unlock,
  User,
  Volume2,
} from 'lucide-react';
import {
  ContainerLayoutMode,
  LayerColorTag,
  LayerGroup,
  LayerNode,
  LayerType,
  MOCHY_LIMITS,
} from '../types/mochy';
import {
  CanvasViewKind,
  computeLayerOwnExtraContainers,
  getBlockTypeDisabledReasonForView,
  isLayerFreePositioned,
  resolveOwningContainerListId,
  SanitizerDiagnostic,
} from '../utils/mochySanitizer';

import type { QuickButtonAction } from './ToolDock';

interface LayersPanelProps {
  layers: LayerNode[];
  groups?: LayerGroup[];
  viewKind?: CanvasViewKind;
  selectedLayerId: string | null;
  selectedLayerIds?: string[];
  onSelectLayer: (id: string | null, additive?: boolean) => void;
  onUpdateLayer: (id: string, patch: Partial<LayerNode>, label?: string) => void;
  onMoveLayer: (id: string, direction: 'up' | 'down' | 'front' | 'back') => void;
  onReorderLayer: (sourceId: string, targetId: string, position: 'above' | 'below') => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onMergeDown: (id: string) => void;
  onSplitControls?: (id: string, includeShuffleRepeat?: boolean) => void;
  onAddLayer: (type: LayerType) => void;
  onAddQuickButton?: (kind: QuickButtonAction) => void;
  onAddNextQueueCover?: (direction: 'prev' | 'next') => void;
  onUploadImageLayer: (file: File) => void;
  canPasteProps?: boolean;
  copiedFromName?: string;
  onCopyLayerProps?: (id: string) => void;
  onPasteLayerProps?: (id: string) => void;
  // Diagnostics from mochySanitizer (per-layer row badges; full list lives in Problemas)
  layerDiagnostics?: Record<string, SanitizerDiagnostic[]>;
  // Nested Folder/Group handlers
  onCreateEmptyGroup?: (parentGroupId?: string) => void;
  onGroupSelectedLayers?: () => void;
  onUpdateGroup?: (groupId: string, patch: Partial<LayerGroup>, label?: string) => void;
  onUngroup?: (groupId: string) => void;
  onDeleteGroup?: (groupId: string) => void;
  onSelectGroup?: (groupId: string) => void;
  onMoveLayerToGroup?: (layerId: string, groupId?: string) => void;
  onMoveGroupToGroup?: (sourceGroupId: string, targetParentGroupId?: string) => void;
  onStaggerSelectedLayers?: (layerIds: string[]) => void;
  onWrapSelectedInContainer?: (mode: 'stack' | 'column' | 'row' | 'scroll') => void;
}

const COLOR_TAGS: {
  id: LayerColorTag;
  label: string;
  gutterClass: string;
  swatchClass: string;
}[] = [
  { id: 'none', label: 'Sin color', gutterClass: '', swatchClass: 'bg-[var(--studio-raised)] border border-white/25' },
  { id: 'red', label: 'Rojo', gutterClass: 'bg-[#9E3F3C]', swatchClass: 'bg-[#A6423F]' },
  { id: 'orange', label: 'Naranja', gutterClass: 'bg-[#B0632A]', swatchClass: 'bg-[#BA6A2E]' },
  { id: 'yellow', label: 'Amarillo', gutterClass: 'bg-[#9E882B]', swatchClass: 'bg-[#B09730]' },
  { id: 'green', label: 'Verde', gutterClass: 'bg-[#3D7B47]', swatchClass: 'bg-[#438A4F]' },
  { id: 'blue', label: 'Azul', gutterClass: 'bg-[#366298]', swatchClass: 'bg-[#3D6EAD]' },
  { id: 'purple', label: 'Morado', gutterClass: 'bg-[#6D488A]', swatchClass: 'bg-[#7A519B]' },
];

const COLOR_GUTTER_MAP: Record<LayerColorTag, string> = {
  none: '',
  red: 'bg-[#9E3F3C]',
  orange: 'bg-[#B0632A]',
  yellow: 'bg-[#9E882B]',
  green: 'bg-[#3D7B47]',
  blue: 'bg-[#366298]',
  purple: 'bg-[#6D488A]',
};

const ADD_MENU_ITEMS: { type: LayerType; label: string; category: string }[] = [
  { type: 'title', label: 'Título (title)', category: 'Canción' },
  { type: 'artist', label: 'Artista (artist)', category: 'Canción' },
  { type: 'album', label: 'Álbum (album)', category: 'Canción' },
  { type: 'lyrics', label: 'Letras (lyrics)', category: 'Canción' },
  { type: 'text', label: 'Texto / Token (text)', category: 'Canción' },
  { type: 'time', label: 'Tiempo (time)', category: 'Canción' },
  { type: 'queue', label: 'Cola (queue)', category: 'Canción' },
  { type: 'cover', label: 'Portada (cover)', category: 'Carátulas' },
  { type: 'raster', label: 'Imagen / Token (image)', category: 'Carátulas' },
  { type: 'progress', label: 'Barra Progreso (progress)', category: 'Controles' },
  { type: 'controls', label: 'Botones Play (pack ×3)', category: 'Controles' },
  { type: 'bottomBar', label: 'Letras / Cola (pack ×2)', category: 'Controles' },
  { type: 'button', label: 'Botón Mochy (button)', category: 'Controles' },
  { type: 'volume', label: 'Volumen (volume)', category: 'Controles' },
  { type: 'box', label: 'Panel Glass (box)', category: 'Diseño' },
  { type: 'shape', label: 'Forma (shape)', category: 'Diseño' },
  { type: 'blur', label: 'Desenfoque Progresivo (blur)', category: 'Efectos' },
  { type: 'visualizer', label: 'Espectro de Audio (visualizer)', category: 'Efectos' },
  { type: 'shader', label: 'Bloque Shader AGSL', category: 'Efectos' },
];

const ADD_MENU_CATEGORY_ORDER = ['Canción', 'Carátulas', 'Controles', 'Diseño', 'Efectos'] as const;

function getLayerIcon(type: LayerType) {
  switch (type) {
    case 'raster':
      return ImageIcon;
    case 'cover':
      return Disc3;
    case 'title':
    case 'text':
      return Type;
    case 'artist':
      return User;
    case 'album':
      return Album;
    case 'time':
      return Clock;
    case 'lyrics':
      return MessageSquareQuote;
    case 'queue':
      return ListMusic;
    case 'progress':
      return SlidersHorizontal;
    case 'controls':
      return PlayCircle;
    case 'bottomBar':
      return PanelBottom;
    case 'button':
      return MousePointerClick;
    case 'volume':
      return Volume2;
    case 'box':
      return LayoutTemplate;
    case 'row':
      return Columns2;
    case 'column':
      return Rows2;
    case 'stack':
      return Layers;
    case 'scroll':
      return ScrollText;
    case 'shape':
      return Square;
    case 'path':
      return Spline;
    case 'blur':
      return Blend;
    case 'visualizer':
      return AudioLines;
    case 'shader':
      return Code2;
    default:
      return Sparkles;
  }
}

/** Monochrome Studio Folder Glyph */
const StudioFolderIcon: React.FC<{ open?: boolean }> = ({ open }) => (
  <svg
    viewBox="0 0 18 14"
    className="w-4 h-3.5 shrink-0 text-[var(--studio-text)]"
    fill="none"
    aria-hidden="true"
  >
    <path
      d={
        open
          ? 'M1.5 2.5C1.5 1.95 1.95 1.5 2.5 1.5H6.6L8.1 3.2H15.5C16.05 3.2 16.5 3.65 16.5 4.2V5.2H3.2L1.5 11.5V2.5Z'
          : 'M1.5 2.5C1.5 1.95 1.95 1.5 2.5 1.5H6.6L8.1 3.2H15.5C16.05 3.2 16.5 3.65 16.5 4.2V11.5C16.5 12.05 16.05 12.5 15.5 12.5H2.5C1.95 12.5 1.5 12.05 1.5 11.5V2.5Z'
      }
      fill="currentColor"
      fillOpacity={open ? 0.22 : 0.28}
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    {open && (
      <path
        d="M3.1 5.2H16.8L15.1 12.2C14.98 12.38 14.78 12.5 14.55 12.5H1.7L3.1 5.2Z"
        fill="currentColor"
        fillOpacity={0.35}
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    )}
  </svg>
);

/** Crisp Disclosure Triangle */
const DisclosureTriangle: React.FC<{ expanded: boolean }> = ({ expanded }) => (
  <svg
    viewBox="0 0 8 8"
    className={`w-2 h-2 text-[var(--studio-text-secondary)] transition-transform duration-100 ${
      expanded ? 'rotate-90' : ''
    }`}
    fill="currentColor"
    aria-hidden="true"
  >
    <polygon points="2,1 6.5,4 2,7" />
  </svg>
);

type DisplayEntry =
  | {
      kind: 'group';
      group: LayerGroup;
      depth: number;
      childCount: number;
      ancestorHidden: boolean;
      ancestorLocked: boolean;
    }
  | {
      kind: 'layer';
      layer: LayerNode;
      depth: number;
      parentGroup?: LayerGroup;
      ancestorHidden: boolean;
      ancestorLocked: boolean;
    };

type DragItem = { kind: 'layer' | 'group'; id: string };

type ContextMenuState = {
  kind: 'group' | 'layer';
  id: string;
  x: number;
  y: number;
};

export const LayersPanel: React.FC<LayersPanelProps> = ({
  layers,
  groups = [],
  viewKind = 'player',
  selectedLayerId,
  selectedLayerIds = [],
  onSelectLayer,
  onUpdateLayer,
  onMoveLayer,
  onReorderLayer,
  onDuplicateLayer,
  onDeleteLayer,
  onMergeDown,
  onSplitControls,
  onAddLayer,
  onAddQuickButton,
  onAddNextQueueCover,
  onUploadImageLayer,
  canPasteProps = false,
  copiedFromName,
  onCopyLayerProps,
  onPasteLayerProps,
  layerDiagnostics = {},
  onCreateEmptyGroup,
  onGroupSelectedLayers,
  onUpdateGroup,
  onUngroup,
  onDeleteGroup,
  onSelectGroup,
  onMoveLayerToGroup,
  onMoveGroupToGroup,
  onStaggerSelectedLayers,
  onWrapSelectedInContainer,
}) => {
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [dragItem, setDragItem] = useState<DragItem | null>(null);
  const [dropTarget, setDropTarget] = useState<{ id: string; pos: 'above' | 'below' } | null>(null);
  const [dropFolderId, setDropFolderId] = useState<string | null>(null);
  const [dropRootActive, setDropRootActive] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingKind, setEditingKind] = useState<'layer' | 'group'>('layer');
  const [editingName, setEditingName] = useState('');
  const [focusedGroupId, setFocusedGroupId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);

  const addMenuRef = useRef<HTMLDivElement>(null);
  const contextMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (showAddMenu && addMenuRef.current && !addMenuRef.current.contains(target)) {
        setShowAddMenu(false);
      }
      if (contextMenu && contextMenuRef.current && !contextMenuRef.current.contains(target)) {
        setContextMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowAddMenu(false);
        setContextMenu(null);
      }
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showAddMenu, contextMenu]);

  const groupMap = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);

  // Display top-most layer first (studio convention)
  const reversedLayers = useMemo(() => [...layers].reverse(), [layers]);
  const MAX_PREV_QUEUE_COVERS = 1;
  const MAX_NEXT_QUEUE_COVERS = 2;
  const { prevQueueCoverCount, nextQueueCoverCount, hasNext1Cover } = useMemo(() => {
    let prev = 0;
    let next = 0;
    let next1 = false;
    for (const l of layers) {
      if (l.type !== 'raster') continue;
      const raw = l.assetFilename?.trim() || '';
      const normalized = raw === '{nextCover2}' ? '{next2Cover}' : raw;
      if (normalized === '{prevCover}') {
        prev++;
      } else if (normalized === '{nextCover}' || normalized === '{next2Cover}') {
        next++;
        if (normalized === '{nextCover}') next1 = true;
      }
    }
    return { prevQueueCoverCount: prev, nextQueueCoverCount: next, hasNext1Cover: next1 };
  }, [layers]);

  // Compute per-list block count (Mochy caps each individual blocks[] array at 40, not total skin layers) and max container nesting depth
  const { maxListBlocks, totalCompilable, maxContainerDepth, groupContainerDepthMap } = useMemo(() => {
    let totalCount = 0;
    let maxDepth = 0;
    const gDepth = new Map<string, number>();
    const listCounts = new Map<string, number>();
    const countedContainers = new Set<string>();

    for (const g of groups) {
      let d = 0;
      let cur: string | undefined = g.id;
      const seen = new Set<string>();
      while (cur && !seen.has(cur)) {
        seen.add(cur);
        const grp = groupMap.get(cur);
        if (!grp) break;
        if (grp.layoutMode && grp.layoutMode !== 'group') d++;
        cur = grp.parentGroupId;
      }
      gDepth.set(g.id, d);
      if (d > maxDepth) maxDepth = d;
    }

    for (const l of layers) {
      let cur = l.parentGroupId;
      let layerAncHidden = false;
      let containerDepth = 1; // inside root stack (depth 0)
      const ancestorContainers: LayerGroup[] = [];
      const seen = new Set<string>();
      while (cur && !seen.has(cur)) {
        seen.add(cur);
        const g = groupMap.get(cur);
        if (!g) break;
        if (!g.visible && !l.when) layerAncHidden = true;
        if (g.layoutMode && g.layoutMode !== 'group') {
          containerDepth++;
          ancestorContainers.push(g);
        }
        cur = g.parentGroupId;
      }
      if (!layerAncHidden && (l.visible || Boolean(l.when))) {
        totalCount++;
        ancestorContainers.reverse();
        for (const cg of ancestorContainers) {
          if (countedContainers.has(cg.id)) continue;
          countedContainers.add(cg.id);
          const parentListId = resolveOwningContainerListId(cg.parentGroupId, groupMap);
          listCounts.set(parentListId, (listCounts.get(parentListId) || 0) + 1);
        }
        const owningListId = resolveOwningContainerListId(l.parentGroupId, groupMap);
        listCounts.set(owningListId, (listCounts.get(owningListId) || 0) + 1);
      }

      const isFree = isLayerFreePositioned(l, groupMap);
      const ownExtra = computeLayerOwnExtraContainers(l, isFree);
      const maxLevelUsed = containerDepth + ownExtra - 1;
      if (maxLevelUsed > maxDepth) maxDepth = maxLevelUsed;
    }

    let maxList = 0;
    for (const c of listCounts.values()) {
      if (c > maxList) maxList = c;
    }

    return {
      maxListBlocks: maxList,
      totalCompilable: totalCount,
      maxContainerDepth: maxDepth,
      groupContainerDepthMap: gDepth,
    };
  }, [layers, groups, groupMap]);

  // Build recursive nested folder + layer tree preserving Z-order
  const displayEntries = useMemo<DisplayEntry[]>(() => {
    const groupMinZ = new Map<string, number>();
    const descendantLayerCount = new Map<string, number>();

    reversedLayers.forEach((layer, zIdx) => {
      let cur = layer.parentGroupId;
      const seen = new Set<string>();
      while (cur && !seen.has(cur)) {
        seen.add(cur);
        if (!groupMap.has(cur)) break;
        const prevMin = groupMinZ.get(cur);
        if (prevMin === undefined || zIdx < prevMin) {
          groupMinZ.set(cur, zIdx);
        }
        descendantLayerCount.set(cur, (descendantLayerCount.get(cur) || 0) + 1);
        cur = groupMap.get(cur)?.parentGroupId;
      }
    });

    const groupIndexMap = new Map(groups.map((g, idx) => [g.id, idx]));
    const out: DisplayEntry[] = [];
    const visitedGroups = new Set<string>();

    const appendNodeTree = (
      parentId: string | undefined,
      depth: number,
      ancestorHidden: boolean,
      ancestorLocked: boolean
    ) => {
      type Sibling =
        | { kind: 'group'; group: LayerGroup; sortOrder: number }
        | { kind: 'layer'; layer: LayerNode; sortOrder: number };

      const siblings: Sibling[] = [];

      for (const g of groups) {
        if (visitedGroups.has(g.id)) continue;
        const normalizedParent = g.parentGroupId && groupMap.has(g.parentGroupId) ? g.parentGroupId : undefined;
        if (normalizedParent === parentId) {
          const minZ = groupMinZ.get(g.id);
          // Empty folders sit cleanly at the top of their parent (or root) in creation order
          const sortOrder = minZ !== undefined ? minZ : -10000 + (groupIndexMap.get(g.id) ?? 0);
          siblings.push({ kind: 'group', group: g, sortOrder });
        }
      }

      reversedLayers.forEach((l, zIdx) => {
        const normalizedParent = l.parentGroupId && groupMap.has(l.parentGroupId) ? l.parentGroupId : undefined;
        if (normalizedParent === parentId) {
          siblings.push({ kind: 'layer', layer: l, sortOrder: zIdx });
        }
      });

      siblings.sort((a, b) => a.sortOrder - b.sortOrder);

      for (const item of siblings) {
        if (item.kind === 'group') {
          const { group } = item;
          if (visitedGroups.has(group.id)) continue;
          visitedGroups.add(group.id);
          out.push({
            kind: 'group',
            group,
            depth,
            childCount: descendantLayerCount.get(group.id) || 0,
            ancestorHidden,
            ancestorLocked,
          });
          if (!group.collapsed) {
            appendNodeTree(
              group.id,
              depth + 1,
              ancestorHidden || !group.visible,
              ancestorLocked || group.locked
            );
          }
        } else {
          out.push({
            kind: 'layer',
            layer: item.layer,
            depth,
            parentGroup: parentId ? groupMap.get(parentId) : undefined,
            ancestorHidden,
            ancestorLocked,
          });
        }
      }
    };

    appendNodeTree(undefined, 0, false, false);
    return out;
  }, [groups, groupMap, reversedLayers]);

  const selectedLayer = layers.find((l) => l.id === selectedLayerId) || null;
  const focusedGroup =
    (focusedGroupId && groupMap.get(focusedGroupId)) ||
    (selectedLayer?.parentGroupId && groupMap.get(selectedLayer.parentGroupId)) ||
    null;

  const isFolderMode = Boolean(focusedGroup && focusedGroupId === focusedGroup.id);
  const activeOpacityPct = isFolderMode
    ? Math.round((focusedGroup?.opacity ?? 1) * 100)
    : selectedLayer
    ? Math.round(selectedLayer.opacity * 100)
    : 100;

  const isActiveTargetLocked = isFolderMode
    ? Boolean(focusedGroup?.locked)
    : Boolean(selectedLayer?.locked);

  const hasSelection = Boolean(selectedLayerId) || selectedLayerIds.length > 0;
  const targetUngroupId =
    focusedGroup?.id ||
    (selectedLayer?.parentGroupId && groupMap.has(selectedLayer.parentGroupId)
      ? selectedLayer.parentGroupId
      : undefined);

  const commitInlineRename = () => {
    const trimmed = editingName.trim();
    if (editingId && trimmed) {
      if (editingKind === 'group') {
        const cur = groupMap.get(editingId);
        if (cur && trimmed !== cur.name) {
          onUpdateGroup?.(editingId, { name: trimmed }, 'Renombrar carpeta');
        }
      } else {
        const cur = layers.find((l) => l.id === editingId);
        if (cur && trimmed !== cur.name) {
          onUpdateLayer(editingId, { name: trimmed }, 'Renombrar capa');
        }
      }
    }
    setEditingId(null);
  };

  const parseDragPayload = (e: React.DragEvent): DragItem | null => {
    if (dragItem) return dragItem;
    const raw = e.dataTransfer.getData('text/plain');
    if (raw.startsWith('group:')) return { kind: 'group', id: raw.slice(6) };
    if (raw.startsWith('layer:')) return { kind: 'layer', id: raw.slice(6) };
    if (raw) return { kind: 'layer', id: raw };
    return null;
  };

  const openContextMenu = (e: React.MouseEvent, kind: 'group' | 'layer', id: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (kind === 'layer') {
      setFocusedGroupId(null);
      if (!selectedLayerIds.includes(id)) {
        onSelectLayer(id, false);
      }
    } else {
      setFocusedGroupId(id);
      onSelectGroup?.(id);
    }
    const menuW = 210;
    const menuH = 310;
    const x = Math.min(e.clientX, window.innerWidth - menuW - 8);
    const y = Math.min(e.clientY, window.innerHeight - menuH - 8);
    setContextMenu({ kind, id, x: Math.max(8, x), y: Math.max(8, y) });
  };

  const contextGroup = contextMenu?.kind === 'group' ? groupMap.get(contextMenu.id) : undefined;
  const contextLayer =
    contextMenu?.kind === 'layer' ? layers.find((l) => l.id === contextMenu.id) : undefined;

  return (
    <div className="flex flex-col h-full bg-[#444444] select-none text-[#E5E5E5] relative">
      {/* Row 1 & Row 2: Blend Mode, Opacity, Quick Lock, Upload, Counters */}
      <div className="bg-[var(--studio-bg)] border-b border-[var(--studio-hairline)] px-2 py-1.5 flex flex-col gap-1.5 shrink-0">
        {/* Row 1: Opacity (blendMode omitted: not supported in Mochy Android) */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[var(--studio-text-secondary)] shrink-0">Opacidad:</span>
          <input
            type="range"
            min={0}
            max={100}
            value={activeOpacityPct}
            disabled={!selectedLayer && !isFolderMode}
            onChange={(e) => {
              const nextOpacity = Math.max(0, Math.min(1, Number(e.target.value) / 100));
              if (isFolderMode && focusedGroup) {
                onUpdateGroup?.(focusedGroup.id, { opacity: nextOpacity }, 'Opacidad de carpeta');
              } else if (selectedLayer) {
                onUpdateLayer(selectedLayer.id, { opacity: nextOpacity }, 'Opacidad');
              }
            }}
            aria-label="Opacidad"
            className="flex-1 min-w-0 accent-[#8AB4E8] disabled:opacity-40"
          />
          <span className="w-[38px] text-right font-mono tabular-nums text-[10.5px] text-[var(--studio-text)] bg-[var(--studio-deep)] border border-[#383838] rounded-[4px] px-1 py-0.5 shrink-0">
            {activeOpacityPct}%
          </span>
        </div>

        {/* Row 2: Bloq.: + quick actions + block counter */}
        <div className="flex items-center justify-between gap-1 text-[11px]">
          <div className="flex items-center gap-1">
            <span className="text-[var(--studio-text-secondary)] mr-0.5">Bloq.:</span>
            <button
              type="button"
              disabled={!selectedLayer && !focusedGroup}
              onClick={() => {
                if (isFolderMode && focusedGroup) {
                  onUpdateGroup?.(
                    focusedGroup.id,
                    { locked: !focusedGroup.locked },
                    focusedGroup.locked ? 'Desbloquear carpeta' : 'Bloquear carpeta'
                  );
                } else if (selectedLayer) {
                  onUpdateLayer(
                    selectedLayer.id,
                    { locked: !selectedLayer.locked },
                    selectedLayer.locked ? 'Desbloquear capa' : 'Bloquear capa'
                  );
                }
              }}
              title="Bloquear / desbloquear elemento activo"
              className={`h-[20px] px-1.5 rounded-[6px] border flex items-center justify-center transition-colors disabled:opacity-35 ${
                isActiveTargetLocked
                  ? 'bg-[var(--studio-raised)] border-[#2680eb]/60 text-[var(--studio-text)]'
                  : 'bg-[var(--studio-card-soft)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
              }`}
            >
              {isActiveTargetLocked ? (
                <Lock className="w-3 h-3" />
              ) : (
                <Unlock className="w-3 h-3" />
              )}
            </button>

            {onCreateEmptyGroup && isFolderMode && focusedGroup && (
              <button
                type="button"
                onClick={() => onCreateEmptyGroup(focusedGroup.id)}
                title={`Nueva subcarpeta dentro de "${focusedGroup.name}"`}
                className="h-[20px] px-1.5 rounded-[6px] bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] text-[#D2D2D2] hover:text-[var(--studio-text)] hover:bg-[var(--studio-hover)] flex items-center gap-1 text-[10px]"
              >
                <FolderPlus className="w-3 h-3" />
                <span>Subcarpeta</span>
              </button>
            )}

            <label
              title="Subir imagen PNG/WebP/JPG/GIF/SVG como capa"
              className="h-[20px] px-1.5 rounded-[6px] bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-hover)] cursor-pointer flex items-center gap-1 text-[10px]"
            >
              <ImageIcon className="w-3 h-3" />
              <span>Subir</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.svg"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadImageLayer(f);
                  e.target.value = '';
                }}
              />
            </label>
            {onStaggerSelectedLayers && selectedLayerIds.length >= 2 && (
              <button
                type="button"
                onClick={() => onStaggerSelectedLayers(selectedLayerIds)}
                title="Escalonar entrada al cambiar canción (0ms, 80ms, 160ms…)"
                className="h-[20px] px-1.5 rounded-[6px] bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] text-[#9BC9FF] hover:text-[var(--studio-text)] hover:bg-[var(--studio-hover)] flex items-center gap-1 text-[10px]"
              >
                <Sparkles className="w-3 h-3" />
                <span>Escalonar</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 text-[10px] font-mono tabular-nums">
            <span
              className={
                maxContainerDepth >= MOCHY_LIMITS.MAX_GROUP_DEPTH
                  ? 'text-red-400 font-semibold'
                  : maxContainerDepth >= MOCHY_LIMITS.MAX_GROUP_DEPTH - 1
                  ? 'text-amber-700 dark:text-amber-300'
                  : 'text-[#9C9C9C]'
              }
              title="Profundidad máxima de contenedores anidados en Mochy (0..3 válidos, nivel 4 se descarta)"
            >
              Prof. {maxContainerDepth}/{MOCHY_LIMITS.MAX_GROUP_DEPTH}
            </span>
            <span className="text-[#666666]" aria-hidden="true">·</span>
            <span
              className={
                maxListBlocks > MOCHY_LIMITS.MAX_BLOCKS_PER_LIST
                  ? 'text-red-400 font-semibold'
                  : maxListBlocks >= MOCHY_LIMITS.MAX_BLOCKS_PER_LIST
                  ? 'text-amber-700 dark:text-amber-300'
                  : 'text-[#9C9C9C]'
              }
              title={`Máximo en una lista blocks[]: ${maxListBlocks}/${MOCHY_LIMITS.MAX_BLOCKS_PER_LIST} · Total compilables en todas las listas: ${totalCompilable}`}
            >
              {maxListBlocks}/{MOCHY_LIMITS.MAX_BLOCKS_PER_LIST}
              {totalCompilable > maxListBlocks ? ` (${totalCompilable})` : ''}
              {selectedLayerIds.length > 1 ? ` · ${selectedLayerIds.length} sel` : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Layer Stack Tree */}
      <div className="flex-1 overflow-y-auto bg-[#444444] divide-y divide-[#383838]">
        {displayEntries.length === 0 ? (
          <div className="p-6 text-center text-[11px] text-[var(--studio-text-secondary)]">
            No hay capas todavía. Usa el botón de nueva capa abajo o arrastra una imagen al lienzo.
          </div>
        ) : (
          displayEntries.map((entry) => {
            if (entry.kind === 'group') {
              const { group, depth, childCount, ancestorHidden, ancestorLocked } = entry;
              const isGroupFocused = focusedGroupId === group.id;
              const isDroppingInFolder = dropFolderId === group.id;
              const effectiveVisible = group.visible && !ancestorHidden;
              const effectiveLocked = group.locked || ancestorLocked;
              const gutterColorClass = COLOR_GUTTER_MAP[group.colorTag || 'none'];

              return (
                <div
                  key={`group-${group.id}`}
                  draggable
                  onDragStart={(e) => {
                    const item: DragItem = { kind: 'group', id: group.id };
                    setDragItem(item);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', `group:${group.id}`);
                  }}
                  onDragEnd={() => {
                    setDragItem(null);
                    setDropTarget(null);
                    setDropFolderId(null);
                    setDropRootActive(false);
                  }}
                  onClick={() => {
                    setFocusedGroupId(group.id);
                    onSelectGroup?.(group.id);
                  }}
                  onContextMenu={(e) => openContextMenu(e, 'group', group.id)}
                  onDragOver={(e) => {
                    const payload = dragItem;
                    if (!payload) return;
                    if (payload.kind === 'group' && payload.id === group.id) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dropFolderId !== group.id) setDropFolderId(group.id);
                    setDropTarget(null);
                    setDropRootActive(false);
                  }}
                  onDragLeave={() => {
                    if (dropFolderId === group.id) setDropFolderId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const payload = parseDragPayload(e);
                    if (payload) {
                      if (payload.kind === 'layer') {
                        onMoveLayerToGroup?.(payload.id, group.id);
                      } else if (payload.kind === 'group' && payload.id !== group.id) {
                        onMoveGroupToGroup?.(payload.id, group.id);
                      }
                    }
                    setDragItem(null);
                    setDropTarget(null);
                    setDropFolderId(null);
                    setDropRootActive(false);
                  }}
                  className={`group flex items-stretch min-h-[29px] cursor-pointer transition-colors ${
                    isDroppingInFolder
                      ? 'bg-[#52647A] ring-1 ring-inset ring-[#89B4EB] text-white'
                      : isGroupFocused
                      ? 'bg-[#52647A] text-white'
                      : 'bg-[#444444] hover:bg-[#4B4B4B] text-[#E4E4E4]'
                  } ${!effectiveVisible ? 'opacity-65' : ''}`}
                >
                  {/* Left Eye Gutter */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateGroup?.(
                        group.id,
                        { visible: !group.visible },
                        group.visible ? 'Ocultar carpeta' : 'Mostrar carpeta'
                      );
                    }}
                    title={group.visible ? 'Ocultar carpeta' : 'Mostrar carpeta'}
                    className={`w-8 shrink-0 border-r border-[var(--studio-hairline)] flex items-center justify-center transition-colors ${
                      gutterColorClass || 'hover:bg-[var(--studio-raised)]'
                    }`}
                  >
                    {group.visible ? (
                      <Eye
                        className={`w-3.5 h-3.5 ${
                          ancestorHidden ? 'text-white/40' : 'text-[#DEDEDE]'
                        }`}
                      />
                    ) : (
                      <span className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {/* Nested Content Area */}
                  <div
                    style={{ paddingLeft: `${8 + depth * 14}px` }}
                    className="flex-1 min-w-0 pr-1.5 py-1 flex items-center gap-1.5"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateGroup?.(group.id, { collapsed: !group.collapsed });
                      }}
                      title={group.collapsed ? 'Expandir carpeta' : 'Contraer carpeta'}
                      className="w-3.5 h-4 flex items-center justify-center shrink-0 hover:bg-[var(--studio-raised)] rounded-[1px]"
                    >
                      <DisclosureTriangle expanded={!group.collapsed} />
                    </button>

                    <StudioFolderIcon open={!group.collapsed} />

                    {/* Folder Name (double-click to rename) */}
                    <div
                      className="flex-1 min-w-0 flex items-center gap-1"
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        setEditingId(group.id);
                        setEditingKind('group');
                        setEditingName(group.name);
                      }}
                    >
                      {editingId === group.id && editingKind === 'group' ? (
                        <input
                          type="text"
                          autoFocus
                          value={editingName}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => setEditingName(e.target.value)}
                          onBlur={commitInlineRename}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitInlineRename();
                            else if (e.key === 'Escape') setEditingId(null);
                          }}
                          className="w-full bg-[var(--studio-bg)] border border-[#7BA7DD] rounded-[6px] px-1 py-0 text-[12px] text-[var(--studio-text)] focus:outline-none"
                        />
                      ) : (
                        <>
                          <span
                            className="text-[12px] leading-tight font-normal truncate"
                            title="Doble clic para renombrar · Clic derecho para más opciones"
                          >
                            {group.name}
                          </span>
                          {group.layoutMode && group.layoutMode !== 'group' && (
                            <span className="px-1 py-0 rounded bg-[#2680eb]/30 text-[var(--studio-accent)] text-[9px] font-mono shrink-0">
                              {group.layoutMode === 'scroll'
                                ? group.scrollDirection === 'row'
                                  ? 'scroll · H'
                                  : 'scroll · V'
                                : group.layoutMode}
                            </span>
                          )}
                          {(groupContainerDepthMap.get(group.id) ?? 0) >= MOCHY_LIMITS.MAX_GROUP_DEPTH && (
                            <span
                              className="px-1 py-0 rounded bg-red-950/70 border border-red-500/60 text-red-700 dark:text-red-300 text-[9px] font-mono shrink-0"
                              title="Supera el límite de 4 niveles de contenedor en Mochy; Android lo descartará."
                            >
                              N{groupContainerDepthMap.get(group.id)}!
                            </span>
                          )}
                          {childCount > 0 && (
                            <span className="text-[10px] text-[#A2A2A2] opacity-0 group-hover:opacity-100 shrink-0">
                              ({childCount})
                            </span>
                          )}
                        </>
                      )}
                    </div>

                    {/* Hover quick actions + Lock icon */}
                    <div className="flex items-center gap-0.5 shrink-0">
                      {onCreateEmptyGroup && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onCreateEmptyGroup(group.id);
                          }}
                          title="Nueva subcarpeta dentro"
                          className="p-0.5 rounded-[6px] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)] opacity-0 group-hover:opacity-100"
                        >
                          <FolderPlus className="w-3 h-3" />
                        </button>
                      )}
                      {onUngroup && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUngroup(group.id);
                          }}
                          title="Desagrupar carpeta (mantiene sus capas)"
                          className="p-0.5 rounded-[6px] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)] opacity-0 group-hover:opacity-100"
                        >
                          <FolderMinus className="w-3 h-3" />
                        </button>
                      )}
                      {effectiveLocked && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateGroup?.(
                              group.id,
                              { locked: !group.locked },
                              group.locked ? 'Desbloquear carpeta' : 'Bloquear carpeta'
                            );
                          }}
                          title={group.locked ? 'Desbloquear carpeta' : 'Bloqueada por carpeta padre'}
                          className="p-0.5 text-[#D2D2D2] hover:text-[var(--studio-text)]"
                        >
                          <Lock className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            }

            const { layer, depth, parentGroup, ancestorHidden, ancestorLocked } = entry;
            const Icon = getLayerIcon(layer.type);
            const active =
              !focusedGroupId && (layer.id === selectedLayerId || selectedLayerIds.includes(layer.id));
            const isDraggingThis = dragItem?.kind === 'layer' && dragItem.id === layer.id;
            const isDropAbove = dropTarget?.id === layer.id && dropTarget.pos === 'above';
            const isDropBelow = dropTarget?.id === layer.id && dropTarget.pos === 'below';
            const effectiveVisible = layer.visible && !ancestorHidden;
            const effectiveLocked = layer.locked || ancestorLocked;
            const gutterColorClass = COLOR_GUTTER_MAP[layer.colorTag || 'none'];

            return (
              <div
                key={layer.id}
                draggable
                onDragStart={(e) => {
                  const item: DragItem = { kind: 'layer', id: layer.id };
                  setDragItem(item);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', `layer:${layer.id}`);
                }}
                onDragOver={(e) => {
                  if (!dragItem) return;
                  if (dragItem.kind === 'layer' && dragItem.id === layer.id) return;
                  e.preventDefault();
                  setDropFolderId(null);
                  setDropRootActive(false);
                  if (dragItem.kind === 'layer') {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const pos = e.clientY - rect.top < rect.height / 2 ? 'above' : 'below';
                    if (!dropTarget || dropTarget.id !== layer.id || dropTarget.pos !== pos) {
                      setDropTarget({ id: layer.id, pos });
                    }
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const payload = parseDragPayload(e);
                  if (payload) {
                    if (payload.kind === 'layer' && payload.id !== layer.id && dropTarget) {
                      onReorderLayer(payload.id, layer.id, dropTarget.pos);
                    } else if (payload.kind === 'group') {
                      onMoveGroupToGroup?.(payload.id, parentGroup?.id);
                    }
                  }
                  setDragItem(null);
                  setDropTarget(null);
                  setDropFolderId(null);
                  setDropRootActive(false);
                }}
                onDragEnd={() => {
                  setDragItem(null);
                  setDropTarget(null);
                  setDropFolderId(null);
                  setDropRootActive(false);
                }}
                onClick={(e) => {
                  setFocusedGroupId(null);
                  onSelectLayer(layer.id, e.shiftKey);
                }}
                onContextMenu={(e) => openContextMenu(e, 'layer', layer.id)}
                className={`group relative flex items-stretch min-h-[31px] cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#52647A] text-white'
                    : 'bg-[#444444] hover:bg-[#4B4B4B] text-[#E4E4E4]'
                } ${isDraggingThis ? 'opacity-40' : ''} ${!effectiveVisible ? 'opacity-60' : ''}`}
              >
                {isDropAbove && (
                  <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#84B6F4] pointer-events-none z-20" />
                )}
                {isDropBelow && (
                  <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#84B6F4] pointer-events-none z-20" />
                )}

                {/* Left Eye Gutter */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateLayer(
                      layer.id,
                      { visible: !layer.visible },
                      layer.visible ? 'Ocultar capa' : 'Mostrar capa'
                    );
                  }}
                  aria-label={layer.visible ? 'Ocultar capa' : 'Mostrar capa'}
                  className={`w-8 shrink-0 border-r border-[var(--studio-hairline)] flex items-center justify-center transition-colors ${
                    gutterColorClass || 'hover:bg-[var(--studio-raised)]'
                  }`}
                >
                  {layer.visible ? (
                    <Eye
                      className={`w-3.5 h-3.5 ${
                        ancestorHidden ? 'text-white/40' : 'text-[#DEDEDE]'
                      }`}
                    />
                  ) : (
                    <span className="w-3.5 h-3.5" />
                  )}
                </button>

                {/* Indented Layer Body */}
                <div
                  style={{ paddingLeft: `${8 + depth * 14}px` }}
                  className="flex-1 min-w-0 pr-1.5 py-1 flex items-center gap-2"
                >
                  {/* Thumbnail */}
                  <div className="w-[24px] h-[20px] rounded-[1px] bg-[var(--studio-card)] border border-[var(--studio-hairline)] shrink-0 overflow-hidden flex items-center justify-center">
                    {layer.type === 'raster' && layer.rasterDataUrl ? (
                      <img src={layer.rasterDataUrl} alt="" className="w-full h-full object-cover" />
                    ) : layer.type === 'raster' && /^\{[a-zA-Z0-9_]+\}$/.test((layer.assetFilename || '').trim()) ? (
                      <div
                        className="w-full h-full bg-[#1B2B3F] flex items-center justify-center"
                        title={`Carátula dinámica ${layer.assetFilename}`}
                      >
                        <Disc3 className="w-3 h-3 text-[var(--studio-accent)]" />
                      </div>
                    ) : (
                      <Icon className="w-3 h-3 text-[var(--studio-text-secondary)]" />
                    )}
                  </div>

                  {/* Layer Name (double-click to rename) */}
                  <div
                    className="flex-1 min-w-0"
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setEditingId(layer.id);
                      setEditingKind('layer');
                      setEditingName(layer.name);
                    }}
                  >
                    {editingId === layer.id && editingKind === 'layer' ? (
                      <input
                        type="text"
                        autoFocus
                        value={editingName}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setEditingName(e.target.value)}
                        onBlur={commitInlineRename}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitInlineRename();
                          else if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="w-full bg-[var(--studio-bg)] border border-[#7BA7DD] rounded-[6px] px-1 py-0 text-[12px] text-[var(--studio-text)] focus:outline-none"
                      />
                    ) : (
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="text-[12px] leading-tight font-normal truncate"
                          title="Doble clic para renombrar · Clic derecho para opciones"
                        >
                          {layer.name}
                        </span>
                        <span className="text-[10px] font-mono text-[var(--studio-text-muted)] opacity-0 group-hover:opacity-100 shrink-0">
                          {layer.type}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Parser Diagnostic Badge + Quick move out of folder + Lock */}
                  <div className="flex items-center gap-0.5 shrink-0">
                    {(layerDiagnostics[layer.id]?.length ?? 0) > 0 && (() => {
                      const diags = layerDiagnostics[layer.id];
                      const hasErr = diags.some((d) => d.severity === 'error');
                      return (
                        <span
                          title={diags.map((d) => d.message).join(' | ')}
                          className={`p-0.5 rounded-[6px] ${
                            hasErr ? 'text-rose-400' : 'text-amber-400'
                          }`}
                        >
                          {hasErr ? (
                            <AlertCircle className="w-3 h-3" />
                          ) : (
                            <AlertTriangle className="w-3 h-3" />
                          )}
                        </span>
                      );
                    })()}
                    {parentGroup && onMoveLayerToGroup && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onMoveLayerToGroup(layer.id, parentGroup.parentGroupId);
                        }}
                        title={
                          parentGroup.parentGroupId
                            ? 'Subir capa a la carpeta padre'
                            : 'Sacar capa a la raíz'
                        }
                        className="p-0.5 rounded-[6px] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)] opacity-0 group-hover:opacity-100"
                      >
                        <FolderOutput className="w-3 h-3" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateLayer(
                          layer.id,
                          { locked: !layer.locked },
                          layer.locked ? 'Desbloquear' : 'Bloquear'
                        );
                      }}
                      aria-label={effectiveLocked ? 'Desbloquear capa' : 'Bloquear capa'}
                      className={`p-0.5 rounded-[6px] hover:bg-[var(--studio-raised)] ${
                        effectiveLocked
                          ? 'text-[var(--studio-text)]'
                          : 'text-[var(--studio-text-muted)] opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {effectiveLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}

        {/* Root Drop Zone (visible while dragging to un-nest layers or folders cleanly) */}
        {dragItem && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              setDropFolderId(null);
              setDropTarget(null);
              setDropRootActive(true);
            }}
            onDragLeave={() => setDropRootActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              const payload = parseDragPayload(e);
              if (payload?.kind === 'layer') {
                onMoveLayerToGroup?.(payload.id, undefined);
              } else if (payload?.kind === 'group') {
                onMoveGroupToGroup?.(payload.id, undefined);
              }
              setDragItem(null);
              setDropTarget(null);
              setDropFolderId(null);
              setDropRootActive(false);
            }}
            className={`px-3 py-2 text-[11px] text-center transition-colors ${
              dropRootActive
                ? 'bg-[var(--studio-raised)] text-[var(--studio-text)]'
                : 'bg-[var(--studio-card)] text-[var(--studio-text-secondary)]'
            }`}
          >
            Soltar aquí para mover a la raíz
          </div>
        )}
      </div>

      {/* Bottom Studio Action Bar */}
      <div className="shrink-0 bg-[var(--studio-bg)] border-t border-[var(--studio-hairline)] px-1.5 h-8 flex items-center justify-between relative">
        {/* Left: Z-order + Copy/Paste + Merge */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            disabled={!selectedLayer}
            onClick={() => selectedLayer && onMoveLayer(selectedLayer.id, 'front')}
            title="Traer al frente (Ctrl+Shift+])"
            className="p-1 rounded-[6px] hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] disabled:opacity-30"
          >
            <ArrowUpToLine className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!selectedLayer}
            onClick={() => selectedLayer && onMoveLayer(selectedLayer.id, 'up')}
            title="Subir un nivel (Ctrl+])"
            className="p-1 rounded-[6px] hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] disabled:opacity-30"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!selectedLayer}
            onClick={() => selectedLayer && onMoveLayer(selectedLayer.id, 'down')}
            title="Bajar un nivel (Ctrl+[)"
            className="p-1 rounded-[6px] hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] disabled:opacity-30"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!selectedLayer}
            onClick={() => selectedLayer && onMoveLayer(selectedLayer.id, 'back')}
            title="Enviar al fondo (Ctrl+Shift+[)"
            className="p-1 rounded-[6px] hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] disabled:opacity-30"
          >
            <ArrowDownToLine className="w-3.5 h-3.5" />
          </button>

          <div className="w-px h-4 bg-[var(--studio-bg)] mx-0.5" />

          {onCopyLayerProps && (
            <button
              type="button"
              disabled={!selectedLayer}
              onClick={() => selectedLayer && onCopyLayerProps(selectedLayer.id)}
              title="Copiar propiedades (Ctrl+C)"
              className="p-1 rounded-[6px] hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] disabled:opacity-30"
            >
              <ClipboardCopy className="w-3.5 h-3.5" />
            </button>
          )}
          {onPasteLayerProps && (
            <button
              type="button"
              disabled={!selectedLayer || !canPasteProps}
              onClick={() => selectedLayer && onPasteLayerProps(selectedLayer.id)}
              title={
                copiedFromName
                  ? `Pegar propiedades desde "${copiedFromName}" (Ctrl+V)`
                  : 'Pegar propiedades'
              }
              className="p-1 rounded-[6px] hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] disabled:opacity-30"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            disabled={!selectedLayer || selectedLayer.type !== 'raster'}
            onClick={() => selectedLayer && onMergeDown(selectedLayer.id)}
            title="Combinar hacia abajo (Ctrl+E)"
            className="p-1 rounded-[6px] hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] disabled:opacity-30"
          >
            <Merge className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right: Folder / New Layer / Trash Icons */}
        <div className="flex items-center gap-0.5" ref={addMenuRef}>
          {onGroupSelectedLayers && (
            <button
              type="button"
              disabled={!hasSelection}
              onClick={onGroupSelectedLayers}
              title="Agrupar selección en carpeta (Ctrl+G)"
              className="p-1 rounded-[6px] hover:bg-[var(--studio-raised)] text-[var(--studio-text)] disabled:opacity-30"
            >
              <FolderInput className="w-3.5 h-3.5" />
            </button>
          )}
          {onUngroup && (
            <button
              type="button"
              disabled={!targetUngroupId}
              onClick={() => targetUngroupId && onUngroup(targetUngroupId)}
              title="Desagrupar carpeta (Ctrl+Shift+G)"
              className="p-1 rounded-[6px] hover:bg-[var(--studio-raised)] text-[var(--studio-text)] disabled:opacity-30"
            >
              <FolderMinus className="w-3.5 h-3.5" />
            </button>
          )}
          {onCreateEmptyGroup && (
            <button
              type="button"
              onClick={() =>
                onCreateEmptyGroup(isFolderMode && focusedGroup ? focusedGroup.id : undefined)
              }
              title={
                isFolderMode && focusedGroup
                  ? `Crear subcarpeta dentro de "${focusedGroup.name}"`
                  : 'Crear un nuevo grupo (carpeta)'
              }
              className="p-1 rounded-[6px] hover:bg-[var(--studio-raised)] text-[var(--studio-text)]"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAddMenu((v) => !v)}
            title="Crear una capa nueva"
            className={`p-1 rounded-[6px] hover:bg-[var(--studio-raised)] ${
              showAddMenu ? 'bg-[var(--studio-raised)] text-[var(--studio-text)]' : 'text-[var(--studio-text)]'
            }`}
          >
            <FilePlus2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!selectedLayer && !focusedGroup}
            onClick={() => {
              if (isFolderMode && focusedGroup && onDeleteGroup) {
                onDeleteGroup(focusedGroup.id);
                setFocusedGroupId(null);
              } else if (selectedLayer) {
                onDeleteLayer(selectedLayer.id);
              }
            }}
            title={
              isFolderMode && focusedGroup
                ? 'Eliminar carpeta y su contenido (Supr)'
                : 'Eliminar capa seleccionada (Supr)'
            }
            className="p-1 rounded-[6px] hover:bg-[var(--studio-raised)] text-[var(--studio-text)] hover:text-[#dc2626] dark:text-[#e5484d] disabled:opacity-30"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          {/* Upward Add-Layer Popup (never clipped by bottom footer) */}
          {showAddMenu && (
            <div className="absolute right-1 bottom-9 w-[296px] max-h-[min(74vh,520px)] overflow-y-auto bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[8px] shadow-2xl py-1 z-50">
              {onAddQuickButton && (() => {
                const btnBlocked = getBlockTypeDisabledReasonForView('button', viewKind);
                const quickBtns = [
                  { kind: 'playPause', label: 'Play / Pausa', icon: Play },
                  { kind: 'previous', label: 'Anterior', icon: SkipBack },
                  { kind: 'next', label: 'Siguiente', icon: SkipForward },
                  { kind: 'like', label: 'Me Gusta', icon: Heart },
                  { kind: 'shuffle', label: 'Aleatorio', icon: Shuffle },
                  { kind: 'repeat', label: 'Repetir', icon: Repeat },
                  { kind: 'lyrics', label: 'Abrir Letras', icon: MessageSquareQuote },
                  { kind: 'queue', label: 'Abrir Cola', icon: ListMusic },
                  { kind: 'history', label: 'Ant. escuchada', icon: History },
                  { kind: 'back', label: 'Atrás', icon: ChevronLeft },
                  { kind: 'songDetails', label: 'Info Canción', icon: Info },
                  { kind: 'otherMenu', label: 'Más Opciones', icon: MoreVertical },
                  { kind: 'artist', label: 'Ir a Artista', icon: User },
                ] as const;
                return (
                  <div className="border-b border-[var(--studio-hairline)] pb-1.5 mb-1">
                    <div className="px-2.5 py-1 text-[9px] font-medium text-[var(--studio-text-muted)] bg-[var(--studio-bg)] border-b border-[var(--studio-hairline)]">
                      Botones rápidos Mochy (action)
                    </div>
                    <div className="grid grid-cols-3 gap-1 p-1.5">
                      {quickBtns.map((qb) => {
                        const QIcon = qb.icon;
                        return (
                          <button
                            key={qb.kind}
                            type="button"
                            disabled={Boolean(btnBlocked)}
                            title={btnBlocked || `Insertar botón ${qb.label} (${qb.kind})`}
                            onClick={() => {
                              if (btnBlocked) return;
                              onAddQuickButton(qb.kind);
                              setShowAddMenu(false);
                            }}
                            className="px-1.5 py-1 rounded-[6px] bg-[var(--studio-deep)] border border-[var(--studio-hairline)] hover:bg-[var(--studio-raised)] hover:border-[#6C84A1] flex items-center gap-1.5 text-[10.5px] text-[var(--studio-text)] disabled:opacity-40 disabled:cursor-not-allowed min-w-0"
                          >
                            <QIcon className="w-3 h-3 shrink-0 text-[#9BC4F5]" />
                            <span className="truncate">{qb.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {ADD_MENU_CATEGORY_ORDER.map((category) => {
                const items = ADD_MENU_ITEMS.filter((it) => it.category === category);
                if (items.length === 0) return null;
                return (
                  <div key={category} className="pb-1 last:pb-0">
                    <div className="px-2.5 py-1 text-[9px] font-medium text-[var(--studio-text-muted)] bg-[var(--studio-bg)] border-y border-[var(--studio-hairline)]">
                      {category}
                    </div>
                    {items.map((item) => {
                      const disabledReason = getBlockTypeDisabledReasonForView(item.type, viewKind);
                      const ItemIcon = getLayerIcon(item.type);
                      return (
                        <button
                          key={item.type}
                          type="button"
                          disabled={Boolean(disabledReason)}
                          title={disabledReason || item.label}
                          onClick={() => {
                            if (disabledReason) return;
                            onAddLayer(item.type);
                            setShowAddMenu(false);
                          }}
                          className={`w-full px-2.5 py-1 text-left text-[11px] flex items-center justify-between gap-2 ${
                            disabledReason
                              ? 'text-[var(--studio-text-muted)] opacity-45 cursor-not-allowed'
                              : 'hover:bg-[var(--studio-raised)] text-[var(--studio-text)]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span className="w-5 h-5 rounded-[6px] bg-[var(--studio-deep)] border border-[var(--studio-hairline-strong)] flex items-center justify-center shrink-0 text-[var(--studio-text-secondary)]">
                              <ItemIcon className="w-3 h-3" />
                            </span>
                            <span className="truncate">{item.label}</span>
                          </span>
                          {disabledReason && (
                            <span className="text-[9px] text-amber-700 dark:text-amber-300/80 shrink-0">No en vista</span>
                          )}
                        </button>
                      );
                    })}
                    {category === 'Carátulas' &&
                      onAddNextQueueCover &&
                      (() => {
                        const rasterDisabled = getBlockTypeDisabledReasonForView('raster', viewKind);
                        const prevLimitReached = prevQueueCoverCount >= MAX_PREV_QUEUE_COVERS;
                        const nextLimitReached = nextQueueCoverCount >= MAX_NEXT_QUEUE_COVERS;
                        const nextLabel =
                          nextQueueCoverCount === 1 && hasNext1Cover
                            ? '2.ª Carátula Siguiente ({next2})'
                            : 'Carátula Siguiente ({next})';

                        const rows: {
                          direction: 'prev' | 'next';
                          label: string;
                          count: number;
                          max: number;
                          limitReached: boolean;
                          tooltip: string;
                        }[] = [
                          {
                            direction: 'prev',
                            label: 'Carátula Anterior ({prev})',
                            count: prevQueueCoverCount,
                            max: MAX_PREV_QUEUE_COVERS,
                            limitReached: prevLimitReached,
                            tooltip: prevLimitReached
                              ? 'Límite Mochy alcanzado: máximo 1 carátula anterior ({prevCover}).'
                              : 'Añade la carátula de la canción anterior ({prevCover}). Máx. 1 según documentación Mochy.',
                          },
                          {
                            direction: 'next',
                            label: nextLabel,
                            count: nextQueueCoverCount,
                            max: MAX_NEXT_QUEUE_COVERS,
                            limitReached: nextLimitReached,
                            tooltip: nextLimitReached
                              ? 'Límite Mochy alcanzado: máximo 2 carátulas siguientes ({nextCover} y {next2Cover}).'
                              : 'Añade 1 carátula siguiente por clic ({nextCover}, luego {next2Cover}). Máx. 2 según documentación Mochy.',
                          },
                        ];

                        return rows.map((row) => {
                          const isDisabled = Boolean(rasterDisabled) || row.limitReached;
                          return (
                            <button
                              key={row.direction}
                              type="button"
                              disabled={isDisabled}
                              title={rasterDisabled || row.tooltip}
                              onClick={() => {
                                if (isDisabled) return;
                                onAddNextQueueCover(row.direction);
                                setShowAddMenu(false);
                              }}
                              className={`w-full px-2.5 py-1 text-left text-[11px] flex items-center justify-between gap-2 ${
                                isDisabled
                                  ? 'text-[var(--studio-text-muted)] opacity-45 cursor-not-allowed'
                                  : 'hover:bg-[var(--studio-raised)] text-[var(--studio-text)]'
                              }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span className="w-5 h-5 rounded-[6px] bg-[var(--studio-deep)] border border-[var(--studio-hairline-strong)] flex items-center justify-center shrink-0 text-[var(--studio-text-secondary)]">
                                  <Disc3 className="w-3 h-3" />
                                </span>
                                <span className="truncate">{row.label}</span>
                              </span>
                              {rasterDisabled ? (
                                <span className="text-[9px] text-amber-700 dark:text-amber-300/80 shrink-0">
                                  No en vista
                                </span>
                              ) : (
                                <span
                                  className={`text-[9px] font-mono shrink-0 ${
                                    row.limitReached ? 'text-amber-700 dark:text-amber-300/80' : 'text-[var(--studio-text-muted)]'
                                  }`}
                                >
                                  {Math.min(row.count, row.max)}/{row.max}
                                  {row.limitReached ? ' máx.' : ''}
                                </span>
                              )}
                            </button>
                          );
                        });
                      })()}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Layer Right-Click Context Menu */}
      {contextMenu && (contextGroup || contextLayer) && (
        <div
          ref={contextMenuRef}
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="fixed w-52 bg-[var(--studio-raised)] border border-[var(--studio-hairline)] rounded-[8px] shadow-2xl py-1 z-[100] text-[11px] text-[var(--studio-text)]"
        >
          {contextGroup && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditingId(contextGroup.id);
                  setEditingKind('group');
                  setEditingName(contextGroup.name);
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-[var(--studio-raised)] flex items-center justify-between"
              >
                <span>Renombrar carpeta</span>
              </button>
              {onCreateEmptyGroup && (
                <button
                  type="button"
                  onClick={() => {
                    onCreateEmptyGroup(contextGroup.id);
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[var(--studio-raised)] flex items-center gap-2"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>Nueva subcarpeta</span>
                </button>
              )}
              {contextGroup.parentGroupId && onMoveGroupToGroup && (
                <button
                  type="button"
                  onClick={() => {
                    onMoveGroupToGroup(contextGroup.id, undefined);
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[var(--studio-raised)] flex items-center gap-2"
                >
                  <FolderOutput className="w-3.5 h-3.5" />
                  <span>Mover a la raíz</span>
                </button>
              )}
              {onUngroup && (
                <button
                  type="button"
                  onClick={() => {
                    onUngroup(contextGroup.id);
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[var(--studio-raised)] flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-2">
                    <FolderMinus className="w-3.5 h-3.5" />
                    <span>Desagrupar carpeta</span>
                  </span>
                  <span className="text-[10px] font-mono text-[var(--studio-text-muted)]">Ctrl+Shift+G</span>
                </button>
              )}
              <div className="my-1 border-t border-[var(--studio-hairline)]" />
              <div className="px-3 py-1">
                <div className="text-[10px] text-[var(--studio-text-secondary)] mb-1">Modo contenedor Mochy</div>
                <select
                  value={contextGroup.layoutMode || 'group'}
                  onChange={(e) => {
                    onUpdateGroup?.(
                      contextGroup.id,
                      { layoutMode: e.target.value as ContainerLayoutMode },
                      'Modo contenedor carpeta'
                    );
                    setContextMenu(null);
                  }}
                  className="w-full bg-[var(--studio-bg)] border border-[#444] rounded px-1.5 py-0.5 text-[11px] text-[var(--studio-text)]"
                >
                  <option value="group">Carpeta visual (libre)</option>
                  <option value="scroll">Scroll (desplazable)</option>
                  <option value="row">Fila Compose (row)</option>
                  <option value="column">Columna Compose (column)</option>
                  <option value="stack">Pila Compose (stack)</option>
                </select>
              </div>
              <div className="my-1 border-t border-[var(--studio-hairline)]" />
              <div className="px-3 py-1.5">
                <div className="text-[10px] text-[var(--studio-text-secondary)] mb-1.5">Etiqueta de color</div>
                <div className="flex items-center gap-1.5">
                  {COLOR_TAGS.map((tag) => {
                    const selected = (contextGroup.colorTag || 'none') === tag.id;
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        title={tag.label}
                        onClick={() => {
                          onUpdateGroup?.(
                            contextGroup.id,
                            { colorTag: tag.id },
                            'Etiqueta de color'
                          );
                          setContextMenu(null);
                        }}
                        className={`w-4 h-4 rounded-[6px] ${tag.swatchClass} ${
                          selected ? 'ring-2 ring-white' : 'hover:scale-110'
                        } transition-transform`}
                      />
                    );
                  })}
                </div>
              </div>
              <div className="my-1 border-t border-[var(--studio-hairline)]" />
              {onDeleteGroup && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteGroup(contextGroup.id);
                    if (focusedGroupId === contextGroup.id) setFocusedGroupId(null);
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#9E3F3C] text-[#F5B7B1] hover:text-[var(--studio-text)] flex items-center gap-2"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Eliminar carpeta y contenido</span>
                </button>
              )}
            </>
          )}

          {contextLayer && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditingId(contextLayer.id);
                  setEditingKind('layer');
                  setEditingName(contextLayer.name);
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-[var(--studio-raised)]"
              >
                Renombrar capa
              </button>
              <button
                type="button"
                onClick={() => {
                  onDuplicateLayer(contextLayer.id);
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-[var(--studio-raised)] flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-2">
                  <Copy className="w-3.5 h-3.5" />
                  <span>Duplicar capa</span>
                </span>
                <span className="text-[10px] font-mono text-[var(--studio-text-muted)]">Ctrl+J</span>
              </button>
              {contextLayer.type === 'controls' && onSplitControls && (
                <button
                  type="button"
                  onClick={() => {
                    onSplitControls(contextLayer.id, false);
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[var(--studio-raised)] text-[#9BC9FF] flex items-center gap-2"
                >
                  <Split className="w-3.5 h-3.5" />
                  <span>Separar en botones individuales</span>
                </button>
              )}
              {onGroupSelectedLayers && (
                <button
                  type="button"
                  onClick={() => {
                    if (!selectedLayerIds.includes(contextLayer.id)) {
                      onSelectLayer(contextLayer.id, false);
                    }
                    onGroupSelectedLayers();
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[var(--studio-raised)] flex items-center gap-2"
                >
                  <FolderInput className="w-3.5 h-3.5" />
                  <span>Agrupar en carpeta</span>
                </button>
              )}
              {onStaggerSelectedLayers && selectedLayerIds.length >= 2 && (
                <button
                  type="button"
                  onClick={() => {
                    onStaggerSelectedLayers(selectedLayerIds);
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[var(--studio-raised)] text-[#9BC9FF] flex items-center gap-2"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Escalonar entradas (0, 80, 160ms…)</span>
                </button>
              )}
              {contextLayer.parentGroupId && onMoveLayerToGroup && (
                <button
                  type="button"
                  onClick={() => {
                    onMoveLayerToGroup(contextLayer.id, undefined);
                    setContextMenu(null);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[var(--studio-raised)] flex items-center gap-2"
                >
                  <FolderOutput className="w-3.5 h-3.5" />
                  <span>Sacar a la raíz</span>
                </button>
              )}
              <div className="my-1 border-t border-[var(--studio-hairline)]" />
              <div className="px-3 py-1.5">
                <div className="text-[10px] text-[var(--studio-text-secondary)] mb-1.5">Etiqueta de color</div>
                <div className="flex items-center gap-1.5">
                  {COLOR_TAGS.map((tag) => {
                    const selected = (contextLayer.colorTag || 'none') === tag.id;
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        title={tag.label}
                        onClick={() => {
                          onUpdateLayer(
                            contextLayer.id,
                            { colorTag: tag.id },
                            'Etiqueta de color'
                          );
                          setContextMenu(null);
                        }}
                        className={`w-4 h-4 rounded-[6px] ${tag.swatchClass} ${
                          selected ? 'ring-2 ring-white' : 'hover:scale-110'
                        } transition-transform`}
                      />
                    );
                  })}
                </div>
              </div>
              <div className="my-1 border-t border-[var(--studio-hairline)]" />
              <button
                type="button"
                onClick={() => {
                  onDeleteLayer(contextLayer.id);
                  setContextMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-[#9E3F3C] text-[#F5B7B1] hover:text-[var(--studio-text)] flex items-center gap-2"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar capa</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};
