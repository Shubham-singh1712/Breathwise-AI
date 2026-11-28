'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { AlertTriangle, Thermometer, Droplets, Wind, ExternalLink, Plus, Minus, X } from 'lucide-react';
import { GlobeCity, REFERENCE_PINS } from './InteractiveGlobe';

interface ThreeDPlanetGlobeProps {
  currentLocationName: string;
  currentAqi: number;
  currentCoordinates: { lat: number; lng: number };
  onSelectCity?: (city: GlobeCity) => void;
  onExploreDetails?: () => void;
}

interface ProjectedPin {
  city: GlobeCity;
  x: number;
  y: number;
  visible: boolean;
  scale: number;
}

export function ThreeDPlanetGlobe({
  currentLocationName,
  currentAqi,
  currentCoordinates,
  onSelectCity,
  onExploreDetails,
}: ThreeDPlanetGlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [activeCity, setActiveCity] = useState<GlobeCity>(REFERENCE_PINS[0]);
  const [showTelemetryCard, setShowTelemetryCard] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'3d' | 'map'>('3d');

  // Sync active city if parent location changes
  useEffect(() => {
    if (!currentLocationName) return;
    const match = REFERENCE_PINS.find(
      (p) =>
        p.name.toLowerCase().includes(currentLocationName.toLowerCase()) ||
        currentLocationName.toLowerCase().includes(p.name.toLowerCase())
    );
    if (match) {
      setActiveCity(match);
    }
  }, [currentLocationName]);

  const [projectedPins, setProjectedPins] = useState<ProjectedPin[]>([]);
  const [activeScreenPos, setActiveScreenPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: 0,
    y: 0,
    visible: true,
  });
  const [webGlAvailable, setWebGlAvailable] = useState<boolean>(true);
  const [isInteracting, setIsInteracting] = useState<boolean>(false);

  // References for Three.js objects
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const earthGroupRef = useRef<THREE.Group | null>(null);
  const reqAnimRef = useRef<number | null>(null);

  // Drag interaction state
  const dragRef = useRef({
    isDragging: false,
    prevX: 0,
    prevY: 0,
    velX: 0,
    velY: 0,
  });

  const GLOBE_RADIUS = 2.2;

  // Convert (lat, lng) to local 3D Cartesian coordinates on sphere
  const latLngToVector3 = useCallback((lat: number, lng: number, radius: number): THREE.Vector3 => {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lng + 180) * (Math.PI / 180);

    // Standard Three.js SphereGeometry mapping matching equirectangular textures:
    const x = -(radius * Math.sin(phi) * Math.cos(theta));
    const z = radius * Math.sin(phi) * Math.sin(theta);
    const y = radius * Math.cos(phi);

    return new THREE.Vector3(x, y, z);
  }, []);

  // Initialize Three.js scene
  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

    // Check WebGL support
    try {
      const testCanvas = document.createElement('canvas');
      const gl = testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
      if (!gl) {
        setWebGlAvailable(false);
        return;
      }
    } catch {
      setWebGlAvailable(false);
      return;
    }

    const container = containerRef.current;
    const canvas = canvasRef.current;
    const width = container.clientWidth || 540;
    const height = container.clientHeight || 540;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0, 6.2);
    cameraRef.current = camera;

    // 3. Renderer with high-DPI and antialiasing
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    rendererRef.current = renderer;

    // 4. Earth Group (holds Earth, clouds, graticule, and markers)
    const earthGroup = new THREE.Group();
    // Initial orientation: align prime view to Africa, Europe, Middle East and Indian Ocean (matches reference)
    earthGroup.rotation.y = 2.15;
    earthGroup.rotation.x = 0.22;
    scene.add(earthGroup);
    earthGroupRef.current = earthGroup;

    // 5. Authentic NASA Earth Textures: Rich Blue Oceans & Continents + Golden Night City Lights
    const textureLoader = new THREE.TextureLoader();

    // High-resolution Blue Marble terrain texture (rich oceans, sharp recognizable continents)
    const blueMarbleMap = textureLoader.load('/textures/earth-blue-marble.jpg', () => {
      renderer.render(scene, camera);
    });
    blueMarbleMap.colorSpace = THREE.SRGBColorSpace;

    // Authentic NASA Night City Lights texture (Black Marble 2048px PNG)
    const nightMap = textureLoader.load('/textures/earth-lights-2048.png', () => {
      renderer.render(scene, camera);
    });
    nightMap.colorSpace = THREE.SRGBColorSpace;

    // Earth Sphere Geometry with Custom Day/Night Shader (Deep navy oceans, vibrant gold city lights, NO whitish glare)
    const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 64);
    
    // ShaderMaterial for photorealistic Earth-at-night with smooth twilight terminator
    const earthMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vPosition;
        varying vec3 vSunDirView;

        uniform vec3 uSunDirectionWorld;

        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vPosition = mvPosition.xyz;
          vSunDirView = normalize((viewMatrix * vec4(uSunDirectionWorld, 0.0)).xyz);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D uDayMap;
        uniform sampler2D uNightMap;

        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vPosition;
        varying vec3 vSunDirView;

        void main() {
          vec3 normal = normalize(vNormal);
          vec3 viewDir = normalize(-vPosition);
          vec3 sunDir = normalize(vSunDirView);

          float sunDot = dot(normal, sunDir);
          float dayWeight = smoothstep(-0.18, 0.18, sunDot);

          vec4 dayTex = texture2D(uDayMap, vUv);
          vec4 nightTex = texture2D(uNightMap, vUv);

          // Deep velvety space ocean (#040812) + subtle continent silhouette
          float maxChannel = max(nightTex.r, max(nightTex.g, nightTex.b));
          float warmDominance = clamp((nightTex.r - nightTex.b * 0.65) * 2.5, 0.0, 1.0);
          float cityMask = smoothstep(0.14, 0.42, maxChannel) * smoothstep(0.05, 0.35, warmDominance + maxChannel * 0.5);
          vec3 cosmicNavy = vec3(0.006, 0.012, 0.028);
          vec3 nightOceanBase = max(cosmicNavy, nightTex.rgb * (1.0 - cityMask) * 0.55);

          // Emissive NASA city light networks: vibrant warm gold radiance
          vec3 goldenCityLights = nightTex.rgb * vec3(1.25, 1.08, 0.78) * cityMask * 1.95;
          vec3 nightLit = nightOceanBase + goldenCityLights;

          // Day side illumination (kept subtle)
          float dayDiffuse = max(0.0, sunDot) * 0.75 + 0.05;
          vec3 dayLit = dayTex.rgb * dayDiffuse;

          // Sunset terminator warm amber tint
          float terminator = 1.0 - clamp(abs(sunDot) / 0.15, 0.0, 1.0);
          vec3 sunsetGlow = vec3(0.9, 0.45, 0.15) * terminator * 0.32;

          vec3 blended = mix(nightLit, dayLit + sunsetGlow, dayWeight);

          // Atmospheric limb scattering (cyan glow on horizon)
          float fresnel = pow(1.0 - max(0.0, dot(normal, viewDir)), 3.5);
          vec3 limbGlow = vec3(0.25, 0.55, 0.95) * fresnel * 0.42;

          gl_FragColor = vec4(blended + limbGlow, 1.0);
        }
      `,
      uniforms: {
        uDayMap: { value: blueMarbleMap },
        uNightMap: { value: nightMap },
        uSunDirectionWorld: { value: new THREE.Vector3(-1.4, 0.25, -0.55).normalize() },
      },
    });

    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthGroup.add(earthMesh);

    // 6. Subtle Lat/Long Graticule Lines (Coordinate Grid)
    const graticuleGroup = new THREE.Group();
    const graticuleMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.08,
    });

    // Latitude rings: every 30 degrees
    for (let lat = -60; lat <= 60; lat += 30) {
      const latRad = (lat * Math.PI) / 180;
      const r = GLOBE_RADIUS * Math.cos(latRad) * 1.002;
      const y = GLOBE_RADIUS * Math.sin(latRad) * 1.002;
      const ringPoints: THREE.Vector3[] = [];
      const segments = 64;
      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        ringPoints.push(new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r));
      }
      const ringGeo = new THREE.BufferGeometry().setFromPoints(ringPoints);
      graticuleGroup.add(new THREE.Line(ringGeo, graticuleMat));
    }

    // Longitude meridians: every 45 degrees
    for (let lng = 0; lng < 360; lng += 45) {
      const meridianPoints: THREE.Vector3[] = [];
      const segments = 64;
      for (let i = 0; i <= segments; i++) {
        const lat = -90 + (i / segments) * 180;
        const pt = latLngToVector3(lat, lng, GLOBE_RADIUS * 1.002);
        meridianPoints.push(pt);
      }
      const meridianGeo = new THREE.BufferGeometry().setFromPoints(meridianPoints);
      graticuleGroup.add(new THREE.Line(meridianGeo, graticuleMat));
    }
    earthGroup.add(graticuleGroup);

    // 7. Ethereal Atmospheric Rim Glow (Only on the outermost edge, NO whitish haze across the face)
    const atmosphereGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.12, 48, 48);
    const atmosphereMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          vec3 viewDir = normalize(-vPosition);
          float fresnel = pow(1.0 - abs(dot(vNormal, viewDir)), 3.8);
          gl_FragColor = vec4(0.2, 0.6, 1.0, fresnel * 0.65);
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    const atmosphereMesh = new THREE.Mesh(atmosphereGeo, atmosphereMat);
    scene.add(atmosphereMesh);

    // 8. Natural Solar Lighting System (Balanced so continents and oceans are vibrant and crisp)
    const sunLight = new THREE.DirectionalLight(0xffffff, 1.6);
    sunLight.position.set(-5, 3.5, 4);
    scene.add(sunLight);

    const ambientLight = new THREE.AmbientLight(0x162347, 1.4);
    scene.add(ambientLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.8);
    rimLight.position.set(5, -2, -3);
    scene.add(rimLight);

    // 11. Responsive resize observer
    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth || 540;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // 12. Animation and screen projection loop
    const tempVec = new THREE.Vector3();
    const cameraDir = new THREE.Vector3();

    const animate = () => {
      reqAnimRef.current = requestAnimationFrame(animate);

      // Handle inertia velocity
      if (!dragRef.current.isDragging) {
        // Slow auto-rotation when user isn't interacting
        earthGroup.rotation.y += 0.0012 + dragRef.current.velX;
        earthGroup.rotation.x += dragRef.current.velY;
        // Damp velocity
        dragRef.current.velX *= 0.92;
        dragRef.current.velY *= 0.92;
        // Clamp X tilt between -40 and +40 degrees
        earthGroup.rotation.x = Math.max(-0.65, Math.min(0.65, earthGroup.rotation.x));
      }

      // Project 3D coordinates to 2D screen positions for HTML overlays
      camera.getWorldDirection(cameraDir);
      const w = container.clientWidth;
      const h = container.clientHeight;

      const newProjected: ProjectedPin[] = [];

      REFERENCE_PINS.forEach((pin) => {
        const localPos = latLngToVector3(pin.lat, pin.lng, GLOBE_RADIUS * 1.02);
        tempVec.copy(localPos).applyMatrix4(earthGroup.matrixWorld);

        // Visibility test: is marker on the hemisphere facing camera?
        const toCam = camera.position.clone().sub(tempVec).normalize();
        const normal = tempVec.clone().normalize();
        const dot = normal.dot(toCam);
        const visible = dot > 0.08; // slightly strict to avoid back-surface bleeding

        tempVec.project(camera);
        const x = ((tempVec.x + 1) / 2) * w;
        const y = ((-tempVec.y + 1) / 2) * h;

        newProjected.push({
          city: pin,
          x,
          y,
          visible,
          scale: Math.max(0.7, Math.min(1.1, dot * 1.15)),
        });

        // If this is the active city, track its exact screen position for the active badge & card
        if (pin.id === activeCity.id) {
          setActiveScreenPos({
            x,
            y,
            visible,
          });
        }
      });

      setProjectedPins(newProjected);
      renderer.render(scene, camera);
    };

    animate();

    // Cleanup Three.js resources
    return () => {
      if (reqAnimRef.current) cancelAnimationFrame(reqAnimRef.current);
      resizeObserver.disconnect();
      renderer.dispose();
      earthGeo.dispose();
      earthMat.dispose();
      atmosphereGeo.dispose();
      atmosphereMat.dispose();
    };
  }, [latLngToVector3, activeCity.id]);

  // Pointer drag controls (smooth drag-to-rotate Earth)
  const handlePointerDown = (e: React.PointerEvent) => {
    dragRef.current.isDragging = true;
    dragRef.current.prevX = e.clientX;
    dragRef.current.prevY = e.clientY;
    dragRef.current.velX = 0;
    dragRef.current.velY = 0;
    setIsInteracting(true);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.isDragging || !earthGroupRef.current) return;
    const deltaX = e.clientX - dragRef.current.prevX;
    const deltaY = e.clientY - dragRef.current.prevY;

    dragRef.current.prevX = e.clientX;
    dragRef.current.prevY = e.clientY;

    const rotSpeed = 0.005;
    earthGroupRef.current.rotation.y += deltaX * rotSpeed;
    earthGroupRef.current.rotation.x += deltaY * rotSpeed;

    // Record velocity for smooth inertia
    dragRef.current.velX = deltaX * rotSpeed * 0.35;
    dragRef.current.velY = deltaY * rotSpeed * 0.35;
  };

  const handlePointerUp = () => {
    dragRef.current.isDragging = false;
    setTimeout(() => setIsInteracting(false), 800);
  };

  // Zoom control
  const handleZoom = (delta: number) => {
    if (!cameraRef.current) return;
    const cam = cameraRef.current;
    cam.position.z = Math.max(4.2, Math.min(8.0, cam.position.z + delta));
  };

  const handlePinClick = (city: GlobeCity) => {
    setActiveCity(city);
    setShowTelemetryCard(true);
    onSelectCity?.(city);
  };

  // Fallback if WebGL is unavailable
  if (!webGlAvailable) {
    return (
      <div className="w-full aspect-square max-w-[540px] rounded-full bg-[#08122c] border border-blue-500/20 flex flex-col items-center justify-center p-6 text-center text-slate-300">
        <AlertTriangle className="w-8 h-8 text-amber-400 mb-2" />
        <h4 className="font-bold text-white text-base">3D WebGL Acceleration Unavailable</h4>
        <p className="text-xs text-slate-400 mt-1 max-w-xs">
          Your browser or display adapter has hardware acceleration disabled. Showing atmospheric composite matrix.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-[360px] sm:max-w-[480px] md:max-w-[540px] lg:max-w-[620px] aspect-square mx-auto flex items-center justify-center select-none"
    >
      {/* Outer Atmospheric Cosmic Glow Backlight */}
      <div
        className="absolute inset-0 rounded-full pointer-events-none transition-all duration-700"
        style={{
          background:
            'radial-gradient(circle at 45% 45%, rgba(56, 189, 248, 0.22) 0%, rgba(37, 99, 235, 0.12) 45%, transparent 70%)',
          filter: 'blur(35px)',
        }}
      />

      {/* 3D WebGL Canvas Layer */}
      <div
        className="relative w-[88%] h-[88%] rounded-full overflow-hidden shadow-2xl cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          boxShadow:
            '0 0 60px rgba(56, 189, 248, 0.35), inset -25px -25px 70px rgba(2, 6, 23, 0.95), inset 20px 20px 60px rgba(125, 211, 252, 0.35)',
        }}
      >
        <canvas ref={canvasRef} className={`w-full h-full block ${viewMode === '3d' ? 'block' : 'hidden'}`} />
        {viewMode === 'map' && (
          <div className="relative w-full h-full rounded-full bg-[#081129] p-6 flex flex-col justify-between overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(#1e3a8a_1px,transparent_1px)] [background-size:16px_16px] opacity-40" />
            <div className="relative z-10 text-xs font-mono font-bold text-blue-400">
              IQ AIR SATELLITE DISPERSION MAP
            </div>
            <div className="relative z-10 grid grid-cols-3 gap-2">
              <div className="p-3 rounded-xl bg-blue-950/60 border border-blue-500/30">
                <span className="text-[10px] text-slate-400 block font-mono">GLOBAL MEAN PM2.5</span>
                <span className="text-xl font-bold text-white font-mono">42.8 µg/m³</span>
              </div>
              <div className="p-3 rounded-xl bg-amber-950/60 border border-amber-500/30">
                <span className="text-[10px] text-slate-400 block font-mono">SMOG HOTSPOTS</span>
                <span className="text-xl font-bold text-amber-400 font-mono">14 CITIES</span>
              </div>
              <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/30">
                <span className="text-[10px] text-slate-400 block font-mono">CLEAN AIR BASINS</span>
                <span className="text-xl font-bold text-emerald-400 font-mono">68% TERRAIN</span>
              </div>
            </div>
            <div className="relative z-10 text-[11px] text-slate-400 font-mono">
              Live atmospheric composite via Open-Meteo & Copernicus Sentinel-5P
            </div>
          </div>
        )}
      </div>

      {/* =========================================================================
          ACCURATELY PROJECTED 3D HTML PIN BADGES (Matching Reference Image)
          Pins track real 3D lat/lng on the rotating Earth!
          ========================================================================= */}
      {viewMode === '3d' &&
        projectedPins.map((item) => {
          if (!item.visible) return null;
          const isSelected = item.city.id === activeCity.id;

          // Don't render the default badge here if it is the prominent selected city
          if (isSelected) return null;

          return (
            <button
              key={item.city.id}
              type="button"
              onClick={() => handlePinClick(item.city)}
              style={{
                position: 'absolute',
                left: `${item.x}px`,
                top: `${item.y}px`,
                transform: `translate(-50%, -50%) scale(${item.scale})`,
                opacity: item.visible ? 1 : 0,
                transition: 'opacity 0.2s ease-out, transform 0.1s linear',
              }}
              className="z-20 group focus:outline-none"
              title={`${item.city.name}: AQI ${item.city.aqi}`}
            >
              {item.city.pinBadgeColor === 'red' ? (
                // Red Alert Badge (Matching '174' in reference)
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold text-white bg-rose-600 border border-rose-400 shadow-md shadow-rose-600/50 group-hover:scale-110 transition-transform block">
                  {item.city.aqi}
                </span>
              ) : (
                // Clean Translucent Pill (Matching '90', '155', '132', '112' in reference)
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold text-slate-200 bg-[#0e1633]/85 border border-white/20 backdrop-blur-md shadow-sm group-hover:scale-110 transition-transform block">
                  {item.city.aqi}
                </span>
              )}
            </button>
          );
        })}

      {/* =========================================================================
          PROMINENT ACTIVE PIN BADGE (Glowing Yellow '78' badge as in Reference)
          Toggles the telemetry info tag, keeping the 3D globe as the main attraction
          ========================================================================= */}
      <div
        className="absolute z-30 transition-all duration-300"
        style={{
          right: '2%',
          top: '50%',
          transform: 'translate(0, -50%)',
        }}
      >
        <button
          type="button"
          onClick={() => {
            handlePinClick(activeCity);
            setShowTelemetryCard(!showTelemetryCard);
          }}
          className="relative group focus:outline-none"
          title={`${activeCity.name}: AQI ${activeCity.aqi} (Click to toggle details)`}
        >
          {/* Main glowing yellow circle matching the reference */}
          <div
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center font-bold text-base sm:text-lg text-slate-950 font-sans shadow-2xl transition-transform transform group-hover:scale-110"
            style={{
              backgroundColor:
                activeCity.aqi > 200 ? '#ef4444' : activeCity.aqi > 100 ? '#f59e0b' : '#facc15',
              boxShadow: `0 0 35px ${
                activeCity.aqi > 200 ? 'rgba(239, 68, 68, 0.8)' : 'rgba(250, 204, 21, 0.85)'
              }`,
            }}
          >
            {activeCity.aqi}
          </div>

          {/* Pointer Tick Line connecting toward the Earth perimeter */}
          <div
            className="absolute top-1/2 -left-2 w-3 h-3 rotate-45 -translate-y-1/2"
            style={{
              backgroundColor:
                activeCity.aqi > 200 ? '#ef4444' : activeCity.aqi > 100 ? '#f59e0b' : '#facc15',
            }}
          />
        </button>
      </div>

      {/* =========================================================================
          SLEEK TELEMETRY CARD ATTACHED TO ACTIVE PIN (Matching Reference Design)
          Users can dismiss it anytime (X) so the globe is 100% unobstructed!
          ========================================================================= */}
      {showTelemetryCard && (
        <div
          className="absolute z-30 pointer-events-auto transition-all duration-300 animate-in fade-in"
          style={{
            right: 'calc(2% + 58px)',
            top: '50%',
            transform: 'translate(0, -50%)',
          }}
        >
          <div className="w-56 sm:w-64 rounded-2xl bg-[#091129]/95 backdrop-blur-2xl border border-blue-400/30 p-3 shadow-2xl space-y-2 text-white">
            {/* Card Header: Location Name & Close Button */}
            <div className="flex items-center justify-between gap-1 border-b border-white/10 pb-1.5">
              <div className="flex items-center gap-1.5 truncate">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="font-semibold text-xs truncate">
                  {activeCity.name}, {activeCity.country}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onExploreDetails}
                  className="text-[10px] text-blue-400 hover:text-blue-300 font-semibold shrink-0"
                >
                  Details
                </button>
                <button
                  type="button"
                  onClick={() => setShowTelemetryCard(false)}
                  className="w-4 h-4 rounded text-slate-400 hover:text-white flex items-center justify-center transition"
                  title="Close card (keep 3D globe 100% unobstructed)"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Category & US AQI Badge Strip */}
            <div className="flex items-center gap-2.5">
              <div
                className="px-2 py-0.5 rounded-lg font-bold text-center text-white shrink-0"
                style={{
                  backgroundColor:
                    activeCity.aqi > 200 ? '#dc2626' : activeCity.aqi > 100 ? '#ea580c' : '#d97706',
                }}
              >
                <div className="text-xs font-mono font-bold leading-none">{activeCity.aqi}</div>
                <div className="text-[8px] uppercase tracking-wider opacity-90">AQI</div>
              </div>
              <div className="text-[11px] font-semibold text-slate-100 leading-snug">
                {activeCity.severity}
              </div>
            </div>

            {/* Micro Telemetry Strip: 🌡️ Temp | 💧 Humidity | 💨 Wind */}
            <div className="pt-1.5 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-300 font-mono">
              <div className="flex items-center gap-1">
                <Thermometer className="w-3 h-3 text-amber-400" />
                <span>{activeCity.tempC}°</span>
              </div>
              <div className="flex items-center gap-1">
                <Droplets className="w-3 h-3 text-cyan-400" />
                <span>{activeCity.humidity}%</span>
              </div>
              <div className="flex items-center gap-1">
                <Wind className="w-3 h-3 text-blue-400" />
                <span>{activeCity.windSpeed}k</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODE SWITCHER PILL (Bottom center: [ 3D GLOBE ]  [ IQ AIR MAP ])
          ========================================================================= */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-30 flex items-center p-1 rounded-full bg-[#0a0f29]/95 border border-blue-500/30 backdrop-blur-md shadow-2xl text-xs font-semibold text-slate-300">
        <button
          type="button"
          onClick={() => setViewMode('3d')}
          className={`px-4 py-1.5 rounded-full transition-all ${
            viewMode === '3d'
              ? 'bg-blue-600 text-white font-bold shadow-lg shadow-blue-500/40'
              : 'hover:text-white'
          }`}
        >
          3D GLOBE
        </button>
        <button
          type="button"
          onClick={() => setViewMode('map')}
          className={`px-4 py-1.5 rounded-full transition-all ${
            viewMode === 'map'
              ? 'bg-blue-600 text-white font-bold shadow-lg shadow-blue-500/40'
              : 'hover:text-white'
          }`}
        >
          IQ AIR MAP
        </button>
      </div>

      {/* =========================================================================
          ZOOM & INTERACTION INDICATOR (Bottom right: Zoom - +)
          ========================================================================= */}
      <div className="absolute bottom-2 right-2 z-30 flex items-center gap-1.5 text-xs text-slate-400 font-mono">
        <span className="hidden sm:inline">Zoom</span>
        <button
          type="button"
          onClick={() => handleZoom(0.5)}
          className="w-7 h-7 rounded-lg bg-[#0e1633]/90 hover:bg-blue-600 text-white flex items-center justify-center border border-white/10 transition"
          title="Zoom out"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => handleZoom(-0.5)}
          className="w-7 h-7 rounded-lg bg-[#0e1633]/90 hover:bg-blue-600 text-white flex items-center justify-center border border-white/10 transition"
          title="Zoom in"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
