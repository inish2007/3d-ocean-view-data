import React from 'react';
import { useOceanStore } from '../store/useOceanStore';

export const ColorScaleLegend: React.FC = () => {
  const {
    selectedVariable,
    sstData,
    salinityData,
    chlorophyllData,
    currentsData,
  } = useOceanStore();

  let title = 'Sea Surface Temperature';
  let unit = '°C';
  let source = 'NOAA ERDDAP OISST';
  let minVal = 25.5;
  let maxVal = 31.0;
  let meanVal = 29.2;
  let gradientCss =
    'linear-gradient(to right, rgb(15, 32, 95), rgb(20, 110, 180), rgb(30, 180, 190), rgb(46, 204, 113), rgb(241, 196, 15), rgb(230, 126, 34), rgb(231, 76, 60))';

  if (selectedVariable === 'sst') {
    minVal = sstData?.stats?.min ?? 25.5;
    maxVal = sstData?.stats?.max ?? 31.0;
    meanVal = sstData?.stats?.mean ?? 29.2;
  } else if (selectedVariable === 'salinity') {
    title = 'Practical Salinity';
    unit = 'PSU';
    source = 'Argo In-Situ Calibrated';
    minVal = salinityData?.stats?.min ?? 31.0;
    maxVal = salinityData?.stats?.max ?? 36.5;
    meanVal = salinityData?.stats?.mean ?? 33.8;
    gradientCss =
      'linear-gradient(to right, rgb(100, 220, 240), rgb(30, 170, 240), rgb(20, 90, 200), rgb(10, 30, 120))';
  } else if (selectedVariable === 'chlorophyll') {
    title = 'Chlorophyll-a Concentration';
    unit = 'mg/m³';
    source = 'Copernicus Sentinel-3';
    minVal = chlorophyllData?.stats?.min ?? 0.05;
    maxVal = chlorophyllData?.stats?.max ?? 2.5;
    meanVal = chlorophyllData?.stats?.mean ?? 0.45;
    gradientCss =
      'linear-gradient(to right, rgb(25, 40, 100), rgb(35, 180, 200), rgb(46, 204, 113), rgb(180, 230, 30), rgb(250, 200, 20))';
  } else if (selectedVariable === 'currents') {
    title = 'Surface Current Velocity';
    unit = 'm/s';
    source = 'OSCAR / HYCOM';
    minVal = currentsData?.stats?.min ?? 0.05;
    maxVal = currentsData?.stats?.max ?? 1.2;
    meanVal = currentsData?.stats?.mean ?? 0.48;
    gradientCss =
      'linear-gradient(to right, rgb(25, 50, 150), rgb(50, 200, 255), rgb(230, 50, 180), rgb(255, 230, 50))';
  }

  const mid1 = (minVal + (meanVal - minVal) / 2).toFixed(selectedVariable === 'chlorophyll' ? 2 : 1);
  const mid2 = (meanVal + (maxVal - meanVal) / 2).toFixed(selectedVariable === 'chlorophyll' ? 2 : 1);

  return (
    <div className="bg-slate-900/85 backdrop-blur-md border border-slate-700/60 rounded-xl p-3 shadow-2xl text-slate-100 min-w-[280px]">
      <div className="flex items-center justify-between mb-1.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
          {title} ({unit})
        </div>
        <span className="text-[10px] text-slate-400 font-mono">
          {source}
        </span>
      </div>

      {/* Gradient Color Bar */}
      <div
        className="h-3 w-full rounded-md shadow-inner border border-slate-700/50"
        style={{ background: gradientCss }}
      />

      {/* Axis Tick Values */}
      <div className="flex justify-between items-center text-[10px] font-mono text-slate-300 mt-1.5 px-0.5">
        <span className="text-blue-300 font-semibold">{minVal.toFixed(selectedVariable === 'chlorophyll' ? 2 : 1)}{unit}</span>
        <span className="text-cyan-300">{mid1}{unit}</span>
        <span className="text-amber-300 font-semibold">{meanVal.toFixed(selectedVariable === 'chlorophyll' ? 2 : 1)}{unit} (avg)</span>
        <span className="text-orange-300">{mid2}{unit}</span>
        <span className="text-rose-400 font-semibold">{maxVal.toFixed(selectedVariable === 'chlorophyll' ? 2 : 1)}{unit}</span>
      </div>
    </div>
  );
};
