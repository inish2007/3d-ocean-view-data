import React, { useState } from 'react';
import {
  X,
  Radio,
  Thermometer,
  Droplets,
  Layers,
  Calendar,
  MapPin,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Scale,
  Activity
} from 'lucide-react';
import { useOceanStore } from '../store/useOceanStore';
import { ComparisonPanel } from './ComparisonPanel';
import { sstToHex } from '../utils/colormap';

export const ObservationPanel: React.FC = () => {
  const {
    selectedProfileId,
    selectedProfileDetail,
    isDetailLoading,
    clearSelectedProfile,
    observations,
    activePanelTab,
    setActivePanelTab
  } = useOceanStore();

  const [expandedLevels, setExpandedLevels] = useState(false);
  const [activeLevelIdx, setActiveLevelIdx] = useState<number>(0);

  if (!selectedProfileId) {
    return null;
  }

  // Find summary in observations array as fallback / fast render
  const summary = observations.find((o) => o.profile_id === selectedProfileId);
  const detail = selectedProfileDetail;

  const floatId = detail?.float_id || summary?.float_id || selectedProfileId.split('_')[0];
  const profileId = detail?.profile_id || summary?.profile_id || selectedProfileId;
  const lat = detail?.latitude ?? summary?.latitude ?? 0;
  const lon = detail?.longitude ?? summary?.longitude ?? 0;
  const timestamp = detail?.timestamp || summary?.timestamp;
  const totalLevels = detail?.total_levels ?? summary?.total_levels ?? 0;

  const levels = detail?.levels || [];
  const activeLevel = levels[activeLevelIdx] || levels[0] || {
    depth: summary?.depth ?? 0,
    temperature: summary?.temperature ?? summary?.surface_temp,
    salinity: summary?.salinity ?? summary?.surface_salinity,
  };

  const formattedDate = timestamp
    ? new Date(timestamp).toUTCString()
    : 'Recent Profiling Cycle';

  return (
    <div className="bg-slate-950/90 backdrop-blur-xl border border-slate-700/70 rounded-2xl p-4 shadow-2xl text-slate-100 w-84 md:w-[420px] max-h-[88vh] flex flex-col animate-slideLeft">
      {/* Panel Header */}
      <div className="flex items-start justify-between pb-3 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <Radio size={18} className="animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-white tracking-wide">
                Argo Float #{floatId}
              </h2>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30">
                CYCLE {profileId.includes('_') ? profileId.split('_')[1] : '01'}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 font-mono">
              Profile ID: {profileId}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={clearSelectedProfile}
          className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          title="Close Panel"
        >
          <X size={16} />
        </button>
      </div>

      {/* Geolocation & Date Badges */}
      <div className="grid grid-cols-2 gap-2 my-2.5 text-[11px] shrink-0">
        <div className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-900/80 border border-slate-800/80">
          <MapPin size={13} className="text-sky-400 shrink-0" />
          <span className="font-mono text-slate-200 truncate">
            {lat > 0 ? `${lat.toFixed(2)}°N` : `${Math.abs(lat).toFixed(2)}°S`},{' '}
            {lon > 0 ? `${lon.toFixed(2)}°E` : `${Math.abs(lon).toFixed(2)}°W`}
          </span>
        </div>

        <div className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-900/80 border border-slate-800/80">
          <Calendar size={13} className="text-emerald-400 shrink-0" />
          <span className="font-mono text-slate-200 text-[10px] truncate">
            {formattedDate.split(' ').slice(1, 4).join(' ')}
          </span>
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-900 rounded-xl mb-3 shrink-0 border border-slate-800">
        <button
          type="button"
          onClick={() => setActivePanelTab('comparison')}
          className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activePanelTab === 'comparison'
              ? 'bg-sky-600 text-white shadow-md'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Scale size={13} />
          <span>Model vs Obs (Δ)</span>
        </button>

        <button
          type="button"
          onClick={() => setActivePanelTab('details')}
          className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activePanelTab === 'details'
              ? 'bg-sky-600 text-white shadow-md'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Activity size={13} />
          <span>Depth Profile</span>
        </button>
      </div>

      {/* Main Tab Content */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1">
        {activePanelTab === 'comparison' ? (
          <ComparisonPanel />
        ) : (
          <div className="space-y-3">
            {/* Real In-Situ Measurements Showcase */}
            <div className="grid grid-cols-2 gap-2 shrink-0">
              {/* Temperature Card */}
              <div className="p-3 rounded-xl bg-gradient-to-br from-slate-900 to-slate-900/90 border border-slate-800 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                  <span className="flex items-center gap-1">
                    <Thermometer size={13} className="text-amber-400" />
                    In-situ Temp
                  </span>
                </div>
                <div className="text-xl font-bold font-mono text-white flex items-baseline gap-1">
                  {activeLevel.temperature != null ? activeLevel.temperature.toFixed(2) : '--'}
                  <span className="text-xs font-normal text-slate-400">°C</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                  <span
                    className="w-2 h-2 rounded-full inline-block"
                    style={{
                      backgroundColor:
                        activeLevel.temperature != null
                          ? sstToHex(activeLevel.temperature, 25.0, 31.0)
                          : '#64748b'
                    }}
                  />
                  <span>Depth: {activeLevel.depth.toFixed(1)}m</span>
                </div>
              </div>

              {/* Salinity Card */}
              <div className="p-3 rounded-xl bg-gradient-to-br from-slate-900 to-slate-900/90 border border-slate-800 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                  <span className="flex items-center gap-1">
                    <Droplets size={13} className="text-sky-400" />
                    Salinity
                  </span>
                </div>
                <div className="text-xl font-bold font-mono text-sky-300 flex items-baseline gap-1">
                  {activeLevel.salinity != null ? activeLevel.salinity.toFixed(2) : '--'}
                  <span className="text-xs font-normal text-slate-400">PSU</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-1">
                  Practical Salinity
                </div>
              </div>
            </div>

            {/* Vertical Profiling Range */}
            <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs shrink-0">
              <div className="flex items-center justify-between text-slate-300 mb-1 font-medium">
                <span className="flex items-center gap-1.5">
                  <Layers size={13} className="text-indigo-400" />
                  Vertical Profile Column
                </span>
                <span className="font-mono text-[11px] text-indigo-300">
                  {totalLevels} depth levels
                </span>
              </div>
              <div className="flex justify-between items-center text-[11px] text-slate-400 font-mono">
                <span>Surface ({summary?.min_depth ?? 0}m)</span>
                <div className="h-0.5 flex-1 mx-2 bg-gradient-to-r from-sky-400 via-indigo-400 to-slate-700 rounded" />
                <span>Abyssal ({summary?.max_depth ? `${summary.max_depth.toFixed(0)}m` : '2000m'})</span>
              </div>
            </div>

            {/* Depth Level Explorer */}
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="flex items-center justify-between pb-1.5 mb-1.5 text-xs text-slate-300">
                <span className="font-semibold text-sky-400">Depth Level Measurements</span>
                <button
                  type="button"
                  onClick={() => setExpandedLevels(!expandedLevels)}
                  className="text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-0.5"
                >
                  {expandedLevels ? 'Show compact' : 'View full log'}
                  {expandedLevels ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>
              </div>

              {isDetailLoading ? (
                <div className="py-8 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
                  <div className="w-5 h-5 border-2 border-sky-400 border-t-transparent rounded-full animate-spin" />
                  <span>Loading depth profile data...</span>
                </div>
              ) : levels.length > 0 ? (
                <div className={`overflow-y-auto pr-1 space-y-1 ${expandedLevels ? 'max-h-56' : 'max-h-36'}`}>
                  {levels.map((lvl, idx) => {
                    const isCurrent = idx === activeLevelIdx;
                    return (
                      <button
                        key={`${lvl.depth}_${idx}`}
                        type="button"
                        onClick={() => setActiveLevelIdx(idx)}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-mono transition-all text-left ${
                          isCurrent
                            ? 'bg-sky-600/30 border border-sky-500 text-white font-semibold'
                            : 'bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800/60 text-slate-300'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <span className="text-slate-400 text-[10px]">{lvl.depth.toFixed(1)}m</span>
                        </span>
                        <div className="flex items-center gap-3">
                          <span className="text-emerald-400">
                            {lvl.temperature != null ? `${lvl.temperature.toFixed(2)}°C` : '--'}
                          </span>
                          <span className="text-sky-300 text-[10px]">
                            {lvl.salinity != null ? `${lvl.salinity.toFixed(2)}` : '--'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="text-xs text-slate-400 text-center py-4">
                  Depth levels loaded from SQLite cache.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Source Attribution Footer */}
      <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400 shrink-0 font-mono">
        <span>Argo In-Situ Float Data</span>
        <a
          href={`https://argovis-api.colorado.edu/argo?id=${profileId}&data=all`}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1 text-sky-400 hover:text-sky-300 transition-colors"
        >
          <span>Raw API</span>
          <ExternalLink size={10} />
        </a>
      </div>
    </div>
  );
};
