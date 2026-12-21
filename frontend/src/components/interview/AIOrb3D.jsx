import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function AIOrb3D({
  state = "idle", // idle | listening | thinking | speaking
  amplitude = 0,
  size = 340,
  className = "",
}) {
  const mountRef = useRef(null);
  const stateRef = useRef(state);
  const ampRef = useRef(amplitude);
  stateRef.current = state;
  ampRef.current = amplitude;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const width = container.clientWidth || size;
    const height = container.clientHeight || size;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 5.0;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // 1. Dynamic vertex-morphing plasma core
    const coreGeo = new THREE.IcosahedronGeometry(0.95, 5);
    const basePositions = new Float32Array(coreGeo.attributes.position.array);
    const coreMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#11141A"),
      emissive: new THREE.Color("#7DB80E"),
      emissiveIntensity: 1.15,
      roughness: 0.16,
      metalness: 0.82,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    scene.add(coreMesh);

    // 2. Outer geometric neural wireframe lattice
    const cageGeo = new THREE.IcosahedronGeometry(1.32, 2);
    const cageMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#C8FF32"),
      wireframe: true,
      transparent: true,
      opacity: 0.28,
    });
    const cageMesh = new THREE.Mesh(cageGeo, cageMat);
    scene.add(cageMesh);

    // 3. Holographic Gyroscopic Orbital Rings
    const ringConfigs = [
      { radius: 1.65, tube: 0.016, color: "#C8FF32", rx: 1.1, ry: 0.4, speed: 0.012 },
      { radius: 1.88, tube: 0.013, color: "#9D8CFF", rx: -0.9, ry: 0.8, speed: -0.009 },
      { radius: 2.08, tube: 0.011, color: "#82F7D8", rx: 0.45, ry: -1.1, speed: 0.007 },
    ];
    const rings = ringConfigs.map((cfg) => {
      const rGeo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 16, 100);
      const rMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(cfg.color),
        transparent: true,
        opacity: 0.62,
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.rotation.x = cfg.rx;
      rMesh.rotation.y = cfg.ry;
      scene.add(rMesh);
      return { mesh: rMesh, geo: rGeo, mat: rMat, speed: cfg.speed };
    });

    // 4. Synaptic orbiting neural particles
    const particleCount = 1350;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const cGold = new THREE.Color("#C8FF32");
    const cAmber = new THREE.Color("#9D8CFF");
    const cSolar = new THREE.Color("#FFFFFF");

    for (let i = 0; i < particleCount; i += 1) {
      const phi = Math.acos(2 * Math.random() - 1);
      const theta = Math.random() * Math.PI * 2;
      const radius = 1.48 + Math.random() * 0.95;
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      const palette = i % 3 === 0 ? cSolar : i % 3 === 1 ? cGold : cAmber;
      colors[i * 3] = palette.r;
      colors[i * 3 + 1] = palette.g;
      colors[i * 3 + 2] = palette.b;
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const pMat = new THREE.PointsMaterial({
      size: 0.034,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(pGeo, pMat);
    scene.add(points);

    // 5. Lights
    const amb = new THREE.AmbientLight(0xffffff, 0.75);
    const p1 = new THREE.PointLight(0xfde047, 5, 16);
    p1.position.set(3.2, 3.2, 4);
    const p2 = new THREE.PointLight(0xf59e0b, 5, 16);
    p2.position.set(-3.2, -2.4, 3);
    scene.add(amb, p1, p2);

    let rafId = null;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const curState = stateRef.current;
      const amp = ampRef.current || 0;

      const speedMult = reducedMotion
        ? 0.15
        : curState === "thinking"
        ? 2.35
        : curState === "speaking"
        ? 1.65
        : curState === "listening"
        ? 1.35
        : 0.75;

      // Audio-reactive organic vertex ripple on the core
      if (!reducedMotion) {
        const posAttr = coreGeo.attributes.position;
        const arr = posAttr.array;
        const waveAmp =
          curState === "speaking"
            ? 0.065 + amp * 0.16
            : curState === "listening"
            ? 0.045 + amp * 0.18
            : curState === "thinking"
            ? 0.075
            : 0.028;
        const freq = curState === "thinking" ? 5.2 : 3.4;

        for (let i = 0; i < arr.length; i += 3) {
          const bx = basePositions[i];
          const by = basePositions[i + 1];
          const bz = basePositions[i + 2];
          const displacement =
            1 +
            waveAmp *
              Math.sin(bx * freq + t * 3.8) *
              Math.cos(by * freq - t * 3.1) *
              Math.sin(bz * freq + t * 2.5);
          arr[i] = bx * displacement;
          arr[i + 1] = by * displacement;
          arr[i + 2] = bz * displacement;
        }
        posAttr.needsUpdate = true;
      }

      coreMesh.rotation.y += 0.006 * speedMult;
      coreMesh.rotation.x += 0.003 * speedMult;
      cageMesh.rotation.y -= 0.0045 * speedMult;
      cageMesh.rotation.z += 0.0025 * speedMult;
      points.rotation.y += 0.003 * speedMult;
      points.rotation.x = Math.sin(t * 0.4) * 0.12;

      rings.forEach((r, idx) => {
        r.mesh.rotation.z += r.speed * speedMult;
        r.mesh.rotation.x += r.speed * 0.45 * speedMult;
        const ringScale = 1 + amp * (0.08 + idx * 0.03) + Math.sin(t * 2.4 + idx) * 0.015;
        r.mesh.scale.setScalar(ringScale);
      });

      const speakingPulse =
        curState === "speaking"
          ? 0.075 * Math.sin(t * 9) + 0.045 * Math.cos(t * 14)
          : curState === "thinking"
          ? 0.055 * Math.sin(t * 6.5)
          : 0.02 * Math.sin(t * 2.2);

      const scale = 1 + speakingPulse + amp * 0.2;
      coreMesh.scale.setScalar(scale);
      cageMesh.scale.setScalar(1 + amp * 0.15 + Math.sin(t * 2.2) * 0.02);

      if (curState === "listening") {
        coreMat.emissive.set("#C8FF32");
        cageMat.color.set("#82F7D8");
      } else if (curState === "thinking") {
        coreMat.emissive.set("#9D8CFF");
        cageMat.color.set("#C8FF32");
      } else if (curState === "speaking") {
        coreMat.emissive.set("#B8FF2E");
        cageMat.color.set("#9D8CFF");
      } else {
        coreMat.emissive.set("#7DB80E");
        cageMat.color.set("#C8FF32");
      }

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || size;
      const h = container.clientHeight || size;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      if (rafId) cancelAnimationFrame(rafId);
      coreGeo.dispose();
      coreMat.dispose();
      cageGeo.dispose();
      cageMat.dispose();
      rings.forEach((r) => {
        r.geo.dispose();
        r.mat.dispose();
      });
      pGeo.dispose();
      pMat.dispose();
      renderer.dispose();
    };
  }, [size]);

  return (
    <div
      ref={mountRef}
      className={`relative flex items-center justify-center ${className}`}
      style={{ minHeight: size }}
    />
  );
}
