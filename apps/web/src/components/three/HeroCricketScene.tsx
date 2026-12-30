'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function createCricketBallTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const width = 1024;
  const height = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bctx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rctx = roughCanvas.getContext('2d')!;

  // Rich crimson/oxblood four-piece cricket leather base
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#5a0c12');
  grad.addColorStop(0.28, '#8d161e');
  grad.addColorStop(0.46, '#6d0e14');
  grad.addColorStop(0.5, '#41070b');
  grad.addColorStop(0.54, '#6d0e14');
  grad.addColorStop(0.72, '#921820');
  grad.addColorStop(1, '#4f090f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, width, height);

  // Polished leather with slight grip variation
  rctx.fillStyle = '#525252';
  rctx.fillRect(0, 0, width, height);

  // Deterministic pseudo-random helper so texture renders consistently
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Fine leather pores, grain & subtle match scuffs
  for (let i = 0; i < 11000; i += 1) {
    const x = rand() * width;
    const y = rand() * height;
    const size = rand() > 0.85 ? 2.5 : 1.5;
    const dark = rand() > 0.48;
    ctx.fillStyle = dark
      ? `rgba(28, 3, 5, ${0.06 + rand() * 0.14})`
      : `rgba(186, 48, 56, ${0.04 + rand() * 0.09})`;
    ctx.fillRect(x, y, size, size);

    const bVal = dark ? 110 : 148;
    bctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bctx.fillRect(x, y, size, size);

    const rVal = dark ? 105 : 68;
    rctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rctx.fillRect(x, y, size, size);
  }

  // Subtle vertical scuff streaks (authentic match-used polish contrast)
  for (let i = 0; i < 36; i += 1) {
    const sx = rand() * width;
    const sy = rand() * height;
    if (Math.abs(sy - height / 2) < 44) continue;
    ctx.strokeStyle = `rgba(215, 110, 95, ${0.03 + rand() * 0.05})`;
    ctx.lineWidth = 1 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (rand() - 0.5) * 28, sy + (rand() - 0.5) * 18);
    ctx.stroke();

    rctx.strokeStyle = 'rgba(150,150,150,0.45)';
    rctx.beginPath();
    rctx.moveTo(sx, sy);
    rctx.lineTo(sx + (rand() - 0.5) * 28, sy + (rand() - 0.5) * 18);
    rctx.stroke();
  }

  // Quarter seams (subtle vertical joins across top/bottom halves)
  ctx.strokeStyle = 'rgba(42, 4, 7, 0.72)';
  ctx.lineWidth = 3;
  bctx.strokeStyle = '#3a3a3a';
  bctx.lineWidth = 4;
  [width * 0.25, width * 0.75].forEach((qx) => {
    ctx.beginPath();
    ctx.moveTo(qx, 0);
    ctx.lineTo(qx, 220);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(qx + 256 > width ? qx - 256 : qx, 292);
    ctx.lineTo(qx + 256 > width ? qx - 256 : qx, height);
    ctx.stroke();

    bctx.beginPath();
    bctx.moveTo(qx, 0);
    bctx.lineTo(qx, 220);
    bctx.stroke();

    // Subtle quarter-seam stitches
    ctx.strokeStyle = 'rgba(235, 222, 190, 0.45)';
    ctx.lineWidth = 1.6;
    for (let y = 16; y < 214; y += 16) {
      ctx.beginPath();
      ctx.moveTo(qx - 2, y);
      ctx.lineTo(qx - 2, y + 7);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(42, 4, 7, 0.72)';
    ctx.lineWidth = 3;
  });

  // Prominent center seam groove band (raised stitched leather collar)
  ctx.fillStyle = '#380609';
  ctx.fillRect(0, 226, width, 60);
  bctx.fillStyle = '#2d2d2d';
  bctx.fillRect(0, 226, width, 60);
  bctx.fillStyle = '#d4d4d4';
  bctx.fillRect(0, 232, width, 16);
  bctx.fillRect(0, 264, width, 16);
  rctx.fillStyle = '#bcbcbc';
  rctx.fillRect(0, 226, width, 60);

  // Subtle gold embossed crest band line along the seam
  ctx.strokeStyle = 'rgba(255, 181, 71, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 256);
  ctx.lineTo(width, 256);
  ctx.stroke();

  // 6 authentic rows of cream cotton stitching flanking the center seam
  const stitchRows = [
    { y: 217, color: '#EAE2CC', w: 2.8, offset: 0 },
    { y: 229, color: '#F6F0DF', w: 3.6, offset: 6 },
    { y: 242, color: '#FFFDF5', w: 4.0, offset: 2 },
    { y: 270, color: '#FFFDF5', w: 4.0, offset: 2 },
    { y: 283, color: '#F6F0DF', w: 3.6, offset: 6 },
    { y: 295, color: '#EAE2CC', w: 2.8, offset: 0 },
  ];

  stitchRows.forEach((row) => {
    ctx.strokeStyle = row.color;
    ctx.lineWidth = row.w;
    ctx.lineCap = 'round';
    bctx.strokeStyle = '#ffffff';
    bctx.lineWidth = row.w + 1;
    bctx.lineCap = 'round';

    for (let x = 0; x < width; x += 22) {
      const startX = x + row.offset;
      ctx.beginPath();
      ctx.moveTo(startX, row.y);
      ctx.lineTo(startX + 11, row.y);
      ctx.stroke();

      bctx.beginPath();
      bctx.moveTo(startX, row.y);
      bctx.lineTo(startX + 11, row.y);
      bctx.stroke();
    }
  });

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = 4;

  return { map, bumpMap, roughnessMap };
}

