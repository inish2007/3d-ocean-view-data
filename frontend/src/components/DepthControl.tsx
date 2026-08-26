import React from 'react';
import { Layers, Sun, Moon, Sparkles } from 'lucide-react';
import { useOceanStore } from '../store/useOceanStore';

const DEPTH_PRESETS = [
  { depth: 0, label: 'Surface (0m)' },
  { depth: 50, label: 'Mixed Layer (50m)' },
  { depth: 100, label: 'Thermocline (100m)' },
  { depth: 200, label: 'Epipelagic (200m)' },
  { depth: 500, label: 'Mesopelagic (500m)' },
  { depth: 1000, label: 'Twilight Base (1000m)' },
  { depth: 2000, label: 'Abyssal (2000m)' },
];

export const DepthControl: React.FC = () => {
  const { selectedDepth, setSelectedDepth, isObservationsLoading } = useOceanStore();

  // Determine ocean depth light zone
  const getZoneInfo = (depth: number) => {
    if (depth <= 200) {
      return {
        name: 'Epipelagic Zone',
        subtitle: 'Sunlight / Photic Layer',
        icon: Sun,
        color: 'text-amber-400',
        bg: 'bg-amber-500/10 border-amber-500/30 text-amber-300',
      };
    } else if (depth <= 1000) {
      return {
        name: 'Mesopelagic Zone',
        subtitle: 'Twilight / Disphotic Layer',
        icon: Sparkles,
        color: 'text-indigo-400',
        bg: 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300',
      };
    } else {
      return {
        name: 'Bathypelagic Zone',
        subtitle: 'Midnight / Aphotic Layer',
        icon: Moon,
        color: 'text-purple-400',
        bg: 'bg-purple-500/10 border-purple-500/30 text-purple-300',
      };
    }
  };

  const zone = getZoneInfo(selectedDepth);
  const ZoneIcon = zone.icon;

  return (
    <div className="bg-slate-900/85 backdrop-blur-md border border-slate-700/60 rounded-xl p-3 shadow-2xl text-slate-100 min-w-[280px]">
      {/* Header */}
      <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-800">
        <div className="flex items-center gap-1.5">
          <Layers size={14} className="text-sky-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
            Depth Profiler
          </span>
        </div>
        <div className={`flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full border ${zone.bg}`}>
          <ZoneIcon size={11} className={zone.color} />
          <span>{zone.name}</span>
        </div>
      </div>

      {/* Main Depth Readout */}
      <div className="flex items-baseline justify-between mb-2">
        <div className="text-xs text-slate-400">Target Slice:</div>
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-bold font-mono text-white tracking-tight">
            {selectedDepth}
          </span>
          <span className="text-xs font-mono text-sky-400">meters</span>
          {isObservationsLoading && (
            <span className="ml-2 text-[10px] font-mono text-sky-400 animate-pulse">
              filtering...
            </span>
          )}
        </div>
      </div>

      {/* Range Slider */}
      <div className="relative mb-3">
        <input
          type="range"
          min={0}
          max={2000}
          step={5}
          value={selectedDepth}
          onChange={(e) => setSelectedDepth(Number(e.target.value))}
          className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-500 hover:accent-sky-400"
        />
        <div className="flex justify-between text-[9px] font-mono text-slate-500 mt-1">
          <span>0m (Surface)</span>
          <span>500m</span>
          <span>1000m</span>
          <span>2000m (Abyssal)</span>
        </div>
      </div>

      {/* Preset Buttons Grid */}
      <div className="grid grid-cols-4 gap-1">
        {DEPTH_PRESETS.slice(0, 4).map((p) => (
          <button
            key={p.depth}
            type="button"
            onClick={() => setSelectedDepth(p.depth)}
            className={`px-1.5 py-1 rounded text-[10px] font-mono transition-all ${
              selectedDepth === p.depth
                ? 'bg-sky-500 text-white font-bold shadow-sm'
                : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300'
            }`}
          >
            {p.depth}m
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-1 mt-1">
        {DEPTH_PRESETS.slice(4).map((p) => (
          <button
            key={p.depth}
            type="button"
            onClick={() => setSelectedDepth(p.depth)}
            className={`px-1.5 py-1 rounded text-[10px] font-mono transition-all ${
              selectedDepth === p.depth
                ? 'bg-sky-500 text-white font-bold shadow-sm'
                : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300'
            }`}
          >
            {p.depth}m
          </button>
        ))}
      </div>
    </div>
  );
};
