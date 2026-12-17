import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

function createSoftBokehTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(224, 242, 254, 0.95)");
    grad.addColorStop(0.28, "rgba(56, 189, 248, 0.55)");
    grad.addColorStop(0.62, "rgba(139, 92, 246, 0.16)");
    grad.addColorStop(1, "rgba(5, 6, 11, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an organic feathered alpha mask so flowing 3D silk ribbons
 * dissolve softly into the midnight atmosphere with zero rectangular edges.
 */
function createSilkAlphaTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);

    // Horizontal & vertical feathered silk veil gradient
    const rad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.08, w * 0.5, h * 0.5, w * 0.52);
    rad.addColorStop(0, "rgba(255, 255, 255, 1)");
    rad.addColorStop(0.48, "rgba(235, 235, 235, 0.88)");
    rad.addColorStop(0.76, "rgba(140, 140, 140, 0.36)");
    rad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Subtle high-frequency silk weave bump texture for realistic anisotropic fabric sheen.
 */
function createSilkWeaveBumpTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        // Fine diagonal satin weave + organic thread micro-variation
        const warp = Math.sin((x + y * 0.5) * 0.785) * 18;
        const weft = Math.cos((y - x * 0.25) * 0.628) * 14;
        const val = Math.max(0, Math.min(255, Math.round(128 + warp + weft)));
        img.data[idx] = val;
        img.data[idx + 1] = val;
        img.data[idx + 2] = val;
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 6);
  return tex;
}

interface SilkUniforms {
  uTime: { value: number };
  uMouse: { value: THREE.Vector2 };
  uPhase: { value: number };
  uAmp: { value: number };
  uFreq: { value: number };
}

