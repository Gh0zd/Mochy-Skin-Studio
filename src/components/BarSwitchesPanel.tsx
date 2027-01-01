import React from 'react';
import { MochyProject } from '../types/mochy';
import { mochyHexToCss } from '../utils/colorUtils';
import {
  ChevronDown,
  Home,
  Library,
  ListMusic,
  MessageSquareQuote,
  Pause,
  Search,
  SkipBack,
  SkipForward,
} from 'lucide-react';

interface SwitchRowProps {
  title: string;
  subtitle: string;
  checked: boolean;
  onToggle: () => void;
}

const SwitchRow: React.FC<SwitchRowProps> = ({ title, subtitle, checked, onToggle }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={onToggle}
    className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-[8px] border text-left transition-colors ${
      checked
        ? 'bg-[#2A332D] border-[#3F7A52] hover:border-[#4F9A67]'
        : 'bg-[var(--studio-card)] border-[var(--studio-hairline)] hover:border-[var(--studio-hairline)]'
    }`}
  >
    <div className="min-w-0">
      <div className="text-xs font-medium text-[var(--studio-text)]">{title}</div>
      <div className="text-[11px] text-[var(--studio-text-muted)] truncate">{subtitle}</div>
    </div>
    <div className="flex items-center gap-2 shrink-0">
      <span
        className={`text-[10px] font-medium ${
          checked ? 'text-[#16a34a] dark:text-[#4cc38a]' : 'text-[var(--studio-text-muted)]'
        }`}
      >
        {checked ? 'Activa' : 'Oculta'}
      </span>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-[#3A8F58]' : 'bg-[var(--studio-deep)] border border-[var(--studio-hairline)]'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
            checked ? 'translate-x-4.5' : 'translate-x-1'
          }`}
        />
      </span>
    </div>
  </button>
);

interface BarSwitchesPanelProps {
  project: MochyProject;
  playerBottomBarEnabled: boolean;
  onToggleNavBar: () => void;
  onTogglePlayerBottomBar: () => void;
  onTogglePlayerHandle: () => void;
  onToggleMenuButton?: () => void;
  compact?: boolean;
  showVisualPreview?: boolean;
  previewLayout?: 'side' | 'bottom';
}

