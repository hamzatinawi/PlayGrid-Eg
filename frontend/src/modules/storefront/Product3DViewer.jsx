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

function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x070b14);

  const overheadSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  );
  overheadSoftbox.position.set(0, 6, 1);
  overheadSoftbox.rotation.x = Math.PI / 2;
  envScene.add(overheadSoftbox);

  const cyanStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 3),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide })
  );
  cyanStrip.position.set(-6, 1.5, -2);
  cyanStrip.lookAt(0, 0, 0);
  envScene.add(cyanStrip);

  const violetStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 3),
    new THREE.MeshBasicMaterial({ color: 0xa78bfa, side: THREE.DoubleSide })
  );
  violetStrip.position.set(6, 1.0, -2);
  violetStrip.lookAt(0, 0, 0);
  envScene.add(violetStrip);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return envRT;
}

function createMicroGripTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#b8b8b8';
  for (let y = 4; y < 128; y += 8) {
    for (let x = 4; x < 128; x += 8) {
      ctx.beginPath();
      ctx.arc(x + ((y / 8) % 2) * 4, y, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function createSymbolButtonTexture(symbol, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = color;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (symbol === 'triangle') {
    ctx.beginPath();
    ctx.moveTo(64, 28);
    ctx.lineTo(98, 94);
    ctx.lineTo(30, 94);
    ctx.closePath();
    ctx.stroke();
  } else if (symbol === 'circle') {
    ctx.beginPath();
    ctx.arc(64, 64, 32, 0, Math.PI * 2);
    ctx.stroke();
  } else if (symbol === 'cross') {
    ctx.beginPath();
    ctx.moveTo(36, 36);
    ctx.lineTo(92, 92);
    ctx.moveTo(92, 36);
    ctx.lineTo(36, 92);
    ctx.stroke();
  } else {
    ctx.strokeRect(34, 34, 60, 60);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createVentLouversTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#1e293b';
  for (let y = 8; y < 256; y += 14) {
    ctx.fillRect(0, y, 256, 5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createGameBannerTexture(title, platform, pegi) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');

  // Dark rich fallback gradient
  const grad = ctx.createLinearGradient(0, 0, 512, 680);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.55, '#1e293b');
  grad.addColorStop(1, '#090d16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 680);

  // Subtle geometric artwork lines
  ctx.strokeStyle = 'rgba(6,182,212,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(256, 390, 140, 0, Math.PI * 2);
  ctx.stroke();

  // Top PS5 / PS4 Header Banner
  const isPs4 = platform?.toUpperCase() === 'PS4';
  ctx.fillStyle = isPs4 ? '#1d4ed8' : '#f8fafc';
  ctx.fillRect(0, 0, 512, 74);
  ctx.fillStyle = isPs4 ? '#ffffff' : '#090d16';
  ctx.font = 'bold 34px Inter, sans-serif';
  ctx.fillText(platform || 'PS5', 28, 49);
  ctx.font = '600 18px monospace';
  ctx.fillStyle = isPs4 ? '#bfdbfe' : '#0284c7';
  ctx.fillText('PLAYGRID EG EDITION', 235, 45);

  // Title text
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Inter, sans-serif';
  const words = (title || 'PlayStation Title').split(' ');
  let line = '';
  let y = 515;
  words.forEach((word) => {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > 430) {
      ctx.fillText(line, 36, y);
      line = word;
      y += 38;
    } else {
      line = test;
    }
  });
  if (line) ctx.fillText(line, 36, y);

  // PEGI badge
  ctx.fillStyle = '#06b6d4';
  ctx.fillRect(36, 608, 92, 40);
  ctx.fillStyle = '#090d16';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(`PEGI ${pegi || '12+'}`, 44, 635);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSculptedController(accentHex, variant) {
  const group = new THREE.Group();
  const gripBump = createMicroGripTexture();

  const palette = {
    midnight_black: { shell: 0x181c24, trim: 0x090d16, glow: 0x06b6d4, isEdge: false, isDs4: false },
    cosmic_red: { shell: 0xb91c3b, trim: 0x111827, glow: 0xf43f5e, isEdge: false, isDs4: false },
    edge_pro: { shell: 0xf1f5f9, trim: 0x0b0f19, glow: 0x06b6d4, isEdge: true, isDs4: false },
    dualshock4: { shell: 0x141923, trim: 0x0b0f19, glow: 0x3b82f6, isEdge: false, isDs4: true },
    standard: { shell: 0xe2e8f0, trim: 0x0f172a, glow: new THREE.Color(accentHex).getHex(), isEdge: false, isDs4: false },
  }[variant] || { shell: 0xe2e8f0, trim: 0x0f172a, glow: 0x06b6d4, isEdge: false, isDs4: false };

  const shellMat = new THREE.MeshPhysicalMaterial({
    color: palette.shell,
    roughness: 0.34,
    metalness: 0.08,
    clearcoat: 0.35,
    clearcoatRoughness: 0.25,
    bumpMap: gripBump,
    bumpScale: 0.008,
  });

  const pianoTrimMat = new THREE.MeshPhysicalMaterial({
    color: palette.trim,
    roughness: 0.16,
    metalness: 0.25,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x11151d,
    roughness: 0.72,
    metalness: 0.05,
    bumpMap: gripBump,
    bumpScale: 0.015,
  });

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.24,
    metalness: 0.85,
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color: palette.glow,
    emissive: palette.glow,
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });

  // Sculpted DualSense upper shell via Bezier ExtrudeGeometry
  const shellShape = new THREE.Shape();
  shellShape.moveTo(-1.05, 0.42);
  shellShape.quadraticCurveTo(0, 0.56, 1.05, 0.42);
  shellShape.bezierCurveTo(1.42, 0.36, 1.56, -0.15, 1.42, -0.78);
  shellShape.bezierCurveTo(1.32, -1.08, 1.04, -1.12, 0.88, -0.82);
  shellShape.quadraticCurveTo(0.65, -0.35, 0.42, -0.32);
  shellShape.lineTo(-0.42, -0.32);
  shellShape.quadraticCurveTo(-0.65, -0.35, -0.88, -0.82);
  shellShape.bezierCurveTo(-1.04, -1.12, -1.32, -1.08, -1.42, -0.78);
  shellShape.bezierCurveTo(-1.56, -0.15, -1.42, 0.36, -1.05, 0.42);

  const mainShellGeo = new THREE.ExtrudeGeometry(shellShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.11,
    bevelSize: 0.08,
    bevelSegments: 5,
    curveSegments: 24,
  });
  mainShellGeo.center();
  const mainShell = new THREE.Mesh(mainShellGeo, shellMat);
  mainShell.rotation.x = -Math.PI / 2;
  group.add(mainShell);

  // Glossy central U-trim faceplate
  const trimShape = new THREE.Shape();
  trimShape.moveTo(-0.56, 0.44);
  trimShape.lineTo(0.56, 0.44);
  trimShape.lineTo(0.48, -0.32);
  trimShape.quadraticCurveTo(0, -0.44, -0.48, -0.32);
  trimShape.closePath();

  const trimGeo = new THREE.ExtrudeGeometry(trimShape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 3,
  });
  trimGeo.center();
  const centerTrim = new THREE.Mesh(trimGeo, pianoTrimMat);
  centerTrim.rotation.x = -Math.PI / 2;
  centerTrim.position.set(0, 0.02, 0.04);
  group.add(centerTrim);

  // Sculpted trapezoidal Touchpad + side RGB lightbars
  const padGeo = new THREE.BoxGeometry(0.92, 0.07, 0.52);
  const touchpad = new THREE.Mesh(padGeo, pianoTrimMat);
  touchpad.position.set(0, 0.27, -0.2);
  group.add(touchpad);

  [-0.48, 0.48].forEach((xSide) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.055, 0.52), glowMat);
    bar.position.set(xSide, 0.27, -0.2);
    bar.rotation.y = xSide < 0 ? 0.08 : -0.08;
    group.add(bar);
  });

  // Twin Contoured Analog Thumbsticks (gimbal dome + shaft + concave rubber cap + ring)
  [-0.42, 0.42].forEach((xSide) => {
    const gimbal = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 16), rubberMat);
    gimbal.scale.set(1, 0.55, 1);
    gimbal.position.set(xSide, 0.24, 0.22);
    group.add(gimbal);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.18, 20), metalMat);
    stem.position.set(xSide, 0.34, 0.22);
    group.add(stem);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.145, 0.065, 28), rubberMat);
    cap.position.set(xSide, 0.43, 0.22);
    group.add(cap);

    const gripRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.02, 10, 28), rubberMat);
    gripRing.rotation.x = Math.PI / 2;
    gripRing.position.set(xSide, 0.46, 0.22);
    group.add(gripRing);
  });

  // PlayStation Face Buttons with authentic Triangle/Circle/Cross/Square decals
  const faceButtons = [
    { sym: 'triangle', color: '#34d399', dx: 0, dz: -0.18 },
    { sym: 'circle', color: '#fb7185', dx: 0.18, dz: 0 },
    { sym: 'cross', color: '#60a5fa', dx: 0, dz: 0.18 },
    { sym: 'square', color: '#e879f9', dx: -0.18, dz: 0 },
  ];
  faceButtons.forEach(({ sym, color, dx, dz }) => {
    const tex = createSymbolButtonTexture(sym, color);
    const btnMat = new THREE.MeshPhysicalMaterial({
      map: tex,
      roughness: 0.2,
      clearcoat: 0.85,
    });
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.065, 24), btnMat);
    btn.position.set(0.86 + dx, 0.28, -0.14 + dz);
    group.add(btn);
  });

  // Sculpted D-Pad
  const dpadH = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.12), pianoTrimMat);
  dpadH.position.set(-0.86, 0.28, -0.14);
  group.add(dpadH);
  const dpadV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.36), pianoTrimMat);
  dpadV.position.set(-0.86, 0.28, -0.14);
  group.add(dpadV);

  // PS Home Button & Mute Bar
  const psBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 24), pianoTrimMat);
  psBtn.position.set(0, 0.25, 0.2);
  group.add(psBtn);
  const muteLed = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.025), glowMat);
  muteLed.position.set(0, 0.26, 0.32);
  group.add(muteLed);

  // Curved L1/R1 Bumpers & L2/R2 Adaptive Triggers + Edge Rear Paddles
  [-1, 1].forEach((side) => {
    const bumper = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.34, 6, 12), pianoTrimMat);
    bumper.rotation.z = Math.PI / 2;
    bumper.rotation.y = side * -0.12;
    bumper.position.set(side * 0.86, 0.23, -0.58);
    group.add(bumper);

    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.24), metalMat);
    trigger.position.set(side * 0.86, 0.04, -0.72);
    trigger.rotation.x = -0.45;
    group.add(trigger);

    if (palette.isEdge) {
      const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.38), metalMat);
      paddle.position.set(side * 0.42, -0.28, 0.2);
      paddle.rotation.y = side * 0.28;
      group.add(paddle);
    }
  });

  group.rotation.x = 0.26;
  return group;
}

