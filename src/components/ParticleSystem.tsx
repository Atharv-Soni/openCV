import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';

interface ParticleSystemProps {
  expansion: number; // 0 to 1
  tension: number;   // 0 to 1
  closing: number;   // 0 to 1 (fist closing)
  template: 'hearts' | 'flowers' | 'saturn' | 'fireworks';
  color: string;
  hand1Pos: { x: number; y: number; z: number } | null;
  hand2Pos: { x: number; y: number; z: number } | null;
}

const ParticleSystem: React.FC<ParticleSystemProps> = ({
  expansion,
  tension,
  closing,
  template,
  color,
  hand1Pos,
  hand2Pos
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    particles: THREE.Points;
    geometry: THREE.BufferGeometry;
    material: THREE.PointsMaterial;
    animationId: number;
    targetPositions: Float32Array;
    currentPositions: Float32Array;
  } | null>(null);

  const PARTICLE_COUNT = 5000;

  // Initialize Scene
  useEffect(() => {
    if (!containerRef.current) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    containerRef.current.appendChild(renderer.domElement);

    const geometry = new THREE.BufferGeometry();
    const material = new THREE.PointsMaterial({
      size: 0.05,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const targetPositions = new Float32Array(PARTICLE_COUNT * 3);
    const currentPositions = new Float32Array(PARTICLE_COUNT * 3);

    for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
      positions[i] = (Math.random() - 0.5) * 10;
      currentPositions[i] = positions[i];
      targetPositions[i] = positions[i];
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(currentPositions, 3));
    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    camera.position.z = 5;

    sceneRef.current = {
      scene,
      camera,
      renderer,
      particles,
      geometry,
      material,
      animationId: 0,
      targetPositions,
      currentPositions,
    };

    const animate = () => {
      const { renderer, scene, camera, geometry, currentPositions, targetPositions } = sceneRef.current!;
      
      // Smoothly interpolate positions - increased speed for "instant" feel
      for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
        currentPositions[i] += (targetPositions[i] - currentPositions[i]) * 0.15;
      }
      geometry.attributes.position.needsUpdate = true;

      // Subtle rotation
      particles.rotation.y += 0.003;
      particles.rotation.z += 0.001;

      renderer.render(scene, camera);
      sceneRef.current!.animationId = requestAnimationFrame(animate);
    };

    animate();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);
        renderer.dispose();
        geometry.dispose();
        material.dispose();
        if (containerRef.current) {
          containerRef.current.removeChild(renderer.domElement);
        }
      }
    };
  }, []);

  // Update Geometry based on template and hand state
  useEffect(() => {
    if (!sceneRef.current) return;
    const { targetPositions, material } = sceneRef.current;

    // Update Color
    material.color.set(color);
    material.size = 0.05 + (1 - closing) * 0.1;

    const baseScale = 2 + expansion * 3;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        let x = 0, y = 0, z = 0;

        if (template === 'hearts') {
            const t = Math.random() * Math.PI * 2;
            const u = Math.random() * Math.PI * 2;
            // Heart shape formula (3D version attempt)
            // x = 16 sin^3(t)
            // y = 13 cos(t) - 5 cos(2t) - 2 cos(3t) - cos(4t)
            // z = z_offset
            const r = 1;
            x = 16 * Math.pow(Math.sin(t), 3);
            y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
            z = (Math.random() - 0.5) * 10 * Math.sin(t);
            const s = baseScale / 18;
            x *= s; y *= s; z *= s;
        } else if (template === 'flowers') {
            const r = Math.random() * baseScale;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI * 2;
            const petals = 5 + Math.floor(tension * 5);
            const petalFactor = 1 + 0.6 * Math.sin(theta * petals);
            x = r * petalFactor * Math.cos(theta);
            y = r * petalFactor * Math.sin(theta);
            z = (Math.random() - 0.5) * 2 * (1 - r/baseScale);
        } else if (template === 'saturn') {
            if (i < PARTICLE_COUNT * 0.4) {
                // Sphere (Planet)
                const phi = Math.acos(-1 + (2 * i) / (PARTICLE_COUNT * 0.4));
                const theta = Math.sqrt(PARTICLE_COUNT * 0.4 * Math.PI) * phi;
                x = Math.cos(theta) * Math.sin(phi);
                y = Math.sin(theta) * Math.sin(phi);
                z = Math.cos(phi);
                x *= baseScale * 0.4; y *= baseScale * 0.4; z *= baseScale * 0.4;
            } else {
                // Rings
                const ringIndex = i - (PARTICLE_COUNT * 0.4);
                const inner = 1.1 * baseScale;
                const outer = 2.2 * baseScale;
                const r = inner + Math.random() * (outer - inner);
                const theta = Math.random() * Math.PI * 2;
                x = r * Math.cos(theta);
                y = (Math.random() - 0.5) * 0.1 * baseScale; // subtle thickness
                z = r * Math.sin(theta);
                
                // Tilt the ring
                const tilt = 0.5;
                const tempY = y;
                y = y * Math.cos(tilt) - z * Math.sin(tilt);
                z = tempY * Math.sin(tilt) + z * Math.cos(tilt);
            }
        } else if (template === 'fireworks') {
            const r = Math.pow(Math.random(), 0.5) * baseScale * 1.5;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI;
            x = r * Math.sin(phi) * Math.cos(theta);
            y = r * Math.sin(phi) * Math.sin(theta);
            z = r * Math.cos(phi);
        }

        // Add some noise based on tension
        const noise = tension * 0.5;
        x += (Math.random() - 0.5) * noise;
        y += (Math.random() - 0.5) * noise;
        z += (Math.random() - 0.5) * noise;

        // Reactive to Hands (Simulated Displacement)
        if (hand1Pos) {
            const dx = x - hand1Pos.x;
            const dy = y - hand1Pos.y;
            const dz = z - hand1Pos.z;
            const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);
            if (dist < 3) {
                const force = (3 - dist) * 0.4;
                x += dx * force;
                y += dy * force;
                z += dz * force;
            }
        }
        if (hand2Pos) {
            const dx = x - hand2Pos.x;
            const dy = y - hand2Pos.y;
            const dz = z - hand2Pos.z;
            const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);
            if (dist < 3) {
                const force = (3 - dist) * 0.4;
                x += dx * force;
                y += dy * force;
                z += dz * force;
            }
        }

        targetPositions[i3] = x;
        targetPositions[i3 + 1] = y;
        targetPositions[i3 + 2] = z;
    }
  }, [template, color, expansion, tension, closing, hand1Pos, hand2Pos]);

  return <div ref={containerRef} className="fixed inset-0 w-full h-full pointer-events-none" id="particle-canvas-container" />;
};

export default ParticleSystem;
