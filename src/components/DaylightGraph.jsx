import React, { useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useSeason } from '../context/SeasonContext';

const PRESET_LATITUDES = [
  { lat: 66.5, label: 'Arctic 66.5°N' },
  { lat: 45, label: '45°N' },
  { lat: 23.5, label: 'Tropic 23.5°N' },
  { lat: 0, label: 'Equator' },
  { lat: -23.5, label: 'Tropic 23.5°S' },
  { lat: -45, label: '45°S' },
  { lat: -66.5, label: 'Antarctic 66.5°S' },
];

const SVG_WIDTH = 320;
const SVG_HEIGHT = 110;
const PADDING = { top: 10, right: 10, bottom: 20, left: 30 };
const PLOT_WIDTH = SVG_WIDTH - PADDING.left - PADDING.right;
const PLOT_HEIGHT = SVG_HEIGHT - PADDING.top - PADDING.bottom;

export default function DaylightGraph() {
  const {
    selectedLatitude,
    setSelectedLatitude,
    getDaylightHours,
    dayOfYear,
    showDaylight,
  } = useSeason();

  // Generate daylight curve data for 365 days
  const curveData = useMemo(() => {
    const points = [];
    for (let d = 0; d < 365; d += 2) {
      const hours = getDaylightHours(selectedLatitude, d);
      points.push({ day: d, hours });
    }
    return points;
  }, [selectedLatitude, getDaylightHours]);

  // Build SVG path
  const pathD = useMemo(() => {
    if (curveData.length === 0) return '';
    const xScale = (d) => PADDING.left + (d / 365) * PLOT_WIDTH;
    const yScale = (h) => PADDING.top + PLOT_HEIGHT - (h / 24) * PLOT_HEIGHT;

    let d = `M ${xScale(curveData[0].day)} ${yScale(curveData[0].hours)}`;
    for (let i = 1; i < curveData.length; i++) {
      d += ` L ${xScale(curveData[i].day)} ${yScale(curveData[i].hours)}`;
    }
    return d;
  }, [curveData]);

  // Area fill path (for gradient below line)
  const areaD = useMemo(() => {
    if (curveData.length === 0) return '';
    const xScale = (d) => PADDING.left + (d / 365) * PLOT_WIDTH;
    const yScale = (h) => PADDING.top + PLOT_HEIGHT - (h / 24) * PLOT_HEIGHT;

    let d = `M ${xScale(0)} ${PADDING.top + PLOT_HEIGHT}`;
    for (let i = 0; i < curveData.length; i++) {
      d += ` L ${xScale(curveData[i].day)} ${yScale(curveData[i].hours)}`;
    }
    d += ` L ${xScale(364)} ${PADDING.top + PLOT_HEIGHT} Z`;
    return d;
  }, [curveData]);

  // Current day indicator position
  const currentX = PADDING.left + (dayOfYear / 365) * PLOT_WIDTH;
  const currentHours = getDaylightHours(selectedLatitude, dayOfYear);
  const currentY = PADDING.top + PLOT_HEIGHT - (currentHours / 24) * PLOT_HEIGHT;

  if (!showDaylight) return null;

  return (
    <motion.div
      className="daylight-panel glass-panel"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 30 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="daylight-header">
        <span className="daylight-title">Daylight Hours</span>
        <motion.span
          className="daylight-latitude"
          key={selectedLatitude}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          {currentHours.toFixed(1)}h at {selectedLatitude}°
        </motion.span>
      </div>

      <div className="daylight-graph">
        <svg viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffaa00" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#ffaa00" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ffaa00" />
              <stop offset="50%" stopColor="#ff6b9d" />
              <stop offset="100%" stopColor="#ffaa00" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {[0, 6, 12, 18, 24].map(h => {
            const y = PADDING.top + PLOT_HEIGHT - (h / 24) * PLOT_HEIGHT;
            return (
              <g key={h}>
                <line
                  x1={PADDING.left}
                  y1={y}
                  x2={PADDING.left + PLOT_WIDTH}
                  y2={y}
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="0.5"
                />
                <text
                  x={PADDING.left - 4}
                  y={y + 3}
                  textAnchor="end"
                  fill="rgba(255,255,255,0.3)"
                  fontSize="7"
                  fontFamily="Inter, sans-serif"
                >
                  {h}h
                </text>
              </g>
            );
          })}

          {/* Month dividers */}
          {[0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334].map((d, i) => {
            const x = PADDING.left + (d / 365) * PLOT_WIDTH;
            return (
              <line
                key={d}
                x1={x}
                y1={PADDING.top}
                x2={x}
                y2={PADDING.top + PLOT_HEIGHT}
                stroke="rgba(255,255,255,0.04)"
                strokeWidth="0.5"
              />
            );
          })}

          {/* Area fill */}
          <path d={areaD} fill="url(#areaGradient)" />

          {/* Main curve */}
          <path
            d={pathD}
            fill="none"
            stroke="url(#lineGradient)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Current day vertical line */}
          <line
            x1={currentX}
            y1={PADDING.top}
            x2={currentX}
            y2={PADDING.top + PLOT_HEIGHT}
            stroke="#00e5ff"
            strokeWidth="1"
            opacity="0.5"
            strokeDasharray="2 2"
          />

          {/* Current day dot */}
          <circle
            cx={currentX}
            cy={currentY}
            r="3"
            fill="#00e5ff"
            stroke="#060610"
            strokeWidth="1.5"
          />

          {/* Glow around dot */}
          <circle
            cx={currentX}
            cy={currentY}
            r="6"
            fill="none"
            stroke="#00e5ff"
            strokeWidth="0.5"
            opacity="0.3"
          />
        </svg>
      </div>

      {/* Latitude presets */}
      <div className="daylight-selector">
        {PRESET_LATITUDES.map(({ lat, label }) => (
          <button
            key={lat}
            className={`lat-chip ${selectedLatitude === lat ? 'active' : ''}`}
            onClick={() => setSelectedLatitude(lat)}
            id={`lat-${lat}`}
          >
            {label}
          </button>
        ))}
      </div>
    </motion.div>
  );
}