function buildPs5ConsoleMesh(accentHex) {
  const group = new THREE.Group();
  const louverTex = createVentLouversTexture();

  const whitePlateMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.32,
    metalness: 0.06,
    clearcoat: 0.25,
  });
  const pianoCoreMat = new THREE.MeshPhysicalMaterial({
    color: 0x090d16,
    roughness: 0.12,
    metalness: 0.3,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const ventMat = new THREE.MeshStandardMaterial({
    map: louverTex,
    roughness: 0.6,
  });
  const metalStandMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.3,
    metalness: 0.8,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.5,
  });

  // Glossy black central tower
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.08, 1.28), pianoCoreMat);
  group.add(core);

  // Recessed vent side trim
  const ventStrip = new THREE.Mesh(new THREE.BoxGeometry(0.44, 2.02, 1.18), ventMat);
  ventStrip.position.set(0, 0.02, -0.02);
  group.add(ventStrip);

  // Curved outer S-profile white fins (2-part PS5 Slim split)
  [-0.27, 0.27].forEach((xSide) => {
    const finShape = new THREE.Shape();
    finShape.moveTo(-0.68, -1.08);
    finShape.quadraticCurveTo(0.1, -1.04, 0.72, -1.02);
    finShape.bezierCurveTo(0.76, -0.2, 0.66, 0.5, 0.78, 1.16);
    finShape.quadraticCurveTo(0.0, 1.08, -0.68, 1.12);
    finShape.closePath();

    const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 3,
    });
    finGeo.center();
    const fin = new THREE.Mesh(finGeo, whitePlateMat);
    fin.rotation.y = Math.PI / 2;
    fin.position.set(xSide, 0.04, 0);
    group.add(fin);

    // Slim horizontal matte/gloss separation line
    const slimSplit = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 1.44), pianoCoreMat);
    slimSplit.position.set(xSide, 0.05, 0);
    group.add(slimSplit);
  });

  // Glowing front cyan LED light channels
  [-0.2, 0.2].forEach((xSide) => {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.024, 1.92, 0.04), glowMat);
    led.position.set(xSide, 0.04, 0.65);
    group.add(led);
  });

  // Brushed circular pedestal base
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.84, 0.08, 40), metalStandMat);
  stand.position.set(0, -1.12, 0);
  group.add(stand);

  return group;
}

