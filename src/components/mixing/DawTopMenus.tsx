import { useEffect, useRef, useState } from 'react';
import {
  Circle,
  Download,
  HelpCircle,
  Keyboard,
  Link2,
  Magnet,
  Maximize2,
  Minimize2,
  PanelLeft,
  PanelRight,
  Pause,
  Play,
  Redo2,
  Save,
  Scissors,
  Sliders,
  Square,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { formatTime } from '../../utils/formatTime';

interface DawTopMenusProps {
  projectName: string;
  onChangeProjectName: (name: string) => void;
  hasSelectedClip: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSplitAtPlayhead: () => void;
  onDuplicateSelectedClip: () => void;
  onDeleteSelectedClip: () => void;
  snapEnabled: boolean;
  onToggleSnap: () => void;
  carryPoints: boolean;
  onToggleCarryPoints: () => void;
  isPlaying: boolean;
  isRecording: boolean;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onToggleRecord: () => void;
  playheadSec: number;
  projectDurationSec: number;
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onShowAll: () => void;
  showMixer: boolean;
  onToggleMixer: () => void;
  showMediaPanel: boolean;
  onToggleMediaPanel: () => void;
  showInspectorPanel: boolean;
  onToggleInspectorPanel: () => void;
  onSaveProject: () => void;
  lastSavedLabel: string | null;
  onImportAudioClick: () => void;
  onNewProject: () => void;
  onExportWav: () => void;
  isExporting: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onCloseMixer: () => void;
}

type OpenMenu = 'file' | 'edit' | 'view' | 'help' | null;

export function DawTopMenus({
  projectName,
  onChangeProjectName,
  hasSelectedClip,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSplitAtPlayhead,
  onDuplicateSelectedClip,
  onDeleteSelectedClip,
  snapEnabled,
  onToggleSnap,
  carryPoints,
  onToggleCarryPoints,
  isPlaying,
  isRecording,
  onPlay,
  onPause,
  onStop,
  onToggleRecord,
  playheadSec,
  projectDurationSec,
  zoom,
  onZoomIn,
  onZoomOut,
  onShowAll,
  showMixer,
  onToggleMixer,
  showMediaPanel,
  onToggleMediaPanel,
  showInspectorPanel,
  onToggleInspectorPanel,
  onSaveProject,
  lastSavedLabel,
  onImportAudioClick,
  onNewProject,
  onExportWav,
  isExporting,
  isFullscreen,
  onToggleFullscreen,
  onCloseMixer,
}: DawTopMenusProps) {
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const menuButtonCls = (active: boolean) =>
    `rounded px-2 py-1 text-xs font-medium transition ${
      active
        ? 'bg-white/15 text-white'
        : 'text-[#A8B3C5] hover:bg-white/10 hover:text-white'
    }`;

  return (
    <>
      <div className="rounded-t-2xl border border-white/10 bg-[#0B0E14]/95 shadow-xl">
        {/* Top Row: Branding, Project Name, File/Edit/View/Help, Save, Shortcuts, Export, Fullscreen, Close */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3 py-2">
          <div ref={menuRef} className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Branding */}
            <div className="flex items-center gap-2 pr-2 border-r border-white/10">
              <span
                className="flex h-6 w-6 items-center justify-center rounded-md nova-accent-tint border"
                style={{ boxShadow: '0 0 12px -3px var(--nova-accent-glow)' }}
              >
                <Sliders className="h-3.5 w-3.5 nova-accent-icon" />
              </span>
              <span className="text-xs font-extrabold tracking-tight text-white">
                Nova Studio Mixer
              </span>
            </div>

            {/* Editable Project Name */}
            <input
              type="text"
              value={projectName}
              onChange={(e) => onChangeProjectName(e.target.value)}
              aria-label="Project name"
              className="w-32 sm:w-40 rounded-md border border-white/10 bg-[#131822] px-2.5 py-1 text-xs font-semibold text-[#CDE8DF] focus:border-[var(--nova-accent)] focus:outline-none"
            />

            {/* Menus: File, Edit, View, Help */}
            <div className="relative flex items-center gap-0.5">
              {/* File */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu((m) => (m === 'file' ? null : 'file'))}
                  className={menuButtonCls(openMenu === 'file')}
                >
                  File
                </button>
                {openMenu === 'file' && (
                  <div className="absolute left-0 top-full z-50 mt-1 w-48 rounded-xl border border-white/15 bg-[#121620] p-1.5 shadow-2xl text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        onNewProject();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[#CDE8DF] hover:bg-white/10"
                    >
                      <span>New Project</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onImportAudioClick();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[#CDE8DF] hover:bg-white/10"
                    >
                      <span>Import Audio File...</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSaveProject();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[#CDE8DF] hover:bg-white/10"
                    >
                      <span>Save Project</span>
                      <span className="font-mono text-[10px] text-[#8EB2BE]">Ctrl+S</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onExportWav();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left nova-accent-text font-semibold hover:bg-white/10"
                    >
                      <span>Export Mixdown (WAV)</span>
                    </button>
                    <div className="my-1 border-t border-white/10" />
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        onCloseMixer();
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-rose-400 hover:bg-rose-500/10"
                    >
                      <span>Close Studio Mixer</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Edit */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu((m) => (m === 'edit' ? null : 'edit'))}
                  className={menuButtonCls(openMenu === 'edit')}
                >
                  Edit
                </button>
                {openMenu === 'edit' && (
                  <div className="absolute left-0 top-full z-50 mt-1 w-52 rounded-xl border border-white/15 bg-[#121620] p-1.5 shadow-2xl text-xs">
                    <button
                      type="button"
                      disabled={!canUndo}
                      onClick={() => {
                        onUndo();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[#CDE8DF] hover:bg-white/10 disabled:opacity-40"
                    >
                      <span>Undo</span>
                      <span className="font-mono text-[10px] text-[#8EB2BE]">Ctrl+Z</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canRedo}
                      onClick={() => {
                        onRedo();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[#CDE8DF] hover:bg-white/10 disabled:opacity-40"
                    >
                      <span>Redo</span>
                      <span className="font-mono text-[10px] text-[#8EB2BE]">Ctrl+Y</span>
                    </button>
                    <div className="my-1 border-t border-white/10" />
                    <button
                      type="button"
                      onClick={() => {
                        onSplitAtPlayhead();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[#CDE8DF] hover:bg-white/10"
                    >
                      <span>Split at Playhead</span>
                      <span className="font-mono text-[10px] text-[#8EB2BE]">S</span>
                    </button>
                    <button
                      type="button"
                      disabled={!hasSelectedClip}
                      onClick={() => {
                        onDuplicateSelectedClip();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[#CDE8DF] hover:bg-white/10 disabled:opacity-40"
                    >
                      <span>Duplicate Clip</span>
                      <span className="font-mono text-[10px] text-[#8EB2BE]">Ctrl+D</span>
                    </button>
                    <button
                      type="button"
                      disabled={!hasSelectedClip}
                      onClick={() => {
                        onDeleteSelectedClip();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-rose-400 hover:bg-rose-500/10 disabled:opacity-40"
                    >
                      <span>Delete Selected Clip</span>
                      <span className="font-mono text-[10px]">Del</span>
                    </button>
                  </div>
                )}
              </div>

              {/* View */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu((m) => (m === 'view' ? null : 'view'))}
                  className={menuButtonCls(openMenu === 'view')}
                >
                  View
                </button>
                {openMenu === 'view' && (
                  <div className="absolute left-0 top-full z-50 mt-1 w-48 rounded-xl border border-white/15 bg-[#121620] p-1.5 shadow-2xl text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        onToggleMediaPanel();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[#CDE8DF] hover:bg-white/10"
                    >
                      <span>Media Library</span>
                      <span>{showMediaPanel ? '✓' : ''}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleInspectorPanel();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[#CDE8DF] hover:bg-white/10"
                    >
                      <span>Properties Inspector</span>
                      <span>{showInspectorPanel ? '✓' : ''}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleMixer();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[#CDE8DF] hover:bg-white/10"
                    >
                      <span>Mixer Console</span>
                      <span>{showMixer ? '✓' : ''}</span>
                    </button>
                    <div className="my-1 border-t border-white/10" />
                    <button
                      type="button"
                      onClick={() => {
                        onShowAll();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[#CDE8DF] hover:bg-white/10"
                    >
                      <span>Fit Timeline (Show All)</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Help */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu((m) => (m === 'help' ? null : 'help'))}
                  className={menuButtonCls(openMenu === 'help')}
                >
                  Help
                </button>
                {openMenu === 'help' && (
                  <div className="absolute left-0 top-full z-50 mt-1 w-56 rounded-xl border border-white/15 bg-[#121620] p-2 shadow-2xl text-xs space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShortcutsOpen(true);
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#CDE8DF] hover:bg-white/10"
                    >
                      <Keyboard className="h-3.5 w-3.5 nova-accent-icon" />
                      <span>Keyboard Shortcuts</span>
                    </button>
                    <div className="rounded-lg bg-white/5 px-2.5 py-2 text-[11px] leading-relaxed text-[#8EB2BE]">
                      Drag files from Media Library onto any track lane, drag clip edges to trim, and scrub the ruler to position the playhead.
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Top Controls */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {lastSavedLabel && (
              <span className="hidden xl:inline text-[11px] text-emerald-400 font-medium">
                Saved {lastSavedLabel}
              </span>
            )}

            <button
              type="button"
              onClick={onSaveProject}
              title="Save Project (Ctrl + S)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#141923] px-2.5 py-1 text-xs font-semibold text-[#CDE8DF] hover:border-[var(--nova-accent)] transition"
            >
              <Save className="h-3.5 w-3.5 nova-accent-icon" />
              <span>Save</span>
              <span className="hidden sm:inline font-mono text-[10px] text-[#8EB2BE]">Ctrl+S</span>
            </button>

            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#141923] px-2.5 py-1 text-xs font-semibold text-[#A8B3C5] hover:text-white transition"
            >
              <Keyboard className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Shortcuts</span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={onExportWav}
              className="nova-accent-btn inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold disabled:opacity-60 transition"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isExporting ? 'Rendering...' : 'Export'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Mixer'}
              aria-label="Toggle DAW fullscreen"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-[#141923] text-[#CDE8DF] hover:border-[var(--nova-accent)] transition"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={onCloseMixer}
              title="Close Mixer"
              aria-label="Close mixer"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-[#141923] text-[#A8B3C5] hover:bg-rose-500/20 hover:text-rose-300 transition"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Second Row: Editing & Transport Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0F131C]/95 px-3 py-1.5">
          {/* Left Editing Tools */}
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={onToggleMediaPanel}
              title="Toggle Media Library"
              className={`flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-semibold transition ${
                showMediaPanel
                  ? 'nova-accent-tint'
                  : 'border-white/10 bg-[#151A25] text-[#8EB2BE]'
              }`}
            >
              <PanelLeft className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Media</span>
            </button>

            <span className="mx-1 h-4 w-px bg-white/10" />

            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
              className="flex h-7 items-center gap-1 rounded-md border border-white/10 bg-[#151A25] px-2 text-[11px] font-semibold text-[#CDE8DF] hover:bg-white/10 disabled:opacity-35 transition"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Undo</span>
            </button>

            <button
              type="button"
              disabled={!canRedo}
              onClick={onRedo}
              title="Redo (Ctrl+Y)"
              aria-label="Redo"
              className="flex h-7 items-center gap-1 rounded-md border border-white/10 bg-[#151A25] px-2 text-[11px] font-semibold text-[#CDE8DF] hover:bg-white/10 disabled:opacity-35 transition"
            >
              <Redo2 className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Redo</span>
            </button>

            <span className="mx-1 h-4 w-px bg-white/10" />

            <button
              type="button"
              onClick={onSplitAtPlayhead}
              title="Split clip at playhead (S)"
              className="flex h-7 items-center gap-1 rounded-md border border-white/10 bg-[#151A25] px-2.5 text-[11px] font-semibold text-[#CDE8DF] hover:border-[var(--nova-accent)] transition"
            >
              <Scissors className="h-3.5 w-3.5 nova-accent-icon" />
              <span>Split</span>
            </button>

            <button
              type="button"
              onClick={onToggleSnap}
              title="Snap clips to grid"
              className={`flex h-7 items-center gap-1 rounded-md border px-2.5 text-[11px] font-semibold transition ${
                snapEnabled
                  ? 'nova-accent-tint'
                  : 'border-white/10 bg-[#151A25] text-[#8EB2BE]'
              }`}
            >
              <Magnet className="h-3.5 w-3.5" />
              <span>Snap</span>
            </button>

            <button
              type="button"
              onClick={onToggleCarryPoints}
              title="Carry Points: move/shift downstream clips together"
              className={`flex h-7 items-center gap-1 rounded-md border px-2.5 text-[11px] font-semibold transition ${
                carryPoints
                  ? 'nova-accent-tint'
                  : 'border-white/10 bg-[#151A25] text-[#8EB2BE]'
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Carry Points</span>
            </button>
          </div>

          {/* Center Transport & Timecode */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onPlay}
              disabled={isPlaying}
              title="Play Mix"
              aria-label="Play DAW project"
              className={`flex h-7 items-center gap-1 rounded-md px-2.5 text-[11px] font-bold transition ${
                isPlaying
                  ? 'nova-accent-btn opacity-95'
                  : 'border border-white/15 bg-[#151A25] text-[#CDE8DF] hover:border-[var(--nova-accent)]'
              }`}
            >
              <Play className="h-3 w-3 fill-current" />
              <span className="hidden sm:inline">Play</span>
            </button>

            <button
              type="button"
              onClick={onPause}
              disabled={!isPlaying}
              title="Pause Mix"
              aria-label="Pause DAW project"
              className="flex h-7 items-center gap-1 rounded-md border border-white/15 bg-[#151A25] px-2.5 text-[11px] font-semibold text-[#CDE8DF] hover:bg-white/10 disabled:opacity-40 transition"
            >
              <Pause className="h-3 w-3 fill-current" />
              <span className="hidden sm:inline">Pause</span>
            </button>

            <button
              type="button"
              onClick={onStop}
              title="Stop & Rewind"
              aria-label="Stop DAW project"
              className="flex h-7 items-center gap-1 rounded-md border border-white/15 bg-[#151A25] px-2 text-[11px] font-semibold text-[#CDE8DF] hover:bg-white/10 transition"
            >
              <Square className="h-3 w-3 fill-current" />
            </button>

            <button
              type="button"
              onClick={onToggleRecord}
              title={isRecording ? 'Stop Recording' : 'Record Microphone Audio'}
              aria-label={isRecording ? 'Stop recording' : 'Start recording'}
              className={`flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-bold transition ${
                isRecording
                  ? 'border-rose-400 bg-rose-500/25 text-rose-300 animate-pulse'
                  : 'border-white/15 bg-[#151A25] text-rose-400 hover:bg-rose-500/15'
              }`}
            >
              <Circle className="h-3 w-3 fill-current" />
              <span>{isRecording ? 'Stop Rec' : 'Record'}</span>
            </button>

            <div className="ml-1 rounded-md border border-white/10 bg-black/50 px-2.5 py-1 font-mono text-[11px] font-bold text-[#CDE8DF]">
              <span className="nova-accent-text">{formatTime(Math.floor(playheadSec))}</span>
              <span className="text-[#8EB2BE]"> / {formatTime(Math.ceil(projectDurationSec))}</span>
            </div>
          </div>

          {/* Right Zoom, Show All & Panel/Mixer Toggles */}
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={onZoomOut}
              title="Zoom Out"
              aria-label="Zoom out timeline"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-white/10 bg-[#151A25] text-[#CDE8DF] hover:bg-white/10"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="w-9 text-center font-mono text-[11px] text-[#8EB2BE]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={onZoomIn}
              title="Zoom In"
              aria-label="Zoom in timeline"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-white/10 bg-[#151A25] text-[#CDE8DF] hover:bg-white/10"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onShowAll}
              className="h-7 rounded-md border border-white/10 bg-[#151A25] px-2.5 text-[11px] font-semibold text-[#CDE8DF] hover:border-[var(--nova-accent)] transition"
            >
              Show All
            </button>

            <button
              type="button"
              onClick={onToggleMixer}
              className={`flex h-7 items-center gap-1 rounded-md border px-2.5 text-[11px] font-bold transition ${
                showMixer
                  ? 'nova-accent-tint'
                  : 'border-white/10 bg-[#151A25] text-[#8EB2BE]'
              }`}
            >
              <Sliders className="h-3 w-3" />
              <span>Mixer</span>
            </button>

            <button
              type="button"
              onClick={onToggleInspectorPanel}
              title="Toggle Properties Inspector"
              className={`flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-semibold transition ${
                showInspectorPanel
                  ? 'nova-accent-tint'
                  : 'border-white/10 bg-[#151A25] text-[#8EB2BE]'
              }`}
            >
              <PanelRight className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Inspector</span>
            </button>
          </div>
        </div>
      </div>

      {/* Shortcuts Dialog */}
      {shortcutsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setShortcutsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mixer Keyboard Shortcuts"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#10151F] p-5 text-[#CDE8DF] shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4 nova-accent-icon" />
                <h3 className="text-sm font-bold text-white">Nova Studio Mixer Shortcuts</h3>
              </div>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                aria-label="Close shortcuts dialog"
                className="rounded-lg p-1 text-[#8EB2BE] hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {[
                ['Space', 'Play / Pause multi-track timeline'],
                ['S', 'Split selected clip at playhead'],
                ['Ctrl + S', 'Save Studio Mixer project locally'],
                ['Ctrl + Z', 'Undo last edit'],
                ['Ctrl + Y / Shift + Z', 'Redo edit'],
                ['Ctrl + D', 'Duplicate selected clip'],
                ['Delete / Backspace', 'Delete selected clip'],
              ].map(([key, desc]) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-lg bg-black/35 px-3 py-2"
                >
                  <span className="text-[#8EB2BE]">{desc}</span>
                  <kbd className="rounded border border-white/15 bg-[#192131] px-2 py-0.5 font-mono text-[11px] font-bold nova-accent-text">
                    {key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
