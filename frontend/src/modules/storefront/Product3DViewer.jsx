import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Box,
  Crosshair,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import api from '../../api/client';

function buildDualSenseMesh(accentHex) {
  const group = new THREE.Group();

  const shellMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.28,
    metalness: 0.15,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.42,
    metalness: 0.35,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  const triggerMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.6,
  });

  // Main upper deck
  const centerBody = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.42, 1.15), shellMat);
  centerBody.position.set(0, 0.05, 0);
  group.add(centerBody);

  // Lower dark trim
  const lowerTrim = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.32, 0.96), coreMat);
  lowerTrim.position.set(0, -0.06, 0.06);
  group.add(lowerTrim);

  // Left & right ergonomic grips
  [-1, 1].forEach((side) => {
    const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.78, 8, 16), shellMat);
    grip.position.set(side * 1.04, -0.34, 0.36);
    grip.rotation.set(0.45, 0, side * -0.26);
    group.add(grip);

    // Thumbstick base + cap
    const stickStem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 20), coreMat);
    stickStem.position.set(side * 0.46, 0.32, 0.28);
    group.add(stickStem);

    const stickCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.06, 24), coreMat);
    stickCap.position.set(side * 0.46, 0.42, 0.28);
    group.add(stickCap);

    // L1/R1 bumpers + L2/R2 adaptive triggers
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.22), coreMat);
    bumper.position.set(side * 0.82, 0.28, -0.52);
    group.add(bumper);

    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.28), triggerMat);
    trigger.position.set(side * 0.82, 0.12, -0.66);
    trigger.rotation.x = -0.35;
    group.add(trigger);
  });

  // Touchpad + cyan/accent light strips
  const touchpad = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.56), coreMat);
  touchpad.position.set(0, 0.28, -0.14);
  group.add(touchpad);

  const lightBar = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.04, 0.6), glowMat);
  lightBar.position.set(0, 0.25, -0.14);
  group.add(lightBar);

  // Face buttons (4) on right
  const btnOffsets = [
    [0, 0.16],
    [0.16, 0],
    [0, -0.16],
    [-0.16, 0],
  ];
  btnOffsets.forEach(([bx, bz]) => {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 16), glowMat);
    btn.position.set(0.84 + bx, 0.29, -0.02 + bz);
    group.add(btn);
  });

  // D-Pad cross on left
  const dpadH = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.11), coreMat);
  dpadH.position.set(-0.84, 0.29, -0.02);
  group.add(dpadH);
  const dpadV = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.34), coreMat);
  dpadV.position.set(-0.84, 0.29, -0.02);
  group.add(dpadV);

  group.rotation.x = 0.25;
  return group;
}

function buildConsoleMesh(accentHex, isPs4) {
  const group = new THREE.Group();
  const finColor = isPs4 ? 0x0f172a : 0xf1f5f9;
  const finMat = new THREE.MeshStandardMaterial({ color: finColor, roughness: 0.25, metalness: 0.2 });
  const coreMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.3, metalness: 0.55 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 0.9,
  });

  // Center core
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.15, 1.32), coreMat);
  group.add(core);

  // Outer dual panels
  [-0.28, 0.28].forEach((xOffset) => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.28, 1.42), finMat);
    panel.position.set(xOffset, 0.04, 0);
    group.add(panel);
  });

  // Glowing front LED strips
  [-0.21, 0.21].forEach((xOffset) => {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.95, 0.05), glowMat);
    led.position.set(xOffset, 0.05, 0.67);
    group.add(led);
  });

  // Base stand
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.08, 32), coreMat);
  stand.position.set(0, -1.12, 0);
  group.add(stand);

  return group;
}

function buildHeadsetMesh(accentHex) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3, metalness: 0.18 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6, metalness: 0.2 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 0.8,
  });

  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.1, 14, 36, Math.PI), bodyMat);
  headband.position.set(0, 0.2, 0);
  group.add(headband);

  [-0.86, 0.86].forEach((xPos) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 28), bodyMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(xPos, -0.18, 0);
    group.add(cup);

    const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 12, 24), padMat);
    cushion.rotation.y = Math.PI / 2;
    cushion.position.set(xPos > 0 ? xPos - 0.14 : xPos + 0.14, -0.18, 0);
    group.add(cushion);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 8, 28), glowMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(xPos > 0 ? xPos + 0.15 : xPos - 0.15, -0.18, 0);
    group.add(ring);
  });

  return group;
}

function buildGameCaseMesh(accentHex) {
  const group = new THREE.Group();
  const caseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.32, metalness: 0.3 });
  const artMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.2 });
  const bannerMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 0.65,
  });

  const box = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.9, 0.18), caseMat);
  group.add(box);

  const cover = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.55, 0.2), artMat);
  cover.position.set(0, -0.1, 0);
  group.add(cover);

  const topBanner = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 0.21), bannerMat);
  topBanner.position.set(0, 0.8, 0);
  group.add(topBanner);

  return group;
}

