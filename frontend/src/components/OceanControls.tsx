import { RotateCcw, Activity, Grid3X3, RefreshCw, Radio } from 'lucide-react';
import { useOceanStore } from '../store/useOceanStore';

export const OceanControls: React.FC = () => {
  const {
    wireframe,
    toggleWireframe,
    waveAnimation,
    toggleWaveAnimation,
    triggerCameraReset,
    fetchSSTData,
    fetchObservations,
    isLoading,
    isObservationsLoading,
    showMarkers,
    toggleShowMarkers,
    hoveredPoint,
  } = useOceanStore();

  const handleRefreshAll = () => {
    fetchSSTData();
    fetchObservations();
  };

  return (
    <div className="flex flex-col gap-2">
      {/* 3D Viewport Toolbar */}
      <div className="bg-slate-900/85 backdrop-blur-md border border-slate-700/60 rounded-xl p-1.5 shadow-2xl flex items-center gap-1.5 text-slate-200">
        <button
          type="button"
          onClick={triggerCameraReset}
          title="Reset Camera Orientation"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-xs font-medium transition-colors"
        >
          <RotateCcw size={13} className="text-sky-400" />
          <span>Reset View</span>
        </button>

        <button
          type="button"
          onClick={toggleShowMarkers}
          title="Toggle Argo Float Markers"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            showMarkers
              ? 'bg-amber-600/30 border border-amber-500/60 text-amber-200'
              : 'bg-slate-800/80 hover:bg-slate-700 text-slate-400'
          }`}
        >
          <Radio size={13} className={showMarkers ? 'text-amber-400' : ''} />
          <span>Argo Buoys {showMarkers ? 'ON' : 'OFF'}</span>
        </button>

        <button
          type="button"
          onClick={toggleWaveAnimation}
          title="Toggle Dynamic Surface Waves"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            waveAnimation
              ? 'bg-sky-600/40 border border-sky-500/60 text-sky-200'
              : 'bg-slate-800/80 hover:bg-slate-700 text-slate-400'
          }`}
        >
          <Activity size={13} className={waveAnimation ? 'text-sky-400 animate-pulse' : ''} />
          <span>Waves {waveAnimation ? 'ON' : 'OFF'}</span>
        </button>

        <button
          type="button"
          onClick={toggleWireframe}
          title="Toggle Mesh Wireframe Structure"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            wireframe
              ? 'bg-amber-600/40 border border-amber-500/60 text-amber-200'
              : 'bg-slate-800/80 hover:bg-slate-700 text-slate-400'
          }`}
        >
          <Grid3X3 size={13} className={wireframe ? 'text-amber-400' : ''} />
          <span>Wireframe</span>
        </button>

        <button
          type="button"
          disabled={isLoading || isObservationsLoading}
          onClick={handleRefreshAll}
          title="Refresh Data from SQLite Engine"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-xs font-medium transition-colors disabled:opacity-50"
        >
          <RefreshCw size={13} className={`text-emerald-400 ${(isLoading || isObservationsLoading) ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Coordinate & Live Probe Inspector readout */}
      {hoveredPoint ? (
        <div className="bg-slate-900/90 backdrop-blur-md border border-sky-500/50 rounded-xl px-3 py-2 shadow-2xl text-xs text-white flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-mono text-slate-300">
              {hoveredPoint.lat > 0 ? `${hoveredPoint.lat}°N` : `${Math.abs(hoveredPoint.lat)}°S`},{' '}
              {hoveredPoint.lon > 0 ? `${hoveredPoint.lon}°E` : `${Math.abs(hoveredPoint.lon)}°W`}
            </span>
          </div>
          <div className="font-mono text-sky-300 font-bold bg-sky-950/60 px-2 py-0.5 rounded border border-sky-800/60">
            {hoveredPoint.variable.toUpperCase()}: {hoveredPoint.value} {hoveredPoint.units}
          </div>
        </div>
      ) : (
        <div className="bg-slate-900/60 backdrop-blur-sm border border-slate-800/80 rounded-xl px-3 py-1.5 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Rotate: Drag Left Click | Zoom: Scroll | Pan: Right Click</span>
          <span className="font-mono text-slate-500">Hover ocean surface to probe SST</span>
        </div>
      )}
    </div>
  );
};
