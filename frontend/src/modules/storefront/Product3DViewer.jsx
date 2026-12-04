import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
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
    new THREE.PlaneGeometry(12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  );
  overheadSoftbox.position.set(0, 6.5, 2);
  overheadSoftbox.rotation.x = Math.PI / 2;
  envScene.add(overheadSoftbox);

  const cyanStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 3.2),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide })
  );
  cyanStrip.position.set(-6, 1.5, 1);
  cyanStrip.lookAt(0, 0, 0);
  envScene.add(cyanStrip);

  const violetStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 3.2),
    new THREE.MeshBasicMaterial({ color: 0xa78bfa, side: THREE.DoubleSide })
  );
  violetStrip.position.set(6, 1.0, -1.5);
  violetStrip.lookAt(0, 0, 0);
  envScene.add(violetStrip);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return envRT;
}

/**
 * True multi-part 3D PS5 Slim Disc Console with curved matte-white faceplates,
 * glossy dark center core, dual LED channels, front/rear I/O ports & circular stand.
 */
function buildPS5ConsoleModel(accentHex) {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.25,
  });
  const blackCoreMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b0f19,
    roughness: 0.14,
    metalness: 0.35,
    clearcoat: 0.95,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.4,
    metalness: 0.78,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.5,
  });

  // Circular stand
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.06, 48), darkMetalMat);
  stand.position.set(0, -0.98, 0);
  group.add(stand);

  // Glossy curved center chassis
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.84, 0.96), blackCoreMat);
  core.position.set(0, -0.02, 0);
  group.add(core);

  // Dual cyan LED light strips flanking the center core
  for (const side of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.022, 1.72, 0.03), ledMat);
    strip.position.set(side * 0.145, 0.0, 0.46);
    group.add(strip);
  }

  // Left & Right split Slim faceplates (upper & lower panels with signature horizontal seam)
  for (const side of [-1, 1]) {
    const upperPlate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.88, 1.06), whiteMat);
    upperPlate.position.set(side * 0.185, 0.47, 0);
    upperPlate.rotation.z = side * -0.045;
    group.add(upperPlate);

    const lowerPlate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.88, 1.04), whiteMat);
    lowerPlate.position.set(side * 0.175, -0.47, 0);
    lowerPlate.rotation.z = side * 0.025;
    group.add(lowerPlate);
  }

  // Disc Edition optical drive contour bulge on lower-right side
  const discBulge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.84, 0.72), whiteMat);
  discBulge.position.set(0.22, -0.47, 0.1);
  group.add(discBulge);

  const discSlot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.46, 0.02), blackCoreMat);
  discSlot.position.set(0.23, -0.46, 0.46);
  group.add(discSlot);

  // Front USB-C / USB-A ports & tactile buttons
  for (const py of [0.18, 0.06, -0.18, -0.3]) {
    const port = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.03), darkMetalMat);
    port.position.set(0, py, 0.485);
    group.add(port);
  }

  // Rear cooling exhaust louvers + I/O port block (HDMI 2.1, 2x USB-A, LAN, AC power)
  for (let i = 0; i < 8; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.04), darkMetalMat);
    fin.position.set(0, 0.76 - i * 0.085, -0.48);
    group.add(fin);
  }
  const ioPlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.04), darkMetalMat);
  ioPlate.position.set(0, -0.45, -0.475);
  group.add(ioPlate);

  const blueUsbMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.4 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 });
  // Dual USB-A
  for (const ux of [-0.05, 0.05]) {
    const usb = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.08, 0.03), blueUsbMat);
    usb.position.set(ux, -0.22, -0.495);
    group.add(usb);
  }
  // LAN port
  const lan = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.03), blackCoreMat);
  lan.position.set(0, -0.37, -0.495);
  group.add(lan);
  // HDMI 2.1 port
  const hdmi = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.03), goldTrimMat);
  hdmi.position.set(0, -0.52, -0.495);
  group.add(hdmi);
  // Figure-8 AC power inlet
  const ac = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.03), blackCoreMat);
  ac.position.set(0, -0.68, -0.495);
  group.add(ac);

  return group;
}

