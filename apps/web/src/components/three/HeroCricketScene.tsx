'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function createSeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Deep matte obsidian-emerald leather base
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#101610');
  grad.addColorStop(0.42, '#1d271b');
  grad.addColorStop(0.5, '#0b100b');
  grad.addColorStop(0.58, '#1d271b');
  grad.addColorStop(1, '#0d120d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle leather micro-grain
  for (let i = 0; i < 6000; i += 1) {
    const x = Math.random() * 1024;
    const y = Math.random() * 512;
    const alpha = Math.random() * 0.08;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(200,255,69,${alpha})` : `rgba(0,0,0,${alpha + 0.05})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Primary raised equator leather band
  ctx.fillStyle = '#090c08';
  ctx.fillRect(0, 232, 1024, 48);

  // Bold acid-lime double stitch rows (iconic CricVerse signature)
  const stitchRows = [226, 240, 272, 286];
  stitchRows.forEach((y, rowIdx) => {
    ctx.strokeStyle = rowIdx === 1 || rowIdx === 2 ? '#C8FF45' : '#91C92E';
    ctx.lineWidth = rowIdx === 1 || rowIdx === 2 ? 4 : 2.5;
    for (let x = 0; x < 1024; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x + (rowIdx % 2 === 0 ? 4 : 0), y);
      ctx.lineTo(x + 12 + (rowIdx % 2 === 0 ? 4 : 0), y);
      ctx.stroke();
    }
  });

  // Subtle championship gold center line
  ctx.strokeStyle = 'rgba(255, 181, 71, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 256);
  ctx.lineTo(1024, 256);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function HeroFallback() {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <svg viewBox="0 0 360 360" className="h-full max-h-[380px] w-full max-w-[380px]" aria-hidden="true">
        <defs>
          <radialGradient id="ballGrad" cx="35%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#2c3a28" />
            <stop offset="55%" stopColor="#121812" />
            <stop offset="100%" stopColor="#050705" />
          </radialGradient>
        </defs>
        <circle cx="180" cy="180" r="154" fill="none" stroke="#C8FF45" strokeOpacity="0.35" strokeDasharray="8 8" />
        <ellipse cx="180" cy="180" rx="164" ry="54" transform="rotate(-24 180 180)" fill="none" stroke="#FFB547" strokeOpacity="0.55" strokeWidth="1.5" />
        <circle cx="180" cy="180" r="108" fill="url(#ballGrad)" stroke="#343A30" strokeWidth="2" />
        <path d="M 86 126 Q 180 198 274 234" fill="none" stroke="#C8FF45" strokeWidth="4" strokeDasharray="10 6" />
        <path d="M 94 114 Q 180 184 266 220" fill="none" stroke="#FFB547" strokeWidth="1.5" strokeOpacity="0.65" />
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

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.25, 6.2);

    // Studio stadium lights
    const ambient = new THREE.AmbientLight('#f1f0e8', 0.48);
    scene.add(ambient);

    const limeKey = new THREE.DirectionalLight('#C8FF45', 2.4);
    limeKey.position.set(4.5, 4.2, 4.5);
    scene.add(limeKey);

    const goldRim = new THREE.PointLight('#FFB547', 16, 18);
    goldRim.position.set(-4.2, -2.5, 3.2);
    scene.add(goldRim);

    const coolBack = new THREE.PointLight('#6B8CFF', 9, 18);
    coolBack.position.set(-2.5, 3.5, -4);
    scene.add(coolBack);

    const heroGroup = new THREE.Group();
    scene.add(heroGroup);

    // Centerpiece: futuristic stitched cricket ball
    const seamTexture = createSeamTexture();
    const ballGeo = new THREE.SphereGeometry(1.48, 64, 64);
    const ballMat = new THREE.MeshPhysicalMaterial({
      map: seamTexture,
      roughness: 0.28,
      metalness: 0.35,
      clearcoat: 0.85,
      clearcoatRoughness: 0.22,
    });
    const ball = new THREE.Mesh(ballGeo, ballMat);
    ball.rotation.set(0.55, 0.4, -0.52);
    heroGroup.add(ball);

    // Glowing raised seam equator rings
    const seamRingGeo = new THREE.TorusGeometry(1.495, 0.018, 12, 96);
    const seamRingMat = new THREE.MeshBasicMaterial({ color: '#C8FF45' });
    const seamRingA = new THREE.Mesh(seamRingGeo, seamRingMat);
    seamRingA.position.y = 0.06;
    seamRingA.rotation.x = Math.PI / 2;
    ball.add(seamRingA);

    const seamRingB = seamRingA.clone();
    seamRingB.position.y = -0.06;
    ball.add(seamRingB);

    // Orbital metallic lime & gold telemetry rings
    const outerLimeGeo = new THREE.TorusGeometry(2.25, 0.022, 16, 128);
    const outerLimeMat = new THREE.MeshStandardMaterial({
      color: '#C8FF45',
      emissive: '#6e9c14',
      emissiveIntensity: 0.4,
      metalness: 0.85,
      roughness: 0.2,
    });
    const outerRing = new THREE.Mesh(outerLimeGeo, outerLimeMat);
    outerRing.rotation.set(1.15, 0.35, 0.2);
    heroGroup.add(outerRing);

    const goldRingGeo = new THREE.TorusGeometry(2.65, 0.014, 12, 128);
    const goldRingMat = new THREE.MeshStandardMaterial({
      color: '#FFB547',
      emissive: '#9a5f10',
      emissiveIntensity: 0.35,
      metalness: 0.9,
      roughness: 0.18,
    });
    const goldRing = new THREE.Mesh(goldRingGeo, goldRingMat);
    goldRing.rotation.set(-0.95, 0.6, 0.45);
    heroGroup.add(goldRing);

    // Stylized floating metallic cricket bat behind the ball
    const batGroup = new THREE.Group();
    const bladeGeo = new THREE.BoxGeometry(0.48, 2.35, 0.14);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: '#1b211a',
      metalness: 0.72,
      roughness: 0.26,
    });
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    batGroup.add(blade);

    const edgeGeo = new THREE.BoxGeometry(0.51, 2.38, 0.03);
    const edgeMat = new THREE.MeshStandardMaterial({
      color: '#C8FF45',
      emissive: '#89bd22',
      emissiveIntensity: 0.35,
      metalness: 0.6,
      roughness: 0.25,
    });
    const bladeEdge = new THREE.Mesh(edgeGeo, edgeMat);
    bladeEdge.position.z = -0.07;
    batGroup.add(bladeEdge);

    const handleGeo = new THREE.CylinderGeometry(0.068, 0.078, 1.15, 24);
    const handleMat = new THREE.MeshStandardMaterial({
      color: '#C8FF45',
      metalness: 0.25,
      roughness: 0.5,
    });
    const handle = new THREE.Mesh(handleGeo, handleMat);
    handle.position.y = 1.72;
    batGroup.add(handle);

    batGroup.position.set(1.75, -0.35, -1.6);
    batGroup.rotation.set(0.18, -0.35, -0.38);
    heroGroup.add(batGroup);

    // Restrained atmospheric particle field
    const particleCount = window.innerWidth < 640 ? 45 : 85;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 9.5;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 6.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 6.5;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: '#C8FF45',
      size: 0.045,
      transparent: true,
      opacity: 0.55,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Pointer tracking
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
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 420;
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
        ball.rotation.y += 0.0055;
        outerRing.rotation.z += 0.004;
        goldRing.rotation.y -= 0.003;
        batGroup.position.y = -0.35 + Math.sin(elapsed * 0.9) * 0.12;
        heroGroup.position.y = Math.sin(elapsed * 0.7) * 0.08;
        particles.rotation.y = elapsed * 0.025;
      }

      // Smooth pointer tilt
      heroGroup.rotation.y += (targetX * 0.35 - heroGroup.rotation.y) * 0.05;
      heroGroup.rotation.x += (targetY * 0.2 - heroGroup.rotation.x) * 0.05;

      renderer.render(scene, camera);
      frameId = window.requestAnimationFrame(animate);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      seamTexture.dispose();
      ballGeo.dispose();
      ballMat.dispose();
      seamRingGeo.dispose();
      seamRingMat.dispose();
      outerLimeGeo.dispose();
      outerLimeMat.dispose();
      goldRingGeo.dispose();
      goldRingMat.dispose();
      bladeGeo.dispose();
      bladeMat.dispose();
      edgeGeo.dispose();
      edgeMat.dispose();
      handleGeo.dispose();
      handleMat.dispose();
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
      className="relative h-[340px] w-full sm:h-[430px] lg:h-[490px]"
      aria-label="Interactive 3D CricVerse cricket sphere and bat"
      role="img"
    />
  );
}
