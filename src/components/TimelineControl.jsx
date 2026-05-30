import React, { useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useSeason } from '../context/SeasonContext';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

// Cumulative days for month start positions
const MONTH_STARTS = MONTH_DAYS.reduce((acc, d, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + MONTH_DAYS[i - 1]);
  return acc;
}, []);

// Key astronomical events
const MARKERS = [
  { day: 79, label: 'Vernal Eq.', type: 'equinox' },
  { day: 172, label: 'Summer Sol.', type: 'solstice' },
  { day: 266, label: 'Autumnal Eq.', type: 'equinox' },
  { day: 355, label: 'Winter Sol.', type: 'solstice' },
];

export default function TimelineControl() {
  const {
    dayOfYear,
    setDayOfYear,
    isPlaying,
    togglePlay,
    playSpeed,
    setPlaySpeed,
    date,
    season,
  } = useSeason();

  const handleScrub = useCallback((e) => {
    setDayOfYear(parseFloat(e.target.value));
  }, [setDayOfYear]);

  const fillPercent = (dayOfYear / 365) * 100;

  // Current month index
  const currentMonthIndex = useMemo(() => {
    let remaining = Math.floor(dayOfYear);
    for (let i = 0; i < 12; i++) {
      if (remaining < MONTH_DAYS[i]) return i;
      remaining -= MONTH_DAYS[i];
    }
    return 11;
  }, [dayOfYear]);

  return (
    <div className="timeline-container">
      {/* Controls row */}
      <div className="timeline-controls">
        {/* Play/Pause */}
        <motion.button
          className="play-btn"
          onClick={togglePlay}
          whileTap={{ scale: 0.9 }}
          id="play-pause-btn"
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? '⏸' : '▶'}
        </motion.button>

        {/* Speed controls */}
        <div className="speed-control">
          {[1, 2, 5, 10].map(speed => (
            <button
              key={speed}
              className={`speed-btn ${playSpeed === speed ? 'active' : ''}`}
              onClick={() => setPlaySpeed(speed)}
              id={`speed-${speed}x`}
            >
              {speed}×
            </button>
          ))}
        </div>

        {/* Date display */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${date.monthName}-${date.day}`}
            className="timeline-date-display"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.15 }}
          >
            {date.monthName} {date.day} &nbsp;
            <span style={{ opacity: 0.5, fontSize: '11px' }}>
              {season.emoji} {season.name}
            </span>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Scrubber track */}
      <div className="timeline-scrubber">
        <div className="timeline-track">
          {/* Progress fill */}
          <div
            className="timeline-fill"
            style={{ width: `${fillPercent}%` }}
          />

          {/* Range input */}
          <input
            type="range"
            className="timeline-input"
            min="0"
            max="364"
            step="0.5"
            value={dayOfYear}
            onChange={handleScrub}
            id="timeline-scrubber"
            aria-label="Day of year"
          />

          {/* Astronomical markers */}
          <div className="timeline-markers">
            {MARKERS.map((marker, i) => (
              <div
                key={i}
                className={`timeline-marker ${marker.type}`}
                style={{ left: `${(marker.day / 365) * 100}%` }}
                title={marker.label}
              >
                <span className="timeline-marker-label">{marker.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Month labels */}
      <div className="timeline-months">
        {MONTHS.map((month, i) => (
          <span
            key={month}
            className={`timeline-month ${i === currentMonthIndex ? 'active' : ''}`}
          >
            {month}
          </span>
        ))}
      </div>
    </div>
  );
}