function buildPs4ProMesh(accentHex) {
  const group = new THREE.Group();
  const matteBlack = new THREE.MeshPhysicalMaterial({
    color: 0x11151d,
    roughness: 0.42,
    metalness: 0.18,
    clearcoat: 0.2,
  });
  const ventMat = new THREE.MeshStandardMaterial({
    map: createVentLouversTexture(),
    roughness: 0.65,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex || '#3b82f6'),
    emissive: new THREE.Color(accentHex || '#3b82f6'),
    emissiveIntensity: 1.5,
  });

  // Authentic three-tiered slanted PS4 Pro silhouette
  [-0.22, 0, 0.22].forEach((xOffset, idx) => {
    const tier = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.92 - idx * 0.04, 1.42 - idx * 0.04), matteBlack);
    tier.position.set(xOffset, 0, idx * 0.03 - 0.03);
    tier.rotation.x = -0.14;
    group.add(tier);

    if (idx < 2) {
      const gap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.84, 1.32), ventMat);
      gap.position.set(xOffset + 0.11, 0, idx * 0.03 - 0.015);
      gap.rotation.x = -0.14;
      group.add(gap);
    }
  });

  // Iconic blue PS4 light bar along front edge
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.82, 0.04), glowMat);
  led.position.set(0.11, 0.0, 0.72);
  led.rotation.x = -0.14;
  group.add(led);

  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.07, 1.35), matteBlack);
  stand.position.set(0, -1.08, 0);
  group.add(stand);

  return group;
}

