import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Compass, FastForward } from "lucide-react";

const SCENES = [
  { id: 0, label: "Above Clouds", p: 0.06, caption: "AERIAL APPROACH · ABOVE THE CLOUDS" },
  { id: 1, label: "Campus Reveal", p: 0.45, caption: "SMART CAMPUS & TECH ATRIUM" },
  { id: 2, label: "Main Entrance", p: 0.77, caption: "ENTERING PLACEMENT AI HALL" },
  { id: 3, label: "Welcome Hall", p: 0.96, caption: "PLACEMENT AI WELCOME LOBBY" },
];

const FLIGHT_DURATION_SEC = 9.4;

function makeCloudTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  grad.addColorStop(0, "rgba(255, 252, 248, 0.92)");
  grad.addColorStop(0.35, "rgba(232, 240, 255, 0.65)");
  grad.addColorStop(0.7, "rgba(170, 198, 245, 0.22)");
  grad.addColorStop(1, "rgba(130, 165, 230, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function makeFacadeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#141418";
  ctx.fillRect(0, 0, 512, 512);

  // Architectural glass mullions & illuminated warm golden-obsidian corporate interior floors
  const rows = 12;
  const cols = 8;
  const w = 512 / cols;
  const h = 512 / rows;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const lit = (r * 7 + c * 11) % 5 !== 0;
      const warm = (r + c) % 3 === 0;
      ctx.fillStyle = lit
        ? warm
          ? "rgba(253, 224, 71, 0.72)"
          : "rgba(250, 204, 21, 0.56)"
        : "rgba(28, 28, 34, 0.88)";
      ctx.fillRect(c * w + 5, r * h + 6, w - 10, h - 12);
    }
  }
  ctx.strokeStyle = "rgba(250, 204, 21, 0.22)";
  ctx.lineWidth = 3;
  for (let c = 0; c <= cols; c += 1) {
    ctx.beginPath();
    ctx.moveTo(c * w, 0);
    ctx.lineTo(c * w, 512);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function makeBrandSignTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 220;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, 1024, 220);
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 1008, 204);

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 76px Inter, system-ui, sans-serif";
  ctx.fillText("PLACEMENT AI", 512, 112);
  ctx.fillStyle = "#fde047";
  ctx.font = "600 30px Inter, system-ui, sans-serif";
  ctx.fillText("SMART CAMPUS INTERVIEW CENTER", 512, 168);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export default function DroneCampusIntro({ onEntered }) {
  const mountRef = useRef(null);
  const progressRef = useRef(0);
  const pausedAtWelcomeRef = useRef(false);

  const prefersReducedMotion = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,
    []
  );

  const [sceneIdx, setSceneIdx] = useState(prefersReducedMotion ? 3 : 0);
  const [showWelcome, setShowWelcome] = useState(Boolean(prefersReducedMotion));
  const [exiting, setExiting] = useState(false);

  const finishIntro = () => {
    if (exiting) return;
    setExiting(true);
    setTimeout(() => onEntered?.(), 420);
  };

  useEffect(() => {
    if (!showWelcome) return undefined;
    const onKey = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        finishIntro();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showWelcome]);

  const jumpToScene = (idx) => {
    const sc = SCENES[idx];
    if (!sc) return;
    progressRef.current = sc.p;
    setSceneIdx(idx);
    pausedAtWelcomeRef.current = idx === 3;
    setShowWelcome(idx === 3);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    if (prefersReducedMotion) {
      progressRef.current = 0.98;
      pausedAtWelcomeRef.current = true;
      setShowWelcome(true);
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const isMobile = width < 768;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#090b0e");
    scene.fog = new THREE.FogExp2("#0b0e14", 0.0082);

    const camera = new THREE.PerspectiveCamera(isMobile ? 58 : 48, width / height, 0.2, 420);
    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = !isMobile;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // ------------------------------------------------------------------
    // SKY, SUNLIGHT & ATMOSPHERE
    // ------------------------------------------------------------------
    const hemi = new THREE.HemisphereLight(0xdad4ff, 0x090b0e, 1.05);
    scene.add(hemi);

    const sunLight = new THREE.DirectionalLight(0xeaffb0, 1.95);
    sunLight.position.set(42, 68, -45);
    if (!isMobile) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 5;
      sunLight.shadow.camera.far = 200;
      sunLight.shadow.camera.left = -65;
      sunLight.shadow.camera.right = 65;
      sunLight.shadow.camera.top = 65;
      sunLight.shadow.camera.bottom = -65;
    }
    scene.add(sunLight);

    const sunHalo = new THREE.Mesh(
      new THREE.CircleGeometry(14, 32),
      new THREE.MeshBasicMaterial({ color: 0xffddb0, transparent: true, opacity: 0.72, fog: false })
    );
    sunHalo.position.set(48, 62, -165);
    scene.add(sunHalo);

    // Ground & Landscaped Campus Terrain
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(360, 360),
      new THREE.MeshStandardMaterial({ color: 0x0a0d12, roughness: 0.92, metalness: 0.06 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Charcoal-Olive Campus Lawn Islands flanking Boulevard
    const lawnMat = new THREE.MeshStandardMaterial({ color: 0x0f221b, roughness: 0.86 });
    for (const side of [-1, 1]) {
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(38, 0.25, 110), lawnMat);
      lawn.position.set(side * 27, 0.12, 34);
      lawn.receiveShadow = true;
      scene.add(lawn);
    }

    // Dark Carbon Boulevard Road leading straight to Main Entrance
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(14, 0.16, 130),
      new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.65, metalness: 0.15 })
    );
    road.position.set(0, 0.08, 48);
    road.receiveShadow = true;
    scene.add(road);

    // Glowing Lime Lane Strips & Curb Guides
    const curbMat = new THREE.MeshBasicMaterial({ color: 0xc8ff32, transparent: true, opacity: 0.82 });
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 98), curbMat);
      curb.position.set(side * 6.8, 0.19, 44);
      scene.add(curb);
    }

    // Architectural Dark Reflecting Pool in front of main building
    const pool = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.12, 11),
      new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.14, metalness: 0.72 })
    );
    pool.position.set(0, 0.18, 22);
    scene.add(pool);

    // ------------------------------------------------------------------
    // SCENE 2 & 3 ARCHITECTURE: FLAGSHIP GLASS ATRIUM & CAMPUS WINGS
    // ------------------------------------------------------------------
    const facadeTex = makeFacadeTexture();
    const glassBuildingMat = new THREE.MeshPhysicalMaterial({
      map: facadeTex,
      color: 0xd6d0ff,
      roughness: 0.16,
      metalness: 0.38,
      emissive: 0x151e0c,
      emissiveIntensity: 0.55,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x151923,
      roughness: 0.32,
      metalness: 0.78,
    });

    // Main Central Atrium Building (Split portico at bottom so drone flies inside!)
    const mainLeftPier = new THREE.Mesh(new THREE.BoxGeometry(14, 24, 22), glassBuildingMat);
    mainLeftPier.position.set(-10.8, 12, -2);
    mainLeftPier.castShadow = true;
    const mainRightPier = new THREE.Mesh(new THREE.BoxGeometry(14, 24, 22), glassBuildingMat);
    mainRightPier.position.set(10.8, 12, -2);
    mainRightPier.castShadow = true;

    // Upper tower spanning across above the entrance atrium
    const mainBridgeCrown = new THREE.Mesh(new THREE.BoxGeometry(36, 17, 22), glassBuildingMat);
    mainBridgeCrown.position.set(0, 19.5, -2);
    mainBridgeCrown.castShadow = true;

    // Executive Roof Fin & Golden Beacon
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(37, 1.2, 23), steelMat);
    roofCap.position.set(0, 28.4, -2);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    beacon.position.set(0, 30.2, -2);

    // Modern Entrance Canopy + Glowing Sign
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(16, 0.7, 7), steelMat);
    canopy.position.set(0, 7.6, 10.6);
    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(11.6, 2.5),
      new THREE.MeshBasicMaterial({ map: makeBrandSignTexture() })
    );
    signBoard.position.set(0, 9.8, 9.15);

    scene.add(mainLeftPier, mainRightPier, mainBridgeCrown, roofCap, beacon, canopy, signBoard);

    // Entrance Sliding Glass Doors (animate open as drone enters Scene 3!)
    const doorMat = new THREE.MeshPhysicalMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.34,
      roughness: 0.1,
      metalness: 0.25,
    });
    const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 7.2, 0.22), doorMat);
    leftDoor.position.set(-1.92, 3.6, 8.9);
    const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 7.2, 0.22), doorMat);
    rightDoor.position.set(1.92, 3.6, 8.9);
    scene.add(leftDoor, rightDoor);

    // Scene 3 & 4: Illuminated Welcome Lobby Interior (Marble Floor, Gold Light Pillars)
    const lobbyFloor = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.2, 26),
      new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.15, metalness: 0.65 })
    );
    lobbyFloor.position.set(0, 0.15, -3);
    const lobbyRoof = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.3, 26),
      new THREE.MeshStandardMaterial({ color: 0x121620, roughness: 0.42 })
    );
    lobbyRoof.position.set(0, 10.5, -3);
    const lobbyBackWall = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 11),
      new THREE.MeshStandardMaterial({
        color: 0x0d1017,
        emissive: 0x18132c,
        emissiveIntensity: 0.65,
      })
    );
    lobbyBackWall.position.set(0, 5.4, -15.6);
    scene.add(lobbyFloor, lobbyRoof, lobbyBackWall);

    const pillarGlowMat = new THREE.MeshBasicMaterial({ color: 0xc8ff32 });
    const lobbyLight = new THREE.PointLight(0x9d8cff, 3.6, 28);
    lobbyLight.position.set(0, 7.2, -4);
    scene.add(lobbyLight);
    for (const side of [-1, 1]) {
      for (const zPos of [4, -3, -10]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 9.6, 0.25), pillarGlowMat);
        strip.position.set(side * 4.4, 5.2, zPos);
        scene.add(strip);
      }
    }

    // Flanking Academic / Corporate Campus Buildings & Skybridges
    const wings = [
      { x: -34, z: 18, w: 18, h: 16, d: 24 },
      { x: 34, z: 18, w: 18, h: 18, d: 24 },
      { x: -36, z: 54, w: 20, h: 12, d: 20 },
      { x: 36, z: 54, w: 20, h: 14, d: 20 },
      { x: -46, z: -20, w: 24, h: 28, d: 26 },
      { x: 46, z: -20, w: 24, h: 26, d: 26 },
    ];
    wings.forEach((b) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), glassBuildingMat);
      m.position.set(b.x, b.h / 2, b.z);
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
    });

    // Stylised Campus Trees & Avenue Light Poles
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3f2d21, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x1b4f3d, roughness: 0.78 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe4b5 });

    for (let i = 0; i < 10; i += 1) {
      const zPos = 16 + i * 8.5;
      for (const side of [-1, 1]) {
        // Avenue streetlight
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 8), poleMat);
        pole.position.set(side * 8.2, 2.1, zPos);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), bulbMat);
        bulb.position.set(side * 7.8, 4.2, zPos);
        scene.add(pole, bulb);

        // Tree cluster
        const tx = side * (14 + (i % 2) * 3.5);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 2.2, 8), trunkMat);
        trunk.position.set(tx, 1.1, zPos + 1.5);
        const canopyLeaf = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 1), leafMat);
        canopyLeaf.position.set(tx, 3.2, zPos + 1.5);
        scene.add(trunk, canopyLeaf);
      }
    }

    // ------------------------------------------------------------------
    // SCENE 1: VOLUMETRIC LAYERED 3D CLOUDS HIGH ABOVE CAMPUS
    // ------------------------------------------------------------------
    const cloudTex = makeCloudTexture();
    const cloudSprites = [];
    for (let i = 0; i < (isMobile ? 24 : 38); i += 1) {
      const cMat = new THREE.SpriteMaterial({
        map: cloudTex,
        color: i % 3 === 0 ? 0xffead2 : 0xdceaff,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(cMat);
      const scale = 18 + (i % 5) * 6.5;
      sprite.scale.set(scale * 1.65, scale * 0.85, 1);
      const baseX = ((i % 9) - 4) * 14 + ((i * 13) % 7) - 3;
      const baseY = 23 + (i % 4) * 3.6;
      const baseZ = 48 + Math.floor(i / 4) * 8.5;
      sprite.position.set(baseX, baseY, baseZ);
      sprite.userData = { baseX, speed: 0.4 + (i % 3) * 0.25 };
      scene.add(sprite);
      cloudSprites.push(sprite);
    }

    // Floating Atmospheric Energy Motes Inside Welcome Lobby
    const moteCount = isMobile ? 90 : 180;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i += 1) {
      motePos[i * 3] = (Math.random() - 0.5) * 20;
      motePos[i * 3 + 1] = 0.8 + Math.random() * 8.5;
      motePos[i * 3 + 2] = -14 + Math.random() * 24;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
    const motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({ color: 0xfde047, size: 0.12, transparent: true, opacity: 0.78 })
    );
    scene.add(motes);

    // ------------------------------------------------------------------
    // SMOOTH CINEMATIC DRONE FLIGHT SPLINES (4-STAGE CHOREOGRAPHY)
    // ------------------------------------------------------------------
    const camSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4, 46, 118), // Scene 1: High above cloud deck
      new THREE.Vector3(6, 33, 94),   // Descending through drifting clouds
      new THREE.Vector3(11, 18, 66),  // Scene 2: Breaking below clouds over campus park
      new THREE.Vector3(3.2, 8.2, 38),// Gliding over boulevard & reflecting pool
      new THREE.Vector3(0, 3.8, 17),  // Scene 3: Lining up with entrance doors
      new THREE.Vector3(0, 3.1, 4.5), // Passing through opening glass atrium
      new THREE.Vector3(0, 3.2, -4.5),// Scene 4: Settling inside welcome hall
    ]);

    const lookSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 26, 40),
      new THREE.Vector3(0, 17, 15),
      new THREE.Vector3(0, 10, 0),
      new THREE.Vector3(0, 7.2, 2),
      new THREE.Vector3(0, 4.2, -2),
      new THREE.Vector3(0, 3.8, -12),
      new THREE.Vector3(0, 4.1, -15.5),
    ]);

    const clock = new THREE.Clock();
    const tmpPos = new THREE.Vector3();
    const tmpLook = new THREE.Vector3();
    let rafId = null;
    let currentScene = prefersReducedMotion ? 3 : 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.getElapsedTime();

      if (!pausedAtWelcomeRef.current) {
        progressRef.current = Math.min(1, progressRef.current + dt / FLIGHT_DURATION_SEC);
      }
      const p = progressRef.current;

      // Update UI scene indicator only when crossing thresholds
      const nextScene = p < 0.31 ? 0 : p < 0.68 ? 1 : p < 0.90 ? 2 : 3;
      if (nextScene !== currentScene) {
        currentScene = nextScene;
        setSceneIdx(nextScene);
      }
      if (nextScene === 3 && !pausedAtWelcomeRef.current) {
        pausedAtWelcomeRef.current = true;
        setShowWelcome(true);
      }

      // Smooth cubic ease along flight progress
      const easedP = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      camSpline.getPointAt(Math.min(1, easedP), tmpPos);
      lookSpline.getPointAt(Math.min(1, easedP), tmpLook);

      // Gentle ambient hover once inside the welcome lobby
      if (p >= 0.9) {
        tmpPos.x += Math.sin(t * 0.55) * 0.35;
        tmpPos.y += Math.cos(t * 0.7) * 0.12;
      }

      camera.position.copy(tmpPos);
      camera.lookAt(tmpLook);

      // Subtle atmospheric drone roll tilt during aerial banking
      camera.rotation.z += Math.sin(p * Math.PI * 2) * (p < 0.65 ? 0.035 : 0.0);

      // Open sliding entrance doors smoothly in Scene 3
      const doorProgress = THREE.MathUtils.clamp((p - 0.66) / 0.16, 0, 1);
      const doorOffset = 1.92 + doorProgress * 3.1;
      leftDoor.position.x = -doorOffset;
      rightDoor.position.x = doorOffset;

      // Drift clouds laterally
      cloudSprites.forEach((sp) => {
        sp.position.x = sp.userData.baseX + Math.sin(t * 0.12 * sp.userData.speed) * 4.5;
      });
      motes.rotation.y = t * 0.04;

      renderer.render(scene, camera);
    };

    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.fov = w < 768 ? 58 : 48;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      if (rafId) cancelAnimationFrame(rafId);
      renderer.dispose();
    };
  }, [prefersReducedMotion]);

  const activeScene = SCENES[sceneIdx] || SCENES[0];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: exiting ? 0 : 1, scale: exiting ? 1.03 : 1 }}
        transition={{ duration: 0.42, ease: "easeInOut" }}
        className="fixed inset-0 z-50 bg-[#090B0E] overflow-hidden select-none"
      >
        {/* Fullscreen Three.js Drone Environment */}
        <div ref={mountRef} className="absolute inset-0 w-full h-full" />

        {/* Subtle Atmospheric Grid + Radial Vignette */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle at 50% 45%, transparent 48%, rgba(9, 11, 14, 0.78) 100%)",
          }}
        />

        {/* Top Cinematic Telemetry Bar */}
        <div className="relative z-10 flex items-center justify-between px-4 sm:px-8 pt-5 gap-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#11151B]/90 backdrop-blur-md border border-[#C8FF32]/35 text-[11px] font-mono tracking-wider text-[#C8FF32] font-semibold">
            <Compass className="w-3.5 h-3.5 animate-pulse" />
            <span>{activeScene.caption}</span>
          </div>

          <button
            type="button"
            onClick={finishIntro}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#11151B]/90 hover:bg-[#C8FF32] hover:text-[#090B0E] backdrop-blur-md border border-white/15 hover:border-[#C8FF32] text-xs font-semibold text-white transition-all cursor-pointer group"
          >
            <span>Skip Intro</span>
            <FastForward className="w-3.5 h-3.5 text-[#C8FF32] group-hover:text-[#090B0E]" />
          </button>
        </div>

        {/* Scene 4: Welcome Centerpiece Overlay */}
        <AnimatePresence>
          {showWelcome && (
            <motion.div
              initial={{ opacity: 0, y: 26, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.65, ease: "easeOut" }}
              className="relative z-10 flex flex-col items-center justify-center min-h-[76vh] px-4 text-center"
            >
              <div className="max-w-2xl w-full rounded-3xl bg-[#11141A]/90 backdrop-blur-2xl border border-[#C8FF32]/35 p-7 sm:p-11 shadow-glow space-y-5">
                <motion.p
                  initial={{ opacity: 0, letterSpacing: "0.2em" }}
                  animate={{ opacity: 1, letterSpacing: "0.38em" }}
                  transition={{ duration: 0.5, delay: 0.1 }}
                  className="text-xs sm:text-sm font-bold uppercase text-[#C8FF32]"
                >
                  WELCOME TO
                </motion.p>

                <motion.h1
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight text-white"
                >
                  PLACEMENT <span className="text-gradient-accent">AI</span>
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                  className="text-base sm:text-xl font-bold text-white"
                >
                  Your Intelligent Interview Preparation Platform
                </motion.p>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.4 }}
                  className="text-xs sm:text-base text-[#9CA3AF]"
                >
                  Practice smarter. Communicate better. Get placement ready.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.5 }}
                  className="pt-2"
                >
                  <button
                    type="button"
                    onClick={finishIntro}
                    className="btn-primary px-9 py-3.5 text-sm sm:text-base font-extrabold tracking-wide shadow-glow group cursor-pointer"
                  >
                    <span>CONTINUE</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Scene Navigation Pills */}
        <div className="fixed bottom-5 inset-x-0 z-10 flex justify-center px-4">
          <div className="inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 p-1.5 rounded-2xl bg-[#11151B]/90 backdrop-blur-xl border border-white/10 shadow-lg">
            {SCENES.map((sc, idx) => {
              const active = idx === sceneIdx;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => jumpToScene(idx)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                    active
                      ? "bg-[#C8FF32] text-[#090B0E] border border-[#C8FF32]"
                      : "text-[#9CA3AF] hover:text-white border border-transparent"
                  }`}
                >
                  <span className={`font-mono mr-1 ${active ? "text-[#090B0E]" : "text-[#C8FF32]"}`}>0{idx + 1}</span>
                  {sc.label}
                </button>
              );
            })}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