/**
 * True multi-part 3D PS4 Pro 3-tier slanted chassis with front LED lip & rear I/O ports.
 */
function buildPS4ConsoleModel(accentHex) {
  const group = new THREE.Group();
  const matteBlack = new THREE.MeshPhysicalMaterial({
    color: 0x111827,
    roughness: 0.48,
    metalness: 0.22,
  });
  const trimDark = new THREE.MeshStandardMaterial({
    color: 0x090d16,
    roughness: 0.35,
    metalness: 0.65,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.4,
  });

  // 3 stepped slanted tiers
  for (let tier = 0; tier < 3; tier++) {
    const layer = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.14, 1.32), matteBlack);
    layer.position.set(0, -0.22 + tier * 0.17, (1 - tier) * 0.05);
    group.add(layer);
  }

  // Front LED bar
  const frontLed = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.02, 0.02), ledMat);
  frontLed.position.set(0, 0.04, 0.69);
  group.add(frontLed);

  // Rear I/O panel (Optical, HDMI, AUX, LAN, USB, AC)
  const rearBar = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.22, 0.04), trimDark);
  rearBar.position.set(0, -0.08, -0.66);
  group.add(rearBar);

  for (let i = 0; i < 6; i++) {
    const port = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.03), matteBlack);
    port.position.set(-0.5 + i * 0.2, -0.08, -0.68);
    group.add(port);
  }

  return group;
}

/**
 * True multi-part 3D DualSense / DualShock ergonomic controller with grips, sticks,
 * D-pad, colored PlayStation face buttons, touchpad lightbar, L1/R1 & L2/R2 triggers.
 */
function buildControllerModel(variant, accentHex) {
  const group = new THREE.Group();
  const isRed = variant === 'cosmic_red';
  const isBlack = variant === 'midnight_black' || variant === 'dualshock4';
  const isEdge = variant === 'edge_pro';

  const shellColor = isRed ? 0xdc2626 : isBlack ? 0x161e2e : 0xf1f5f9;
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: shellColor,
    roughness: 0.3,
    metalness: 0.12,
    clearcoat: 0.35,
  });
  const coreMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b0f19,
    roughness: 0.42,
    metalness: 0.32,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.22,
    metalness: 0.88,
  });
  const triggerMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.55,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.4,
  });

  // Main upper deck & dark lower belly
  const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.32, 0.94), shellMat);
  upperDeck.position.set(0, 0.04, 0);
  group.add(upperDeck);

  const lowerFaceplate = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.28, 0.82), coreMat);
  lowerFaceplate.position.set(0, -0.08, 0.05);
  group.add(lowerFaceplate);

  // Left & Right ergonomic angled palm grips (cap attached to local grip pivot)
  for (const side of [-1, 1]) {
    const gripPivot = new THREE.Group();
    gripPivot.position.set(side * 0.8, -0.32, 0.2);
    gripPivot.rotation.z = side * 0.3;
    gripPivot.rotation.x = 0.45;

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.155, 0.88, 24), shellMat);
    gripPivot.add(grip);

    const gripCap = new THREE.Mesh(new THREE.SphereGeometry(0.155, 20, 16), coreMat);
    gripCap.position.set(0, -0.44, 0);
    gripPivot.add(gripCap);
    group.add(gripPivot);

    // Shoulder mount
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 16), shellMat);
    shoulder.position.set(side * 0.66, 0.05, -0.14);
    group.add(shoulder);

    // L1 / R1 Bumpers
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.18), triggerMat);
    bumper.position.set(side * 0.62, 0.22, -0.48);
    bumper.rotation.x = -0.18;
    group.add(bumper);

    // L2 / R2 Adaptive Triggers
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.22), triggerMat);
    trigger.position.set(side * 0.62, 0.04, -0.54);
    trigger.rotation.x = -0.35;
    group.add(trigger);
  }

  // Touchpad + glowing LED side rails
  const touchpad = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.46), isRed ? shellMat : coreMat);
  touchpad.position.set(0, 0.21, -0.1);
  group.add(touchpad);

  for (const side of [-1, 1]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.065, 0.46), ledMat);
    bar.position.set(side * 0.39, 0.21, -0.1);
    group.add(bar);
  }

  // USB-C port on rear top edge
  const usbc = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.05), metalMat);
  usbc.position.set(0, 0.14, -0.48);
  group.add(usbc);

  // Dual Analog Sticks (stalk + concave thumb cap)
  for (const side of [-1, 1]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.06, 24), coreMat);
    base.position.set(side * 0.32, 0.2, 0.24);
    group.add(base);

    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 16), coreMat);
    stalk.position.set(side * 0.32, 0.27, 0.24);
    group.add(stalk);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.05, 24), triggerMat);
    cap.position.set(side * 0.32, 0.34, 0.24);
    group.add(cap);
  }

  // Left D-Pad cross
  const dpadH = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.09), triggerMat);
  dpadH.position.set(-0.62, 0.21, -0.02);
  group.add(dpadH);
  const dpadV = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.3), triggerMat);
  dpadV.position.set(-0.62, 0.21, -0.02);
  group.add(dpadV);

  // Right 4 PlayStation Face Buttons (Triangle, Circle, Cross, Square)
  const faceButtons = [
    [0, -0.13, 0x10b981],
    [0.13, 0, 0xf43f5e],
    [0, 0.13, 0x06b6d4],
    [-0.13, 0, 0xd946ef],
  ];
  for (const [bx, bz, col] of faceButtons) {
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, 0.05, 20),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.45 })
    );
    btn.position.set(0.62 + bx, 0.21, -0.02 + bz);
    group.add(btn);
  }

  // Rear Pro Paddles for DualSense Edge
  if (isEdge) {
    for (const side of [-1, 1]) {
      const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.12), metalMat);
      paddle.position.set(side * 0.48, -0.24, 0.32);
      paddle.rotation.z = side * 0.28;
      group.add(paddle);
    }
  }

  group.rotation.x = 0.24;
  return group;
}