function buildHeadsetMesh(accentHex) {
  const group = new THREE.Group();
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.28,
    clearcoat: 0.5,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.65,
    bumpMap: createMicroGripTexture(),
    bumpScale: 0.012,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.3,
  });

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.085, 16, 44, Math.PI), shellMat);
  band.position.set(0, 0.22, 0);
  group.add(band);

  const innerStrap = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 12, 36, Math.PI), leatherMat);
  innerStrap.position.set(0, 0.2, 0);
  group.add(innerStrap);

  [-0.86, 0.86].forEach((xSide) => {
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 20), shellMat);
    cup.scale.set(0.38, 1.12, 0.92);
    cup.position.set(xSide, -0.16, 0);
    group.add(cup);

    const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 14, 28), leatherMat);
    cushion.rotation.y = Math.PI / 2;
    cushion.scale.set(1, 1.12, 1);
    cushion.position.set(xSide > 0 ? xSide - 0.12 : xSide + 0.12, -0.16, 0);
    group.add(cushion);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 10, 32), glowMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(xSide > 0 ? xSide + 0.15 : xSide - 0.15, -0.16, 0);
    group.add(ring);
  });

  return group;
}

function buildGameCaseMesh(showcase) {
  const group = new THREE.Group();
  const title = showcase?.product_title || 'PlayGrid Title';
  const platform = showcase?.platform || 'PS5';
  const pegi = showcase?.pegi_rating || '12+';
  const imageUrl = showcase?.image_url || '';

  const fallbackTex = createGameBannerTexture(title, platform, pegi);
  const coverMat = new THREE.MeshPhysicalMaterial({
    map: fallbackTex,
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
  });

  // Load real cover art texture asynchronously when available
  if (imageUrl) {
    const loader = new THREE.TextureLoader();
    loader.load(
      imageUrl,
      (loadedTex) => {
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        coverMat.map = loadedTex;
        coverMat.needsUpdate = true;
      },
      undefined,
      () => {}
    );
  }

  const casePlasticColor = platform.toUpperCase() === 'PS4' ? 0x1d4ed8 : 0x0f172a;
  const caseMat = new THREE.MeshPhysicalMaterial({
    color: casePlasticColor,
    roughness: 0.2,
    metalness: 0.1,
    clearcoat: 0.9,
  });

  // Rounded keep-case spine & body
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.88, 0.16), caseMat);
  group.add(body);

  // Front & back cover art sleeve
  const frontArt = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 1.76), coverMat);
  frontArt.position.set(0.01, 0, 0.085);
  group.add(frontArt);

  const backArt = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 1.76), coverMat);
  backArt.position.set(0.01, 0, -0.085);
  backArt.rotation.y = Math.PI;
  group.add(backArt);

  // Top PS5/PS4 retail header bar
  const bannerColor = platform.toUpperCase() === 'PS4' ? 0x2563eb : 0xf8fafc;
  const headerBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.34, 0.16, 0.175),
    new THREE.MeshStandardMaterial({ color: bannerColor, roughness: 0.25 })
  );
  headerBar.position.set(0, 0.85, 0);
  group.add(headerBar);

  // Holographic iridescent Blu-ray disc peeking beside case
  const discMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    metalness: 0.9,
    roughness: 0.12,
    iridescence: 1.0,
    iridescenceIOR: 1.3,
    clearcoat: 1.0,
  });
  const disc = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.66, 48), discMat);
  disc.position.set(0.55, -0.1, -0.13);
  disc.rotation.y = 0.08;
  group.add(disc);

  return group;
}

