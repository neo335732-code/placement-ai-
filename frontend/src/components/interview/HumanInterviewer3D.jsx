import { useEffect, useRef } from "react";
import * as THREE from "three";

const CHARACTER_APPEARANCE = {
  "male-hr": {
    skin: 0xc58863,
    skinShadow: 0xa86e4c,
    hair: 0x171517,
    suit: 0x13264a, // Formal tailored navy-blue suit
    shirt: 0xf8fafc, // Crisp white collared shirt
    tie: 0x2456b8, // Executive cobalt-navy silk tie
    pocketSquare: 0xf1f5f9,
    iris: 0x2b1c14,
    lips: 0x9b5f54,
    glasses: false,
    gender: "male",
    beardShadow: true,
  },
  "female-hr": {
    skin: 0xd59f7e,
    skinShadow: 0xb67e5f,
    hair: 0x1c1718,
    suit: 0x182542,
    shirt: 0xf6f8fc,
    tie: null,
    pocketSquare: null,
    iris: 0x3b2618,
    lips: 0xb96868,
    glasses: false,
    gender: "female",
    beardShadow: false,
  },
  "male-tech": {
    skin: 0xdab08e,
    skinShadow: 0xb98b6b,
    hair: 0x1f1c20,
    suit: 0x1f2739,
    shirt: 0x141b2d,
    tie: null,
    pocketSquare: null,
    iris: 0x332924,
    lips: 0xa4665b,
    glasses: true,
    gender: "male",
    beardShadow: true,
  },
  "female-tech": {
    skin: 0xb87e5c,
    skinShadow: 0x986243,
    hair: 0x151316,
    suit: 0x261f3d,
    shirt: 0xeef2fa,
    tie: null,
    pocketSquare: 0xc4b5fd,
    iris: 0x241914,
    lips: 0xa85f62,
    glasses: false,
    gender: "female",
    beardShadow: false,
  },
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Sculpts cranial sphere vertices subtly into realistic cheek bones, tapered jaw,
 * temple indentations, and forehead plane instead of a simple uniform sphere.
 */
function buildSculptedHeadGeometry() {
  const geo = new THREE.SphereGeometry(0.135, 44, 36);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const ny = y / 0.135; // -1..1 top to bottom

    // Smooth cosine contour instead of sharp boundaries (no jagged cheekbone ridges)
    const templeFactor = Math.max(0, Math.sin(THREE.MathUtils.clamp((ny - 0.1) / 0.65, 0, 1) * Math.PI));
    x *= 1 - templeFactor * 0.055;

    if (ny < 0.05) {
      const lowerT = THREE.MathUtils.clamp((-ny + 0.05) / 1.05, 0, 1);
      const jawTaper = 1 - 0.34 * lowerT * lowerT;
      x *= jawTaper;
      if (z > 0) z *= 1 - 0.08 * lowerT;
    }

    if (ny > 0.25 && z > 0.05) {
      const browSoft = THREE.MathUtils.clamp((ny - 0.25) / 0.6, 0, 1);
      z *= 1 - browSoft * 0.04;
    }

    pos.setXYZ(i, x * 0.96, y * 1.12, z * 0.98);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeRoomWallTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, "#131720");
  bg.addColorStop(0.55, "#0d1017");
  bg.addColorStop(1, "#080a0e");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);
  // Subtle executive architectural seam panels in neon lime accent
  ctx.strokeStyle = "rgba(246, 163, 59, 0.08)";
  ctx.lineWidth = 2;
  for (let x = 64; x < 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Executive Waist-Up 3D Human Corporate Interviewer Rig.
 * Transparent fallback when external photorealistic WebRTC API keys (Tavus/HeyGen/D-ID) are unconfigured.
 * Features formal navy-blue suit + white collared shirt on default Indian Male HR profile,
 * sculpted facial contour, natural blinking, eye contact saccades, real-time lip sync,
 * nodding while listening, and clear concerned/disapproving expressions on inaccurate replies.
 */
export default function HumanInterviewer3D({
  profileId = "male-hr",
  interviewState = "idle", // idle | speaking | listening | thinking | processing | responding | interrupted
  emotion = "attentive", // greeting | attentive | approving | thoughtful | inquisitive | skeptical | serious | concerned | disapproving | corrective | encouraging | farewell
  lipSync = { open: 0, wide: 0, round: 0 },
  studentAmplitude = 0,
  className = "",
}) {
  const containerRef = useRef(null);
  const stateRef = useRef(interviewState);
  const emotionRef = useRef(emotion);
  const lipRef = useRef(lipSync);
  const studentAmpRef = useRef(studentAmplitude);

  stateRef.current = interviewState;
  emotionRef.current = emotion;
  lipRef.current = lipSync;
  studentAmpRef.current = studentAmplitude;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const appearance = CHARACTER_APPEARANCE[profileId] || CHARACTER_APPEARANCE["male-hr"];
    const width = container.clientWidth || 720;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#16191E");
    scene.fog = new THREE.Fog("#16191E", 4.5, 11);

    const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 30);
    camera.position.set(0, 1.37, 2.52);
    camera.lookAt(0, 1.24, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // ------------------------------------------------------------------
    // 1. EXECUTIVE INTERVIEW BOARDROOM ENVIRONMENT
    // ------------------------------------------------------------------
    const roomGroup = new THREE.Group();
    scene.add(roomGroup);

    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 6),
      new THREE.MeshStandardMaterial({ map: makeRoomWallTexture(), roughness: 0.82, metalness: 0.08 })
    );
    backWall.position.set(0, 1.6, -1.65);
    backWall.receiveShadow = true;
    roomGroup.add(backWall);

    // Warm architectural acoustic oak slats on left
    const slatMat = new THREE.MeshStandardMaterial({ color: 0x38281f, roughness: 0.68 });
    for (let i = 0; i < 9; i += 1) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.6, 0.06), slatMat);
      slat.position.set(-2.35 + i * 0.16, 1.5, -1.56);
      roomGroup.add(slat);
    }

    // Softly glowing glass boardroom partition on right with blurred dusk city bokeh
    const glassFrame = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 2.6),
      new THREE.MeshPhysicalMaterial({
        color: 0x161b26,
        roughness: 0.18,
        metalness: 0.1,
        transmission: 0.25,
        transparent: true,
        opacity: 0.72,
      })
    );
    glassFrame.position.set(1.55, 1.65, -1.55);
    roomGroup.add(glassFrame);

    const bokehColors = [0xf6a33b, 0x9d8cff, 0x82f7d8, 0xd4d4d8];
    for (let i = 0; i < 14; i += 1) {
      const dot = new THREE.Mesh(
        new THREE.CircleGeometry(0.04 + (i % 3) * 0.02, 16),
        new THREE.MeshBasicMaterial({
          color: bokehColors[i % bokehColors.length],
          transparent: true,
          opacity: 0.24,
        })
      );
      dot.position.set(0.65 + (i % 5) * 0.42, 0.9 + Math.floor(i / 5) * 0.52, -1.58);
      roomGroup.add(dot);
    }

    // Matte Obsidian Conference Desk & Brushed Laptop
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.08, 1.15),
      new THREE.MeshStandardMaterial({ color: 0x12151c, roughness: 0.34, metalness: 0.25 })
    );
    desk.position.set(0, 0.52, 0.55);
    desk.receiveShadow = true;
    roomGroup.add(desk);

    const laptopBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.015, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x2a2a30, metalness: 0.68, roughness: 0.28 })
    );
    laptopBase.position.set(-0.62, 0.57, 0.45);
    laptopBase.rotation.y = 0.32;
    roomGroup.add(laptopBase);

    // ------------------------------------------------------------------
    // 2. THREE-POINT CORPORATE PORTRAIT LIGHTING
    // ------------------------------------------------------------------
    const hemi = new THREE.HemisphereLight(0xf3f6ff, 0x161c28, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1e2, 1.85);
    keyLight.position.set(0.95, 2.15, 2.65);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xcbe0ff, 0.95);
    fillLight.position.set(-1.45, 1.65, 2.15);
    scene.add(fillLight);

    const faceRim = new THREE.DirectionalLight(0xfff8f0, 0.45);
    faceRim.position.set(0, 1.2, 2.25);
    scene.add(faceRim);

    const rimLight = new THREE.PointLight(0xfacc15, 1.85, 6);
    rimLight.position.set(-1.15, 2.0, -0.75);
    scene.add(rimLight);

    const warmAccent = new THREE.PointLight(0xf59e0b, 1.4, 5);
    warmAccent.position.set(1.25, 1.7, -0.75);
    scene.add(warmAccent);

    // ------------------------------------------------------------------
    // 3. TAILORED CORPORATE INTERVIEWER BODY (NAVY SUIT & WHITE SHIRT)
    // ------------------------------------------------------------------
    const skinMat = new THREE.MeshStandardMaterial({
      color: appearance.skin,
      roughness: 0.48,
      metalness: 0.02,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: appearance.hair,
      roughness: 0.62,
      metalness: 0.1,
    });
    const suitMat = new THREE.MeshStandardMaterial({
      color: appearance.suit,
      roughness: 0.56,
      metalness: 0.08,
    });
    const shirtMat = new THREE.MeshStandardMaterial({
      color: appearance.shirt,
      roughness: 0.46,
      metalness: 0.02,
    });

    const bodyRoot = new THREE.Group();
    bodyRoot.position.set(0, 0.42, 0.05);
    scene.add(bodyRoot);

    const torsoGroup = new THREE.Group();
    bodyRoot.add(torsoGroup);

    const shoulderWidth = appearance.gender === "male" ? 0.265 : 0.225;

    // Structured Suit Jacket Torso
    const torsoMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(shoulderWidth, shoulderWidth * 0.78, 0.56, 32),
      suitMat
    );
    torsoMesh.scale.set(1.0, 1.0, 0.62);
    torsoMesh.position.y = 0.36;
    torsoMesh.castShadow = true;
    torsoGroup.add(torsoMesh);

    const shoulderCap = new THREE.Mesh(
      new THREE.SphereGeometry(shoulderWidth * 1.02, 28, 18),
      suitMat
    );
    shoulderCap.scale.set(1.08, 0.33, 0.62);
    shoulderCap.position.y = 0.62;
    torsoGroup.add(shoulderCap);

    // Crisp Dress Shirt V-Front & Spread Shirt Collars cleanly in front of jacket torso
    const shirtPanel = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.28, 4), shirtMat);
    shirtPanel.rotation.z = Math.PI;
    shirtPanel.rotation.y = Math.PI / 4;
    shirtPanel.scale.set(1.0, 1.0, 0.35);
    shirtPanel.position.set(0, 0.555, 0.158);
    torsoGroup.add(shirtPanel);

    for (const side of [-1, 1]) {
      // Shirt collar wings wrapping neck
      const collarFlap = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.045, 0.025), shirtMat);
      collarFlap.position.set(side * 0.036, 0.66, 0.105);
      collarFlap.rotation.y = side * -0.45;
      collarFlap.rotation.z = side * -0.25;
      torsoGroup.add(collarFlap);

      // Tailored suit jacket lapels
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.29, 0.024), suitMat);
      lapel.position.set(side * 0.075, 0.54, 0.168);
      lapel.rotation.z = side * -0.24;
      torsoGroup.add(lapel);
    }

    // Silk Tie for formal suit profiles
    if (appearance.tie) {
      const tieMat = new THREE.MeshStandardMaterial({ color: appearance.tie, roughness: 0.34, metalness: 0.15 });
      const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.034, 0.024), tieMat);
      tieKnot.position.set(0, 0.642, 0.174);
      const tieBlade = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.22, 4), tieMat);
      tieBlade.rotation.z = Math.PI;
      tieBlade.rotation.y = Math.PI / 4;
      tieBlade.scale.set(1, 1, 0.3);
      tieBlade.position.set(0, 0.515, 0.171);
      torsoGroup.add(tieKnot, tieBlade);
    }

    // Pocket square detail on left jacket chest
    if (appearance.pocketSquare) {
      const ps = new THREE.Mesh(
        new THREE.BoxGeometry(0.036, 0.016, 0.01),
        new THREE.MeshStandardMaterial({ color: appearance.pocketSquare, roughness: 0.45 })
      );
      ps.position.set(-0.135, 0.535, 0.168);
      ps.rotation.z = 0.08;
      torsoGroup.add(ps);
    }

    // Anatomical Neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.06, 0.13, 24), skinMat);
    neck.position.set(0, 0.7, 0.01);
    torsoGroup.add(neck);

    // Articulated Arms & Hands
    function buildArm(side) {
      const shoulderPivot = new THREE.Group();
      shoulderPivot.position.set(side * (shoulderWidth + 0.02), 0.59, 0.0);
      torsoGroup.add(shoulderPivot);

      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.28, 18), suitMat);
      upperArm.position.y = -0.14;
      upperArm.castShadow = true;
      shoulderPivot.add(upperArm);

      const elbowPivot = new THREE.Group();
      elbowPivot.position.set(0, -0.28, 0);
      shoulderPivot.add(elbowPivot);

      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.034, 0.25, 18), suitMat);
      forearm.position.y = -0.12;
      elbowPivot.add(forearm);

      // Subtle white dress cuff peeking below jacket sleeve
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.034, 0.022, 16), shirtMat);
      cuff.position.y = -0.238;
      elbowPivot.add(cuff);

      const handGroup = new THREE.Group();
      handGroup.position.set(0, -0.255, 0);
      elbowPivot.add(handGroup);

      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.033, 14, 12), skinMat);
      palm.scale.set(0.85, 1.15, 0.55);
      handGroup.add(palm);

      return { shoulderPivot, elbowPivot, handGroup };
    }

    const leftArm = buildArm(-1);
    const rightArm = buildArm(1);

    // ------------------------------------------------------------------
    // 4. SCULPTED HEAD, EYES, EYEBROWS, JAW & EXPRESSIVE FACE RIG
    // ------------------------------------------------------------------
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.77, 0.015);
    torsoGroup.add(headGroup);

    const cranium = new THREE.Mesh(buildSculptedHeadGeometry(), skinMat);
    cranium.position.y = 0.135;
    cranium.castShadow = true;
    headGroup.add(cranium);

    // Sculpted nose bridge + tip
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.056, 14), skinMat);
    nose.position.set(0, 0.124, 0.132);
    nose.rotation.x = 0.22;
    headGroup.add(nose);

    // Ears
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.023, 14, 12), skinMat);
      ear.scale.set(0.42, 1.12, 0.68);
      ear.position.set(side * 0.122, 0.125, -0.006);
      headGroup.add(ear);
    }

    // Layered Hairstyles positioned cleanly above eyebrow ridge
    if (appearance.gender === "female") {
      const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.141, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.43),
        hairMat
      );
      hairCap.scale.set(0.96, 1.08, 1.04);
      hairCap.position.set(0, 0.148, -0.018);
      hairCap.rotation.x = -0.24;
      headGroup.add(hairCap);

      const hairWave = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 14), hairMat);
      hairWave.scale.set(1.25, 0.55, 0.85);
      hairWave.position.set(0, 0.258, -0.02);
      headGroup.add(hairWave);

      if (profileId === "female-hr") {
        for (const side of [-1, 1]) {
          const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.24, 14), hairMat);
          drape.position.set(side * 0.118, 0.055, -0.048);
          drape.rotation.z = side * -0.14;
          headGroup.add(drape);
        }
      } else {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.068, 18, 16), hairMat);
        bun.position.set(0, 0.18, -0.142);
        headGroup.add(bun);
      }
    } else {
      // Neat Executive Indian Corporate Haircut with Crown Volume & Tapered Temples
      const hairTop = new THREE.Mesh(
        new THREE.SphereGeometry(0.137, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.40),
        hairMat
      );
      hairTop.scale.set(0.95, 1.08, 1.02);
      hairTop.position.set(0, 0.158, -0.018);
      hairTop.rotation.x = -0.24;
      headGroup.add(hairTop);

      const crownSweep = new THREE.Mesh(new THREE.SphereGeometry(0.072, 18, 14), hairMat);
      crownSweep.scale.set(1.28, 0.48, 0.92);
      crownSweep.position.set(0.012, 0.264, 0.012);
      crownSweep.rotation.z = -0.08;
      headGroup.add(crownSweep);

      for (const side of [-1, 1]) {
        const templeFade = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.085, 0.075), hairMat);
        templeFade.position.set(side * 0.116, 0.165, -0.028);
        templeFade.rotation.z = side * -0.08;
        headGroup.add(templeFade);
      }

      const hairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.098, 0.12, 22), hairMat);
      hairBack.scale.set(0.92, 1, 0.84);
      hairBack.position.set(0, 0.11, -0.052);
      headGroup.add(hairBack);
    }

    // Optional stylish titanium glasses for male-tech
    if (appearance.glasses) {
      const frameMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.22 });
      for (const side of [-1, 1]) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.0028, 10, 28), frameMat);
        rim.position.set(side * 0.048, 0.15, 0.126);
        headGroup.add(rim);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.003, 0.003), frameMat);
      bridge.position.set(0, 0.152, 0.126);
      headGroup.add(bridge);
    }

    // Eyes (Sclera + Iris + Pupil + Specular Shine + Eyelid)
    const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf7f9fc, roughness: 0.24 });
    const irisMat = new THREE.MeshStandardMaterial({ color: appearance.iris, roughness: 0.2 });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x090b10 });

    function buildEye(side) {
      const eyeSocket = new THREE.Group();
      eyeSocket.position.set(side * 0.045, 0.151, 0.113);
      headGroup.add(eyeSocket);

      const eyeball = new THREE.Group();
      eyeSocket.add(eyeball);

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.017, 18, 16), scleraMat);
      eyeball.add(sclera);

      const iris = new THREE.Mesh(new THREE.CircleGeometry(0.009, 18), irisMat);
      iris.position.z = 0.0158;
      eyeball.add(iris);

      const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.0046, 14), pupilMat);
      pupil.position.z = 0.0164;
      eyeball.add(pupil);

      const glint = new THREE.Mesh(
        new THREE.CircleGeometry(0.002, 10),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      glint.position.set(0.003, 0.0035, 0.0168);
      eyeball.add(glint);

      const upperLid = new THREE.Mesh(
        new THREE.SphereGeometry(0.019, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
        skinMat
      );
      upperLid.rotation.x = -Math.PI * 0.36;
      eyeSocket.add(upperLid);

      return { eyeball, upperLid };
    }

    const leftEye = buildEye(-1);
    const rightEye = buildEye(1);

    // Expressive Eyebrows cleanly above orbital ridge
    const browMat = new THREE.MeshStandardMaterial({ color: appearance.hair, roughness: 0.65 });
    const leftBrow = new THREE.Mesh(new THREE.BoxGeometry(0.039, 0.008, 0.013), browMat);
    leftBrow.position.set(-0.046, 0.184, 0.125);
    const rightBrow = new THREE.Mesh(new THREE.BoxGeometry(0.039, 0.008, 0.013), browMat);
    rightBrow.position.set(0.046, 0.184, 0.125);
    headGroup.add(leftBrow, rightBrow);

    // Articulated Mouth + Lip Corners + Lower Jaw
    const lipMat = new THREE.MeshStandardMaterial({ color: appearance.lips, roughness: 0.45 });
    const cavityMat = new THREE.MeshBasicMaterial({ color: 0x3b1318 });
    const teethMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f9, roughness: 0.3 });

    const mouthGroup = new THREE.Group();
    mouthGroup.position.set(0, 0.074, 0.121);
    headGroup.add(mouthGroup);

    const cavity = new THREE.Mesh(new THREE.PlaneGeometry(0.044, 0.022), cavityMat);
    cavity.position.z = -0.001;
    mouthGroup.add(cavity);

    const upperTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.007, 0.005), teethMat);
    upperTeeth.position.set(0, 0.006, 0.001);
    mouthGroup.add(upperTeeth);

    const upperLip = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0045, 8, 18, Math.PI), lipMat);
    upperLip.scale.set(1.05, 0.45, 0.8);
    upperLip.position.set(0, 0.005, 0.005);
    mouthGroup.add(upperLip);

    const leftCorner = new THREE.Mesh(new THREE.SphereGeometry(0.0048, 10, 8), lipMat);
    leftCorner.position.set(-0.024, 0.001, 0.004);
    const rightCorner = new THREE.Mesh(new THREE.SphereGeometry(0.0048, 10, 8), lipMat);
    rightCorner.position.set(0.024, 0.001, 0.004);
    mouthGroup.add(leftCorner, rightCorner);

    const jawPivot = new THREE.Group();
    jawPivot.position.set(0, 0.002, -0.015);
    mouthGroup.add(jawPivot);

    const lowerLip = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.0048, 8, 18, Math.PI), lipMat);
    lowerLip.rotation.z = Math.PI;
    lowerLip.scale.set(1.02, 0.45, 0.8);
    lowerLip.position.set(0, -0.004, 0.02);
    jawPivot.add(lowerLip);

    // Tapered chin integrated cleanly into jaw
    const chinMesh = new THREE.Mesh(new THREE.SphereGeometry(0.042, 18, 14), skinMat);
    chinMesh.scale.set(0.92, 0.65, 0.84);
    chinMesh.position.set(0, -0.032, -0.015);
    jawPivot.add(chinMesh);

    // ------------------------------------------------------------------
    // 5. ANIMATION STATE MACHINE (NATURAL MOTION, EXPRESSIONS & LIP SYNC)
    // ------------------------------------------------------------------
    let rafId = null;
    const clock = new THREE.Clock();
    let nextBlinkAt = 2.4;
    let blinkProgress = 0;
    let isBlinking = false;

    let headYaw = 0;
    let headPitch = 0;
    let headRoll = 0;
    let curMouthOpen = 0;
    let curMouthWide = 0;
    let curSmileCurve = 0;
    let curLidRest = -Math.PI * 0.36;
    let curLeftArmRaise = 0;
    let curRightArmRaise = 0;
    let curTorsoLeanZ = 0;
    let gazeX = 0;
    let gazeY = 0;
    let nextGazeShiftAt = 1.5;
    let lastEmotionSeen = emotionRef.current;
    let disapprovalShakeTimer = 0;
    let approvalNodTimer = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.getElapsedTime();

      const st = stateRef.current;
      const em = emotionRef.current;
      const lip = lipRef.current || { open: 0, wide: 0, round: 0 };
      const sAmp = studentAmpRef.current || 0;

      if (em !== lastEmotionSeen) {
        lastEmotionSeen = em;
        if (em === "disapproving" || em === "concerned" || em === "serious" || em === "corrective") {
          disapprovalShakeTimer = 1.35;
        } else if (em === "approving" || em === "encouraging" || em === "greeting") {
          approvalNodTimer = 1.1;
        }
      }
      if (disapprovalShakeTimer > 0) disapprovalShakeTimer = Math.max(0, disapprovalShakeTimer - dt);
      if (approvalNodTimer > 0) approvalNodTimer = Math.max(0, approvalNodTimer - dt);

      const isNegativeEmotion =
        em === "disapproving" || em === "concerned" || em === "serious" || em === "corrective";

      // 1. Breathing & subtle posture shift
      torsoGroup.position.y = Math.sin(t * 1.35) * 0.0045;
      torsoGroup.rotation.z = Math.sin(t * 0.55) * 0.01;
      const targetLeanZ = isNegativeEmotion ? -0.025 : em === "attentive" || st === "listening" ? 0.02 : 0;
      curTorsoLeanZ = lerp(curTorsoLeanZ, targetLeanZ, 0.07);
      torsoGroup.position.z = curTorsoLeanZ;

      // 2. Natural blinking & eyelid aperture
      const desiredLidRest = isNegativeEmotion
        ? -Math.PI * 0.25
        : em === "skeptical"
        ? -Math.PI * 0.27
        : em === "greeting" || em === "approving"
        ? -Math.PI * 0.4
        : -Math.PI * 0.36;
      curLidRest = lerp(curLidRest, desiredLidRest, 0.12);

      if (!isBlinking && t >= nextBlinkAt) {
        isBlinking = true;
        blinkProgress = 0;
        nextBlinkAt = t + 2.3 + Math.random() * 3.1;
      }
      let lidAngle = curLidRest;
      if (isBlinking) {
        blinkProgress += dt * 7.5;
        const blinkCurve = blinkProgress < 1 ? Math.sin(blinkProgress * Math.PI) : 0;
        lidAngle = lerp(curLidRest, Math.PI * 0.04, blinkCurve);
        if (blinkProgress >= 1) isBlinking = false;
      }
      leftEye.upperLid.rotation.x = lidAngle;
      rightEye.upperLid.rotation.x =
        em === "skeptical" && !isBlinking ? lidAngle + 0.08 : lidAngle;

      // 3. Direct Eye Contact & Subtle Natural Micro-Saccades
      if (t >= nextGazeShiftAt) {
        nextGazeShiftAt = t + 1.5 + Math.random() * 2.2;
        if (st === "thinking" || st === "processing") {
          gazeX = (Math.random() > 0.5 ? 1 : -1) * 0.11;
          gazeY = 0.06;
        } else {
          gazeX = (Math.random() - 0.5) * 0.035;
          gazeY = (Math.random() - 0.5) * 0.025;
        }
      }
      leftEye.eyeball.rotation.y = lerp(leftEye.eyeball.rotation.y, gazeX, 0.12);
      leftEye.eyeball.rotation.x = lerp(leftEye.eyeball.rotation.x, -gazeY, 0.12);
      rightEye.eyeball.rotation.y = leftEye.eyeball.rotation.y;
      rightEye.eyeball.rotation.x = leftEye.eyeball.rotation.x;

      // 4. Head Movement, Listening Nods, Inquisitive Tilts & Corrective Head-Shake
      let targetYaw = Math.sin(t * 0.65) * 0.025;
      let targetPitch = 0.015;
      let targetRoll = 0;

      if (st === "speaking" || st === "responding") {
        targetYaw = Math.sin(t * 1.35) * 0.05;
        targetPitch = 0.015 + Math.sin(t * 2.4) * 0.028;
        targetRoll = Math.sin(t * 0.85) * 0.028;
      } else if (st === "listening") {
        const nodWave = isNegativeEmotion ? 0 : Math.sin(t * 3.5) * (0.024 + sAmp * 0.05);
        targetPitch = (isNegativeEmotion ? -0.01 : 0.038) + Math.max(-0.02, nodWave);
        targetRoll = isNegativeEmotion ? -0.04 : 0.03;
      } else if (st === "thinking" || st === "processing") {
        targetYaw = -0.08;
        targetPitch = -0.035;
        targetRoll = 0.055;
      } else if (st === "interrupted") {
        targetYaw = 0;
        targetPitch = -0.02;
        targetRoll = -0.035;
      }

      if (em === "inquisitive" || em === "skeptical") targetRoll += 0.075;
      if (disapprovalShakeTimer > 0) {
        const decay = disapprovalShakeTimer / 1.35;
        targetYaw += Math.sin(t * 11.5) * 0.13 * decay;
        targetPitch -= 0.03 * decay;
      } else if (isNegativeEmotion) {
        targetPitch -= 0.028;
        targetRoll -= 0.042;
      }
      if (approvalNodTimer > 0 || em === "approving" || em === "farewell") {
        targetPitch += Math.sin(t * 4.2) * 0.042;
      }

      headYaw = lerp(headYaw, targetYaw, 0.11);
      headPitch = lerp(headPitch, targetPitch, 0.09);
      headRoll = lerp(headRoll, targetRoll, 0.09);

      headGroup.rotation.set(headPitch, headYaw, headRoll);

      // 5. Eyebrow & Mouth Expressions
      let leftBrowY = 0.184;
      let rightBrowY = 0.184;
      let leftBrowZ = 0;
      let rightBrowZ = 0;
      let smileLift = 0.0;
      let smileCurve = 0.0;

      if (em === "greeting" || em === "friendly" || em === "encouraging" || em === "farewell") {
        leftBrowY = 0.191;
        rightBrowY = 0.191;
        leftBrowZ = 0.07;
        rightBrowZ = -0.07;
        smileLift = 0.25;
        smileCurve = 1.0;
      } else if (em === "approving") {
        leftBrowY = 0.192;
        rightBrowY = 0.192;
        leftBrowZ = 0.08;
        rightBrowZ = -0.08;
        smileLift = 0.3;
        smileCurve = 1.1;
      } else if (em === "thoughtful") {
        leftBrowY = 0.18;
        rightBrowY = 0.18;
        leftBrowZ = -0.15;
        rightBrowZ = 0.15;
        smileLift = -0.06;
        smileCurve = -0.35;
      } else if (em === "inquisitive") {
        leftBrowY = 0.182;
        rightBrowY = 0.193;
        leftBrowZ = -0.05;
        rightBrowZ = -0.08;
        smileLift = 0.08;
        smileCurve = 0.2;
      } else if (em === "skeptical") {
        leftBrowY = 0.178;
        rightBrowY = 0.194;
        leftBrowZ = -0.18;
        rightBrowZ = -0.1;
        smileLift = -0.12;
        smileCurve = -0.45;
      } else if (em === "concerned" || em === "corrective") {
        leftBrowY = 0.179;
        rightBrowY = 0.179;
        leftBrowZ = 0.22;
        rightBrowZ = -0.22;
        smileLift = -0.14;
        smileCurve = -0.9;
      } else if (em === "serious" || em === "disapproving") {
        leftBrowY = 0.175;
        rightBrowY = 0.175;
        leftBrowZ = -0.28;
        rightBrowZ = 0.28;
        smileLift = -0.18;
        smileCurve = -1.15;
      }

      leftBrow.position.y = lerp(leftBrow.position.y, leftBrowY, 0.14);
      rightBrow.position.y = lerp(rightBrow.position.y, rightBrowY, 0.14);
      leftBrow.rotation.z = lerp(leftBrow.rotation.z, leftBrowZ, 0.14);
      rightBrow.rotation.z = lerp(rightBrow.rotation.z, rightBrowZ, 0.14);

      // 6. Real-Time Lip Synchronization + Emotional Smile/Frown Curve
      const isTalking = st === "speaking" || st === "responding";
      const targetOpen = isTalking ? Math.min(1, lip.open) : 0;
      const targetWide = isTalking ? lip.wide * 0.8 + (isNegativeEmotion ? -0.1 : 0.05) : smileLift;

      curMouthOpen = lerp(curMouthOpen, targetOpen, 0.35);
      curMouthWide = lerp(curMouthWide, targetWide, 0.2);
      curSmileCurve = lerp(curSmileCurve, smileCurve, 0.14);

      jawPivot.rotation.x = curMouthOpen * 0.26;
      jawPivot.position.y = 0.002 - curMouthOpen * 0.012;
      cavity.scale.y = Math.max(0.08, curMouthOpen * 1.15);
      mouthGroup.scale.x = 1 + curMouthWide * 0.16 - (isTalking ? lip.round * 0.16 : 0);

      const cornerShiftY = curSmileCurve * 0.0042 * (1 - curMouthOpen * 0.5);
      leftCorner.position.y = cornerShiftY;
      rightCorner.position.y = cornerShiftY + (em === "skeptical" ? 0.0025 : 0);
      upperLip.position.y = 0.005 - curSmileCurve * 0.0012;
      lowerLip.position.y = -0.004 - curSmileCurve * 0.0016;
      upperTeeth.visible = curMouthOpen > 0.12 || curSmileCurve > 0.55;

      // 7. Natural Conversational Arm & Hand Gestures
      let targetLeftRaise = 0.05;
      let targetRightRaise = 0.05;
      let leftForearmBend = -1.15;
      let rightForearmBend = -1.15;

      if (em === "farewell") {
        targetRightRaise = 0.68 + Math.sin(t * 7.5) * 0.14;
        rightForearmBend = -1.65;
      } else if (isTalking && isNegativeEmotion) {
        targetLeftRaise = 0.26 + Math.sin(t * 1.9) * 0.06;
        targetRightRaise = 0.36 + Math.cos(t * 2.2) * 0.08;
        leftForearmBend = -1.42;
        rightForearmBend = -1.55 + Math.cos(t * 2.4) * 0.12;
      } else if (isTalking) {
        targetLeftRaise = 0.22 + Math.sin(t * 2.1) * 0.11;
        targetRightRaise = 0.28 + Math.cos(t * 2.5) * 0.13;
        leftForearmBend = -1.35 + Math.sin(t * 2.4) * 0.16;
        rightForearmBend = -1.42 + Math.cos(t * 2.7) * 0.18;
      } else if (st === "listening") {
        targetLeftRaise = 0.08;
        targetRightRaise = isNegativeEmotion ? 0.18 : 0.1;
        leftForearmBend = -1.18;
        rightForearmBend = isNegativeEmotion ? -1.36 : -1.2;
      } else if (st === "thinking") {
        targetRightRaise = 0.32;
        rightForearmBend = -1.58;
      }

      curLeftArmRaise = lerp(curLeftArmRaise, targetLeftRaise, 0.08);
      curRightArmRaise = lerp(curRightArmRaise, targetRightRaise, 0.08);

      leftArm.shoulderPivot.rotation.x = -curLeftArmRaise;
      leftArm.shoulderPivot.rotation.z = 0.14 + curLeftArmRaise * 0.12;
      leftArm.elbowPivot.rotation.x = lerp(leftArm.elbowPivot.rotation.x, leftForearmBend, 0.08);
      leftArm.elbowPivot.rotation.z = -0.22;

      rightArm.shoulderPivot.rotation.x = -curRightArmRaise;
      rightArm.shoulderPivot.rotation.z = -0.14 - curRightArmRaise * 0.12;
      rightArm.elbowPivot.rotation.x = lerp(rightArm.elbowPivot.rotation.x, rightForearmBend, 0.08);
      rightArm.elbowPivot.rotation.z = em === "farewell" ? -0.25 : 0.22;

      renderer.render(scene, camera);
    };

    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      if (rafId) cancelAnimationFrame(rafId);
      renderer.dispose();
    };
  }, [profileId]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full min-h-[380px] overflow-hidden ${className}`}
    />
  );
}