/**
 * True multi-part 3D Wireless Gaming Headset with dual arches & plush earcups.
 */
function buildHeadsetModel(accentHex) {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.3, clearcoat: 0.3 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72 });
  const ledMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.25,
  });

  const outerArch = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.085, 18, 48, Math.PI), whiteMat);
  outerArch.position.set(0, 0.16, 0);
  group.add(outerArch);

  const innerBand = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.04, 14, 42, Math.PI), padMat);
  innerBand.position.set(0, 0.12, 0);
  group.add(innerBand);

  for (const side of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.2, 32), padMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(side * 0.78, -0.18, 0);
    group.add(cup);

    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 32), whiteMat);
    shell.rotation.z = Math.PI / 2;
    shell.position.set(side * 0.88, -0.18, 0);
    group.add(shell);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.02, 12, 32), ledMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(side * 0.92, -0.18, 0);
    group.add(ring);
  }

  return group;
}

function drawCoverCanvas(showcase, coverImg) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');

  // Dark esports case backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, 680);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(1, '#050811');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 680);

  const isPs4 = (showcase?.platform || '').toUpperCase() === 'PS4';
  // Official-style PS5 (white) or PS4 (blue) header strip
  ctx.fillStyle = isPs4 ? '#0369a1' : '#f8fafc';
  ctx.fillRect(0, 0, 512, 82);
  ctx.fillStyle = isPs4 ? '#ffffff' : '#090d16';
  ctx.font = 'bold 34px Inter, sans-serif';
  ctx.fillText(isPs4 ? 'PS4' : 'PS5', 28, 54);
  ctx.font = '600 16px monospace';
  ctx.fillStyle = isPs4 ? '#bae6fd' : '#334155';
  ctx.fillText('PLAYGRID EG VERIFIED', 260, 50);

  if (coverImg) {
    const areaX = 16;
    const areaY = 98;
    const areaW = 480;
    const areaH = 470;
    const imgAspect = coverImg.width / coverImg.height;
    const boxAspect = areaW / areaH;
    let drawW = areaW;
    let drawH = areaH;
    let drawX = areaX;
    let drawY = areaY;

    if (imgAspect > boxAspect) {
      drawW = areaW;
      drawH = areaW / imgAspect;
      drawY = areaY + (areaH - drawH) / 2;
    } else {
      drawH = areaH;
      drawW = areaH * imgAspect;
      drawX = areaX + (areaW - drawW) / 2;
    }

    // Blurred backdrop inside artwork zone so landscape headers feel integrated
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.filter = 'blur(18px)';
    ctx.drawImage(coverImg, areaX, areaY, areaW, areaH);
    ctx.restore();

    ctx.drawImage(coverImg, drawX, drawY, drawW, drawH);
  }

  // Lower title + PEGI strip
  ctx.fillStyle = '#0b1120';
  ctx.fillRect(0, 578, 512, 102);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 22px Inter, sans-serif';
  ctx.fillText((showcase?.product_title || 'PlayGrid Game').slice(0, 32), 24, 622);
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(`PEGI ${showcase?.pegi_rating || '12+'} · REGION 2`, 24, 654);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSpineTexture(showcase) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  const isPs4 = (showcase?.platform || '').toUpperCase() === 'PS4';
  ctx.fillStyle = '#0b1120';
  ctx.fillRect(0, 0, 128, 680);
  ctx.fillStyle = isPs4 ? '#0369a1' : '#f8fafc';
  ctx.fillRect(0, 0, 128, 82);
  ctx.fillStyle = isPs4 ? '#ffffff' : '#090d16';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(isPs4 ? 'PS4' : 'PS5', 34, 52);

  ctx.save();
  ctx.translate(74, 630);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 24px Inter, sans-serif';
  ctx.fillText((showcase?.product_title || 'PlayGrid Edition').slice(0, 34), 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBackCoverTexture(showcase) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 512, 680);
  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 644);

  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('PLAYGRID EG · VERIFIED EDITION', 40, 74);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px Inter, sans-serif';
  ctx.fillText((showcase?.product_title || 'Game Disc').slice(0, 28), 40, 130);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '18px monospace';
  ctx.fillText(`Platform: ${showcase?.platform || 'PS5'}`, 40, 210);
  ctx.fillText(`Condition: ${showcase?.condition_grade || 'FACTORY_SEALED'}`, 40, 248);
  ctx.fillText(`Rating: PEGI ${showcase?.pegi_rating || '12+'}`, 40, 286);
  ctx.fillText('Region: Middle East / EU (Region-Free)', 40, 324);
  ctx.fillText('Optical Scan: 0 Sector Read Errors', 40, 362);

  // Barcode block
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(40, 520, 210, 90);
  ctx.fillStyle = '#090d16';
  for (let x = 52; x < 238; x += 6) {
    ctx.fillRect(x, 532, x % 12 === 0 ? 4 : 2, 64);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * True 3D Blu-ray PlayStation Game Case with proper spine, translucent blue top rim,
 * front cover sleeve, back cover sleeve, and metallic iridescent Blu-ray disc edge.
 */
function buildGameCaseModel(showcase) {
  const group = new THREE.Group();
  const isPs4 = (showcase?.platform || '').toUpperCase() === 'PS4';
  const caseColor = isPs4 ? 0x0284c7 : 0x0369a1;

  const plasticMat = new THREE.MeshPhysicalMaterial({
    color: caseColor,
    roughness: 0.22,
    metalness: 0.08,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.9,
  });

  const caseW = 1.34;
  const caseH = 1.76;
  const caseD = 0.16;

  // Translucent blue outer keep-case shell
  const outerShell = new THREE.Mesh(new THREE.BoxGeometry(caseW, caseH, caseD), plasticMat);
  group.add(outerShell);

  // Front sleeve, spine & back sleeve (BoxGeometry with distinct textures per face)
  const frontMat = new THREE.MeshPhysicalMaterial({
    map: drawCoverCanvas(showcase, null),
    roughness: 0.24,
    clearcoat: 0.65,
  });
  const backMat = new THREE.MeshPhysicalMaterial({
    map: createBackCoverTexture(showcase),
    roughness: 0.28,
    clearcoat: 0.45,
  });
  const spineMat = new THREE.MeshStandardMaterial({
    map: createSpineTexture(showcase),
    roughness: 0.3,
  });

  // +x (right edge), -x (left spine), +y (top rim), -y (bottom rim), +z (front), -z (back)
  const sleeve = new THREE.Mesh(
    new THREE.BoxGeometry(caseW - 0.02, caseH - 0.05, caseD - 0.015),
    [plasticMat, spineMat, plasticMat, plasticMat, frontMat, backMat]
  );
  group.add(sleeve);

  // Metallic iridescent Blu-ray disc peeking cleanly from right side
  const discGroup = new THREE.Group();
  const discMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    metalness: 0.95,
    roughness: 0.08,
    iridescence: 1.0,
    iridescenceIOR: 1.38,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });
  const disc = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.56, 48), discMat);
  discGroup.add(disc);
  const innerHub = new THREE.Mesh(
    new THREE.RingGeometry(0.07, 0.14, 32),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  );
  discGroup.add(innerHub);
  discGroup.position.set(0.46, -0.05, -0.02);
  group.add(discGroup);

  if (showcase?.image_url) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const updatedTex = drawCoverCanvas(showcase, img);
      if (frontMat.map) frontMat.map.dispose();
      frontMat.map = updatedTex;
      frontMat.needsUpdate = true;
    };
    img.src = showcase.image_url;
  }

  return group;
}