/**
 * Interactive 360-degree Three.js product viewer with studio rim lighting,
 * mouse/touch orbit controls, zoom, camera presets, and clickable hardware hotspots.
 */
export default function Product3DViewer({ productId, fallbackPreset = 'dualsense' }) {
  const containerRef = useRef(null);
  const [showcase, setShowcase] = useState(null);
  const [activeHotspot, setActiveHotspot] = useState(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [webglError, setWebglError] = useState('');
  const [hotspotCoords, setHotspotCoords] = useState([]);

  const autoRotateRef = useRef(true);
  const sphericalRef = useRef({ theta: 0.58, phi: 1.12, radius: 4.3 });
  const targetSphericalRef = useRef({ theta: 0.58, phi: 1.12, radius: 4.3 });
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
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);

    // Studio Lighting + Cyan/Violet Rim Lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const cyanRim = new THREE.PointLight(0x06b6d4, 4.5, 16);
    cyanRim.position.set(-4, 2, -3);
    scene.add(cyanRim);

    const violetRim = new THREE.PointLight(0x8b5cf6, 4.0, 16);
    violetRim.position.set(4, -1, -3);
    scene.add(violetRim);

    // Turntable pedestal
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x0b1220,
      roughness: 0.4,
      metalness: 0.6,
    });
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 0.08, 48), pedestalMat);
    pedestal.position.set(0, -1.22, 0);
    scene.add(pedestal);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.45 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.72, 1.78, 48), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, -1.17, 0);
    scene.add(ring);

    const preset = showcase?.model_preset || fallbackPreset;
    const accent = showcase?.accent_hex || '#06b6d4';
    let modelGroup;
    if (preset === 'ps5_console' || preset === 'ps4_console') {
      modelGroup = buildConsoleMesh(accent, preset === 'ps4_console');
    } else if (preset === 'headset') {
      modelGroup = buildHeadsetMesh(accent);
    } else if (preset === 'game_case') {
      modelGroup = buildGameCaseMesh(accent);
    } else {
      modelGroup = buildDualSenseMesh(accent);
    }
    scene.add(modelGroup);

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
        targetSphericalRef.current.theta += 0.0055;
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

      // Project 3D hotspot anchors into 2D overlay percentages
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
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, [showcase?.model_preset, showcase?.accent_hex, fallbackPreset]);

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
      0.35,
      Math.min(Math.PI - 0.35, targetSphericalRef.current.phi - dy * 0.008)
    );
  };

  const endDrag = () => {
    draggingRef.current.active = false;
  };

  const adjustZoom = (delta) => {
    targetSphericalRef.current.radius = Math.max(
      2.6,
      Math.min(6.6, targetSphericalRef.current.radius + delta)
    );
  };

  const applyCameraTarget = (theta, phi, radius) => {
    setAutoRotate(false);
    targetSphericalRef.current = { theta, phi, radius };
  };

  const focusHotspot = (hs) => {
    setActiveHotspot(hs);
    applyCameraTarget(hs.camera_theta, hs.camera_phi, hs.camera_radius);
  };

  return (
    <div className="rounded-2xl bg-[#090d16] border border-cyan-500/30 overflow-hidden shadow-2xl space-y-0">
      {/* Top Toolbar */}
      <div className="px-4 py-2.5 bg-[#111827] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
          <Box className="w-4 h-4 text-cyan-400" />
          <span>360° Interactive Three.js Hardware Inspection</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoRotate((r) => !r)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-mono text-slate-200"
          >
            {autoRotate ? <Pause className="w-3 h-3 text-cyan-400" /> : <Play className="w-3 h-3 text-emerald-400" />}
            {autoRotate ? 'Auto-Rotate' : 'Paused'}
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(-0.5)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(0.5)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoRotate(true);
              targetSphericalRef.current = { theta: 0.58, phi: 1.12, radius: 4.3 };
            }}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
            aria-label="Reset camera"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive WebGL Stage + Projected Hotspot Pins */}
      <div
        className="relative w-full h-80 sm:h-96 bg-[radial-gradient(circle_at_center,_rgba(6,182,212,0.12)_0%,_rgba(9,13,22,1)_72%)] cursor-grab active:cursor-grabbing select-none overflow-hidden"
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

        {/* Clickable 3D Hotspots */}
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
          Drag to orbit 360° · Scroll to zoom · Click numbered pins to inspect
        </span>
      </div>

      {/* Camera Presets + Active Hotspot Inspection Card */}
      <div className="p-4 bg-[#111827] border-t border-slate-800 space-y-3">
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

        {/* Hotspot quick-pills */}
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
