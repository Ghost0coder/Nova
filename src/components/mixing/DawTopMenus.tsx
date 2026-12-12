import { useEffect, useRef, useState } from 'react';
import {
  AudioWaveform,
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
  SkipBack,
  Sliders,
  Square,
  Undo2,
  X,
} from 'lucide-react';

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
  onRewind: () => void;
  onTogglePlayPause: () => void;
  onStop: () => void;
  onToggleRecord: () => void;
  playheadSec: number;
  projectDurationSec: number;
  zoom: number;
  onChangeZoom: (nextZoom: number) => void;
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

function formatMillisTimecode(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.floor((safe % 1) * 1000);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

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
  onRewind,
  onTogglePlayPause,
  onStop,
  onToggleRecord,
  playheadSec,
  projectDurationSec,
  zoom,
  onChangeZoom,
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
        ? 'bg-white/10 text-white'
        : 'text-[#9CA3AF] hover:bg-white/5 hover:text-white'
    }`;

  return (
    <>
      <div className="shrink-0 bg-[#16171B] text-[#E5E7EB]">
        {/* Row 1: Studio Mixer / Project Name | Menus | Save Shortcuts Export Fullscreen Close */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-3 py-1.5">
          <div ref={menuRef} className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-cyan-500/15 text-cyan-400">
                <AudioWaveform className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-bold text-white">Nova DJ Studio</span>
            </div>

            <span className="text-[#4B5563]">/</span>

            <input
              type="text"
              value={projectName}
              onChange={(e) => onChangeProjectName(e.target.value)}
              aria-label="Project name"
              className="w-28 sm:w-36 rounded px-1.5 py-0.5 text-xs font-medium text-[#D1D5DB] bg-transparent hover:bg-white/5 focus:bg-[#22252C] focus:text-white focus:outline-none"
            />

            <div className="relative flex items-center gap-0.5 pl-1">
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
                  <div className="absolute left-0 top-full z-50 mt-1 w-48 rounded-lg border border-white/15 bg-[#1B1D24] p-1 shadow-2xl text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        onNewProject();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[#E5E7EB] hover:bg-white/10"
                    >
                      <span>New Project</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onImportAudioClick();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[#E5E7EB] hover:bg-white/10"
                    >
                      <span>Import Audio File...</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSaveProject();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[#E5E7EB] hover:bg-white/10"
                    >
                      <span>Save Project</span>
                      <span className="font-mono text-[10px] text-[#9CA3AF]">Ctrl+S</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onExportWav();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[#F59E0B] font-semibold hover:bg-white/10"
                    >
                      <span>Export WAV Mixdown</span>
                    </button>
                    <div className="my-1 border-t border-white/10" />
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        onCloseMixer();
                      }}
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-rose-400 hover:bg-rose-500/10"
                    >
                      <span>Exit to Nova Home</span>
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
                  <div className="absolute left-0 top-full z-50 mt-1 w-52 rounded-lg border border-white/15 bg-[#1B1D24] p-1 shadow-2xl text-xs">
                    <button
                      type="button"
                      disabled={!canUndo}
                      onClick={() => {
                        onUndo();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[#E5E7EB] hover:bg-white/10 disabled:opacity-40"
                    >
                      <span>Undo</span>
                      <span className="font-mono text-[10px] text-[#9CA3AF]">Ctrl+Z</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canRedo}
                      onClick={() => {
                        onRedo();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[#E5E7EB] hover:bg-white/10 disabled:opacity-40"
                    >
                      <span>Redo</span>
                      <span className="font-mono text-[10px] text-[#9CA3AF]">Ctrl+Y</span>
                    </button>
                    <div className="my-1 border-t border-white/10" />
                    <button
                      type="button"
                      onClick={() => {
                        onSplitAtPlayhead();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[#E5E7EB] hover:bg-white/10"
                    >
                      <span>Split Clip at Playhead</span>
                      <span className="font-mono text-[10px] text-[#9CA3AF]">S</span>
                    </button>
                    <button
                      type="button"
                      disabled={!hasSelectedClip}
                      onClick={() => {
                        onDuplicateSelectedClip();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[#E5E7EB] hover:bg-white/10 disabled:opacity-40"
                    >
                      <span>Duplicate Clip</span>
                      <span className="font-mono text-[10px] text-[#9CA3AF]">Ctrl+D</span>
                    </button>
                    <button
                      type="button"
                      disabled={!hasSelectedClip}
                      onClick={() => {
                        onDeleteSelectedClip();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-rose-400 hover:bg-rose-500/10 disabled:opacity-40"
                    >
                      <span>Delete Clip</span>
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
                  <div className="absolute left-0 top-full z-50 mt-1 w-48 rounded-lg border border-white/15 bg-[#1B1D24] p-1 shadow-2xl text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        onToggleMediaPanel();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[#E5E7EB] hover:bg-white/10"
                    >
                      <span>Media Browser</span>
                      <span>{showMediaPanel ? '✓' : ''}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleInspectorPanel();
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[#E5E7EB] hover:bg-white/10"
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
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[#E5E7EB] hover:bg-white/10"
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
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[#E5E7EB] hover:bg-white/10"
                    >
                      <span>Show All Timeline</span>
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
                  <div className="absolute left-0 top-full z-50 mt-1 w-56 rounded-lg border border-white/15 bg-[#1B1D24] p-2 shadow-2xl text-xs space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShortcutsOpen(true);
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-[#E5E7EB] hover:bg-white/10"
                    >
                      <Keyboard className="h-3.5 w-3.5 text-[#F59E0B]" />
                      <span>Keyboard Shortcuts</span>
                    </button>
                    <p className="rounded bg-black/30 px-2.5 py-2 text-[11px] leading-relaxed text-[#9CA3AF]">
                      Drag files from Media into the timeline, drag clip edges to trim, and hold Alt while dragging a clip to copy it.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Top Right Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {lastSavedLabel && (
              <span className="hidden xl:inline text-[11px] text-emerald-400">
                Saved {lastSavedLabel}
              </span>
            )}

            <button
              type="button"
              onClick={onSaveProject}
              title="Save Project (Ctrl + S)"
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#1E2026] px-2.5 py-1 text-xs font-medium text-[#E5E7EB] hover:bg-[#272A32] transition"
            >
              <Save className="h-3.5 w-3.5 text-[#9CA3AF]" />
              <span>Save</span>
              <span className="hidden sm:inline font-mono text-[10px] text-[#9CA3AF]">Ctrl S</span>
            </button>

            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              className="inline-flex h-7 items-center gap-1 rounded border border-white/15 bg-[#1E2026] px-2 text-xs font-medium text-[#E5E7EB] hover:bg-[#272A32] transition"
            >
              <Keyboard className="h-3.5 w-3.5 text-[#9CA3AF]" />
              <span className="hidden sm:inline">Shortcuts</span>
            </button>

            <button
              type="button"
              onClick={onToggleMediaPanel}
              title="Toggle Media Library Panel"
              className={`inline-flex h-7 items-center gap-1 rounded border px-2 text-xs font-medium transition ${
                showMediaPanel
                  ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
                  : 'border-white/10 bg-[#1E2026] text-[#9CA3AF] hover:text-white'
              }`}
            >
              <PanelLeft className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Media</span>
            </button>

            <button
              type="button"
              onClick={onToggleInspectorPanel}
              title="Toggle Clip Inspector"
              className={`inline-flex h-7 items-center gap-1 rounded border px-2 text-xs font-medium transition ${
                showInspectorPanel
                  ? 'border-purple-400/40 bg-purple-500/15 text-purple-200'
                  : 'border-white/10 bg-[#1E2026] text-[#9CA3AF] hover:text-white'
              }`}
            >
              <PanelRight className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Inspector</span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={onExportWav}
              className="inline-flex items-center gap-1.5 rounded-md bg-gradient-to-r from-cyan-400 to-purple-500 px-3 py-1 text-xs font-bold text-[#090D16] hover:brightness-110 disabled:opacity-60 transition shadow-sm"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isExporting ? 'Rendering...' : 'Export'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Mixer'}
              aria-label="Toggle DAW fullscreen"
              className="flex h-7 w-7 items-center justify-center rounded-md text-[#9CA3AF] hover:bg-white/10 hover:text-white transition"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={onCloseMixer}
              title="Close Studio Mixer & return Home"
              aria-label="Close mixer"
              className="flex h-7 w-7 items-center justify-center rounded-md text-[#9CA3AF] hover:bg-white/10 hover:text-white transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Row 2: Editing Tools | Transport & High-Precision Timecode | Zoom, Show all, Mixer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#121317] px-3 py-1.5">
          {/* Left Editing Tools */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleMediaPanel}
              title="Toggle Media Library"
              className={`flex lg:hidden h-7 items-center gap-1 rounded px-2 text-xs font-medium ${
                showMediaPanel ? 'bg-[#F59E0B]/20 text-[#F59E0B]' : 'text-[#9CA3AF]'
              }`}
            >
              <PanelLeft className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
              className="flex h-7 w-7 items-center justify-center rounded text-[#D1D5DB] hover:bg-white/10 disabled:opacity-30 transition"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              disabled={!canRedo}
              onClick={onRedo}
              title="Redo (Ctrl+Y)"
              aria-label="Redo"
              className="flex h-7 w-7 items-center justify-center rounded text-[#D1D5DB] hover:bg-white/10 disabled:opacity-30 transition"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>

            <span className="mx-1 h-4 w-px bg-white/10" />

            <button
              type="button"
              onClick={onSplitAtPlayhead}
              title="Split clip at playhead (S)"
              className="inline-flex h-7 items-center gap-1.5 rounded bg-[#1D1F25] px-2.5 text-xs font-medium text-[#E5E7EB] hover:bg-[#262932] transition"
            >
              <Scissors className="h-3.5 w-3.5 text-[#9CA3AF]" />
              <span>Split</span>
              <span className="font-mono text-[10px] text-[#6B7280]">S</span>
            </button>

            <button
              type="button"
              onClick={onToggleSnap}
              title="Snap clips to grid"
              className={`inline-flex h-7 items-center gap-1.5 rounded border px-2.5 text-xs font-semibold transition ${
                snapEnabled
                  ? 'border-[#F59E0B]/35 bg-[#332412] text-[#F59E0B]'
                  : 'border-transparent bg-[#1D1F25] text-[#9CA3AF] hover:text-white'
              }`}
            >
              <Magnet className="h-3.5 w-3.5" />
              <span>Snap</span>
            </button>

            <button
              type="button"
              onClick={onToggleCarryPoints}
              title="Carry points: move downstream clips together"
              className={`inline-flex h-7 items-center gap-1.5 rounded border px-2.5 text-xs font-medium transition ${
                carryPoints
                  ? 'border-[#F59E0B]/35 bg-[#332412] text-[#F59E0B]'
                  : 'border-transparent bg-[#1D1F25] text-[#9CA3AF] hover:text-white'
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Carry points</span>
            </button>
          </div>

          {/* Center Transport Bar matching Reference */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRewind}
              title="Return to start"
              aria-label="Rewind to start"
              className="flex h-7 w-7 items-center justify-center rounded text-[#D1D5DB] hover:bg-white/10 transition"
            >
              <SkipBack className="h-3.5 w-3.5 fill-current" />
            </button>

            <button
              type="button"
              onClick={onTogglePlayPause}
              title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
              aria-label={isPlaying ? 'Pause DAW project' : 'Play DAW project'}
              className="flex h-7 w-10 items-center justify-center rounded-md bg-white text-[#111317] shadow hover:bg-[#F3F4F6] transition"
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onStop}
              title="Stop & Reset"
              aria-label="Stop DAW project"
              className="flex h-7 w-7 items-center justify-center rounded text-[#D1D5DB] hover:bg-white/10 transition"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </button>

            <button
              type="button"
              onClick={onToggleRecord}
              title={isRecording ? 'Stop Recording' : 'Record Microphone Track'}
              aria-label={isRecording ? 'Stop recording' : 'Start recording'}
              className={`flex h-7 items-center gap-1 rounded px-2 text-xs font-semibold transition ${
                isRecording
                  ? 'bg-rose-500/25 text-rose-400 animate-pulse'
                  : 'text-[#EF4444] hover:bg-white/10'
              }`}
            >
              <Circle className="h-3 w-3 fill-current" />
              {isRecording && <span className="text-[11px]">Rec</span>}
            </button>

            <div className="ml-1 flex items-baseline gap-1 font-mono tabular-nums">
              <span className="text-sm sm:text-base font-bold text-white">
                {formatMillisTimecode(playheadSec)}
              </span>
              <span className="text-xs text-[#6B7280]">
                / {formatMillisTimecode(projectDurationSec)}
              </span>
            </div>
          </div>

          {/* Right Zoom Slider, Show all & Mixer Toggle */}
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChangeZoom(Math.max(0.5, Number((zoom - 0.25).toFixed(2))))}
                aria-label="Zoom out timeline"
                className="px-1 text-xs font-bold text-[#9CA3AF] hover:text-white"
              >
                −
              </button>
              <input
                type="range"
                min={0.5}
                max={2.5}
                step={0.05}
                value={zoom}
                onChange={(e) => onChangeZoom(Number(e.target.value))}
                className="tw-slider w-16"
                style={{
                  background: `linear-gradient(to right, #9CA3AF 0%, #9CA3AF ${((zoom - 0.5) / 2) * 100}%, rgba(255,255,255,0.14) ${((zoom - 0.5) / 2) * 100}%, rgba(255,255,255,0.14) 100%)`,
                  borderRadius: '9999px',
                  height: '3px',
                }}
                aria-label="Timeline zoom"
              />
              <button
                type="button"
                onClick={() => onChangeZoom(Math.min(2.5, Number((zoom + 0.25).toFixed(2))))}
                aria-label="Zoom in timeline"
                className="px-1 text-xs font-bold text-[#9CA3AF] hover:text-white"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={onShowAll}
              className="h-7 rounded border border-white/10 bg-[#1B1D24] px-2.5 text-xs font-medium text-[#D1D5DB] hover:bg-[#242731] transition"
            >
              Show all
            </button>

            <button
              type="button"
              onClick={onToggleMixer}
              className={`inline-flex h-7 items-center gap-1.5 rounded border px-2.5 text-xs font-semibold transition ${
                showMixer
                  ? 'border-[#F59E0B]/40 bg-[#332412] text-[#F59E0B]'
                  : 'border-white/10 bg-[#1B1D24] text-[#9CA3AF] hover:text-white'
              }`}
            >
              <Sliders className="h-3.5 w-3.5" />
              <span>Mixer</span>
            </button>

            <button
              type="button"
              onClick={onToggleInspectorPanel}
              title="Toggle Properties Inspector"
              className={`flex lg:hidden h-7 items-center gap-1 rounded px-2 text-xs font-medium ${
                showInspectorPanel ? 'bg-[#F59E0B]/20 text-[#F59E0B]' : 'text-[#9CA3AF]'
              }`}
            >
              <PanelRight className="h-3.5 w-3.5" />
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
            aria-label="Studio Mixer Keyboard Shortcuts"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-white/15 bg-[#16181E] p-5 text-[#E5E7EB] shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-[#F59E0B]" />
                <h3 className="text-sm font-bold text-white">Studio Mixer Shortcuts</h3>
              </div>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                aria-label="Close shortcuts dialog"
                className="rounded p-1 text-[#9CA3AF] hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {[
                ['Space', 'Play / Pause multi-track timeline'],
                ['S', 'Split selected clip at playhead'],
                ['Alt + Drag', 'Duplicate clip onto timeline'],
                ['Ctrl + S', 'Save project locally'],
                ['Ctrl + Z', 'Undo last edit'],
                ['Ctrl + Y / Shift + Z', 'Redo edit'],
                ['Ctrl + D', 'Duplicate selected clip'],
                ['Delete / Backspace', 'Delete selected clip'],
              ].map(([key, desc]) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-lg bg-black/35 px-3 py-2"
                >
                  <span className="text-[#9CA3AF]">{desc}</span>
                  <kbd className="rounded border border-white/15 bg-[#22252E] px-2 py-0.5 font-mono text-[11px] font-bold text-[#F59E0B]">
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
