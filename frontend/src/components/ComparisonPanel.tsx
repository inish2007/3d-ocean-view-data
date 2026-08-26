import React from 'react';
import {
  Scale,
  Database,
  Radio,
  AlertCircle,
  Info,
  MapPin
} from 'lucide-react';
import { useOceanStore } from '../store/useOceanStore';

export const ComparisonPanel: React.FC = () => {
  const { comparisonData, isComparisonLoading, comparisonError } = useOceanStore();

  if (isComparisonLoading) {
    return (
      <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-300">
        <div className="w-8 h-8 border-2 border-sky-400 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-mono text-slate-400">Computing spatial nearest neighbor comparison...</span>
      </div>
    );
  }

  if (comparisonError) {
    return (
      <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-800 text-xs text-rose-300 flex items-start gap-2">
        <AlertCircle size={15} className="shrink-0 mt-0.5" />
        <div>
          <div className="font-semibold text-rose-200">Comparison Unavailable</div>
          <div>{comparisonError}</div>
        </div>
      </div>
    );
  }

  if (!comparisonData) {
    return (
      <div className="text-center py-8 text-xs text-slate-400">
        Select an Argo float marker to compare model vs in-situ observation.
      </div>
    );
  }

  const { model, observation, comparison } = comparisonData;
  const delta = comparison.difference;
  const isWarmer = delta != null && delta > 0;
  const isMatch = delta != null && Math.abs(delta) < 0.25;

  return (
    <div className="space-y-3">
      {/* Primary Delta Discrepancy Card */}
      <div className={`p-3.5 rounded-xl border backdrop-blur-md shadow-lg transition-all ${
        isMatch
          ? 'bg-emerald-950/40 border-emerald-500/40'
          : isWarmer
          ? 'bg-amber-950/40 border-amber-500/40'
          : 'bg-cyan-950/40 border-cyan-500/40'
      }`}>
        <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
          <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-200">
            <Scale size={13} className="text-sky-400" />
            Model - Observation Delta
          </span>
          <span className="font-mono text-[10px] bg-slate-900/80 px-1.5 py-0.5 rounded border border-slate-700">
            Depth: {observation.depth.toFixed(1)}m
          </span>
        </div>

        <div className="flex items-baseline justify-between my-1">
          <div className="flex items-baseline gap-2">
            <span className={`text-3xl font-black font-mono tracking-tight ${
              isMatch
                ? 'text-emerald-400'
                : isWarmer
                ? 'text-amber-400'
                : 'text-cyan-400'
            }`}>
              {delta != null ? `${delta > 0 ? '+' : ''}${delta.toFixed(2)}` : '--'}
            </span>
            <span className="text-sm font-bold text-slate-300">°C</span>
          </div>

          <div className="text-right text-[11px] font-mono text-slate-300">
            <div>Abs Error: <span className="text-white font-semibold">{comparison.absolute_difference != null ? `${comparison.absolute_difference.toFixed(2)}°C` : '--'}</span></div>
            <div>Variance: <span className="text-white font-semibold">{comparison.percent_difference != null ? `${comparison.percent_difference.toFixed(1)}%` : '--'}</span></div>
          </div>
        </div>

        {/* Visual Deviation Gradient Scale */}
        <div className="mt-2 pt-2 border-t border-slate-800/80">
          <div className="h-1.5 w-full bg-slate-800 rounded-full relative overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                isMatch ? 'bg-emerald-400' : isWarmer ? 'bg-amber-400' : 'bg-cyan-400'
              }`}
              style={{
                width: `${Math.min(100, Math.max(5, (comparison.absolute_difference ?? 0.5) * 40))}%`,
              }}
            />
          </div>
          <div className="flex justify-between text-[9px] font-mono text-slate-400 mt-1">
            <span>Obs: {observation.value != null ? `${observation.value.toFixed(2)}°C` : '--'}</span>
            <span className="font-semibold text-slate-300">Δ = {delta != null ? `${delta > 0 ? '+' : ''}${delta.toFixed(2)}°C` : '--'}</span>
            <span>Model: {model.value.toFixed(2)}°C</span>
          </div>
        </div>
      </div>

      {/* Side-by-Side Dual Layer Breakdown */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        {/* Model Layer Box (NOAA Satellite SST) */}
        <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-400 mb-1">
              <Database size={12} />
              <span>Model Layer</span>
            </div>
            <div className="text-[10px] text-slate-400 font-mono mb-2">
              NOAA ERDDAP OISST
            </div>
            <div className="text-xl font-bold font-mono text-white mb-2">
              {model.value.toFixed(2)} <span className="text-xs font-normal text-slate-400">°C</span>
            </div>
          </div>

          <div className="text-[10px] font-mono text-slate-400 space-y-0.5 border-t border-slate-800/80 pt-1.5">
            <div className="flex items-center gap-1 truncate">
              <MapPin size={10} className="text-slate-500 shrink-0" />
              <span>{model.latitude}°N, {model.longitude}°E</span>
            </div>
            <div className="text-slate-500">
              Proximity: <span className="text-slate-300">{model.distance_km} km</span>
            </div>
          </div>
        </div>

        {/* Observation Layer Box (In-Situ Argo Float) */}
        <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-400 mb-1">
              <Radio size={12} />
              <span>In-Situ Obs</span>
            </div>
            <div className="text-[10px] text-slate-400 font-mono mb-2">
              Argo Float #{observation.float_id}
            </div>
            <div className="text-xl font-bold font-mono text-white mb-2">
              {observation.value != null ? observation.value.toFixed(2) : '--'}{' '}
              <span className="text-xs font-normal text-slate-400">°C</span>
            </div>
          </div>

          <div className="text-[10px] font-mono text-slate-400 space-y-0.5 border-t border-slate-800/80 pt-1.5">
            <div className="flex justify-between">
              <span>Depth:</span>
              <span className="text-sky-300 font-semibold">{observation.depth.toFixed(1)}m</span>
            </div>
            <div className="flex justify-between">
              <span>Salinity:</span>
              <span className="text-slate-200">{observation.salinity != null ? `${observation.salinity.toFixed(2)} PSU` : '--'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Scientific Oceanographic Analysis Explanation */}
      <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] text-slate-300 flex items-start gap-2">
        <Info size={14} className="text-sky-400 shrink-0 mt-0.5" />
        <div className="leading-relaxed text-slate-300">
          <span className="font-semibold text-white">Scientific Context: </span>
          {comparison.analysis}
        </div>
      </div>
    </div>
  );
};