/**
 * Interactive 360-degree Three.js product viewer with studio PMREM environment lighting,
 * sculpted PBR hardware geometry, live cover-art textures, orbit/zoom, and 4 inspection hotspots.
 */
export default function Product3DViewer({ productId, fallbackPreset = 'dualsense' }) {
  const containerRef = useRef(null);
  const [showcase, setShowcase] = useState(null);
  const [activeHotspot, setActiveHotspot] = useState(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [webglError, setWebglError] = useState('');
  const [hotspotCoords, setHotspotCoords] = useState([]);

  const autoRotateRef = useRef(true);
  const sphericalRef = useRef({ theta: 0.58, phi: 1.12, radius: 4.2 });
  const targetSphericalRef = useRef({ theta: 0.58, phi: 1.12, radius: 4.2 });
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
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envRT = createStudioEnvironment(renderer);
    scene.environment = envRT.texture;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);

    // Studio Lighting + Cyan/Violet Rim Lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.65);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xcbd5e1, 0.7);
    fillLight.position.set(-4, 2, 4);
    scene.add(fillLight);

    const cyanRim = new THREE.PointLight(0x06b6d4, 5.0, 16);
    cyanRim.position.set(-4, 2, -3);
    scene.add(cyanRim);

    const violetRim = new THREE.PointLight(0x8b5cf6, 4.5, 16);
    violetRim.position.set(4, -1, -3);
    scene.add(violetRim);

    // Brushed obsidian turntable pedestal
    const pedestalMat = new THREE.MeshPhysicalMaterial({
      color: 0x090f1c,
      roughness: 0.25,
      metalness: 0.75,
      clearcoat: 0.6,
    });
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.9, 0.08, 64), pedestalMat);
    pedestal.position.set(0, -1.24, 0);
    scene.add(pedestal);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.55 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.74, 1.79, 64), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, -1.19, 0);
    scene.add(ring);

    const preset = showcase?.model_preset || fallbackPreset;
    const variant = showcase?.model_variant || 'standard';
    const accent = showcase?.accent_hex || '#06b6d4';

    let modelGroup;
    if (preset === 'ps5_console') {
      modelGroup = buildPs5ConsoleMesh(accent);
    } else if (preset === 'ps4_console') {
      modelGroup = buildPs4ProMesh(accent);
    } else if (preset === 'headset') {
      modelGroup = buildHeadsetMesh(accent);
    } else if (preset === 'game_case') {
      modelGroup = buildGameCaseMesh(showcase);
    } else {
      modelGroup = buildSculptedController(accent, variant);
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
            if (m.bumpMap) m.bumpMap.dispose();
            m.dispose();
          });
        }
      });
      renderer.dispose();
    };
  }, [showcase?.model_preset, showcase?.model_variant, showcase?.accent_hex, showcase?.image_url, fallbackPreset]);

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
          <span>360° Studio PBR Hardware Showcase</span>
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
              targetSphericalRef.current = { theta: 0.58, phi: 1.12, radius: 4.2 };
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
