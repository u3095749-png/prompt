import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Site-wide cinematic 3D atmosphere. Kept behind every route so the complete
 * Promptify experience (not only the hero) shares one coherent visual world.
 */
export default function FullSite3DExperience() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
    } catch {
      host.classList.add("site-3d-fallback");
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const smallScreen = window.matchMedia("(max-width: 700px)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, smallScreen ? 1.25 : 1.6));
    renderer.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
    renderer.setClearColor(0x05060b, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.className = "site-3d-canvas";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / Math.max(window.innerHeight, 1), 0.1, 100);
    camera.position.set(0, 0, 15);
    camera.lookAt(0, 0, -4);

    scene.add(new THREE.AmbientLight(0x9db9e8, 0.75));
    const key = new THREE.PointLight(0x4abfff, 24, 36);
    key.position.set(-8, 5, 4);
    scene.add(key);
    const violet = new THREE.PointLight(0x8c54ff, 20, 34);
    violet.position.set(8, -2, -3);
    scene.add(violet);
    const gold = new THREE.PointLight(0xe9b66e, 10, 24);
    gold.position.set(0, -7, 2);
    scene.add(gold);

    const world = new THREE.Group();
    scene.add(world);

    const cyanMat = new THREE.MeshStandardMaterial({ color: 0x55d9ff, emissive: 0x087ca8, emissiveIntensity: 1.15, metalness: 0.8, roughness: 0.2 });
    const violetMat = new THREE.MeshStandardMaterial({ color: 0x9c78ff, emissive: 0x4b1bb8, emissiveIntensity: 1.05, metalness: 0.72, roughness: 0.22 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9b06e, emissive: 0x754414, emissiveIntensity: 0.55, metalness: 0.92, roughness: 0.24 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x668fff, roughness: 0.08, metalness: 0.16, transmission: 0.82, thickness: 1.4, transparent: true, opacity: 0.58 });

    // Large orbital rings sit at the outer edges, leaving content readable.
    const rings: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i += 1) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2 + i * 0.62, 0.018 + (i % 2) * 0.012, 8, 180), i % 2 ? violetMat : cyanMat);
      ring.position.set(i % 2 ? 8.4 : -8.4, i < 2 ? 3.1 : -4.1, -9 - i * 1.1);
      ring.rotation.set(0.65 + i * 0.24, 0.25 * i, i % 2 ? 0.5 : -0.42);
      world.add(ring);
      rings.push(ring);
    }

    // Floating crystalline monoliths frame the page without covering controls.
    const crystals: THREE.Mesh[] = [];
    const crystalData = [
      [-10.5, 1.5, -5, 1.35], [10.4, 2.6, -7, 1.6],
      [-9.2, -5.2, -8, 1.05], [9.5, -6.1, -6, 1.2],
      [-6.8, 6.2, -11, 0.9], [7.4, 6.6, -12, 0.95],
    ];
    crystalData.forEach(([x, y, z, s], index) => {
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 1), index % 2 ? violetMat : cyanMat);
      mesh.position.set(x, y, z);
      mesh.scale.set(0.62 * s, 1.8 * s, 0.62 * s);
      mesh.rotation.set(0.2 * index, 0.35 * index, 0.12 * index);
      world.add(mesh);
      crystals.push(mesh);
    });

    // Small translucent glass spheres add depth at the far background.
    const orbs: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i += 1) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18 + (i % 3) * 0.09, 18, 18), glassMat);
      orb.position.set((Math.sin(i * 2.4) * 10), (Math.cos(i * 1.7) * 7), -4 - (i % 5) * 2.5);
      world.add(orb);
      orbs.push(orb);
    }

    const count = smallScreen ? 180 : 360;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 28;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 2] = -2 - Math.random() * 24;
    }
    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({ color: 0xaedbff, size: 0.035, transparent: true, opacity: 0.72 }));
    world.add(dust);

    let pointerX = 0;
    let pointerY = 0;
    const onPointer = (event: PointerEvent) => {
      pointerX = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointerY = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    const resize = () => {
      const width = Math.max(window.innerWidth, 1);
      const height = Math.max(document.documentElement.scrollHeight, window.innerHeight);
      camera.aspect = width / Math.max(window.innerHeight, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      host.style.height = `${height}px`;
    };
    resize();
    window.addEventListener("resize", resize);
    const observer = new ResizeObserver(resize);
    observer.observe(document.documentElement);

    const clock = new THREE.Clock();
    let frame = 0;
    let disposed = false;
    const animate = () => {
      if (disposed) return;
      const t = clock.getElapsedTime();
      if (!reducedMotion) {
        world.rotation.y += ((pointerX * 0.018) - world.rotation.y) * 0.018;
        world.rotation.x += ((-pointerY * 0.012) - world.rotation.x) * 0.018;
        rings.forEach((ring, i) => { ring.rotation.z += (i % 2 ? -1 : 1) * 0.0007; });
        crystals.forEach((mesh, i) => {
          mesh.rotation.y = t * 0.12 + i;
          mesh.position.y += Math.sin(t * 0.45 + i) * 0.0008;
        });
        orbs.forEach((orb, i) => { orb.position.y += Math.sin(t * 0.55 + i) * 0.0007; });
        dust.rotation.y = t * 0.006;
      }
      renderer.render(scene, camera);
      if (!reducedMotion) frame = window.requestAnimationFrame(animate);
    };
    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      observer.disconnect();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={hostRef} aria-hidden="true" className="site-3d-atmosphere" />;
}
