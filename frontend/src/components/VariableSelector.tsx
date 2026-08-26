import React from 'react';
import {
  Thermometer,
  Droplets,
  Sprout,
  Navigation,
  Layers,
  Sparkles,
  type LucideIcon
} from 'lucide-react';
import { useOceanStore } from '../store/useOceanStore';
import type { VariableType } from '../types/ocean';

interface VariableOption {
  id: VariableType;
  name: string;
  unit: string;
  source: string;
  icon: LucideIcon;
  color: string;
  badgeColor: string;
  description: string;
}

const VARIABLES: VariableOption[] = [
  {
    id: 'sst',
    name: 'Sea Surface Temp',
    unit: '°C',
    source: 'NOAA ERDDAP OISST',
    icon: Thermometer,
    color: 'text-amber-400',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    description: 'High-res satellite thermal infrared skin temperature.',
  },
  {
    id: 'salinity',
    name: 'Practical Salinity',
    unit: 'PSU',
    source: 'Argo In-situ Calibrated',
    icon: Droplets,
    color: 'text-sky-400',
    badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
    description: 'Haline stratification and freshwater runoff dynamics.',
  },
  {
    id: 'chlorophyll',
    name: 'Chlorophyll-a',
    unit: 'mg/m³',
    source: 'Copernicus Sentinel-3',
    icon: Sprout,
    color: 'text-emerald-400',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    description: 'Phytoplankton blooms & primary productivity.',
  },
  {
    id: 'currents',
    name: 'Ocean Currents',
    unit: 'm/s',
    source: 'OSCAR / HYCOM',
    icon: Navigation,
    color: 'text-indigo-400',
    badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
    description: 'Monsoon drift & circulation velocity vectors.',
  },
];

export const VariableSelector: React.FC = () => {
  const { selectedVariable, setSelectedVariable, isLoading } = useOceanStore();

  return (
    <div className="bg-slate-900/85 backdrop-blur-md border border-slate-700/60 rounded-xl p-3 shadow-2xl text-slate-100 min-w-[280px]">
      <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-800">
        <div className="flex items-center gap-1.5">
          <Layers size={14} className="text-sky-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
            Ocean Variables
          </span>
        </div>
        {isLoading ? (
          <span className="flex items-center gap-1 text-[10px] font-mono text-sky-400 animate-pulse">
            <Sparkles size={11} /> Loading...
          </span>
        ) : (
          <span className="text-[10px] font-mono text-slate-400">4 Layers Active</span>
        )}
      </div>

      <div className="space-y-1.5">
        {VARIABLES.map((v) => {
          const isSelected = selectedVariable === v.id;
          const Icon = v.icon;

          return (
            <button
              key={v.id}
              type="button"
              onClick={() => setSelectedVariable(v.id)}
              className={`w-full flex items-center justify-between p-2 rounded-lg text-left transition-all ${
                isSelected
                  ? 'bg-sky-600/30 border border-sky-500/80 shadow-md'
                  : 'bg-slate-800/40 hover:bg-slate-800/80 border border-transparent text-slate-300'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`p-1.5 rounded-lg ${
                    isSelected ? 'bg-sky-500/30 text-sky-300' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  <Icon size={14} className={v.color} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-xs font-semibold truncate ${
                        isSelected ? 'text-white font-bold' : 'text-slate-200'
                      }`}
                    >
                      {v.name}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">({v.unit})</span>
                  </div>
                  <div className="text-[9px] text-slate-400 truncate">{v.source}</div>
                </div>
              </div>

              {isSelected && (
                <div className="w-1.5 h-1.5 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
