# 🌍 Cosmic Observatory — Earth's Seasons Visualized

An immersive, interactive 3D web experience that demonstrates how Earth's **23.5° axial tilt** and orbital position around the Sun create the four seasons. Built with React Three Fiber.

---

## ✨ Features

### Core Physics
- **Sun-Earth System** — Central Sun with animated corona shader, Earth orbiting at realistic relative scale
- **Fixed Axial Tilt** — Earth maintains a constant 23.5° tilt in absolute 3D space throughout its orbit (physically accurate)
- **Solar Declination** — Mathematically computed for any day of the year
- **Highlighted Central Sun Ray** — Prominent glowing beam from Sun to Earth with pulsing glow tube

### Interactive Controls
- **Timeline Scrubber** — Drag through 365 days of the year with month markers and equinox/solstice indicators
- **Play/Pause** — Auto-advance through the year at 1×, 2×, 5×, or 10× speed
- **3 Camera Modes** — Sun view (overview), Earth view (close-up), Free camera (full pan/zoom/rotate)
- **Toggle Panels** — Show/hide latitude view, heatmap overlay, and daylight graph

### Visualizations
- **🌡️ Solar Intensity Heatmap** — Shader-based color overlay showing energy received per latitude
- **🌗 Day/Night Terminator** — Smooth twilight blending with city lights on the dark side
- **☀️ Daylight Hours Graph** — Interactive SVG chart showing hours of sunlight across 365 days for any latitude (7 presets including Arctic, Tropics, Equator)
- **🔬 Latitude Analysis View** — Picture-in-picture inset globe with latitude lines, parallel sun rays, subsolar point marker, and terminator line
- **Latitude Lines** — Arctic/Antarctic Circles, Tropics of Cancer/Capricorn, and Equator drawn on both main and analysis globes

### Design
- **Cinematic Dark Theme** — Deep space blacks with cyan, amber, and violet accents
- **Glassmorphism UI** — Frosted glass panels with backdrop-blur and subtle glow effects
- **Premium Typography** — Inter + Space Grotesk from Google Fonts
- **Smooth Animations** — Motion (Framer Motion) for UI transitions, custom shaders for 3D effects
- **Responsive Layout** — Adapts to desktop and tablet viewports

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Build Tool | [Vite](https://vite.dev/) |
| Framework | [React 18](https://react.dev/) |
| 3D Engine | [@react-three/fiber](https://r3f.docs.pmnd.rs/) + [@react-three/drei](https://drei.docs.pmnd.rs/) |
| 3D Library | [Three.js](https://threejs.org/) |
| UI Animation | [Motion](https://motion.dev/) (formerly Framer Motion) |
| Styling | Vanilla CSS with custom properties |
| Fonts | Google Fonts (Inter, Space Grotesk) |
| Earth Textures | NASA Blue Marble (via three-globe CDN) |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ and npm

### Install & Run

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Production Build

```bash
npm run build
npm run preview
```

---

## 📁 Project Structure

```
src/
├── main.jsx                       # Entry point
├── App.jsx                        # Layout orchestrator
├── index.css                      # Design system & all styles
├── context/
│   └── SeasonContext.jsx           # Shared state + astronomy math
└── components/
    ├── SolarSystem.jsx            # Main 3D scene + camera controller
    ├── Earth.jsx                  # Earth with day/night shader
    ├── Sun.jsx                    # Sun with corona glow shader
    ├── SunRays.jsx                # Sun-to-Earth light rays
    ├── Atmosphere.jsx             # Fresnel atmosphere shell
    ├── OrbitPath.jsx              # Orbital trajectory ring
    ├── LatitudeView.jsx           # Inset PiP globe analysis
    ├── TimelineControl.jsx        # Year scrubber + play controls
    ├── SeasonInfo.jsx             # Season display + solar data panel
    └── DaylightGraph.jsx          # SVG daylight hours chart
```

---

## 🔬 How It Works

### Axial Tilt Physics

Earth's 23.5° axial tilt is applied as a **constant rotation in world space**. The Earth's orbital position is computed via trigonometry and applied as a translation only — no rotation on the orbit group. This ensures the tilt direction remains fixed relative to the stars (pointing at "galactic north") regardless of orbital position, exactly as it works in reality.

```
Earth position = (cos(θ) × R, 0, sin(θ) × R)
Tilt rotation  = constant [0, 0, 23.5°]  ← never changes
```

### Solar Declination

The angle of the Sun above/below Earth's equator is calculated as:

```
declination = 23.5° × sin(2π/365 × (day - 81))
```

This drives the subsolar point, heatmap intensity, daylight hours calculation, and terminator line position.

### Daylight Hours

For any latitude φ and solar declination δ:

```
cos(H) = -tan(φ) × tan(δ)
daylight = 2H × 12/π hours
```

Special cases: `cos(H) < -1` → midnight sun (24h), `cos(H) > 1` → polar night (0h).

---

## 🎨 Credits

- **Earth Textures** — NASA Blue Marble / Earth at Night (public domain)
- **Texture CDN** — [three-globe](https://github.com/vasturiano/three-globe)
- **Fonts** — [Inter](https://rsms.me/inter/) by Rasmus Andersson, [Space Grotesk](https://floriankarsten.github.io/space-grotesk/) by Florian Karsten

---

## 📄 License

MIT
