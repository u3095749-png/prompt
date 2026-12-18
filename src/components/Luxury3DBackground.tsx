import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

/**
 * Hero-only architectural 3D environment.
 * Natural hard-surface forms, sculptural stone, and restrained cyan/violet metal.
 */
export default function Luxury3DBackground() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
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
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.className = "absolute inset-0 h-full w-full";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.25, 15);
    camera.lookAt(0, 0, -5);

    scene.add(new THREE.AmbientLight(0x9eb9d8, 1.05));
    const keyLight = new THREE.DirectionalLight(0xe4efff, 2.3);
    keyLight.position.set(-5, 8, 8);
    scene.add(keyLight);
    const cyanLight = new THREE.PointLight(0x36d9ff, 42, 28);
    cyanLight.position.set(-7, 1.5, 2);
    scene.add(cyanLight);
    const violetLight = new THREE.PointLight(0x9b63ff, 38, 30);
    violetLight.position.set(7, 2, -1);
    scene.add(violetLight);

    const architecture = new THREE.Group();
    scene.add(architecture);

    const stone = new THREE.MeshStandardMaterial({
      color: 0x182638,
      roughness: 0.78,
      metalness: 0.12,
    });
    const darkStone = new THREE.MeshStandardMaterial({
      color: 0x0c1421,
      roughness: 0.68,
      metalness: 0.2,
    });
    const blueMetal = new THREE.MeshStandardMaterial({
      color: 0x52758f,
      roughness: 0.3,
      metalness: 0.82,
    });
    const violetMetal = new THREE.MeshStandardMaterial({
      color: 0x7552a8,
      roughness: 0.28,
      metalness: 0.86,
    });
    const cyanMetal = new THREE.MeshStandardMaterial({
      color: 0x4ca9c7,
      roughness: 0.25,
      metalness: 0.84,
      emissive: 0x063247,
      emissiveIntensity: 0.3,
    });

    // Monumental curved stone arch and its supporting pillars.
    const mainArch = new THREE.Mesh(
      new THREE.TorusGeometry(4.6, 0.34, 18, 120, Math.PI),
      blueMetal,
    );
    mainArch.position.set(0, -1.55, -7);
    architecture.add(mainArch);

    for (const x of [-4.6, 4.6]) {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.48, 4.7, 24, 1),
        stone,
      );
      pillar.position.set(x, -3.75, -7);
      architecture.add(pillar);

      const capital = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.28, 0.9),
        blueMetal,
      );
      capital.position.set(x, -1.45, -7);
      architecture.add(capital);
    }

    // Offset architectural rings create depth without decorative floating objects.
    const rearArch = new THREE.Mesh(
      new THREE.TorusGeometry(3.25, 0.13, 14, 100, Math.PI),
      violetMetal,
    );
    rearArch.position.set(-5.8, -1.15, -11);
    rearArch.rotation.z = -0.08;
    architecture.add(rearArch);

    const rightArch = new THREE.Mesh(
      new THREE.TorusGeometry(2.75, 0.11, 14, 96, Math.PI),
      cyanMetal,
    );
    rightArch.position.set(5.5, -1.1, -10);
    rightArch.rotation.z = 0.12;
    architecture.add(rightArch);

    // Tall cut-stone monoliths and layered architectural plinths.
    const monoliths: Array<{ mesh: THREE.Mesh; baseY: number }> = [];
    const monolithSpecs = [
      { x: -6.1, y: -0.15, z: -4.2, w: 1.0, h: 5.6, r: -0.11 },
      { x: 6.15, y: -0.25, z: -4.8, w: 1.15, h: 5.1, r: 0.1 },
      { x: -8.4, y: -1.05, z: -8.5, w: 0.75, h: 4.2, r: 0.16 },
      { x: 8.1, y: -1.0, z: -8.1, w: 0.8, h: 4.4, r: -0.13 },
    ];
    for (const spec of monolithSpecs) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(spec.w, spec.h, 0.72),
        darkStone,
      );
      mesh.position.set(spec.x, spec.y, spec.z);
      mesh.rotation.z = spec.r;
      architecture.add(mesh);
      monoliths.push({ mesh, baseY: spec.y });
    }

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.32, 5.2),
      stone,
    );
    plinth.position.set(0, -4.05, -5.8);
    plinth.rotation.x = -0.035;
    architecture.add(plinth);

    const frontPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.16, 2.4),
      blueMetal,
    );
    frontPlinth.position.set(0, -4.25, -2.5);
    architecture.add(frontPlinth);

    // A few naturally eroded rock forms anchor the hard-surface architecture.
    const rockMaterial = new THREE.MeshStandardMaterial({
      color: 0x26384b,
      roughness: 0.92,
      metalness: 0.04,
    });
    const rockSpecs = [
      { x: -5.1, y: -3.45, z: -3.2, sx: 1.65, sy: 0.7, sz: 0.9 },
      { x: 5.0, y: -3.55, z: -3.7, sx: 1.45, sy: 0.62, sz: 0.8 },
      { x: -8.2, y: -3.2, z: -7.2, sx: 1.2, sy: 0.85, sz: 1.1 },
    ];
    for (const spec of rockSpecs) {
      const geometry = new THREE.IcosahedronGeometry(1, 2);
      const positions = geometry.attributes.position;
      for (let i = 0; i < positions.count; i += 1) {
        const x = positions.getX(i);
        const y = positions.getY(i);
        const z = positions.getZ(i);
        const wave = 1 + 0.075 * Math.sin(x * 5.2 + y * 3.1) * Math.cos(z * 4.4);
        positions.setXYZ(i, x * wave, y * wave, z * wave);
      }
      geometry.computeVertexNormals();
      const rock = new THREE.Mesh(geometry, rockMaterial);
      rock.position.set(spec.x, spec.y, spec.z);
      rock.scale.set(spec.sx, spec.sy, spec.sz);
      architecture.add(rock);
    }

    // Fine metallic inlays trace the arch edges.
    const inlayLeft = new THREE.Mesh(
      new THREE.TorusGeometry(4.62, 0.035, 8, 120, Math.PI),
      cyanMetal,
    );
    inlayLeft.position.set(0, -1.55, -6.62);
    architecture.add(inlayLeft);

    const inlayRight = new THREE.Mesh(
      new THREE.TorusGeometry(4.57, 0.028, 8, 120, Math.PI),
      violetMetal,
    );
    inlayRight.position.set(0, -1.55, -7.35);
    architecture.add(inlayRight);

    const resize = () => {
      if (!container || !renderer) return;
      const nextWidth = Math.max(container.clientWidth, 1);
      const nextHeight = Math.max(container.clientHeight, 1);
      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight);
    };
    window.addEventListener("resize", resize);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const animate = () => {
      if (disposed) return;
      const elapsed = clock.getElapsedTime();
      architecture.rotation.y = Math.sin(elapsed * 0.12) * 0.035;
      architecture.position.y = Math.sin(elapsed * 0.2) * 0.055;
      cyanLight.position.x = -7 + Math.sin(elapsed * 0.22) * 1.4;
      violetLight.position.x = 7 + Math.cos(elapsed * 0.18) * 1.2;
      monoliths.forEach(({ mesh, baseY }, index) => {
        mesh.position.y = baseY + Math.sin(elapsed * 0.32 + index) * 0.055;
      });
      renderer.render(scene, camera);
      if (!reducedMotion) frameId = window.requestAnimationFrame(animate);
    };
    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
      architecture.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#071321]/45 via-transparent to-violet-950/25" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    />
  );
}
