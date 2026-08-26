import React, { useState, useEffect } from 'react';
import { Clock, Play, Pause, SkipBack, SkipForward, Calendar } from 'lucide-react';
import { useOceanStore } from '../store/useOceanStore';

export const TimeControl: React.FC = () => {
  const {
    selectedTime,
    setSelectedTime,
    timelineData,
    fetchTimeline,
    sstData,
    isLoading
  } = useOceanStore();

  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    fetchTimeline();
  }, [fetchTimeline]);

  // Current active date string
  const activeTimestamp = selectedTime || sstData?.timestamp || timelineData?.latest_sst_time || '2026-08-06T12:00:00';
  const displayDate = new Date(activeTimestamp).toUTCString().replace(' 00:00:00 GMT', '').replace(' 12:00:00 GMT', ' (12:00 UTC)');

  const timestamps = timelineData?.sst_timestamps || [activeTimestamp];
  const currentIndex = timestamps.indexOf(activeTimestamp);

  // Play animation loop across available frames
  useEffect(() => {
    if (!isPlaying || timestamps.length <= 1) return;

    const timer = setInterval(() => {
      const nextIdx = (currentIndex + 1) % timestamps.length;
      setSelectedTime(timestamps[nextIdx]);
    }, 2500);

    return () => clearInterval(timer);
  }, [isPlaying, currentIndex, timestamps, setSelectedTime]);

  const handleStepPrev = () => {
    if (timestamps.length === 0) return;
    const prevIdx = (currentIndex - 1 + timestamps.length) % timestamps.length;
    setSelectedTime(timestamps[prevIdx]);
  };

  const handleStepNext = () => {
    if (timestamps.length === 0) return;
    const nextIdx = (currentIndex + 1) % timestamps.length;
    setSelectedTime(timestamps[nextIdx]);
  };

  return (
    <div className="bg-slate-900/85 backdrop-blur-md border border-slate-700/60 rounded-xl p-3 shadow-2xl text-slate-100 min-w-[280px]">
      {/* Header */}
      <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-800">
        <div className="flex items-center gap-1.5">
          <Clock size={14} className="text-sky-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
            Temporal Timeline
          </span>
        </div>
        <div className="flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
          <Calendar size={11} />
          <span>Real SST Product</span>
        </div>
      </div>

      {/* Date Readout */}
      <div className="mb-2">
        <div className="text-[10px] text-slate-400">Active Timestamp:</div>
        <div className="text-xs font-mono font-bold text-white truncate flex items-center gap-2">
          <span>{displayDate}</span>
          {isLoading && (
            <span className="text-[10px] text-sky-400 animate-pulse font-normal">
              syncing...
            </span>
          )}
        </div>
      </div>

      {/* Scrub Controls */}
      <div className="flex items-center gap-1.5 pt-1">
        <button
          type="button"
          onClick={handleStepPrev}
          disabled={timestamps.length <= 1}
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors disabled:opacity-40"
          title="Previous time step"
        >
          <SkipBack size={13} />
        </button>

        <button
          type="button"
          onClick={() => setIsPlaying(!isPlaying)}
          disabled={timestamps.length <= 1}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
            isPlaying
              ? 'bg-amber-600/30 border border-amber-500 text-amber-200'
              : 'bg-sky-600/30 border border-sky-500/60 hover:bg-sky-600/50 text-white'
          } disabled:opacity-40`}
        >
          {isPlaying ? <Pause size={13} /> : <Play size={13} />}
          <span>{isPlaying ? 'Pause' : 'Play Timeline'}</span>
        </button>

        <button
          type="button"
          onClick={handleStepNext}
          disabled={timestamps.length <= 1}
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors disabled:opacity-40"
          title="Next time step"
        >
          <SkipForward size={13} />
        </button>
      </div>

      {/* In-Situ Sampling Window Note */}
      <div className="mt-2 text-[10px] text-slate-400 flex items-center justify-between border-t border-slate-800 pt-1.5">
        <span>Argo In-situ Window:</span>
        <span className="font-mono text-slate-300">Jan 01 - Jan 14, 2024</span>
      </div>
    </div>
  );
};