function HeroFallback() {
  return (
    <div className="relative flex h-[320px] w-full items-center justify-center sm:h-[400px] lg:h-[450px]">
      <svg viewBox="0 0 360 360" className="h-full max-h-[360px] w-full max-w-[360px]" aria-hidden="true">
        <defs>
          <radialGradient id="crimsonBall" cx="34%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#b92730" />
            <stop offset="50%" stopColor="#7a1118" />
            <stop offset="100%" stopColor="#2e0508" />
          </radialGradient>
        </defs>
        <ellipse cx="180" cy="180" rx="164" ry="48" transform="rotate(-22 180 180)" fill="none" stroke="#C8FF45" strokeOpacity="0.45" strokeWidth="1.4" />
        <ellipse cx="180" cy="180" rx="152" ry="62" transform="rotate(28 180 180)" fill="none" stroke="#FFB547" strokeOpacity="0.32" strokeWidth="1" strokeDasharray="6 6" />
        <circle cx="180" cy="180" r="110" fill="url(#crimsonBall)" stroke="#3c080c" strokeWidth="2" />
        <path d="M 78 142 Q 180 202 282 222" fill="none" stroke="#F6F0DF" strokeWidth="4" strokeDasharray="9 7" strokeLinecap="round" />
        <path d="M 82 128 Q 180 188 278 208" fill="none" stroke="#EAE2CC" strokeWidth="2.5" strokeDasharray="8 8" strokeLinecap="round" />
        <path d="M 76 156 Q 180 216 284 236" fill="none" stroke="#EAE2CC" strokeWidth="2.5" strokeDasharray="8 8" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function HeroCricketScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 440;
    const height = container.clientHeight || 440;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0.18, 6.2);

    // Dramatic studio product lighting
    const ambient = new THREE.AmbientLight('#f5ece4', 0.42);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#fff5ea', 2.8);
    keyLight.position.set(-4, 4.5, 5);
    scene.add(keyLight);

    // Signature electric-lime rim hugging the leather edge
    const limeRim = new THREE.DirectionalLight('#C8FF45', 2.4);
    limeRim.position.set(5.2, 2.2, -1.5);
    scene.add(limeRim);

    // Subtle championship gold under-rim
    const goldRim = new THREE.PointLight('#FFB547', 14, 18);
    goldRim.position.set(-3.8, -3.2, 2.8);
    scene.add(goldRim);

    const backFill = new THREE.PointLight('#c92a34', 6, 16);
    backFill.position.set(0, -1, -4.5);
    scene.add(backFill);

    const heroGroup = new THREE.Group();
    scene.add(heroGroup);

    // Authentic crimson leather cricket ball
    const { map, bumpMap, roughnessMap } = createCricketBallTextures();
    const ballGeo = new THREE.SphereGeometry(1.56, 72, 72);
    const ballMat = new THREE.MeshPhysicalMaterial({
      map,
      bumpMap,
      bumpScale: 0.045,
      roughnessMap,
      roughness: 0.42,
      metalness: 0.08,
      clearcoat: 0.72,
      clearcoatRoughness: 0.28,
    });
    const ball = new THREE.Mesh(ballGeo, ballMat);
    ball.rotation.set(0.42, 0.35, -0.58);
    heroGroup.add(ball);

    // Actual raised 3D cream seam stitches wrapping around the equator
    const stitchGeo = new THREE.CapsuleGeometry(0.014, 0.068, 4, 8);
    const stitchMat = new THREE.MeshStandardMaterial({
      color: '#F5EFE0',
      roughness: 0.85,
      metalness: 0.02,
    });
    const seamRadius = 1.572;
    const stitchCount = 52;
    const stitchGroup = new THREE.Group();
    const stitchLatitudes = [-0.145, -0.08, 0.08, 0.145];

    stitchLatitudes.forEach((yOffset, rowIdx) => {
      const ringRadius = Math.sqrt(Math.max(0.01, seamRadius * seamRadius - yOffset * yOffset));
      for (let i = 0; i < stitchCount; i += 1) {
        const angle = (i / stitchCount) * Math.PI * 2 + (rowIdx % 2 === 0 ? 0.03 : 0);
        const stitch = new THREE.Mesh(stitchGeo, stitchMat);
        stitch.position.set(
          Math.cos(angle) * ringRadius,
          yOffset,
          Math.sin(angle) * ringRadius,
        );
        stitch.lookAt(0, yOffset, 0);
        stitch.rotateZ(Math.PI / 2);
        stitchGroup.add(stitch);
      }
    });
    ball.add(stitchGroup);

    // Subtle thin electric-green & gold orbital accents (clean framing, not planet rings)
    const limeArcGeo = new THREE.TorusGeometry(2.18, 0.013, 12, 128, Math.PI * 1.45);
    const limeArcMat = new THREE.MeshStandardMaterial({
      color: '#C8FF45',
      emissive: '#7db516',
      emissiveIntensity: 0.5,
      metalness: 0.7,
      roughness: 0.25,
    });
    const limeArc = new THREE.Mesh(limeArcGeo, limeArcMat);
    limeArc.rotation.set(1.25, 0.35, -0.4);
    heroGroup.add(limeArc);

    const goldArcGeo = new THREE.TorusGeometry(2.42, 0.008, 10, 128, Math.PI * 1.15);
    const goldArcMat = new THREE.MeshStandardMaterial({
      color: '#FFB547',
      emissive: '#a46410',
      emissiveIntensity: 0.4,
      metalness: 0.85,
      roughness: 0.2,
    });
    const goldArc = new THREE.Mesh(goldArcGeo, goldArcMat);
    goldArc.rotation.set(-1.1, 0.5, 2.2);
    heroGroup.add(goldArc);

    // Small glowing telemetry node orbiting on the lime arc
    const nodeGeo = new THREE.SphereGeometry(0.055, 16, 16);
    const nodeMat = new THREE.MeshBasicMaterial({ color: '#C8FF45' });
    const orbitNode = new THREE.Mesh(nodeGeo, nodeMat);
    orbitNode.position.set(2.18, 0, 0);
    limeArc.add(orbitNode);

    // Subtle drifting dust motes
    const particleCount = window.innerWidth < 640 ? 28 : 52;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 8.5;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 5.8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 5.2;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: '#C8FF45',
      size: 0.036,
      transparent: true,
      opacity: 0.4,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    let targetX = 0;
    let targetY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 440;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const startTime = performance.now();
    let frameId = 0;

    const animate = () => {
      const elapsed = (performance.now() - startTime) / 1000;
      if (!prefersReduced) {
        ball.rotation.y += 0.0042;
        limeArc.rotation.z += 0.003;
        goldArc.rotation.z -= 0.0022;
        heroGroup.position.y = Math.sin(elapsed * 0.75) * 0.07;
        particles.rotation.y = elapsed * 0.018;
      }

      heroGroup.rotation.y += (targetX * 0.34 - heroGroup.rotation.y) * 0.05;
      heroGroup.rotation.x += (targetY * 0.22 - heroGroup.rotation.x) * 0.05;

      renderer.render(scene, camera);
      frameId = window.requestAnimationFrame(animate);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      ballGeo.dispose();
      ballMat.dispose();
      stitchGeo.dispose();
      stitchMat.dispose();
      limeArcGeo.dispose();
      limeArcMat.dispose();
      goldArcGeo.dispose();
      goldArcMat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      pGeo.dispose();
      pMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return <HeroFallback />;
  }

  return (
    <div
      ref={containerRef}
      className="relative h-[320px] w-full sm:h-[400px] lg:h-[450px]"
      aria-label="Interactive 3D crimson leather cricket ball"
      role="img"
    />
  );
}