function buildCategory3DModel(showcase) {
  const preset = showcase?.model_preset || 'dualsense';
  const variant = showcase?.model_variant || 'standard';
  const accent = showcase?.accent_hex || '#06b6d4';

  if (preset === 'ps5_console') return buildPS5ConsoleModel(accent);
  if (preset === 'ps4_console') return buildPS4ConsoleModel(accent);
  if (preset === 'headset') return buildHeadsetModel(accent);
  if (preset === 'game_case') return buildGameCaseModel(showcase);
  return buildControllerModel(variant, accent);
}

const MODE_LABELS = {
  BUY: { label: 'Buy Direct', cls: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' },
  TRADE_IN: { label: 'Trade-In Eligible', cls: 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300' },
  RENT: { label: 'Verified Rental Ready', cls: 'bg-violet-500/15 border-violet-500/40 text-violet-300' },
};

/**
 * Category-Aware 3D Product Showcase built with Three.js + OrbitControls + ResizeObserver.
 * Renders multi-part 3D Console, Controller, Headset, or Blu-ray Game Case meshes
 * alongside real multi-angle studio photos and product-specific inspection hotspots.
 */
export default function Product3DViewer({ productId, fallbackPreset = 'dualsense' }) {
  const containerRef = useRef(null);
  const [showcase, setShowcase] = useState(null);
  const [activeHotspot, setActiveHotspot] = useState(null);
  const [autoRotate, setAutoRotate] = useState(false);
  const [viewerTab, setViewerTab] = useState('3d');
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [webglError, setWebglError] = useState('');
  const [hotspotCoords, setHotspotCoords] = useState([]);

  const controlsRef = useRef(null);
  const cameraRef = useRef(null);
  const targetOrbitRef = useRef(null);
  const hotspotsRef = useRef([]);

  useEffect(() => {
    let active = true;
    api
      .get(`/products/${productId}/3d-showcase`)
      .then((res) => {
        if (!active) return;
        setShowcase(res.data);
        setActivePhotoIdx(0);
        setViewerTab('3d');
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

    const initW = container.clientWidth || 560;
    const initH = container.clientHeight || 384;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envRT = createStudioEnvironment(renderer);
    scene.environment = envRT.texture;

    const camera = new THREE.PerspectiveCamera(40, initW / initH, 0.1, 100);
    camera.position.set(1.4, 0.45, 3.45);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2.75;
    controls.maxDistance = 6.0;
    controls.minPolarAngle = 0.45;
    controls.maxPolarAngle = Math.PI - 0.35;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.6;
    controlsRef.current = controls;

    const onControlStart = () => {
      targetOrbitRef.current = null;
      setAutoRotate(false);
    };
    controls.addEventListener('start', onControlStart);

    // Studio lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.78));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
    keyLight.position.set(3.5, 5, 5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffffff, 0.95);
    fillLight.position.set(-3.5, 3, -4);
    scene.add(fillLight);

    const cyanRim = new THREE.PointLight(0x06b6d4, 4.0, 14);
    cyanRim.position.set(-4, 1.5, 2.5);
    scene.add(cyanRim);

    const violetRim = new THREE.PointLight(0x8b5cf6, 3.6, 14);
    violetRim.position.set(4, -1, -2.5);
    scene.add(violetRim);

    // Pedestal disc
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.68, 0.07, 64),
      new THREE.MeshPhysicalMaterial({ color: 0x090f1c, roughness: 0.25, metalness: 0.78, clearcoat: 0.65 })
    );
    pedestal.position.set(0, -1.08, 0);
    scene.add(pedestal);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.52, 1.56, 64),
      new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, -1.04, 0);
    scene.add(ring);

    const modelGroup = buildCategory3DModel(
      showcase || { model_preset: fallbackPreset, accent_hex: '#06b6d4', image_url: '' }
    );
    scene.add(modelGroup);

    // Responsive ResizeObserver
    const updateSize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    };
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    let rafId = 0;
    const projectedVec = new THREE.Vector3();
    const curSpherical = new THREE.Spherical();

    const animate = () => {
      rafId = requestAnimationFrame(animate);

      if (targetOrbitRef.current) {
        const tgt = targetOrbitRef.current;
        curSpherical.setFromVector3(camera.position);
        curSpherical.theta += (tgt.theta - curSpherical.theta) * 0.12;
        curSpherical.phi += (tgt.phi - curSpherical.phi) * 0.12;
        curSpherical.radius += (tgt.radius - curSpherical.radius) * 0.12;
        camera.position.setFromSpherical(curSpherical);
        if (
          Math.abs(tgt.theta - curSpherical.theta) < 0.01 &&
          Math.abs(tgt.phi - curSpherical.phi) < 0.01 &&
          Math.abs(tgt.radius - curSpherical.radius) < 0.02
        ) {
          targetOrbitRef.current = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      const hsList = hotspotsRef.current;
      if (hsList.length > 0) {
        const nextCoords = hsList.map((hs) => {
          projectedVec.set(hs.position[0], hs.position[1], hs.position[2]);
          projectedVec.project(camera);
          return {
            id: hs.id,
            xPct: Math.max(8, Math.min(92, ((projectedVec.x + 1) / 2) * 100)),
            yPct: Math.max(10, Math.min(86, ((-projectedVec.y + 1) / 2) * 100)),
            visible: projectedVec.z < 1,
          };
        });
        setHotspotCoords(nextCoords);
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      envRT.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [viewerTab, showcase?.product_id, showcase?.model_preset, showcase?.model_variant, showcase?.image_url, showcase?.accent_hex, fallbackPreset]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  const adjustZoom = (delta) => {
    const cam = cameraRef.current;
    if (!cam) return;
    targetOrbitRef.current = null;
    const s = new THREE.Spherical().setFromVector3(cam.position);
    s.radius = Math.max(2.75, Math.min(6.0, s.radius + delta));
    cam.position.setFromSpherical(s);
    controlsRef.current?.update();
  };

  const applyCameraTarget = (theta, phi, radius) => {
    setViewerTab('3d');
    setAutoRotate(false);
    targetOrbitRef.current = {
      theta,
      phi: Math.max(0.45, Math.min(Math.PI - 0.35, phi)),
      radius: Math.max(2.75, Math.min(6.0, radius)),
    };
  };

  const focusHotspot = (hs) => {
    setActiveHotspot(hs);
    applyCameraTarget(hs.camera_theta, hs.camera_phi, hs.camera_radius);
  };

  const angles = showcase?.inspection_angles || [];
  const activeAngle = angles[activePhotoIdx] || angles[0];
  const isGame = showcase?.model_preset === 'game_case';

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
            3D Interactive Model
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
              onClick={() => applyCameraTarget(0.42, 1.38, 3.65)}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
              aria-label="Reset camera"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Stage Area */}
      {viewerTab === '3d' ? (
        <div
          key="stage-3d"
          className="relative w-full h-80 sm:h-96 bg-[radial-gradient(circle_at_center,_rgba(6,182,212,0.12)_0%,_rgba(9,13,22,1)_72%)] select-none overflow-hidden"
        >
          {webglError ? (
            <div className="w-full h-full flex items-center justify-center text-xs text-slate-400 px-6 text-center">
              {webglError}
            </div>
          ) : (
            <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
          )}

          {(showcase?.hotspots || []).map((hs, idx) => {
            const coord = hotspotCoords.find((c) => c.id === hs.id);
            if (!coord || !coord.visible) return null;
            const isActive = activeHotspot?.id === hs.id;
            return (
              <button
                key={hs.id}
                type="button"
                title={hs.title}
                onClick={(e) => {
                  e.stopPropagation();
                  focusHotspot(hs);
                }}
                style={{ left: `${coord.xPct}%`, top: `${coord.yPct}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border backdrop-blur-md transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-cyan-500 text-slate-950 border-white shadow-[0_0_16px_rgba(6,182,212,0.9)] scale-105'
                    : 'bg-[#090d16]/85 text-cyan-200 border-cyan-500/60 hover:border-white'
                }`}
              >
                <span className="w-3.5 h-3.5 rounded-full bg-black/30 flex items-center justify-center text-[9px]">
                  {idx + 1}
                </span>
                <span className="hidden sm:inline">{hs.badge}</span>
              </button>
            );
          })}

          <span className="absolute bottom-2.5 left-3 px-2.5 py-1 rounded-md bg-[#090d16]/85 border border-slate-800/80 text-[10px] font-mono text-slate-300 pointer-events-none">
            {isGame
              ? 'Drag 360° (Front Cover ↔ Spine & Back) · Scroll to zoom · Click pins to inspect'
              : 'Drag 360° (Front ↔ Rear Ports) · Scroll to zoom · Click pins to inspect'}
          </span>
        </div>
      ) : (
        <div key="stage-photos" className="p-4 bg-[#090d16] space-y-3">
          {activeAngle && (
            <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-slate-950 aspect-[4/3] w-full">
              <img
                src={activeAngle.image_url}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-20 scale-110 pointer-events-none"
              />
              <div className="absolute inset-0 z-10 flex items-center justify-center p-4 pb-16">
                <img
                  src={activeAngle.image_url}
                  alt={activeAngle.label}
                  className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                />
              </div>
              <span className="z-20 absolute bottom-3 left-3 right-3 px-3 py-2 rounded-xl bg-black/85 backdrop-blur-md border border-slate-700 text-xs text-slate-200">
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
                <img src={ang.image_url} alt={ang.label} className="w-10 h-10 rounded-lg object-contain bg-slate-950 shrink-0" />
                <span className="text-[11px] font-semibold line-clamp-2">{ang.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Seller Authenticity Strip + Camera Presets + Category-Specific Hotspots */}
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
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  isActive
                    ? 'bg-cyan-500/15 border-cyan-500/60 text-white'
                    : 'bg-[#090d16] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span className="text-[10px] font-mono text-cyan-400 block truncate">0{idx + 1} · {hs.badge}</span>
                <span className="text-xs font-bold leading-snug line-clamp-2 mt-0.5 block">{hs.title}</span>
              </button>
            );
          })}
        </div>

        {activeHotspot && (
          <div className="p-3.5 rounded-xl bg-[#090d16] border border-cyan-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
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
