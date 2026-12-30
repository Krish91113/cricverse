'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export function Trophy3D({ className = 'h-48 w-48' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFallback(true);
      return;
    }

    const w = container.clientWidth || 192;
    const h = container.clientHeight || 192;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
    camera.position.set(0, 0.8, 5.2);

    scene.add(new THREE.AmbientLight('#f1f0e8', 0.6));
    const key = new THREE.DirectionalLight('#FFB547', 2.8);
    key.position.set(4, 5, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight('#C8FF45', 1.6);
    rim.position.set(-4, 2, -2);
    scene.add(rim);

    const trophyGroup = new THREE.Group();
    scene.add(trophyGroup);

    const goldMat = new THREE.MeshStandardMaterial({
      color: '#FFB547',
      metalness: 0.92,
      roughness: 0.16,
    });

    // Lathed chalice profile
    const pts = [
      new THREE.Vector2(0.0, -0.7),
      new THREE.Vector2(0.28, -0.7),
      new THREE.Vector2(0.2, -0.35),
      new THREE.Vector2(0.16, -0.05),
      new THREE.Vector2(0.55, 0.45),
      new THREE.Vector2(0.74, 1.05),
      new THREE.Vector2(0.82, 1.25),
      new THREE.Vector2(0.68, 1.25),
      new THREE.Vector2(0.5, 0.6),
      new THREE.Vector2(0.0, 0.35),
    ];
    const cupGeo = new THREE.LatheGeometry(pts, 40);
    const cup = new THREE.Mesh(cupGeo, goldMat);
    trophyGroup.add(cup);

    // Side handles
    const handleGeo = new THREE.TorusGeometry(0.32, 0.055, 12, 32, Math.PI * 1.15);
    const leftHandle = new THREE.Mesh(handleGeo, goldMat);
    leftHandle.position.set(-0.68, 0.85, 0);
    leftHandle.rotation.z = Math.PI * 0.55;
    trophyGroup.add(leftHandle);

    const rightHandle = new THREE.Mesh(handleGeo, goldMat);
    rightHandle.position.set(0.68, 0.85, 0);
    rightHandle.rotation.z = -Math.PI * 0.55;
    trophyGroup.add(rightHandle);

    // Graphite octagonal base + lime ring trim
    const baseGeo = new THREE.CylinderGeometry(0.58, 0.68, 0.55, 8);
    const baseMat = new THREE.MeshStandardMaterial({
      color: '#171B16',
      metalness: 0.6,
      roughness: 0.35,
    });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -0.95;
    trophyGroup.add(base);

    const trimGeo = new THREE.TorusGeometry(0.61, 0.028, 10, 48);
    const trimMat = new THREE.MeshBasicMaterial({ color: '#C8FF45' });
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.position.y = -0.68;
    trim.rotation.x = Math.PI / 2;
    trophyGroup.add(trim);

    trophyGroup.position.y = -0.15;

    let frameId = 0;
    const animate = () => {
      if (!prefersReduced) {
        trophyGroup.rotation.y += 0.012;
      }
      renderer.render(scene, camera);
      frameId = window.requestAnimationFrame(animate);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(frameId);
      cupGeo.dispose();
      handleGeo.dispose();
      baseGeo.dispose();
      trimGeo.dispose();
      goldMat.dispose();
      baseMat.dispose();
      trimMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallback) {
    return (
      <div className={`flex items-center justify-center border border-cv-gold/40 bg-cv-surface font-display text-3xl text-cv-gold ${className}`}>
        ★
      </div>
    );
  }

  return <div ref={containerRef} className={className} aria-label="3D Championship Trophy" role="img" />;
}
