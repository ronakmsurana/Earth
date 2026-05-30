import React, { Suspense } from 'react';
import { motion } from 'motion/react';
import { SeasonProvider, useSeason } from './context/SeasonContext';
import SolarSystem from './components/SolarSystem';
import LatitudeView from './components/LatitudeView';
import TimelineControl from './components/TimelineControl';
import { SeasonDisplay, SolarInfoPanel } from './components/SeasonInfo';
import DaylightGraph from './components/DaylightGraph';
import './index.css';

function HeatmapLegend() {
  const { showHeatmap } = useSeason();
  if (!showHeatmap) return null;

  return (
    <motion.div
      className="heatmap-legend"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.4 }}
    >
      <span style={{ fontSize: '8px', color: 'rgba(255,255,255,0.4)', letterSpacing: '0.1em' }}>MAX</span>
      <div className="heatmap-bar" />
      <span style={{ fontSize: '8px', color: 'rgba(255,255,255,0.4)', letterSpacing: '0.1em' }}>MIN</span>
    </motion.div>
  );
}

function ToggleButtons() {
  const {
    showHeatmap,
    setShowHeatmap,
    showDaylight,
    setShowDaylight,
    showLatitudeView,
    setShowLatitudeView,
  } = useSeason();

  return (
    <div className="toggle-group">
      <button
        className={`toggle-btn ${showLatitudeView ? 'active' : ''}`}
        onClick={() => setShowLatitudeView(!showLatitudeView)}
        id="toggle-latitude-view"
      >
        <span className="icon">🌍</span>
        Latitude View
      </button>
      <button
        className={`toggle-btn ${showHeatmap ? 'active' : ''}`}
        onClick={() => setShowHeatmap(!showHeatmap)}
        id="toggle-heatmap"
      >
        <span className="icon">🌡️</span>
        Heat Map
      </button>
      <button
        className={`toggle-btn ${showDaylight ? 'active' : ''}`}
        onClick={() => setShowDaylight(!showDaylight)}
        id="toggle-daylight"
      >
        <span className="icon">☀️</span>
        Daylight
      </button>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="loading-screen">
      <div className="loading-title">Cosmic Observatory</div>
      <div className="loading-bar-container">
        <motion.div
          className="loading-bar"
          initial={{ width: '0%' }}
          animate={{ width: '100%' }}
          transition={{ duration: 2, ease: 'easeInOut' }}
        />
      </div>
      <p style={{
        marginTop: '16px',
        fontSize: '11px',
        color: 'rgba(255,255,255,0.3)',
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
      }}>
        Loading Earth textures...
      </p>
    </div>
  );
}

function CameraModeSelector() {
  const { cameraMode, setCameraMode } = useSeason();

  const modes = [
    { id: 'sun', icon: '☀️', label: 'Sun' },
    { id: 'earth', icon: '🌍', label: 'Earth' },
    { id: 'free', icon: '🎥', label: 'Free' },
  ];

  return (
    <div className="camera-mode-selector">
      <div className="camera-mode-label">Camera</div>
      <div className="camera-mode-buttons">
        {modes.map(mode => (
          <button
            key={mode.id}
            className={`camera-mode-btn ${cameraMode === mode.id ? 'active' : ''}`}
            onClick={() => setCameraMode(mode.id)}
            id={`camera-${mode.id}`}
          >
            <span className="camera-mode-icon">{mode.icon}</span>
            <span className="camera-mode-text">{mode.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function AppContent() {
  return (
    <div className="app-container">
      {/* Full-viewport 3D canvas */}
      <div className="canvas-container">
        <Suspense fallback={<LoadingScreen />}>
          <SolarSystem />
        </Suspense>
      </div>

      {/* UI Overlay */}
      <div className="ui-overlay">
        {/* Top bar: season info + toggles */}
        <div className="top-bar">
          <SeasonDisplay />
          <ToggleButtons />
        </div>

        {/* Camera mode selector */}
        <CameraModeSelector />

        {/* Latitude view (picture-in-picture) */}
        <Suspense fallback={null}>
          <LatitudeView />
        </Suspense>

        {/* Solar info panel (bottom-right) */}
        <SolarInfoPanel />

        {/* Daylight graph */}
        <DaylightGraph />

        {/* Heatmap legend */}
        <HeatmapLegend />

        {/* Timeline scrubber */}
        <TimelineControl />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <SeasonProvider>
      <AppContent />
    </SeasonProvider>
  );
}
