import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Box,
  Camera,
  CheckCircle2,
  Crosshair,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import api from '../../api/client';

function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x070b14);

  const overheadSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  );
  overheadSoftbox.position.set(0, 6, 2);
  overheadSoftbox.rotation.x = Math.PI / 2;
  envScene.add(overheadSoftbox);

  const cyanStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 3),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide })
  );
  cyanStrip.position.set(-6, 1.5, -1);
  cyanStrip.lookAt(0, 0, 0);
  envScene.add(cyanStrip);

  const violetStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 3),
    new THREE.MeshBasicMaterial({ color: 0xa78bfa, side: THREE.DoubleSide })
  );
  violetStrip.position.set(6, 1.0, -1);
  violetStrip.lookAt(0, 0, 0);
  envScene.add(violetStrip);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return envRT;
}

/**
 * Derive a 3D depth displacement map and Sobel normal map directly from a real
 * product photograph so Three.js lighting interacts realistically with physical hardware contours.
 */
function buildDepthAndNormalMapsFromImage(img) {
  const size = 256;
  const work = document.createElement('canvas');
  work.width = size;
  work.height = size;
  const ctx = work.getContext('2d');
  ctx.drawImage(img, 0, 0, size, size);
  const src = ctx.getImageData(0, 0, size, size).data;

  const heightBuf = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const r = src[i * 4];
    const g = src[i * 4 + 1];
    const b = src[i * 4 + 2];
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255.0;
    // Center hardware silhouettes pop forward in 3D relief relative to dark studio edges
    const x = (i % size) / size - 0.5;
    const y = Math.floor(i / size) / size - 0.5;
    const radialWeight = Math.max(0, 1 - Math.sqrt(x * x + y * y) * 1.45);
    heightBuf[i] = lum * 0.65 + radialWeight * 0.35;
  }

  // Displacement canvas
  const dispCanvas = document.createElement('canvas');
  dispCanvas.width = size;
  dispCanvas.height = size;
  const dispCtx = dispCanvas.getContext('2d');
  const dispImg = dispCtx.createImageData(size, size);

  // Normal canvas (Sobel)
  const normCanvas = document.createElement('canvas');
  normCanvas.width = size;
  normCanvas.height = size;
  const normCtx = normCanvas.getContext('2d');
  const normImg = normCtx.createImageData(size, size);

  const sample = (x, y) => {
    const cx = Math.max(0, Math.min(size - 1, x));
    const cy = Math.max(0, Math.min(size - 1, y));
    return heightBuf[cy * size + cx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const v = Math.round(Math.min(1, Math.max(0, heightBuf[idx])) * 255);
      dispImg.data[idx * 4] = v;
      dispImg.data[idx * 4 + 1] = v;
      dispImg.data[idx * 4 + 2] = v;
      dispImg.data[idx * 4 + 3] = 255;

      const dx = (sample(x + 1, y) - sample(x - 1, y)) * 2.6;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * 2.6;
      const dz = 1.0;
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      normImg.data[idx * 4] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      normImg.data[idx * 4 + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      normImg.data[idx * 4 + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      normImg.data[idx * 4 + 3] = 255;
    }
  }

  dispCtx.putImageData(dispImg, 0, 0);
  normCtx.putImageData(normImg, 0, 0);

  const displacementMap = new THREE.CanvasTexture(dispCanvas);
  const normalMap = new THREE.CanvasTexture(normCanvas);
  return { displacementMap, normalMap };
}

function createPlaceholderHardwareTexture(title, subtitle, accentHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 512, 384);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#090d16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 384);
  ctx.strokeStyle = accentHex || '#06b6d4';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, 476, 348);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px Inter, sans-serif';
  ctx.fillText((title || 'PlayGrid Hardware').slice(0, 32), 36, 180);
  ctx.fillStyle = '#22d3ee';
  ctx.font = '16px monospace';
  ctx.fillText(subtitle || 'VERIFIED REAL HARDWARE', 36, 220);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildPhotorealisticStage(showcase) {
  const group = new THREE.Group();
  const isGame = showcase?.model_preset === 'game_case';
  const accent = showcase?.accent_hex || '#06b6d4';
  const frontUrl = showcase?.image_url || '';
  const rearUrl = showcase?.rear_image_url || frontUrl;

  const width = isGame ? 1.56 : 2.52;
  const height = isGame ? 2.02 : 1.88;
  const depth = isGame ? 0.14 : 0.16;

  // Brushed dark titanium chassis frame around the dual-sided 3D relief display
  const frameMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    metalness: 0.72,
    roughness: 0.25,
    clearcoat: 0.8,
  });
  const frameBox = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, height + 0.08, depth), frameMat);
  group.add(frameBox);

  // Subtle glowing cyan/accent rim bezel
  const rimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accent),
    emissive: new THREE.Color(accent),
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });
  const rimBezel = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, height + 0.1, 0.03), rimMat);
  group.add(rimBezel);

  // Front & Rear subdivided high-res 3D relief surfaces
  const frontGeo = new THREE.PlaneGeometry(width, height, 72, 54);
  const rearGeo = new THREE.PlaneGeometry(width, height, 72, 54);

  const frontMat = new THREE.MeshPhysicalMaterial({
    map: createPlaceholderHardwareTexture(showcase?.product_title, 'LOADING STUDIO TEXTURE...', accent),
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
    displacementScale: isGame ? 0.06 : 0.22,
    normalScale: new THREE.Vector2(0.85, 0.85),
  });

  const rearMat = new THREE.MeshPhysicalMaterial({
    map: createPlaceholderHardwareTexture(showcase?.product_title, 'REAR PORTS & INSPECTION', accent),
    roughness: 0.3,
    metalness: 0.1,
    clearcoat: 0.4,
    clearcoatRoughness: 0.2,
    displacementScale: isGame ? 0.05 : 0.2,
    normalScale: new THREE.Vector2(0.85, 0.85),
  });

  const frontMesh = new THREE.Mesh(frontGeo, frontMat);
  frontMesh.position.z = depth / 2 + 0.004;
  group.add(frontMesh);

  const rearMesh = new THREE.Mesh(rearGeo, rearMat);
  rearMesh.position.z = -(depth / 2 + 0.004);
  rearMesh.rotation.y = Math.PI;
  group.add(rearMesh);

  // Add iridescent Blu-ray disc peeking beside game cases
  if (isGame) {
    const discMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      metalness: 0.92,
      roughness: 0.1,
      iridescence: 1.0,
      iridescenceIOR: 1.35,
      clearcoat: 1.0,
    });
    const disc = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.72, 48), discMat);
    disc.position.set(0.62, -0.05, -0.14);
    disc.rotation.y = 0.06;
    group.add(disc);
  }

  const loader = new THREE.TextureLoader();
  const applyPhotoTexture = (url, mat) => {
    if (!url) return;
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        const { displacementMap, normalMap } = buildDepthAndNormalMapsFromImage(tex.image);
        mat.map = tex;
        mat.displacementMap = displacementMap;
        mat.normalMap = normalMap;
        mat.needsUpdate = true;
      },
      undefined,
      () => {}
    );
  };

  applyPhotoTexture(frontUrl, frontMat);
  applyPhotoTexture(rearUrl, rearMat);

  return group;
}

