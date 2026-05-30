import React, { createContext, useContext, useState, useCallback, useRef } from 'react';

const SeasonContext = createContext(null);

// Astronomical constants
const AXIAL_TILT_DEG = 23.5;
const AXIAL_TILT_RAD = (AXIAL_TILT_DEG * Math.PI) / 180;

// Day-of-year for key dates (approximate)
const VERNAL_EQUINOX = 79;    // March 20
const SUMMER_SOLSTICE = 172;   // June 21
const AUTUMNAL_EQUINOX = 266;  // September 23
const WINTER_SOLSTICE = 355;   // December 21

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function dayToDate(dayOfYear) {
  let remaining = Math.floor(dayOfYear);
  let month = 0;
  for (let i = 0; i < 12; i++) {
    if (remaining < MONTH_DAYS[i]) {
      month = i;
      break;
    }
    remaining -= MONTH_DAYS[i];
    if (i === 11) month = 11;
  }
  const day = Math.max(1, remaining + 1);
  return { month, day, monthName: MONTH_FULL[month], monthShort: MONTHS[month] };
}

function getSeason(dayOfYear) {
  if (dayOfYear >= VERNAL_EQUINOX && dayOfYear < SUMMER_SOLSTICE) {
    return { name: 'Spring', emoji: '🌸', gradient: ['#34d399', '#06b6d4'] };
  } else if (dayOfYear >= SUMMER_SOLSTICE && dayOfYear < AUTUMNAL_EQUINOX) {
    return { name: 'Summer', emoji: '☀️', gradient: ['#ffaa00', '#ff6b6b'] };
  } else if (dayOfYear >= AUTUMNAL_EQUINOX && dayOfYear < WINTER_SOLSTICE) {
    return { name: 'Autumn', emoji: '🍂', gradient: ['#ff6b9d', '#8b5cf6'] };
  } else {
    return { name: 'Winter', emoji: '❄️', gradient: ['#06b6d4', '#8b5cf6'] };
  }
}

// Calculate the solar declination angle for a given day
function getSolarDeclination(dayOfYear) {
  // Solar declination = 23.5° * sin(360/365 * (dayOfYear - 81))
  // Day 81 = March 22 (approx vernal equinox)
  return AXIAL_TILT_DEG * Math.sin(((2 * Math.PI) / 365) * (dayOfYear - 81));
}

// Calculate daylight hours for a given latitude and day
function getDaylightHours(latitudeDeg, dayOfYear) {
  const declination = getSolarDeclination(dayOfYear);
  const latRad = (latitudeDeg * Math.PI) / 180;
  const declRad = (declination * Math.PI) / 180;

  // Hour angle at sunrise/sunset
  const cosHourAngle = -Math.tan(latRad) * Math.tan(declRad);

  if (cosHourAngle < -1) return 24; // Midnight sun
  if (cosHourAngle > 1) return 0;   // Polar night

  const hourAngle = Math.acos(cosHourAngle);
  return (2 * hourAngle * 12) / Math.PI;
}

// Get orbital angle from day of year (0 = vernal equinox position)
function getOrbitalAngle(dayOfYear) {
  // Earth's orbit: 0 at vernal equinox, going counterclockwise (as seen from above North Pole)
  return ((dayOfYear - VERNAL_EQUINOX) / 365) * 2 * Math.PI;
}

export function SeasonProvider({ children }) {
  const [dayOfYear, setDayOfYear] = useState(172); // Start at summer solstice
  const [isPlaying, setIsPlaying] = useState(false);
  const [playSpeed, setPlaySpeed] = useState(1);
  const [selectedLatitude, setSelectedLatitude] = useState(45);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [showDaylight, setShowDaylight] = useState(true);
  const [showLatitudeView, setShowLatitudeView] = useState(true);
  const [cameraMode, setCameraMode] = useState('earth'); // 'earth' | 'sun' | 'free'

  const date = dayToDate(dayOfYear);
  const season = getSeason(dayOfYear);
  const solarDeclination = getSolarDeclination(dayOfYear);
  const orbitalAngle = getOrbitalAngle(dayOfYear);
  const daylightHours = getDaylightHours(selectedLatitude, dayOfYear);

  const togglePlay = useCallback(() => setIsPlaying(prev => !prev), []);

  const value = {
    dayOfYear,
    setDayOfYear,
    isPlaying,
    setIsPlaying,
    togglePlay,
    playSpeed,
    setPlaySpeed,
    selectedLatitude,
    setSelectedLatitude,
    showHeatmap,
    setShowHeatmap,
    showDaylight,
    setShowDaylight,
    showLatitudeView,
    setShowLatitudeView,
    cameraMode,
    setCameraMode,
    date,
    season,
    solarDeclination,
    orbitalAngle,
    daylightHours,
    // Constants
    AXIAL_TILT_RAD,
    AXIAL_TILT_DEG,
    VERNAL_EQUINOX,
    SUMMER_SOLSTICE,
    AUTUMNAL_EQUINOX,
    WINTER_SOLSTICE,
    MONTHS,
    // Utility functions
    getDaylightHours,
    getSolarDeclination,
    getOrbitalAngle,
  };

  return (
    <SeasonContext.Provider value={value}>
      {children}
    </SeasonContext.Provider>
  );
}

export function useSeason() {
  const ctx = useContext(SeasonContext);
  if (!ctx) throw new Error('useSeason must be used within SeasonProvider');
  return ctx;
}

export default SeasonContext;
