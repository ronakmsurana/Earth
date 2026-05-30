import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useSeason } from '../context/SeasonContext';

export function SeasonDisplay() {
  const { season, date, dayOfYear } = useSeason();

  return (
    <div className="season-display">
      <AnimatePresence mode="wait">
        <motion.div
          key={season.name}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 20 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <div
            className="season-label"
            style={{
              background: `linear-gradient(135deg, ${season.gradient[0]} 0%, ${season.gradient[1]} 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            {season.emoji} {season.name}
          </div>
        </motion.div>
      </AnimatePresence>
      <div className="season-date">
        {date.monthName} {date.day} &middot; Day {Math.floor(dayOfYear) + 1} of 365
      </div>
      <div className="season-subtitle">
        Northern Hemisphere
      </div>
    </div>
  );
}

export function SolarInfoPanel() {
  const { solarDeclination, daylightHours, selectedLatitude } = useSeason();

  const declinationStr = solarDeclination > 0
    ? `${solarDeclination.toFixed(1)}° N`
    : `${Math.abs(solarDeclination).toFixed(1)}° S`;

  return (
    <motion.div
      className="solar-info-panel glass-panel"
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.3, duration: 0.6 }}
    >
      <div className="solar-info-row">
        <span className="solar-info-label">Declination</span>
        <span className="solar-info-value highlight">{declinationStr}</span>
      </div>
      <div className="solar-info-row">
        <span className="solar-info-label">Daylight</span>
        <span className="solar-info-value">{daylightHours.toFixed(1)}h</span>
      </div>
      <div className="solar-info-row">
        <span className="solar-info-label">Latitude</span>
        <span className="solar-info-value">{selectedLatitude}°</span>
      </div>
      <div className="solar-info-row">
        <span className="solar-info-label">Tilt</span>
        <span className="solar-info-value">23.5°</span>
      </div>
    </motion.div>
  );
}