const MODE_LABELS = {
  BUY: { label: 'Buy Direct', cls: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' },
  TRADE_IN: { label: 'Trade-In Eligible', cls: 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300' },
  RENT: { label: 'Verified Rental Ready', cls: 'bg-violet-500/15 border-violet-500/40 text-violet-300' },
};

/**
 * Photorealistic 3D Depth-Relief & Multi-Angle Hardware Showcase.
 * Computes live height & Sobel normal maps from authentic studio photography,
 * supports 360-degree Three.js orbit (Front Hero <-> Rear Ports/Triggers),
 * raw multi-angle photo gallery inspection, and 4 interactive hardware hotspots.
 */
export default function Product3DViewer({ productId, fallbackPreset = 'dualsense' }) {
  const containerRef = useRef(null);
  const [showcase, setShowcase] = useState(null);
  const [activeHotspot, setActiveHotspot] = useState(null);
  const [autoRotate, setAutoRotate] = useState(false);
  const [viewerTab, setViewerTab] = useState('3d'); // '3d' | 'photos'
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [webglError, setWebglError] = useState('');
  const [hotspotCoords, setHotspotCoords] = useState([]);

  const autoRotateRef = useRef(false);
  const sphericalRef = useRef({ theta: 0.36, phi: 1.44, radius: 3.7 });
  const targetSphericalRef = useRef({ theta: 0.36, phi: 1.44, radius: 3.7 });
  const draggingRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const hotspotsRef = useRef([]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    let active = true;
    api
      .get(`/products/${productId}/3d-showcase`)
      .then((res) => {
        if (!active) return;
        setShowcase(res.data);
        setActivePhotoIdx(0);
        hotspotsRef.current = res.data.hotspots || [];
        if (res.data.hotspots?.length) {
          setActiveHotspot(res.data.hotspots[0]);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [productId]);

  useEffect(() => {
    if (viewerTab !== '3d') return;
    const container = containerRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglError('WebGL acceleration is unavailable in this browser.');
      return;
    }

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 400;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envRT = createStudioEnvironment(renderer);
    scene.environment = envRT.texture;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);

    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    keyLight.position.set(3, 5, 5);
    scene.add(keyLight);

    const backKeyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    backKeyLight.position.set(-3, 4, -5);
    scene.add(backKeyLight);

    const cyanRim = new THREE.PointLight(0x06b6d4, 4.5, 16);
    cyanRim.position.set(-4, 1.5, 2.5);
    scene.add(cyanRim);

    const violetRim = new THREE.PointLight(0x8b5cf6, 4.0, 16);
    violetRim.position.set(4, -1, -2.5);
    scene.add(violetRim);

    // Reflective turntable base under hardware
    const pedestalMat = new THREE.MeshPhysicalMaterial({
      color: 0x090f1c,
      roughness: 0.22,
      metalness: 0.78,
      clearcoat: 0.7,
    });
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.84, 0.08, 64), pedestalMat);
    pedestal.position.set(0, -1.16, 0);
    scene.add(pedestal);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.55 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.68, 1.73, 64), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, -1.11, 0);
    scene.add(ring);

    const stageGroup = buildPhotorealisticStage(
      showcase || { model_preset: fallbackPreset, accent_hex: '#06b6d4', image_url: '' }
    );
    scene.add(stageGroup);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 400;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    const projectedVec = new THREE.Vector3();

    const animate = () => {
      rafId = requestAnimationFrame(animate);

      if (autoRotateRef.current && !draggingRef.current.active) {
        targetSphericalRef.current.theta += 0.005;
      }

      const cur = sphericalRef.current;
      const tgt = targetSphericalRef.current;
      cur.theta += (tgt.theta - cur.theta) * 0.12;
      cur.phi += (tgt.phi - cur.phi) * 0.12;
      cur.radius += (tgt.radius - cur.radius) * 0.12;

      const sinPhi = Math.sin(cur.phi);
      camera.position.set(
        cur.radius * sinPhi * Math.sin(cur.theta),
        cur.radius * Math.cos(cur.phi),
        cur.radius * sinPhi * Math.cos(cur.theta)
      );
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);

      const hsList = hotspotsRef.current;
      if (hsList.length > 0) {
        const nextCoords = hsList.map((hs) => {
          projectedVec.set(hs.position[0], hs.position[1], hs.position[2]);
          projectedVec.project(camera);
          return {
            id: hs.id,
            xPct: ((projectedVec.x + 1) / 2) * 100,
            yPct: ((-projectedVec.y + 1) / 2) * 100,
            visible: projectedVec.z < 1,
          };
        });
        setHotspotCoords(nextCoords);
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      envRT.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            if (m.displacementMap) m.displacementMap.dispose();
            if (m.normalMap) m.normalMap.dispose();
            m.dispose();
          });
        }
      });
      renderer.dispose();
    };
  }, [viewerTab, showcase?.image_url, showcase?.rear_image_url, showcase?.model_preset, showcase?.accent_hex, fallbackPreset]);

  const startDrag = (clientX, clientY) => {
    draggingRef.current = { active: true, lastX: clientX, lastY: clientY };
    setAutoRotate(false);
  };

  const moveDrag = (clientX, clientY) => {
    if (!draggingRef.current.active) return;
    const dx = clientX - draggingRef.current.lastX;
    const dy = clientY - draggingRef.current.lastY;
    draggingRef.current.lastX = clientX;
    draggingRef.current.lastY = clientY;
    targetSphericalRef.current.theta -= dx * 0.01;
    targetSphericalRef.current.phi = Math.max(
      0.55,
      Math.min(Math.PI - 0.55, targetSphericalRef.current.phi - dy * 0.007)
    );
  };

  const endDrag = () => {
    draggingRef.current.active = false;
  };

  const adjustZoom = (delta) => {
    targetSphericalRef.current.radius = Math.max(
      2.5,
      Math.min(6.2, targetSphericalRef.current.radius + delta)
    );
  };

  const applyCameraTarget = (theta, phi, radius) => {
    setViewerTab('3d');
    setAutoRotate(false);
    targetSphericalRef.current = { theta, phi, radius };
  };

  const focusHotspot = (hs) => {
    setActiveHotspot(hs);
    applyCameraTarget(hs.camera_theta, hs.camera_phi, hs.camera_radius);
  };

  const angles = showcase?.inspection_angles || [];
  const activeAngle = angles[activePhotoIdx] || angles[0];

  return (
    <div className="rounded-2xl bg-[#090d16] border border-cyan-500/35 overflow-hidden shadow-2xl">
      {/* Top Toolbar */}
      <div className="px-4 py-2.5 bg-[#111827] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewerTab('3d')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-colors ${
              viewerTab === '3d'
                ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                : 'bg-[#090d16] border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            3D Depth Showcase
          </button>
          {angles.length > 0 && (
            <button
              type="button"
              onClick={() => setViewerTab('photos')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-colors ${
                viewerTab === 'photos'
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                  : 'bg-[#090d16] border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              Real Angles ({angles.length})
            </button>
          )}
        </div>

        {viewerTab === '3d' && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAutoRotate((r) => !r)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-mono text-slate-200"
            >
              {autoRotate ? <Pause className="w-3 h-3 text-cyan-400" /> : <Play className="w-3 h-3 text-emerald-400" />}
              {autoRotate ? 'Spinning' : 'Auto-Orbit'}
            </button>
            <button
              type="button"
              onClick={() => adjustZoom(-0.45)}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => adjustZoom(0.45)}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setAutoRotate(false);
                targetSphericalRef.current = { theta: 0.36, phi: 1.44, radius: 3.7 };
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
              aria-label="Reset camera"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Stage Area: Photorealistic 3D Depth Stage OR Multi-Angle Real Photo Inspector */}
      {viewerTab === '3d' ? (
        <div
          className="relative w-full h-80 sm:h-96 bg-[radial-gradient(circle_at_center,_rgba(6,182,212,0.14)_0%,_rgba(9,13,22,1)_72%)] cursor-grab active:cursor-grabbing select-none overflow-hidden"
          onMouseDown={(e) => startDrag(e.clientX, e.clientY)}
          onMouseMove={(e) => moveDrag(e.clientX, e.clientY)}
          onMouseUp={endDrag}
          onMouseLeave={endDrag}
          onTouchStart={(e) => e.touches[0] && startDrag(e.touches[0].clientX, e.touches[0].clientY)}
          onTouchMove={(e) => e.touches[0] && moveDrag(e.touches[0].clientX, e.touches[0].clientY)}
          onTouchEnd={endDrag}
          onWheel={(e) => adjustZoom(e.deltaY > 0 ? 0.35 : -0.35)}
        >
          {webglError ? (
            <div className="w-full h-full flex items-center justify-center text-xs text-slate-400 px-6 text-center">
              {webglError}
            </div>
          ) : (
            <div ref={containerRef} className="w-full h-full" />
          )}

          {(showcase?.hotspots || []).map((hs, idx) => {
            const coord = hotspotCoords.find((c) => c.id === hs.id);
            if (!coord || !coord.visible) return null;
            const isActive = activeHotspot?.id === hs.id;
            return (
              <button
                key={hs.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  focusHotspot(hs);
                }}
                style={{ left: `${coord.xPct}%`, top: `${coord.yPct}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-mono font-bold border backdrop-blur-md transition-all ${
                  isActive
                    ? 'bg-cyan-500 text-slate-950 border-white shadow-[0_0_16px_rgba(6,182,212,0.9)] scale-110'
                    : 'bg-[#090d16]/85 text-cyan-200 border-cyan-500/60 hover:border-white'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-black/30 flex items-center justify-center text-[9px]">
                  {idx + 1}
                </span>
                <span className="hidden sm:inline">{hs.title}</span>
              </button>
            );
          })}

          <span className="absolute bottom-2.5 left-3 text-[10px] font-mono text-slate-400 pointer-events-none">
            Drag 360° (Front ↔ Rear Ports) · Scroll to zoom · Click pins to inspect
          </span>
        </div>
      ) : (
        <div className="p-4 bg-[#090d16] space-y-3">
          {activeAngle && (
            <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-[#060911] aspect-[4/3] flex items-center justify-center">
              <img
                src={activeAngle.image_url}
                alt={activeAngle.label}
                className="w-full h-full object-contain"
              />
              <span className="absolute bottom-3 left-3 right-3 px-3 py-2 rounded-xl bg-black/80 backdrop-blur-md border border-slate-700 text-xs text-slate-200">
                <strong className="text-cyan-300">{activeAngle.label}:</strong> {activeAngle.caption}
              </span>
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {angles.map((ang, idx) => (
              <button
                key={ang.id}
                type="button"
                onClick={() => setActivePhotoIdx(idx)}
                className={`p-2 rounded-xl border text-left transition-all flex items-center gap-2 ${
                  activePhotoIdx === idx
                    ? 'bg-cyan-500/15 border-cyan-500/60 text-white'
                    : 'bg-[#111827] border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <img src={ang.image_url} alt={ang.label} className="w-10 h-10 rounded-lg object-cover shrink-0" />
                <span className="text-[11px] font-semibold line-clamp-2">{ang.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Seller Authenticity Strip (Buy / Trade-In / Rent Ready) + Controls */}
      <div className="p-4 bg-[#111827] border-t border-slate-800 space-y-3">
        {showcase && (
          <div className="p-3 rounded-xl bg-[#090d16] border border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              {showcase.seller_hub}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(showcase.listing_modes || []).map((mode) => {
                const cfg = MODE_LABELS[mode] || { label: mode, cls: 'bg-slate-800 text-slate-300 border-slate-700' };
                return (
                  <span
                    key={mode}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${cfg.cls}`}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    {cfg.label}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-mono text-slate-400">Angles:</span>
          {(showcase?.camera_presets || []).map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyCameraTarget(preset.theta, preset.phi, preset.radius)}
              className="px-2.5 py-1 rounded-lg bg-[#090d16] border border-slate-700 hover:border-cyan-500/60 text-[11px] font-mono text-slate-200 transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(showcase?.hotspots || []).map((hs, idx) => {
            const isActive = activeHotspot?.id === hs.id;
            return (
              <button
                key={hs.id}
                type="button"
                onClick={() => focusHotspot(hs)}
                className={`p-2 rounded-xl border text-left transition-all ${
                  isActive
                    ? 'bg-cyan-500/15 border-cyan-500/60 text-white'
                    : 'bg-[#090d16] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span className="text-[10px] font-mono text-cyan-400 block">0{idx + 1} · {hs.badge}</span>
                <span className="text-xs font-bold line-clamp-1">{hs.title}</span>
              </button>
            );
          })}
        </div>

        {activeHotspot && (
          <div className="p-3.5 rounded-xl bg-[#090d16] border border-cyan-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Crosshair className="w-4 h-4 text-cyan-400 shrink-0" />
                <h3 className="text-xs font-bold text-white">{activeHotspot.title}</h3>
                <span className="px-2 py-0.5 rounded bg-violet-500/15 border border-violet-500/40 text-[10px] font-mono text-violet-300">
                  {activeHotspot.badge}
                </span>
              </div>
              <p className="text-xs text-slate-400">{activeHotspot.summary}</p>
            </div>
            <span className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-xs font-mono font-bold text-emerald-300 shrink-0">
              {activeHotspot.telemetry_value}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
