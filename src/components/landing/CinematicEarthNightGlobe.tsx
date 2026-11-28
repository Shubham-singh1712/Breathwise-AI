'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { 
  AlertTriangle, 
  Thermometer, 
  Droplets, 
  Wind, 
  ExternalLink, 
  Plus, 
  Minus, 
  X, 
  Radio, 
  ShieldCheck, 
  Clock, 
  MapPin,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { CpcbStation } from '@/lib/data/verifiedStations';

interface CinematicEarthNightGlobeProps {
  currentLocationName: string;
  currentAqi: number;
  currentCoordinates: { lat: number; lng: number };
  onSelectStation?: (station: CpcbStation) => void;
  onExploreDetails?: () => void;
  stations?: CpcbStation[];
}

interface ProjectedStation {
  station: CpcbStation;
  x: number;
  y: number;
  visible: boolean;
  scale: number;
}

// Custom GLSL shaders for photorealistic Day/Night Earth blending with natural twilight terminator
const EarthNightShader = {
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

      // Transform sun direction from world coordinates into camera view space
      vSunDirView = normalize((viewMatrix * vec4(uSunDirectionWorld, 0.0)).xyz);

      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    uniform sampler2D uDayMap;
    uniform sampler2D uNightMap;
    uniform int uDebugMode; // 0 = Surface+Night, 1 = Surface only (with day/night shading), 3 = Night lights only

    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vPosition;
    varying vec3 vSunDirView;

    void main() {
      vec3 normal = normalize(vNormal);
      vec3 viewDir = normalize(-vPosition);
      vec3 sunDir = normalize(vSunDirView);

      vec4 dayTex = texture2D(uDayMap, vUv);
      vec4 nightTex = texture2D(uNightMap, vUv);

      // High-precision emissive extraction for NASA Black Marble night lights (earth-lights-2048.png)
      float maxChannel = max(nightTex.r, max(nightTex.g, nightTex.b));
      float warmDominance = clamp((nightTex.r - nightTex.b * 0.65) * 2.5, 0.0, 1.0);
      float cityMask = smoothstep(0.08, 0.35, maxChannel) * smoothstep(0.02, 0.28, warmDominance + maxChannel * 0.5);

      // Restored vibrant warm-white and golden-amber city illumination
      vec3 warmLightTint = vec3(1.28, 1.10, 0.80);
      vec3 emissiveLights = nightTex.rgb * warmLightTint * cityMask * 2.15;

      // Solar lighting angle: positive is day, negative is night
      float sunDot = dot(normal, sunDir);
      float nightVisibility = 1.0 - smoothstep(0.05, 0.32, sunDot);

      // Mode 3: Night lights only
      if (uDebugMode == 3) {
        gl_FragColor = vec4(emissiveLights * nightVisibility, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        return;
      }

      // Natural twilight terminator transition
      float dayWeight = smoothstep(-0.14, 0.22, sunDot);

      // Daytime diffuse illumination from Blue Marble surface texture
      float dayDiffuse = max(0.0, sunDot) * 0.85 + 0.08;
      vec3 dayLit = dayTex.rgb * dayDiffuse;

      // Living Nighttime Surface from Blue Marble (earth-blue-marble.jpg):
      float oceanMask = clamp((dayTex.b - dayTex.r) * 3.5, 0.0, 1.0);
      vec3 deepNightOcean = mix(vec3(0.008, 0.022, 0.058), dayTex.rgb * 0.14, 0.55);
      vec3 nightLandTerrain = dayTex.rgb * 0.135;
      vec3 nightSurfaceBase = mix(nightLandTerrain, deepNightOcean, oceanMask);

      // Subtle directional shading on the night side
      float sphereDepth = 0.78 + 0.22 * max(0.0, dot(normal, viewDir));
      nightSurfaceBase *= sphereDepth;

      // Twilight terminator warm tint along dawn/dusk boundary
      float terminator = 1.0 - clamp(abs(sunDot) / 0.16, 0.0, 1.0);
      vec3 sunsetGlow = vec3(0.75, 0.38, 0.16) * terminator * 0.14;

      // Combine Earth surface between living night terrain and sunlit day terrain
      vec3 baseSurface = mix(nightSurfaceBase, dayLit + sunsetGlow, dayWeight);

      // Mode 1: Surface only (no city lights)
      if (uDebugMode == 1) {
        gl_FragColor = vec4(baseSurface, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        return;
      }

      // Mode 0: Surface + integrated night city lights
      vec3 finalColor = baseSurface + emissiveLights * nightVisibility;

      gl_FragColor = vec4(finalColor, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

// Independent Cloud Layer Shader (Layer 3: white/grey formations with city-light transmission & upward scattering)
const CloudSphereShader = {
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vSunDirView;

    uniform vec3 uSunDirectionWorld;

    void main() {
      vUv = uv;
      vNormal = normalize(normalMatrix * normal);
      vSunDirView = normalize((viewMatrix * vec4(uSunDirectionWorld, 0.0)).xyz);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D uCloudMap;
    uniform sampler2D uNightMap;
    uniform float uCloudRotationOffset;
    uniform int uEnableCityScatter;

    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vSunDirView;

    vec3 extractCityLight(vec2 uv) {
      vec3 n = texture2D(uNightMap, uv).rgb;
      float maxC = max(n.r, max(n.g, n.b));
      float warmD = clamp((n.r - n.b * 0.65) * 2.5, 0.0, 1.0);
      float mask = smoothstep(0.08, 0.35, maxC) * smoothstep(0.02, 0.28, warmD + maxC * 0.5);
      return n * vec3(1.28, 1.05, 0.72) * mask;
    }

    void main() {
      vec3 normal = normalize(vNormal);
      vec3 sunDir = normalize(vSunDirView);
      float sunDot = dot(normal, sunDir);

      vec4 cloudTex = texture2D(uCloudMap, vUv);
      float cloudDensity = cloudTex.a;
      float alphaMask = smoothstep(0.05, 0.85, cloudDensity);

      // Day vs night cloud illumination
      float dayWeight = smoothstep(-0.18, 0.25, sunDot);
      vec3 dayCloudColor = vec3(0.95, 0.97, 1.0) * (0.65 + 0.35 * max(0.0, sunDot));
      vec3 nightCloudColor = vec3(0.30, 0.40, 0.56);
      vec3 cloudColor = mix(nightCloudColor, dayCloudColor, dayWeight);

      float opacity = alphaMask * mix(0.34, 0.62, dayWeight);

      // Physical cloud-light compositing:
      // Clouds over illuminated cities transmit & softly scatter warm golden light from below
      // instead of darkening urban centers with opaque grey
      if (uEnableCityScatter == 1 && alphaMask > 0.01) {
        float nightVis = 1.0 - smoothstep(0.05, 0.32, sunDot);
        vec2 earthUv = vec2(fract(vUv.x + uCloudRotationOffset / 6.2831853), vUv.y);
        float blur = 0.0032;
        vec3 cityCenter = extractCityLight(earthUv);
        vec3 cityScatter = (
          cityCenter * 2.0 +
          extractCityLight(earthUv + vec2(blur, 0.0)) +
          extractCityLight(earthUv - vec2(blur, 0.0)) +
          extractCityLight(earthUv + vec2(0.0, blur)) +
          extractCityLight(earthUv - vec2(0.0, blur))
        ) / 6.0;

        float cityStrength = clamp(max(cityScatter.r, cityScatter.g) * 1.4, 0.0, 1.0) * nightVis;
        // Increase cloud light transmission directly over bright city networks
        opacity *= mix(1.0, 0.44, cityStrength);
        // Add soft upward golden illumination scattered through cloud formations
        cloudColor += cityScatter * alphaMask * nightVis * 1.35;
      }

      gl_FragColor = vec4(cloudColor, opacity);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

// Delicate Fresnel Atmospheric Shell Shader (Layer 4: thin cyan-blue planetary rim)
const AtmosphereShellShader = {
  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vPosition;
    varying vec3 vSunDirView;

    uniform vec3 uSunDirectionWorld;

    void main() {
      vNormal = normalize(normalMatrix * normal);
      vPosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
      vSunDirView = normalize((viewMatrix * vec4(uSunDirectionWorld, 0.0)).xyz);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    varying vec3 vNormal;
    varying vec3 vPosition;
    varying vec3 vSunDirView;

    void main() {
      vec3 normal = normalize(vNormal);
      vec3 viewDir = normalize(-vPosition);
      vec3 sunDir = normalize(vSunDirView);

      // Fresnel rim falloff: restrained, thin atmospheric edge around planetary silhouette
      float fresnel = pow(clamp(1.0 - abs(dot(normal, viewDir)), 0.0, 1.0), 3.4);
      float sunMod = 0.60 + 0.40 * smoothstep(-0.4, 0.5, dot(normal, sunDir));

      vec3 atmoColor = vec3(0.28, 0.62, 0.96);
      float alpha = fresnel * sunMod * 0.58;

      gl_FragColor = vec4(atmoColor, alpha);
    }
  `,
};

export function CinematicEarthNightGlobe({
  currentLocationName,
  currentAqi,
  currentCoordinates,
  onSelectStation,
  onExploreDetails,
  stations = [],
}: CinematicEarthNightGlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [activeStation, setActiveStation] = useState<CpcbStation>(
    stations[0] ?? {
      id: 'unavailable',
      stationName: 'No verified CPCB monitoring station is currently available',
      city: currentLocationName,
      state: '',
      country: '',
      flag: '🇮🇳',
      lat: currentCoordinates.lat,
      lng: currentCoordinates.lng,
      cpcbAqi: 0,
      cpcbCategory: 'Good',
      dominantPollutant: 'PM2.5',
      pollutantValue: 0,
      pollutantUnit: 'µg/m³',
      tempC: 0,
      humidity: 0,
      windSpeed: 0,
      observationTime: 'Unavailable',
      status: 'offline',
      stationType: 'Baseline Reference',
      monitoringAgency: 'CPCB',
      source: 'static_fallback',
    }
  );
  const [showStationPanel, setShowStationPanel] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'night' | 'radar'>('night');
  // Phase 7D Layer modes (default 0 = Final combined):
  // 0=Final, 1=Surface only, 2=Night lights only, 3=Clouds only, 4=Surface+Night, 5=Surface+Clouds, 6=Night+Clouds
  const [debugShaderMode, setDebugShaderMode] = useState<number>(0);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('shaderDebug');
      if (param === 'surface') setDebugShaderMode(1);
      else if (param === 'night') setDebugShaderMode(2);
      else if (param === 'clouds') setDebugShaderMode(3);
      else if (param === 'surface_night') setDebugShaderMode(4);
      else if (param === 'surface_clouds') setDebugShaderMode(5);
      else if (param === 'night_clouds') setDebugShaderMode(6);
      else if (param === 'final') setDebugShaderMode(0);
    }
  }, []);
  const [projectedStations, setProjectedStations] = useState<ProjectedStation[]>([]);
  const [webGlAvailable, setWebGlAvailable] = useState<boolean>(true);
  const [isHovered, setIsHovered] = useState<boolean>(false);

  const earthShaderMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const cloudShaderMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const earthMeshRef = useRef<THREE.Mesh | null>(null);
  const cloudMeshRef = useRef<THREE.Mesh | null>(null);
  const atmoMeshRef = useRef<THREE.Mesh | null>(null);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const earthGroupRef = useRef<THREE.Group | null>(null);
  const reqAnimRef = useRef<number | null>(null);

  // Drag controls state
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

    const x = -(radius * Math.sin(phi) * Math.cos(theta));
    const z = radius * Math.sin(phi) * Math.sin(theta);
    const y = radius * Math.cos(phi);

    return new THREE.Vector3(x, y, z);
  }, []);

  // Sync layer & shader debug mode into Three.js meshes and uniforms
  useEffect(() => {
    const mat = earthShaderMatRef.current;
    const cloudMat = cloudShaderMatRef.current;
    const earthMesh = earthMeshRef.current;
    const cloudMesh = cloudMeshRef.current;
    const atmoMesh = atmoMeshRef.current;

    if (mat) {
      if (debugShaderMode === 1 || debugShaderMode === 5) mat.uniforms.uDebugMode.value = 1; // Surface only
      else if (debugShaderMode === 2 || debugShaderMode === 6) mat.uniforms.uDebugMode.value = 3; // Night lights only
      else mat.uniforms.uDebugMode.value = 0; // Surface + Night lights
    }
    if (cloudMat) {
      cloudMat.uniforms.uEnableCityScatter.value =
        debugShaderMode === 0 || debugShaderMode === 6 ? 1 : 0;
    }
    if (earthMesh) earthMesh.visible = debugShaderMode !== 3; // Hidden in Clouds-only mode
    if (cloudMesh) {
      cloudMesh.visible =
        debugShaderMode === 0 ||
        debugShaderMode === 3 ||
        debugShaderMode === 5 ||
        debugShaderMode === 6;
    }
    if (atmoMesh) atmoMesh.visible = debugShaderMode === 0;
  }, [debugShaderMode]);
  useEffect(() => {
    if (stations.length > 0) {
      setActiveStation((current) => {
        const stillValid = stations.find((station) => station.id === current.id);
        return stillValid || stations[0];
      });
    }
  }, [stations, currentLocationName]);

  // Initialize Three.js scene
  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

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
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0, 6.4);
    cameraRef.current = camera;

    // 3. High-DPI Antialiased WebGL Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    rendererRef.current = renderer;

    // 4. Earth Master Group with authentic 23.4° Earth axial tilt
    const earthGroup = new THREE.Group();
    // 23.4 degrees obliquity of the ecliptic
    earthGroup.rotation.z = THREE.MathUtils.degToRad(14.5);
    // Align initial view squarely onto India, Arabian Sea, and Eurasia at night
    earthGroup.rotation.y = 3.25;
    earthGroup.rotation.x = 0.22;
    scene.add(earthGroup);
    earthGroupRef.current = earthGroup;

    // 5. Authentic NASA Earth Textures Loading
    const textureLoader = new THREE.TextureLoader();

    const dayTexture = textureLoader.load('/textures/earth-blue-marble.jpg', () => {
      renderer.render(scene, camera);
    });
    dayTexture.colorSpace = THREE.SRGBColorSpace;

    const nightTexture = textureLoader.load('/textures/earth-lights-2048.png', () => {
      renderer.render(scene, camera);
    });
    nightTexture.colorSpace = THREE.SRGBColorSpace;

    const cloudTexture = textureLoader.load('/textures/earth-clouds.png', () => {
      renderer.render(scene, camera);
    });

    // 6. Shader-Based Day/Night Earth Material (Layers 1 & 2)
    // Sun positioned behind the left-rear horizon so India, Middle East, and Europe are squarely in deep night
    const sunDirectionWorld = new THREE.Vector3(-0.85, 0.2, -1.25).normalize();

    const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 64);
    const earthShaderMat = new THREE.ShaderMaterial({
      uniforms: {
        uDayMap: { value: dayTexture },
        uNightMap: { value: nightTexture },
        uSunDirectionWorld: { value: sunDirectionWorld },
        uDebugMode: { value: 0 },
      },
      vertexShader: EarthNightShader.vertexShader,
      fragmentShader: EarthNightShader.fragmentShader,
    });
    earthShaderMatRef.current = earthShaderMat;
    const earthMesh = new THREE.Mesh(earthGeo, earthShaderMat);
    earthMesh.renderOrder = 0;
    earthMeshRef.current = earthMesh;
    earthGroup.add(earthMesh);

    // 6b. Independent Cloud Sphere (Layer 3)
    const cloudGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.014, 64, 64);
    const cloudMat = new THREE.ShaderMaterial({
      uniforms: {
        uCloudMap: { value: cloudTexture },
        uNightMap: { value: nightTexture },
        uSunDirectionWorld: { value: sunDirectionWorld },
        uCloudRotationOffset: { value: 0 },
        uEnableCityScatter: { value: 1 },
      },
      vertexShader: CloudSphereShader.vertexShader,
      fragmentShader: CloudSphereShader.fragmentShader,
      transparent: true,
      depthWrite: false,
    });
    cloudShaderMatRef.current = cloudMat;
    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    cloudMesh.renderOrder = 1;
    cloudMeshRef.current = cloudMesh;
    earthGroup.add(cloudMesh);

    // 6c. Delicate Fresnel Atmospheric Shell (Layer 4)
    const atmoGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.055, 48, 48);
    const atmoMat = new THREE.ShaderMaterial({
      uniforms: {
        uSunDirectionWorld: { value: sunDirectionWorld },
      },
      vertexShader: AtmosphereShellShader.vertexShader,
      fragmentShader: AtmosphereShellShader.fragmentShader,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    atmoMesh.renderOrder = 2;
    atmoMeshRef.current = atmoMesh;
    scene.add(atmoMesh);

    // 7. Subtle Lat/Long Graticule Lines (Coordinate Grid)
    const graticuleGroup = new THREE.Group();
    const graticuleMat = new THREE.LineBasicMaterial({
      color: 0x78a8ce,
      transparent: true,
      opacity: 0.07,
    });

    // Latitude rings: -60 to +60 in 30 deg steps
    for (let lat = -60; lat <= 60; lat += 30) {
      const latRad = THREE.MathUtils.degToRad(lat);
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
        meridianPoints.push(latLngToVector3(lat, lng, GLOBE_RADIUS * 1.002));
      }
      const meridianGeo = new THREE.BufferGeometry().setFromPoints(meridianPoints);
      graticuleGroup.add(new THREE.Line(meridianGeo, graticuleMat));
    }
    earthGroup.add(graticuleGroup);

    // 8. Resize Observer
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

    // 10. Animation Loop & Screen Projection
    const tempVec = new THREE.Vector3();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const animate = () => {
      reqAnimRef.current = requestAnimationFrame(animate);

      // Independent slow cloud drift
      if (!prefersReducedMotion) {
        cloudMesh.rotation.y += 0.00025;
        cloudMat.uniforms.uCloudRotationOffset.value = cloudMesh.rotation.y;
      }

      // Smooth auto-rotation when user is not dragging
      if (!dragRef.current.isDragging) {
        earthGroup.rotation.y += (prefersReducedMotion ? 0 : 0.0008) + dragRef.current.velX;
        earthGroup.rotation.x += dragRef.current.velY;
        dragRef.current.velX *= 0.92;
        dragRef.current.velY *= 0.92;
        // Clamp X tilt
        earthGroup.rotation.x = Math.max(-0.6, Math.min(0.6, earthGroup.rotation.x));
      }

      // Project station 3D locations to 2D screen coordinates
      const w = container.clientWidth;
      const h = container.clientHeight;
      const newProjected: ProjectedStation[] = [];

      stations.forEach((station) => {
        const localPos = latLngToVector3(station.lat, station.lng, GLOBE_RADIUS * 1.01);
        tempVec.copy(localPos).applyMatrix4(earthGroup.matrixWorld);

        // Check if facing camera
        const toCam = camera.position.clone().sub(tempVec).normalize();
        const normal = tempVec.clone().normalize();
        const dot = normal.dot(toCam);
        const visible = dot > 0.08;

        tempVec.project(camera);
        const x = ((tempVec.x + 1) / 2) * w;
        const y = ((-tempVec.y + 1) / 2) * h;

        newProjected.push({
          station,
          x,
          y,
          visible,
          scale: Math.max(0.75, Math.min(1.05, dot * 1.1)),
        });
      });

      setProjectedStations(newProjected);
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      if (reqAnimRef.current) cancelAnimationFrame(reqAnimRef.current);
      resizeObserver.disconnect();
      renderer.dispose();
      earthGeo.dispose();
      earthShaderMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      dayTexture.dispose();
      nightTexture.dispose();
      cloudTexture.dispose();
    };
  }, [latLngToVector3, stations]);

  // Pointer drag controls (Smooth orbital drag)
  const handlePointerDown = (e: React.PointerEvent) => {
    dragRef.current.isDragging = true;
    dragRef.current.prevX = e.clientX;
    dragRef.current.prevY = e.clientY;
    dragRef.current.velX = 0;
    dragRef.current.velY = 0;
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

    dragRef.current.velX = deltaX * rotSpeed * 0.3;
    dragRef.current.velY = deltaY * rotSpeed * 0.3;
  };

  const handlePointerUp = () => {
    dragRef.current.isDragging = false;
  };

  // Zoom control
  const handleZoom = (delta: number) => {
    if (!cameraRef.current) return;
    const cam = cameraRef.current;
    cam.position.z = Math.max(4.2, Math.min(8.0, cam.position.z + delta));
  };

  const handleStationClick = (station: CpcbStation) => {
    setActiveStation(station);
    setShowStationPanel(true);
    onSelectStation?.(station);
  };

  // AQI color utility matching official CPCB categorization
  const getAqiColor = (aqi: number) => {
    if (aqi <= 50) return '#10b981'; // Good (Emerald)
    if (aqi <= 100) return '#477B60'; // Satisfactory (Muted Emerald)
    if (aqi <= 200) return '#f59e0b'; // Moderate (Amber)
    if (aqi <= 300) return '#ea580c'; // Poor (Orange)
    if (aqi <= 400) return '#e11d48'; // Very Poor (Rose)
    return '#881337'; // Severe (Crimson)
  };

  if (!webGlAvailable) {
    return (
      <div className="w-full aspect-square max-w-[540px] rounded-full bg-[#080D12] border border-[#F0EFE6]/10 flex flex-col items-center justify-center p-6 text-center text-[#F0EFE6]">
        <AlertTriangle className="w-8 h-8 text-amber-400 mb-2" />
        <h4 className="font-serif font-bold text-[#F0EFE6] text-base">WebGL Hardware Acceleration Offline</h4>
        <p className="text-xs text-[#9BAF9C] mt-1 max-w-xs font-sans">
          Your browser display adapter is using software fallback. CPCB telemetry remains live in the detailed view.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-[360px] sm:max-w-[480px] md:max-w-[540px] lg:max-w-[620px] aspect-square mx-auto flex items-center justify-center select-none"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* 3D WebGL Canvas Layer */}
      <div
        className="relative w-[92%] h-[92%] rounded-full overflow-hidden shadow-2xl cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          boxShadow: '0 0 40px rgba(0, 0, 0, 0.85)',
        }}
      >
        <canvas ref={canvasRef} className={`w-full h-full block ${viewMode === 'night' ? 'block' : 'hidden'}`} />

        {/* Alternate CPCB Satellite Radar Mode */}
        {viewMode === 'radar' && (
          <div className="relative w-full h-full rounded-full bg-[#080D12] p-6 flex flex-col justify-between overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(#10231D_1.5px,transparent_1.5px)] [background-size:16px_16px] opacity-40" />
            <div className="relative z-10 flex items-center justify-between text-xs font-mono text-[#9BAF9C]">
              <span>CPCB CAAQMS SATELLITE DISPERSION</span>
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                ACTIVE
              </span>
            </div>
            <div className="relative z-10 grid grid-cols-3 gap-2">
              {stations.length > 0 ? stations.slice(0, 3).map((station) => (
                <div key={station.id} className="p-3 rounded-xl bg-[#0B1420]/80 border border-[#F0EFE6]/10">
                  <span className="text-[10px] text-[#9BAF9C] block font-mono truncate">{station.stationName}</span>
                  <span className="text-xl font-bold text-rose-400 font-mono">{station.cpcbAqi} AQI</span>
                  <span className="block text-[9px] text-[#9BAF9C] font-mono">{station.observationTime}</span>
                </div>
              )) : (
                <div className="col-span-3 p-3 rounded-xl bg-[#0B1420]/80 border border-[#F0EFE6]/10 text-xs text-[#9BAF9C]">
                  No verified CPCB monitoring station is currently available for this location.
                </div>
              )}
            </div>
            <div className="relative z-10 text-[11px] text-[#9BAF9C]/80 font-mono">
              Verified ground monitoring network coordinated via Central Pollution Control Board
            </div>
          </div>
        )}
      </div>

      {/* =========================================================================
          ACCURATELY PROJECTED CPCB STATION BADGES (True 3D tracking)
          Only key stations visible to avoid clutter, with status indicators
          ========================================================================= */}
      {viewMode === 'night' &&
        projectedStations
          .filter((item) => item.visible && item.station.id !== activeStation.id)
          .reduce<ProjectedStation[]>((acc, item) => {
            // De-conflict overlapping pins within 24px so India's city lights stay visible
            const collides = acc.some(
              (placed) => Math.hypot(placed.x - item.x, placed.y - item.y) < 24
            );
            if (!collides) acc.push(item);
            return acc;
          }, [])
          .map((item) => {
            const aqiColor = getAqiColor(item.station.cpcbAqi);

            return (
              <button
                key={item.station.id}
                type="button"
                onClick={() => handleStationClick(item.station)}
                style={{
                  position: 'absolute',
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  transform: `translate(-50%, -50%) scale(${item.scale})`,
                  opacity: item.visible ? 1 : 0,
                  transition: 'opacity 0.25s ease-out, transform 0.1s linear',
                }}
                className="z-20 group focus:outline-none"
                title={`${item.station.stationName} (${item.station.city}): CPCB AQI ${item.station.cpcbAqi}`}
              >
                <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#080D12]/65 border border-[#F0EFE6]/15 backdrop-blur-sm shadow-lg group-hover:scale-110 transition-transform">
                  {/* Station Health Indicator Dot */}
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{
                      backgroundColor:
                        item.station.status === 'available'
                          ? aqiColor
                          : item.station.status === 'stale'
                          ? '#f59e0b'
                          : '#64748b',
                    }}
                  />
                  <span className="text-[9px] font-bold font-mono text-[#F0EFE6]">
                    {item.station.cpcbAqi}
                  </span>
                </div>
              </button>
            );
          })}

      {/* =========================================================================
          PROMINENT ACTIVE STATION PIN (Highlighted on perimeter)
          ========================================================================= */}
      {activeStation.status !== 'offline' && <div
        className="absolute z-30 transition-all duration-300"
        style={{
          right: '1%',
          top: '50%',
          transform: 'translate(0, -50%)',
        }}
      >
        <button
          type="button"
          onClick={() => {
            handleStationClick(activeStation);
            setShowStationPanel(!showStationPanel);
          }}
          className="relative group focus:outline-none"
          title={`${activeStation.stationName}: CPCB AQI ${activeStation.cpcbAqi} (Click to toggle details)`}
        >
          {/* Main glowing circular station badge */}
          <div
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex flex-col items-center justify-center font-bold text-[#080D12] font-sans shadow-2xl transition-transform transform group-hover:scale-110"
            style={{
              backgroundColor: getAqiColor(activeStation.cpcbAqi),
              boxShadow: `0 0 35px ${getAqiColor(activeStation.cpcbAqi)}88`,
            }}
          >
            <span className="text-base sm:text-lg leading-none font-mono font-bold">
              {activeStation.cpcbAqi}
            </span>
            <span className="text-[8px] uppercase tracking-wider font-sans font-semibold opacity-85">
              CPCB
            </span>
          </div>

          {/* Pointer tick line connecting toward the Earth perimeter */}
          <div
            className="absolute top-1/2 -left-2 w-3 h-3 rotate-45 -translate-y-1/2"
            style={{
              backgroundColor: getAqiColor(activeStation.cpcbAqi),
            }}
          />
        </button>
      </div>}

      {/* =========================================================================
          REFINED CPCB STATION INFORMATION PANEL (Docked neatly at bottom corner)
          Keeps the 3D Earth 100% unobstructed as the heroic main attraction!
          ========================================================================= */}
      {showStationPanel && (
        <div
          className="absolute z-30 pointer-events-auto transition-all duration-300 animate-in fade-in"
          style={{
            right: '2%',
            bottom: '12%',
          }}
        >
          <div className="w-60 sm:w-68 rounded-2xl bg-[#080D12]/92 backdrop-blur-2xl border border-[#F0EFE6]/15 p-3.5 shadow-2xl space-y-2 text-[#F0EFE6]">
            {/* Header: Verified CPCB Station & Close Button */}
            <div className="flex items-center justify-between gap-1 border-b border-[#F0EFE6]/10 pb-2">
              <div className="flex items-center gap-1.5 truncate">
                <Radio className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="font-serif font-bold text-xs truncate text-[#F0EFE6]">
                  {activeStation.stationName}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onExploreDetails}
                  className="text-[10px] text-[#78A8CE] hover:text-[#9BAF9C] font-semibold transition"
                >
                  Inspect
                </button>
                <button
                  type="button"
                  onClick={() => setShowStationPanel(false)}
                  className="w-4 h-4 rounded text-[#9BAF9C] hover:text-white flex items-center justify-center transition"
                  title="Close station panel"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Station Metadata & CPCB Category Strip */}
            <div className="flex items-center gap-2.5">
              <div
                className="px-2 py-1 rounded-lg font-bold text-center text-white shrink-0"
                style={{
                  backgroundColor: getAqiColor(activeStation.cpcbAqi),
                }}
              >
                <div className="text-xs font-mono font-bold leading-none">{activeStation.cpcbAqi}</div>
                <div className="text-[7px] uppercase tracking-wider opacity-90">NAQI</div>
              </div>
              <div className="space-y-0.5 truncate">
                <div className="text-xs font-semibold text-[#F0EFE6] truncate">
                  {activeStation.cpcbCategory}
                </div>
                <div className="text-[10px] text-[#9BAF9C] font-mono truncate">
                  Dominant: <span className="text-[#F0EFE6] font-bold">{activeStation.dominantPollutant}</span> ({activeStation.pollutantValue} {activeStation.pollutantUnit})
                </div>
              </div>
            </div>

            {/* Observation Provenance & Micro Weather Strip */}
            <div className="pt-1.5 border-t border-[#F0EFE6]/10 flex items-center justify-between text-[10px] text-[#9BAF9C] font-mono">
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#78A8CE]" />
                <span className="truncate max-w-[90px]">{activeStation.observationTime}</span>
              </div>
              <div className="flex items-center gap-2">
                <span>{activeStation.tempC}°C</span>
                <span>•</span>
                <span>{activeStation.humidity}%</span>
                <span>•</span>
                <span>{activeStation.windSpeed} km/h</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODE SWITCHER & DEV DEBUG BAR (Bottom center)
          ========================================================================= */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5">
        <div className="flex items-center p-1 rounded-full bg-[#080D12]/92 border border-[#F0EFE6]/15 backdrop-blur-md shadow-2xl text-[11px] font-semibold text-[#9BAF9C]">
          <button
            type="button"
            onClick={() => setViewMode('night')}
            className={`px-3.5 py-1 rounded-full transition-all ${
              viewMode === 'night'
                ? 'bg-[#10231D] text-[#F0EFE6] font-bold border border-[#477B60]/40 shadow-md shadow-[#477B60]/20'
                : 'hover:text-[#F0EFE6]'
            }`}
          >
            EARTH AT NIGHT
          </button>
          <button
            type="button"
            onClick={() => setViewMode('radar')}
            className={`px-3.5 py-1 rounded-full transition-all ${
              viewMode === 'radar'
                ? 'bg-[#10231D] text-[#F0EFE6] font-bold border border-[#477B60]/40 shadow-md shadow-[#477B60]/20'
                : 'hover:text-[#F0EFE6]'
            }`}
          >
            CPCB SATELLITE RADAR
          </button>
        </div>

        {/* Development Layer & Shader Debugger (Hidden in production) */}
        {process.env.NODE_ENV !== 'production' && (
          <div className="flex flex-wrap items-center justify-center gap-1 p-0.5 rounded-lg bg-black/80 border border-white/10 text-[9px] font-mono text-slate-400">
            <span className="px-1.5 text-slate-500 uppercase tracking-wider">Layers:</span>
            {[
              { id: 0, label: 'Final', activeClass: 'bg-emerald-600 text-white font-bold' },
              { id: 1, label: 'Surface', activeClass: 'bg-blue-600 text-white font-bold' },
              { id: 2, label: 'Night', activeClass: 'bg-amber-600 text-white font-bold' },
              { id: 3, label: 'Clouds', activeClass: 'bg-slate-600 text-white font-bold' },
              { id: 4, label: 'Surface+Night', activeClass: 'bg-indigo-600 text-white font-bold' },
              { id: 5, label: 'Surface+Clouds', activeClass: 'bg-cyan-600 text-white font-bold' },
              { id: 6, label: 'Night+Clouds', activeClass: 'bg-orange-600 text-white font-bold' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setDebugShaderMode(item.id)}
                className={`px-2 py-0.5 rounded ${
                  debugShaderMode === item.id ? item.activeClass : 'hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* =========================================================================
          ZOOM & INTERACTION INDICATOR (Bottom right: Zoom - +)
          ========================================================================= */}
      <div className="absolute bottom-2 right-2 z-30 flex items-center gap-1.5 text-xs text-[#9BAF9C] font-mono">
        <span className="hidden sm:inline text-[11px]">Zoom</span>
        <button
          type="button"
          onClick={() => handleZoom(0.5)}
          className="w-6 h-6 rounded-lg bg-[#0B1420]/90 hover:bg-[#122033] text-[#F0EFE6] flex items-center justify-center border border-[#F0EFE6]/10 transition"
          title="Zoom out"
        >
          <Minus className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={() => handleZoom(-0.5)}
          className="w-6 h-6 rounded-lg bg-[#0B1420]/90 hover:bg-[#122033] text-[#F0EFE6] flex items-center justify-center border border-[#F0EFE6]/10 transition"
          title="Zoom in"
        >
          <Plus className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