export const BarSwitchesPanel: React.FC<BarSwitchesPanelProps> = ({
  project,
  playerBottomBarEnabled,
  onToggleNavBar,
  onTogglePlayerBottomBar,
  onTogglePlayerHandle,
  onToggleMenuButton,
  compact = false,
  showVisualPreview = true,
  previewLayout = 'side',
}) => {
  const accentCss = mochyHexToCss(project.look.accentColor, '#38BDF8');

  const previewCard = (
    <div className="flex flex-col items-center justify-center shrink-0">
      <div className="text-[10px] font-medium text-[var(--studio-text-muted)] mb-2">
        Vista previa de barras (haz clic para quitar/poner)
      </div>
      <div
        className="w-[186px] h-[332px] rounded-[24px] border border-[var(--studio-hairline)] bg-gradient-to-b from-[#161E2E] via-[#101420] to-[#080A10] p-2.5 flex flex-col justify-between relative shadow-2xl overflow-hidden select-none"
      >
        {/* Top section: Handle + Chevron */}
        <div className="relative h-8 flex flex-col items-center justify-start">
          <button
            type="button"
            onClick={onTogglePlayerHandle}
            title="Tirador superior (clic para activar/ocultar)"
            className={`group flex flex-col items-center gap-0.5 px-2 py-0.5 rounded transition-colors ${
              project.playerHandle
                ? 'opacity-100'
                : 'opacity-45 hover:opacity-80'
            }`}
          >
            <span
              className={`w-9 h-1 rounded-full transition-colors ${
                project.playerHandle
                  ? 'bg-white '
                  : 'border border-dashed border-rose-400/70 bg-transparent'
              }`}
            />
            <span
              className={`text-[8px] font-medium leading-none ${
                project.playerHandle ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300 line-through'
              }`}
            >
              Tirador arriba
            </span>
          </button>

          {onToggleMenuButton && (
            <button
              type="button"
              onClick={onToggleMenuButton}
              title="Botón menú desplegable arriba"
              className={`absolute top-1 ${
                project.menuSide === 'start' ? 'left-1' : 'right-1'
              } w-6 h-6 rounded-full flex items-center justify-center border transition-colors ${
                project.menuSide !== 'hidden'
                  ? 'bg-[var(--studio-raised)] border-emerald-400/60 text-[var(--studio-text)]'
                  : 'bg-rose-500/10 border-dashed border-rose-400/60 text-rose-700 dark:text-rose-300/70 opacity-60'
              }`}
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Center: Mini Player context (Cover + Title + Controls) */}
        <div className="flex-1 flex flex-col items-center justify-center gap-2 px-1 my-1">
          <div
            className="w-20 h-20 rounded-xl border border-[var(--studio-hairline)] shadow-lg flex items-center justify-center relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${accentCss}66, #1E293B)`,
            }}
          >
            <div className="w-7 h-7 rounded-full border border-white/40 flex items-center justify-center">
              <div className="w-2 h-2 rounded-full bg-[var(--studio-raised)]0" />
            </div>
          </div>
          <div className="w-full text-center">
            <div className="text-[10px] font-semibold text-white truncate">Reproductor</div>
            <div className="w-4/5 h-1 rounded-full bg-[var(--studio-raised)] mx-auto mt-1.5 overflow-hidden">
              <div className="h-full w-3/5 rounded-full" style={{ backgroundColor: accentCss }} />
            </div>
          </div>
          <div className="flex items-center gap-2.5 text-white/85">
            <SkipBack className="w-3 h-3 opacity-70" />
            <div
              className="w-6 h-6 rounded-full flex items-center justify-center text-slate-950"
              style={{ backgroundColor: accentCss }}
            >
              <Pause className="w-3 h-3 fill-current" />
            </div>
            <SkipForward className="w-3 h-3 opacity-70" />
          </div>
        </div>

        {/* Bottom area: Player Bottom Bar (Letras/Cola) + App Nav Bar */}
        <div className="space-y-1.5">
          {/* Player Bottom Bar */}
          <button
            type="button"
            onClick={onTogglePlayerBottomBar}
            title="Barra del Reproductor (Letras / Cola)"
            className={`w-full px-2 py-1.5 rounded-lg border flex items-center justify-between text-[9px] font-medium transition-colors ${
              playerBottomBarEnabled
                ? 'bg-[var(--studio-raised)] border-emerald-400/55 text-[var(--studio-text)]'
                : 'bg-rose-500/8 border-dashed border-rose-400/50 text-rose-700 dark:text-rose-300/75 opacity-60'
            }`}
          >
            <span className="flex items-center gap-1">
              <MessageSquareQuote className="w-2.5 h-2.5" />
              Letras
            </span>
            <span className="text-[8px] px-1 rounded bg-black/30">
              {playerBottomBarEnabled ? 'Visible' : 'Quitada'}
            </span>
            <span className="flex items-center gap-1">
              Cola
              <ListMusic className="w-2.5 h-2.5" />
            </span>
          </button>

          {/* App Navigation Bar */}
          <button
            type="button"
            onClick={onToggleNavBar}
            title="Barra de Navegación de la App"
            className={`w-full px-2 py-1.5 border flex items-center justify-around transition-colors ${
              project.bar.enabled
                ? 'border-emerald-400/60 text-white'
                : 'border-dashed border-rose-400/55 text-rose-700 dark:text-rose-300/70 opacity-55'
            }`}
            style={{
              borderRadius: `${Math.min(16, Math.round(project.bar.corner * 0.45))}px`,
              backgroundColor: project.bar.enabled
                ? mochyHexToCss(project.bar.fill, 'rgba(18,20,30,0.85)')
                : 'rgba(244,63,94,0.08)',
            }}
          >
            <Home className="w-3 h-3" style={{ color: project.bar.enabled ? accentCss : undefined }} />
            <Search className="w-3 h-3 opacity-70" />
            <Library className="w-3 h-3 opacity-70" />
            <span className="text-[8px] font-semibold">
              {project.bar.enabled ? 'Nav ON' : 'Nav OFF'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );

  if (!showVisualPreview || compact) {
    return (
      <div className="space-y-2">
        <SwitchRow
          title="Barra de Navegación (Inicio / Buscar / Biblioteca)"
          subtitle={
            project.bar.enabled
              ? 'Barra inferior principal de la app visible al exportar'
              : 'Sin barra inferior de navegación personalizada'
          }
          checked={project.bar.enabled}
          onToggle={onToggleNavBar}
        />

        <SwitchRow
          title="Barra del Reproductor (Botones Letras / Cola)"
          subtitle={
            playerBottomBarEnabled
              ? 'Visible dentro del reproductor al exportar'
              : 'Oculta y excluida del reproductor al exportar'
          }
          checked={playerBottomBarEnabled}
          onToggle={onTogglePlayerBottomBar}
        />

        <SwitchRow
          title="Tirador blanco superior"
          subtitle={
            project.playerHandle
              ? 'Línea superior para deslizar hacia abajo visible'
              : 'Oculta el tirador blanco arriba del reproductor'
          }
          checked={project.playerHandle}
          onToggle={onTogglePlayerHandle}
        />

        {!compact && onToggleMenuButton && (
          <SwitchRow
            title="Botón menú arriba (Chevron)"
            subtitle={
              project.menuSide !== 'hidden'
                ? `Visible en esquina (${project.menuSide === 'start' ? 'izquierda' : 'derecha'})`
                : 'Oculto arriba del reproductor'
            }
            checked={project.menuSide !== 'hidden'}
            onToggle={onToggleMenuButton}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={
        previewLayout === 'bottom'
          ? 'space-y-4'
          : 'grid grid-cols-1 md:grid-cols-12 gap-4 items-center'
      }
    >
      <div className={previewLayout === 'bottom' ? 'space-y-2' : 'md:col-span-7 space-y-2'}>
        <SwitchRow
          title="Barra de Navegación (Inicio / Buscar / Biblioteca)"
          subtitle={
            project.bar.enabled
              ? 'Barra inferior principal de la app incluida en el módulo'
              : 'Sin barra de navegación personalizada al exportar'
          }
          checked={project.bar.enabled}
          onToggle={onToggleNavBar}
        />

        <SwitchRow
          title="Barra del Reproductor (Botones Letras / Cola)"
          subtitle={
            playerBottomBarEnabled
              ? 'Visible debajo de los controles al exportar'
              : 'Oculta y excluida al exportar'
          }
          checked={playerBottomBarEnabled}
          onToggle={onTogglePlayerBottomBar}
        />

        <SwitchRow
          title="Tirador blanco superior"
          subtitle={
            project.playerHandle
              ? 'Línea blanca superior visible (handle: true)'
              : 'Sin línea blanca arriba (handle: false)'
          }
          checked={project.playerHandle}
          onToggle={onTogglePlayerHandle}
        />

        {onToggleMenuButton && (
          <SwitchRow
            title="Botón menú arriba (Chevron)"
            subtitle={
              project.menuSide !== 'hidden'
                ? `Visible en esquina (${project.menuSide === 'start' ? 'izquierda' : 'derecha'})`
                : 'Oculto arriba del reproductor'
            }
            checked={project.menuSide !== 'hidden'}
            onToggle={onToggleMenuButton}
          />
        )}
      </div>

      <div className={previewLayout === 'bottom' ? 'flex justify-center pt-1' : 'md:col-span-5 flex justify-center'}>
        {previewCard}
      </div>
    </div>
  );
};
