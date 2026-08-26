import React, { useEffect } from 'react';
import {
  Waves,
  Database,
  Globe2,
  AlertTriangle,
  Radio,
  Layers,
  Crosshair,
  Compass
} from 'lucide-react';
import { OceanScene } from './components/OceanScene';
import { VariableSelector } from './components/VariableSelector';
import { ColorScaleLegend } from './components/ColorScaleLegend';
import { OceanControls } from './components/OceanControls';
import { ObservationPanel } from './components/ObservationPanel';
import { DepthControl } from './components/DepthControl';
import { TimeControl } from './components/TimeControl';
import { useOceanStore } from './store/useOceanStore';

export const App: React.FC = () => {
  const {
    fetchVariableData,
    fetchObservations,
    fetchTimeline,
    selectedVariable,
    sstData,
    salinityData,
    chlorophyllData,
    currentsData,
    observations,
    selectedDepth,
    hoveredPoint,
    error,
    observationsError,
    selectedProfileId
  } = useOceanStore();

  useEffect(() => {
    fetchTimeline();
    fetchVariableData();
    fetchObservations();
  }, [fetchTimeline, fetchVariableData, fetchObservations]);

  // Dynamic variable active badge text
  const getActiveLayerStat = () => {
    if (selectedVariable === 'sst') {
      return sstData ? `${sstData.stats.count.toLocaleString()} SST Cells (${sstData.stats.mean?.toFixed(1)}°C avg)` : 'Connecting...';
    } else if (selectedVariable === 'salinity') {
      return salinityData ? `${salinityData.stats.count.toLocaleString()} Haline Points (${salinityData.stats.mean?.toFixed(1)} PSU avg)` : 'Loading...';
    } else if (selectedVariable === 'chlorophyll') {
      return chlorophyllData ? `${chlorophyllData.stats.count.toLocaleString()} Bloom Cells (${chlorophyllData.stats.mean?.toFixed(2)} mg/m³)` : 'Loading...';
    } else if (selectedVariable === 'currents') {
      return currentsData ? `${currentsData.stats.count} Flow Vectors (${currentsData.stats.mean?.toFixed(2)} m/s)` : 'Loading...';
    }
    return '4D Ocean Engine';
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 text-slate-100 flex flex-col select-none">
      {/* Top Navigation Bar */}
      <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-5 py-3 bg-slate-950/85 backdrop-blur-md border-b border-slate-800/80 shadow-lg">
        {/* Brand & Title */}
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700 text-white shadow-lg shadow-sky-500/25">
            <Waves size={20} className="animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black tracking-tight bg-gradient-to-r from-white via-slate-100 to-sky-400 bg-clip-text text-transparent">
                AQUORA
              </h1>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/30">
                Phase 6 Dashboard
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">
              Interactive 3D Ocean Exploration & In-situ Comparison Engine
            </p>
          </div>
        </div>

        {/* Global Metadata & Live Status Badges */}
        <div className="flex items-center gap-2.5">
          {/* Spatial Domain Badge */}
          <div className="hidden xl:flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-xs text-slate-300">
            <Globe2 size={13} className="text-sky-400" />
            <span className="font-mono text-[11px]">Indian Ocean (5°-20°N, 75°-95°E)</span>
          </div>

          {/* Active Depth Slice Badge */}
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-xs text-slate-300">
            <Layers size={13} className="text-indigo-400" />
            <span className="font-mono text-[11px] text-indigo-300 font-bold">
              {selectedDepth === 0 ? 'Surface (0m)' : `Depth: ${selectedDepth}m`}
            </span>
          </div>

          {/* Real Argo Floats Count */}
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-xs text-slate-300">
            <Radio size={13} className="text-amber-400" />
            <span className="font-mono text-[11px]">
              {observations.length > 0 ? `${observations.length} In-situ Floats` : 'Loading Floats...'}
            </span>
          </div>

          {/* Active Variable Live Stats Badge */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-xs">
            <Database size={13} className="text-emerald-400" />
            <span className="text-slate-300 font-mono text-[11px]">
              {getActiveLayerStat()}
            </span>
          </div>

          {/* Live Pipeline Status */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-mono text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>Live SQLite</span>
          </div>
        </div>
      </header>

      {/* Main 3D Canvas Scene */}
      <main className="w-full h-full relative z-10">
        <OceanScene />

        {/* Left Floating Controls Stack */}
        <div className="absolute top-20 left-5 z-20 flex flex-col gap-3 pointer-events-auto max-h-[calc(100vh-6rem)] overflow-y-auto pb-4 scrollbar-none">
          <VariableSelector />
          <TimeControl />
          <ColorScaleLegend />
        </div>

        {/* Right Floating Panel: Observation Details (when marker is clicked) */}
        {selectedProfileId && (
          <div className="absolute top-20 right-5 z-20 pointer-events-auto">
            <ObservationPanel />
          </div>
        )}

        {/* Bottom Right Floating Controls: Depth & Viewport Tools */}
        <div className="absolute bottom-5 right-5 z-20 flex flex-col items-end gap-3 pointer-events-auto">
          <DepthControl />
          <OceanControls />
        </div>

        {/* Real-Time Ocean Surface Hover Probe HUD Tooltip */}
        {hoveredPoint && (
          <div
            className="fixed pointer-events-none z-40 transition-transform duration-75"
            style={{
              left: `${hoveredPoint.screenX + 16}px`,
              top: `${hoveredPoint.screenY - 32}px`,
            }}
          >
            <div className="bg-slate-950/95 backdrop-blur-md border border-sky-500/70 rounded-xl px-3 py-2 shadow-2xl text-xs text-white flex items-center gap-3">
              <Crosshair size={14} className="text-sky-400 animate-spin" />
              <div>
                <div className="flex items-center gap-2 font-mono text-[10px] text-slate-400">
                  <Compass size={11} className="text-slate-500" />
                  <span>{hoveredPoint.lat}°N, {hoveredPoint.lon}°E</span>
                </div>
                <div className="font-mono font-bold text-sm text-white flex items-baseline gap-1">
                  <span>{hoveredPoint.value}</span>
                  <span className="text-xs font-normal text-sky-400">{hoveredPoint.units}</span>
                  <span className="ml-1 text-[9px] uppercase text-slate-400">({hoveredPoint.variable})</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Error Notification Toast */}
        {(error || observationsError) && (
          <div className="absolute top-20 right-5 z-30 max-w-sm p-3 rounded-xl bg-rose-950/90 border border-rose-600/80 backdrop-blur-md shadow-2xl text-rose-200 text-xs flex items-start gap-2.5 animate-bounce">
            <AlertTriangle size={16} className="text-rose-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-white mb-0.5">Data Sync Notice</div>
              <div>{error || observationsError}. Serving cached SQLite rows.</div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