function createFlowingSilkMaterial(params: {
  color: number;
  sheenColor: number;
  emissive: number;
  opacity: number;
  alphaMap: THREE.Texture;
  bumpMap: THREE.Texture;
  sharedTime: { value: number };
  sharedMouse: { value: THREE.Vector2 };
  phase: number;
  amp: number;
  freq: number;
  cacheKey: string;
}): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: params.color,
    roughness: 0.3,
    metalness: 0.14,
    sheen: 1.0,
    sheenRoughness: 0.34,
    sheenColor: new THREE.Color(params.sheenColor),
    iridescence: 0.72,
    iridescenceIOR: 1.42,
    clearcoat: 0.32,
    clearcoatRoughness: 0.26,
    emissive: params.emissive,
    emissiveIntensity: 0.18,
    alphaMap: params.alphaMap,
    bumpMap: params.bumpMap,
    bumpScale: 0.018,
    transparent: true,
    opacity: params.opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const uniforms: SilkUniforms = {
    uTime: params.sharedTime,
    uMouse: params.sharedMouse,
    uPhase: { value: params.phase },
    uAmp: { value: params.amp },
    uFreq: { value: params.freq },
  };

  mat.customProgramCacheKey = () => params.cacheKey;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uMouse = uniforms.uMouse;
    shader.uniforms.uPhase = uniforms.uPhase;
    shader.uniforms.uAmp = uniforms.uAmp;
    shader.uniforms.uFreq = uniforms.uFreq;

    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      `#include <common>
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uPhase;
      uniform float uAmp;
      uniform float uFreq;

      vec3 silkDisplace(vec3 p) {
        float t = uTime * 0.42 + uPhase;
        float f = uFreq;
        // Broad sweeping luxury fabric drape + secondary silk billows
        float primaryFold = sin(p.x * 0.28 * f + p.y * 0.18 * f + t) * (1.25 * uAmp);
        float crossFold = cos(p.y * 0.36 * f - p.x * 0.14 * f + t * 0.82) * (0.85 * uAmp);
        float fineRipple = sin(p.x * 0.72 * f + p.y * 0.54 * f - t * 1.15) * (0.28 * uAmp);
        float diagonalSweep = sin((p.x * 0.22 + p.y * 0.31) * f + t * 0.65) * (0.65 * uAmp);

        // Gentle air-current response from pointer proximity
        float pointerDrift = sin(p.x * 0.18 - uMouse.x * 1.35 + t * 0.5) * (0.24 * uAmp)
                           + cos(p.y * 0.2 - uMouse.y * 1.1 + t * 0.45) * (0.18 * uAmp);

        float dispZ = primaryFold + crossFold + fineRipple + diagonalSweep + pointerDrift;
        float dispY = cos(p.x * 0.22 * f + t * 0.7) * (0.22 * uAmp);
        float dispX = sin(p.y * 0.2 * f + t * 0.6) * (0.16 * uAmp);
        return vec3(p.x + dispX, p.y + dispY, p.z + dispZ);
      }
      `,
    );

    // Recompute accurate surface normals from displaced silk tangents so lighting & sheen glide across folds
    shader.vertexShader = shader.vertexShader.replace(
      "#include <beginnormal_vertex>",
      `#include <beginnormal_vertex>
      float eps = 0.08;
      vec3 p0 = silkDisplace(position);
      vec3 px = silkDisplace(position + vec3(eps, 0.0, 0.0));
      vec3 py = silkDisplace(position + vec3(0.0, eps, 0.0));
      objectNormal = normalize(cross(px - p0, py - p0));
      `,
    );

    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      transformed = silkDisplace(position);
      `,
    );
  };

  return mat;
}

export default function Luxury3DBackground() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement("canvas");
        const gl = probe.getContext("webgl2");
        if (!gl) return true;
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const isMobile = window.innerWidth < 768;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isMobile ? 1.25 : 1.5),
    );
    renderer.setClearColor(0x05060b, 1);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05060b, 0.032);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 80);
    camera.position.set(0, 0.25, 12.5);

    // Procedural Studio Reflections for realistic silk highlights and glass refraction
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.045).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Cinematic Editorial Studio Lighting (preserving deep black, midnight navy, electric blue, cyan, violet)
    const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x090d1f, 0.62);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xdbeafe, 2.15);
    keyLight.position.set(-7.5, 9.5, 7.5);
    scene.add(keyLight);

    const violetRimLight = new THREE.DirectionalLight(0x8b5cf6, 2.35);
    violetRimLight.position.set(9.0, -3.5, -5.0);
    scene.add(violetRimLight);

    const electricFillLight = new THREE.DirectionalLight(0x38bdf8, 1.35);
    electricFillLight.position.set(5.5, 6.0, 4.5);
    scene.add(electricFillLight);

    const cyanAccentLight = new THREE.PointLight(0x38bdf8, 4.2, 30, 1.55);
    cyanAccentLight.position.set(-4.5, 3.5, 3.5);
    scene.add(cyanAccentLight);

    const violetAccentLight = new THREE.PointLight(0x7c3aed, 3.8, 28, 1.55);
    violetAccentLight.position.set(5.5, -2.5, 2.5);
    scene.add(violetAccentLight);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const disposables: Array<{ dispose: () => void }> = [];

    // Shared animation uniforms for GPU silk displacement
    const sharedSilkTime = { value: 0 };
    const sharedSilkMouse = { value: new THREE.Vector2(0, 0) };

    const silkAlphaTex = createSilkAlphaTexture();
    const silkBumpTex = createSilkWeaveBumpTexture();
    disposables.push(silkAlphaTex, silkBumpTex);

    // =========================================================================
    // A. REALISTIC FLOWING 3D SILK & ORGANZA VEILS (Multi-Layered Depth)
    // =========================================================================
    const segX = isMobile ? 56 : 84;
    const segY = isMobile ? 38 : 56;
    const mainSilkGeo = new THREE.PlaneGeometry(34, 20, segX, segY);
    const veilSilkGeo = new THREE.PlaneGeometry(30, 18, segX, segY);
    const backdropSilkGeo = new THREE.PlaneGeometry(42, 24, isMobile ? 44 : 64, isMobile ? 30 : 42);
    disposables.push(mainSilkGeo, veilSilkGeo, backdropSilkGeo);

    // Layer 1: Sweeping Midnight-Navy Silk with Cyan Sheen (foreground-mid depth)
    const primarySilkMat = createFlowingSilkMaterial({
      color: 0x0d1a3a,
      sheenColor: 0x38bdf8,
      emissive: 0x08122b,
      opacity: 0.72,
      alphaMap: silkAlphaTex,
      bumpMap: silkBumpTex,
      sharedTime: sharedSilkTime,
      sharedMouse: sharedSilkMouse,
      phase: 0.4,
      amp: 1.05,
      freq: 0.95,
      cacheKey: "silk-primary-v1",
    });

    const primarySilk = new THREE.Mesh(mainSilkGeo, primarySilkMat);
    primarySilk.position.set(1.2, -1.6, -5.8);
    primarySilk.rotation.set(-0.32, -0.18, 0.24);
    primarySilk.renderOrder = 1;
    worldGroup.add(primarySilk);

    // Layer 2: Translucent Royal Violet / Indigo Organza Veil (mid-deep counterpoint sweep)
    const secondarySilkMat = createFlowingSilkMaterial({
      color: 0x1a1240,
      sheenColor: 0xa855f7,
      emissive: 0x170e36,
      opacity: 0.56,
      alphaMap: silkAlphaTex,
      bumpMap: silkBumpTex,
      sharedTime: sharedSilkTime,
      sharedMouse: sharedSilkMouse,
      phase: 2.35,
      amp: 1.2,
      freq: 0.82,
      cacheKey: "silk-secondary-v1",
    });

    const secondarySilk = new THREE.Mesh(veilSilkGeo, secondarySilkMat);
    secondarySilk.position.set(-2.2, 1.5, -8.8);
    secondarySilk.rotation.set(0.28, 0.22, -0.31);
    secondarySilk.renderOrder = 0;
    worldGroup.add(secondarySilk);

    // Layer 3: Deep Cobalt Studio Horizon Curtain (deepest atmospheric layer)
    const backdropSilkMat = createFlowingSilkMaterial({
      color: 0x071026,
      sheenColor: 0x22d3ee,
      emissive: 0x050b1c,
      opacity: 0.78,
      alphaMap: silkAlphaTex,
      bumpMap: silkBumpTex,
      sharedTime: sharedSilkTime,
      sharedMouse: sharedSilkMouse,
      phase: 4.1,
      amp: 1.35,
      freq: 0.65,
      cacheKey: "silk-backdrop-v1",
    });

    const backdropSilk = new THREE.Mesh(backdropSilkGeo, backdropSilkMat);
    backdropSilk.position.set(0, -0.4, -13.2);
    backdropSilk.rotation.set(-0.14, 0.08, -0.12);
    backdropSilk.renderOrder = -1;
    worldGroup.add(backdropSilk);

    disposables.push(primarySilkMat, secondarySilkMat, backdropSilkMat);

    // =========================================================================
    // B. CINEMATIC VOLUMETRIC STUDIO LIGHT RAYS (Soft Architectural Beams)
    // =========================================================================
    const rayGeo = new THREE.PlaneGeometry(7.2, 28);
    const rayMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: sharedSilkTime,
        uColorCyan: { value: new THREE.Color(0x38bdf8) },
        uColorViolet: { value: new THREE.Color(0x7c3aed) },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform vec3 uColorCyan;
        uniform vec3 uColorViolet;
        void main() {
          float lateral = sin(vUv.x * 3.14159265);
          float softBeam = pow(max(lateral, 0.0), 3.6);
          float verticalFade = smoothstep(0.0, 0.42, vUv.y) * smoothstep(1.0, 0.14, vUv.y);
          float breath = 0.84 + 0.16 * sin(uTime * 0.4 + vUv.x * 2.8);
          vec3 col = mix(uColorViolet, uColorCyan, smoothstep(0.15, 0.9, vUv.y));
          float alpha = softBeam * verticalFade * breath * 0.048;
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    disposables.push(rayGeo, rayMat);

    const rayConfigs = [
      { x: -7.8, y: 4.8, z: -11.5, rotZ: -0.46, scaleX: 1.15 },
      { x: -1.5, y: 6.2, z: -14.0, rotZ: -0.38, scaleX: 1.35 },
      { x: 6.8, y: 4.4, z: -12.0, rotZ: -0.48, scaleX: 1.05 },
    ];
    const rayMeshes = rayConfigs.map((rc) => {
      const m = new THREE.Mesh(rayGeo, rayMat);
      m.position.set(rc.x, rc.y, rc.z);
      m.rotation.z = rc.rotZ;
      m.scale.x = rc.scaleX;
      worldGroup.add(m);
      return m;
    });

    // =========================================================================
    // C. ORGANIC FLUID GLASS SCULPTURAL FORMS (Peripheral Editorial Framing)
    // =========================================================================
    const blownGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      roughness: 0.07,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: 0.92,
      iridescenceIOR: 1.5,
      ior: 1.48,
      emissive: 0x1e1b4b,
      emissiveIntensity: 0.14,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    });

    const violetGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xc4b5fd,
      roughness: 0.09,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      iridescence: 0.88,
      iridescenceIOR: 1.46,
      ior: 1.46,
      emissive: 0x1e1b4b,
      emissiveIntensity: 0.16,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    disposables.push(blownGlassMat, violetGlassMat);

    // Sleek sweeping S-curve blown-glass sculptures (no cubes/wireframes/torus cages)
    const curveLeft = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-11.5, -5.8, -8.5),
      new THREE.Vector3(-8.4, -1.2, -6.2),
      new THREE.Vector3(-9.6, 3.2, -7.4),
      new THREE.Vector3(-6.2, 6.4, -9.8),
    ]);
    const curveRight = new THREE.CatmullRomCurve3([
      new THREE.Vector3(11.8, 5.4, -9.0),
      new THREE.Vector3(8.5, 1.0, -6.4),
      new THREE.Vector3(9.4, -3.4, -7.6),
      new THREE.Vector3(5.8, -6.6, -10.2),
    ]);
    const curveDeep = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-7.0, -6.4, -12.5),
      new THREE.Vector3(-1.5, -2.6, -11.2),
      new THREE.Vector3(4.2, 1.8, -11.6),
      new THREE.Vector3(9.8, 5.8, -13.0),
    ]);

    const glassGeoLeft = new THREE.TubeGeometry(curveLeft, isMobile ? 48 : 72, 0.22, 18, false);
    const glassGeoRight = new THREE.TubeGeometry(curveRight, isMobile ? 48 : 72, 0.24, 18, false);
    const glassGeoDeep = new THREE.TubeGeometry(curveDeep, isMobile ? 48 : 72, 0.16, 16, false);
    disposables.push(glassGeoLeft, glassGeoRight, glassGeoDeep);

    const glassRibbonLeft = new THREE.Mesh(glassGeoLeft, blownGlassMat);
    const glassRibbonRight = new THREE.Mesh(glassGeoRight, violetGlassMat);
    const glassRibbonDeep = new THREE.Mesh(glassGeoDeep, blownGlassMat);
    glassRibbonLeft.renderOrder = 2;
    glassRibbonRight.renderOrder = 2;
    glassRibbonDeep.renderOrder = 1;
    worldGroup.add(glassRibbonLeft, glassRibbonRight, glassRibbonDeep);

    // Subtle organic liquid-glass pearl orbs in outer framing depth
    const orbGeo = new THREE.SphereGeometry(0.68, 36, 36);
    disposables.push(orbGeo);

    const orbSpecs = [
      { pos: new THREE.Vector3(-8.8, 3.6, -6.6), scale: new THREE.Vector3(1.15, 0.92, 1.05), mat: blownGlassMat, phase: 0.3 },
      { pos: new THREE.Vector3(9.2, -3.1, -7.2), scale: new THREE.Vector3(1.25, 1.0, 0.9), mat: violetGlassMat, phase: 2.4 },
      { pos: new THREE.Vector3(-5.8, -4.4, -10.8), scale: new THREE.Vector3(0.85, 0.95, 0.85), mat: blownGlassMat, phase: 4.2 },
    ];
    const organicOrbs = orbSpecs.map((spec) => {
      const mesh = new THREE.Mesh(orbGeo, spec.mat);
      mesh.position.copy(spec.pos);
      mesh.scale.copy(spec.scale);
      mesh.renderOrder = 2;
      worldGroup.add(mesh);
      return {
        mesh,
        basePos: spec.pos.clone(),
        phase: spec.phase,
      };
    });

    // =========================================================================
    // D. SPARSE LUMINOUS STUDIO DUST MOTES (Calm Atmospheric Depth)
    // =========================================================================
    const MOTE_COUNT = isMobile ? 70 : 125;
    const motePositions = new Float32Array(MOTE_COUNT * 3);
    const moteColors = new Float32Array(MOTE_COUNT * 3);
    const cCyan = new THREE.Color(0x38bdf8);
    const cViolet = new THREE.Color(0xa78bfa);
    const cIce = new THREE.Color(0xe0f2fe);

    for (let i = 0; i < MOTE_COUNT; i++) {
      motePositions[i * 3] = (Math.random() - 0.5) * 28;
      motePositions[i * 3 + 1] = (Math.random() - 0.5) * 18;
      motePositions[i * 3 + 2] = -2.5 - Math.random() * 15;

      const r = Math.random();
      const col = r < 0.45 ? cCyan : r < 0.8 ? cViolet : cIce;
      moteColors[i * 3] = col.r;
      moteColors[i * 3 + 1] = col.g;
      moteColors[i * 3 + 2] = col.b;
    }

    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
    moteGeo.setAttribute("color", new THREE.BufferAttribute(moteColors, 3));

    const bokehTex = createSoftBokehTexture();
    const moteMat = new THREE.PointsMaterial({
      size: 0.14,
      map: bokehTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const moteField = new THREE.Points(moteGeo, moteMat);
    worldGroup.add(moteField);
    disposables.push(moteGeo, moteMat, bokehTex);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Smooth Mouse & Scroll 3D Parallax
    const pointerRef = { x: 0, y: 0, smoothX: 0, smoothY: 0, active: false };
    let scrollRatio = 0;
    let smoothScroll = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      pointerRef.x = (e.clientX / w) * 2 - 1;
      pointerRef.y = -((e.clientY / h) * 2 - 1);
      pointerRef.active = true;
    };

    const handleScroll = () => {
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      scrollRatio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
    };

    const handleContextRestored = () => {
      tick();
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", handleContextRestored);

    const clock = new THREE.Clock();
    let elapsedTotal = 0;
    let frameId = 0;
    let disposed = false;
    let isVisible = true;
    let isPaused = false;

    const resumeIfNeeded = () => {
      if (disposed || prefersReducedMotion) return;
      if (isVisible && !document.hidden && isPaused) {
        isPaused = false;
        clock.getDelta();
        tick();
      }
    };

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!entry) return;
              isVisible = entry.isIntersecting;
              if (isVisible) resumeIfNeeded();
            },
            { threshold: 0.01 },
          )
        : null;
    observer?.observe(container);

    const handleVisibilityChange = () => {
      if (!document.hidden) resumeIfNeeded();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== "function") {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function updateScene(delta: number) {
      elapsedTotal += delta;
      sharedSilkTime.value = elapsedTotal;

      // Smooth pointer & scroll interpolation
      const targetPx = pointerRef.active ? pointerRef.x : Math.sin(elapsedTotal * 0.14) * 0.18;
      const targetPy = pointerRef.active ? pointerRef.y : Math.cos(elapsedTotal * 0.11) * 0.12;
      pointerRef.smoothX = THREE.MathUtils.damp(pointerRef.smoothX, targetPx, 2.4, delta);
      pointerRef.smoothY = THREE.MathUtils.damp(pointerRef.smoothY, targetPy, 2.4, delta);
      smoothScroll = THREE.MathUtils.damp(smoothScroll, scrollRatio, 3.2, delta);

      sharedSilkMouse.value.set(pointerRef.smoothX, pointerRef.smoothY);

      // 1. Cinematic Camera Parallax & Scroll Depth Drift
      const targetCamX = pointerRef.smoothX * 0.58;
      const targetCamY = 0.25 + pointerRef.smoothY * 0.42 - smoothScroll * 1.15;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 2.6, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 2.6, delta);
      camera.lookAt(0, -smoothScroll * 0.45, -8.5);

      // 2. Studio Accent Lighting Drift (sliding luminous highlights across silk folds)
      cyanAccentLight.position.x = -4.5 + Math.cos(elapsedTotal * 0.22) * 3.2 + pointerRef.smoothX * 2.0;
      cyanAccentLight.position.y = 3.5 + Math.sin(elapsedTotal * 0.18) * 1.8 + pointerRef.smoothY * 1.4;
      violetAccentLight.position.x = 5.5 + Math.sin(elapsedTotal * 0.17) * 2.8 - pointerRef.smoothX * 1.5;
      violetAccentLight.position.y = -2.5 + Math.cos(elapsedTotal * 0.15) * 1.5;

      // 3. Subtle Organic Silk Tilt & Scroll Glide
      primarySilk.position.y = -1.6 + Math.sin(elapsedTotal * 0.25) * 0.22 + smoothScroll * 0.4;
      secondarySilk.position.y = 1.5 + Math.cos(elapsedTotal * 0.21) * 0.26 - smoothScroll * 0.35;
      backdropSilk.rotation.z = -0.12 + Math.sin(elapsedTotal * 0.12) * 0.03;

      // 4. Gentle Volumetric Ray Sway
      rayMeshes.forEach((ray, i) => {
        ray.rotation.z = rayConfigs[i].rotZ + Math.sin(elapsedTotal * 0.16 + i * 1.4) * 0.025;
      });

      // 5. Organic Glass Ribbons & Pearl Orbs Breathing Motion
      glassRibbonLeft.position.y = Math.sin(elapsedTotal * 0.32) * 0.28;
      glassRibbonLeft.rotation.y = Math.sin(elapsedTotal * 0.15) * 0.06;

      glassRibbonRight.position.y = Math.cos(elapsedTotal * 0.28) * 0.32;
      glassRibbonRight.rotation.y = Math.cos(elapsedTotal * 0.14) * 0.06;

      glassRibbonDeep.position.y = Math.sin(elapsedTotal * 0.22 + 1.2) * 0.22;

      for (const orb of organicOrbs) {
        orb.mesh.position.y = orb.basePos.y + Math.sin(elapsedTotal * 0.42 + orb.phase) * 0.32;
        orb.mesh.position.x = orb.basePos.x + Math.cos(elapsedTotal * 0.28 + orb.phase) * 0.16;
      }

      // 6. Calm Studio Atmospheric Dust Drift
      moteField.rotation.y = Math.sin(elapsedTotal * 0.035) * 0.06;
      moteField.position.y = Math.cos(elapsedTotal * 0.07) * 0.22;
    }

    function tick() {
      if (disposed) return;
      if (!isVisible || document.hidden) {
        isPaused = true;
        return;
      }

      const delta = Math.min(clock.getDelta(), 0.05);
      updateScene(prefersReducedMotion ? 0.001 : delta);
      renderer.render(scene, camera);

      if (prefersReducedMotion) return;

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("webglcontextlost", handleContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", handleContextRestored);

      for (const item of disposables) {
        item.dispose();
      }
      envTex.dispose();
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
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#05060b]"
      >
        <div className="absolute -left-48 -top-48 h-[620px] w-[620px] rounded-full bg-[radial-gradient(circle,rgba(124,58,237,0.18)_0%,transparent_70%)]" />
        <div className="absolute -right-40 top-24 h-[580px] w-[580px] rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.15)_0%,transparent_70%)]" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    />
  );
}
