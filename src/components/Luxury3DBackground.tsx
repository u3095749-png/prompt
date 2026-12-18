import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

/** Cinematic Promptify hero environment: moonlit marble temple, gold arches,
 * glowing central P-orb, crystal accents and animated energy rings.
 * This scene is intentionally mounted only behind the home hero.
 */
export default function Luxury3DBackground() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.setClearColor(0x05060b, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.domElement.className = "absolute inset-0 h-full w-full";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(43, width / height, 0.1, 100);
    camera.position.set(0, 0.1, 16);
    camera.lookAt(0, -0.8, -5);

    scene.add(new THREE.AmbientLight(0x9bb9e8, 1.25));
    const key = new THREE.DirectionalLight(0xffe6c2, 2.4);
    key.position.set(-5, 8, 7);
    scene.add(key);
    const cyanLight = new THREE.PointLight(0x21cfff, 48, 30);
    cyanLight.position.set(-6, 1, 1);
    scene.add(cyanLight);
    const violetLight = new THREE.PointLight(0x9a42ff, 48, 30);
    violetLight.position.set(6, 1, -2);
    scene.add(violetLight);
    const goldLight = new THREE.PointLight(0xffbd69, 22, 22);
    goldLight.position.set(0, -2, 4);
    scene.add(goldLight);

    const world = new THREE.Group();
    scene.add(world);
    const marble = new THREE.MeshStandardMaterial({ color: 0x172337, roughness: 0.36, metalness: 0.34 });
    const shadowStone = new THREE.MeshStandardMaterial({ color: 0x080f1d, roughness: 0.72, metalness: 0.16 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xd6a45d, metalness: 0.88, roughness: 0.22, emissive: 0x5a2d08, emissiveIntensity: 0.22 });
    const cyan = new THREE.MeshStandardMaterial({ color: 0x38cfff, metalness: 0.72, roughness: 0.2, emissive: 0x087ca8, emissiveIntensity: 0.7 });
    const purple = new THREE.MeshStandardMaterial({ color: 0x9360ff, metalness: 0.65, roughness: 0.2, emissive: 0x4b16b8, emissiveIntensity: 0.75 });
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x9e8aff, roughness: 0.08, metalness: 0.18, transmission: 0.72, thickness: 1.1, transparent: true, opacity: 0.78, emissive: 0x26116b, emissiveIntensity: 0.35 });

    // Large moon and atmospheric halo.
    const moon = new THREE.Mesh(new THREE.SphereGeometry(1.45, 40, 40), new THREE.MeshBasicMaterial({ color: 0xb8d9ff }));
    moon.position.set(-5.3, 3.3, -12);
    world.add(moon);
    const moonHalo = new THREE.Mesh(new THREE.SphereGeometry(1.9, 32, 32), new THREE.MeshBasicMaterial({ color: 0x4b83e8, transparent: true, opacity: 0.13, side: THREE.BackSide }));
    moonHalo.position.copy(moon.position);
    world.add(moonHalo);

    // Grand temple arches, columns and gold edge inlays.
    const archSpecs = [
      { x: 0, y: -0.55, z: -7.2, radius: 5.35, tube: 0.25, material: gold },
      { x: -5.7, y: -0.8, z: -9.5, radius: 3.55, tube: 0.16, material: purple },
      { x: 5.65, y: -0.7, z: -9.2, radius: 3.7, tube: 0.17, material: cyan },
    ];
    const arches: THREE.Mesh[] = [];
    for (const spec of archSpecs) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(spec.radius, spec.tube, 16, 120, Math.PI), spec.material);
      arch.position.set(spec.x, spec.y, spec.z);
      world.add(arch);
      arches.push(arch);
    }
    for (const x of [-5.25, -3.65, 3.65, 5.25]) {
      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 5.6, 24), marble);
      column.position.set(x, -3.0, -7.5);
      world.add(column);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.2, 0.82), gold);
      cap.position.set(x, -0.25, -7.5);
      world.add(cap);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.24, 0.9), gold);
      base.position.set(x, -5.75, -7.5);
      world.add(base);
    }

    // Floating central glass orb and its luminous P mark.
    const orbGroup = new THREE.Group();
    orbGroup.position.set(0, 0.05, -1.3);
    world.add(orbGroup);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(1.48, 56, 56), glass);
    orbGroup.add(orb);
    const orbCore = new THREE.Mesh(new THREE.SphereGeometry(1.18, 40, 40), new THREE.MeshBasicMaterial({ color: 0x241078, transparent: true, opacity: 0.36 }));
    orbGroup.add(orbCore);
    const pShape = new THREE.Shape();
    pShape.moveTo(-0.42, -0.78); pShape.lineTo(-0.42, 0.78); pShape.lineTo(0.22, 0.78);
    pShape.bezierCurveTo(0.93, 0.78, 0.95, -0.05, 0.22, -0.05);
    pShape.lineTo(-0.05, -0.05); pShape.lineTo(-0.05, -0.38); pShape.lineTo(0.18, -0.38);
    pShape.bezierCurveTo(0.48, -0.38, 0.48, 0.34, 0.18, 0.34);
    pShape.lineTo(-0.05, 0.34); pShape.lineTo(-0.05, -0.78); pShape.closePath();
    const pMark = new THREE.Mesh(new THREE.ExtrudeGeometry(pShape, { depth: 0.12, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.035, bevelThickness: 0.035 }), new THREE.MeshStandardMaterial({ color: 0x6b6cff, emissive: 0x392bff, emissiveIntensity: 2.1, metalness: 0.35, roughness: 0.22 }));
    pMark.position.set(-0.08, -0.02, 1.16);
    orbGroup.add(pMark);

    const energyRings: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i += 1) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.05 + i * 0.2, 0.025, 8, 160), i === 1 ? cyan : gold);
      ring.rotation.x = 0.22 + i * 0.42;
      ring.rotation.y = i * 0.58;
      orbGroup.add(ring);
      energyRings.push(ring);
    }

    // Layered circular marble dais.
    for (let i = 0; i < 4; i += 1) {
      const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.9 - i * 0.35, 3.1 - i * 0.35, 0.22, 72), i % 2 ? gold : marble);
      dais.position.set(0, -4.25 + i * 0.22, -4.5);
      world.add(dais);
    }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 24), new THREE.MeshStandardMaterial({ color: 0x091629, roughness: 0.2, metalness: 0.62, emissive: 0x061629, emissiveIntensity: 0.3 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -5.05, -2.8);
    world.add(floor);

    // Crystal clusters on both sides.
    const crystals: THREE.Mesh[] = [];
    const crystalPositions = [
      [-6.4, -3.3, -3.8, 0.5], [-7.2, -3.5, -4.4, 0.75], [-5.7, -3.55, -4.8, 0.38],
      [6.1, -3.35, -3.7, 0.62], [7.0, -3.45, -4.5, 0.82], [5.55, -3.55, -4.8, 0.42],
      [-3.8, -4.0, -6.5, 0.42], [4.0, -4.0, -6.5, 0.45],
    ];
    for (const [x, y, z, scale] of crystalPositions) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), crystals.length % 2 ? cyan : purple);
      crystal.position.set(x, y, z);
      crystal.scale.set(0.62 * scale, 1.8 * scale, 0.62 * scale);
      crystal.rotation.z = (Number(x) < 0 ? -1 : 1) * 0.12;
      world.add(crystal);
      crystals.push(crystal);
    }

    // Waterfall-like luminous ribbons at the far edges.
    const waterfalls: THREE.Mesh[] = [];
    for (const x of [-8.2, 8.2]) {
      const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 5.6), new THREE.MeshBasicMaterial({ color: 0x26cfff, transparent: true, opacity: 0.38, side: THREE.DoubleSide }));
      ribbon.position.set(x, -1.65, -6.1);
      world.add(ribbon);
      waterfalls.push(ribbon);
    }

    // Tiny stars and floating particles.
    const particleCount = 260;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 22;
      particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 11;
      particlePositions[i * 3 + 2] = -2 - Math.random() * 15;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
    const particles = new THREE.Points(particleGeometry, new THREE.PointsMaterial({ color: 0xb8caff, size: 0.035, transparent: true, opacity: 0.85 }));
    world.add(particles);

    const resize = () => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", resize);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    const animate = () => {
      if (disposed) return;
      const t = clock.getElapsedTime();
      orbGroup.position.y = 0.05 + Math.sin(t * 0.8) * 0.12;
      orbGroup.rotation.y = Math.sin(t * 0.24) * 0.12;
      energyRings.forEach((ring, i) => { ring.rotation.z = t * (i % 2 ? -0.22 : 0.18) + i * 1.4; });
      arches.forEach((arch, i) => { arch.rotation.y = Math.sin(t * 0.18 + i) * 0.035; });
      crystals.forEach((crystal, i) => { crystal.rotation.y = t * 0.18 + i; crystal.position.y += Math.sin(t * 0.8 + i) * 0.0008; });
      waterfalls.forEach((waterfall, i) => { (waterfall.material as THREE.MeshBasicMaterial).opacity = 0.25 + (Math.sin(t * 1.6 + i) + 1) * 0.09; });
      particles.rotation.y = t * 0.012;
      cyanLight.position.x = -6 + Math.sin(t * 0.28) * 1.3;
      violetLight.position.x = 6 + Math.cos(t * 0.24) * 1.3;
      renderer.render(scene, camera);
      if (!reducedMotion) frameId = window.requestAnimationFrame(animate);
    };
    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  if (webglUnavailable) {
    return <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#071321]/70 via-transparent to-violet-950/35" />;
  }
  return <div ref={containerRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden" />;
}
