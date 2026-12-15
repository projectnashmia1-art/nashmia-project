import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { LucideIcon } from "lucide-react";

export interface InTransitContainer3DCardProps {
  label: string;
  line1: string;
  line2: string;
  value: string | number;
  Icon: LucideIcon;
}

function detectSoftwareWebGL(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createSteelGrainTexture(isBump: boolean, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  if (isBump) {
    ctx.fillStyle = "#787878";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle vertical brushed-steel micro-relief
    for (let x = 0; x < canvas.width; x += 4) {
      ctx.fillStyle = x % 8 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.08)";
      ctx.fillRect(x, 0, 2, canvas.height);
    }
  } else {
    // Rich matte obsidian painted marine steel gradient
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0.0, "#141821");
    grad.addColorStop(0.45, "#0d1016");
    grad.addColorStop(1.0, "#080a0e");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle horizontal weld seam & top/bottom sheen bands
    ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
    ctx.fillRect(0, 0, canvas.width, 10);
    ctx.fillRect(0, canvas.height - 10, canvas.width, 10);

    // Faint industrial stencil code at top-right inside steel wall
    ctx.fillStyle = "rgba(203, 213, 225, 0.24)";
    ctx.font = "700 12px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText("45G1", 448, 34);
    ctx.fillStyle = "rgba(148, 163, 184, 0.18)";
    ctx.font = "600 9px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText("ISO CARGO", 434, 48);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isBump ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Straight, level, full-card 3D black ISO shipping container:
 * - Zero tilt, zero rotation ("sidha" & aligned to the KPI grid)
 * - Fills 100% of the KPI slot so the container itself IS the card
 * - Physical 3D corrugated steel vertical ribs, recessed steel wall,
 *   heavy top/bottom beams, vertical corner posts, 4 metallic ISO corner castings,
 *   corner lock-pin holes, and forklift pockets along the bottom sill
 */
function buildStraightBlackContainer(maxAnisotropy: number) {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const group = new THREE.Group();
  const H = 1.6;
  const D = 0.38;

  const wallMap = track(createSteelGrainTexture(false, maxAnisotropy));
  const wallBump = track(createSteelGrainTexture(true, maxAnisotropy));

  // 1. Recessed Matte-Black Corrugated Wall & Steel Ribs
  const wallMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x151922,
      map: wallMap,
      bumpMap: wallBump,
      bumpScale: 0.015,
      roughness: 0.56,
      metalness: 0.42,
      envMapIntensity: 1.15,
    }),
  );

  // 2. Heavy Satin-Black Structural Steel Frame Rails & Posts
  const frameMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x090b10,
      roughness: 0.3,
      metalness: 0.82,
      envMapIntensity: 1.5,
    }),
  );

  // 3. Brushed Steel / Titanium ISO Corner Castings & Hardware Accents
  const castingMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x788496,
      roughness: 0.24,
      metalness: 0.9,
      envMapIntensity: 1.55,
    }),
  );

  // 4. Deep Shadow Recess Material (corner lock slots & forklift pockets)
  const recessMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x030406,
      roughness: 0.9,
      metalness: 0.1,
    }),
  );

  // Part 1: Recessed steel back panel (scaled in X on resize)
  const backWallGeo = track(new THREE.BoxGeometry(1, 1, 1));
  const backWall = new THREE.Mesh(backWallGeo, wallMat);
  backWall.receiveShadow = true;
  group.add(backWall);

  // Part 2: Physical 3D Corrugated Vertical Steel Ribs (InstancedMesh, up to 28 ribs)
  const maxRibs = 28;
  const ribGeo = track(new THREE.BoxGeometry(0.062, H - 0.21, 0.068));
  const ribs = new THREE.InstancedMesh(ribGeo, wallMat, maxRibs);
  ribs.castShadow = true;
  ribs.receiveShadow = true;
  group.add(ribs);

  // Part 3: Top & Bottom Longitudinal Steel Rails (scaled in X on resize)
  const railGeo = track(new THREE.BoxGeometry(1, 0.115, D));
  const topRail = new THREE.Mesh(railGeo, frameMat);
  const bottomRail = new THREE.Mesh(railGeo, frameMat);
  topRail.castShadow = true;
  bottomRail.receiveShadow = true;
  group.add(topRail, bottomRail);

  // Part 4: Left & Right Vertical Corner Posts
  const postGeo = track(new THREE.BoxGeometry(0.115, H - 0.12, D));
  const leftPost = new THREE.Mesh(postGeo, frameMat);
  const rightPost = new THREE.Mesh(postGeo, frameMat);
  leftPost.castShadow = true;
  rightPost.castShadow = true;
  group.add(leftPost, rightPost);

  // Part 5: 4 Heavy Metallic ISO Corner Castings (forming the 4 corners of the card)
  const castingGeo = track(new THREE.BoxGeometry(0.155, 0.155, D + 0.025));
  const castingHoleGeo = track(new THREE.BoxGeometry(0.054, 0.072, 0.022));
  const castings: THREE.Mesh[] = [];
  const castingHoles: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(castingGeo, castingMat);
    c.castShadow = true;
    c.receiveShadow = true;
    const h = new THREE.Mesh(castingHoleGeo, recessMat);
    castings.push(c);
    castingHoles.push(h);
    group.add(c, h);
  }

  // Part 6: 2 Bottom Forklift Pockets + 2 Upper Vent Louvers
  const pocketGeo = track(new THREE.BoxGeometry(0.18, 0.05, 0.03));
  const pocketLeft = new THREE.Mesh(pocketGeo, recessMat);
  const pocketRight = new THREE.Mesh(pocketGeo, recessMat);
  group.add(pocketLeft, pocketRight);

  const ventGeo = track(new THREE.BoxGeometry(0.15, 0.075, 0.022));
  const ventRight = new THREE.Mesh(ventGeo, frameMat);
  group.add(ventRight);

  // Part 7: Subtle Brushed Door-Handle Latch Accent on Right Edge Post
  const barGeo = track(new THREE.CylinderGeometry(0.015, 0.015, H - 0.34, 10));
  const rightLockBar = new THREE.Mesh(barGeo, castingMat);
  group.add(rightLockBar);

  const dummy = new THREE.Object3D();

  const updateAspect = (aspect: number) => {
    const L = Math.max(1.65, H * aspect);

    // Back wall recessed slightly behind outer rails
    backWall.scale.set(L - 0.14, H - 0.14, D - 0.12);
    backWall.position.set(0, 0, -0.04);

    // Rails span full width between corner castings
    topRail.scale.set(L - 0.24, 1, 1);
    topRail.position.set(0, H / 2 - 0.058, 0);

    bottomRail.scale.set(L - 0.24, 1, 1);
    bottomRail.position.set(0, -H / 2 + 0.058, 0);

    // Posts span between corner castings vertically
    leftPost.position.set(-L / 2 + 0.058, 0, 0);
    rightPost.position.set(L / 2 - 0.058, 0, 0);

    // 4 Corner castings at exact outer 4 corners
    const cornerSigns: Array<[number, number]> = [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ];
    cornerSigns.forEach(([sx, sy], i) => {
      const cx = sx * (L / 2 - 0.078);
      const cy = sy * (H / 2 - 0.078);
      castings[i].position.set(cx, cy, 0.008);
      castingHoles[i].position.set(cx, cy, (D + 0.025) / 2 + 0.004);
    });

    // Evenly spaced physical 3D corrugated ribs across the front wall
    const innerSpan = L - 0.34;
    const ribCount = Math.min(maxRibs, Math.max(10, Math.round(innerSpan * 7.5)));
    ribs.count = ribCount;
    for (let i = 0; i < ribCount; i++) {
      const t = ribCount === 1 ? 0 : (i + 0.5) / ribCount - 0.5;
      dummy.position.set(t * innerSpan, 0, D / 2 - 0.068);
      dummy.updateMatrix();
      ribs.setMatrixAt(i, dummy.matrix);
    }
    ribs.instanceMatrix.needsUpdate = true;
    ribs.computeBoundingSphere();

    // Forklift pockets along bottom rail
    pocketLeft.position.set(-L * 0.21, -H / 2 + 0.058, D / 2 - 0.004);
    pocketRight.position.set(L * 0.21, -H / 2 + 0.058, D / 2 - 0.004);

    // Right-side vent louver & vertical steel locking rod
    ventRight.position.set(L / 2 - 0.28, H / 2 - 0.2, D / 2 - 0.05);
    rightLockBar.position.set(L / 2 - 0.145, 0, D / 2 - 0.012);

    return { L, H, frontZ: (D + 0.025) / 2 + 0.008 };
  };

  return { group, updateAspect, disposables };
}

export function InTransitContainer3DCard({
  label,
  line1,
  line2,
  value,
  Icon,
}: InTransitContainer3DCardProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const containerEl = mountRef.current;
    if (!containerEl || typeof window === "undefined") return;

    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    containerEl.appendChild(canvas);

    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const width = Math.max(containerEl.clientWidth, 160);
    const height = Math.max(containerEl.clientHeight, 110);
    const camera = new THREE.PerspectiveCamera(22, width / height, 0.1, 40);

    // Studio lighting rig to sculpt every corrugated 3D steel rib & metallic corner casting
    const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x090b10, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.75);
    keyLight.position.set(-2.4, 3.8, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    if (keyLight.castShadow) {
      keyLight.shadow.mapSize.set(512, 512);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 14;
      const d = 2.8;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    // Subtle cool grazing rim light from top-right to highlight corrugated steel ribs & frame edges
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 2.2);
    rimLight.position.set(3.2, 2.4, 2.6);
    scene.add(rimLight);

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy?.() || 4, 8);
    const { group, updateAspect, disposables } = buildStraightBlackContainer(maxAnisotropy);
    scene.add(group);

    const frameScene = () => {
      if (!containerEl) return;
      const w = Math.max(containerEl.clientWidth, 140);
      const h = Math.max(containerEl.clientHeight, 100);
      const aspect = w / h;

      const { H, frontZ } = updateAspect(aspect);
      camera.aspect = aspect;

      // Exact edge-to-edge straight framing so the container IS the card (0% wasted card gap)
      const halfFovRad = THREE.MathUtils.degToRad(camera.fov * 0.5);
      const distFromFront = (H * 0.5) / Math.tan(halfFovRad);
      camera.position.set(0, 0.02, frontZ + distFromFront);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();

      renderer.setSize(w, h, false);
      renderer.render(scene, camera);
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    frameScene();

    const resizeObserver = new ResizeObserver(() => {
      frameScene();
    });
    resizeObserver.observe(containerEl);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const handleContextRestored = () => {
      setWebglFailed(false);
      frameScene();
    };
    canvas.addEventListener("webglcontextlost", handleContextLost);
    canvas.addEventListener("webglcontextrestored", handleContextRestored);

    return () => {
      resizeObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      disposables.forEach((d) => d.dispose());
      envTex.dispose();
      renderer.dispose();
      if (canvas.parentElement === containerEl) {
        containerEl.removeChild(canvas);
      }
    };
  }, []);

  return (
    <article
      aria-label={`${label}: ${value} cargo`}
      className="group relative overflow-hidden rounded-[6px] bg-transparent border-0 min-h-[116px] sm:min-h-[155px] flex flex-col justify-between transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 drop-shadow-[0_12px_24px_rgba(15,23,42,0.22)] dark:drop-shadow-[0_14px_26px_rgba(0,0,0,0.68)] select-none"
    >
      {/* Full-footprint Three.js straight 3D black shipping container */}
      <div ref={mountRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-0" />

      {/* Fallback straight black container wall if WebGL is unavailable */}
      {webglFailed && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 rounded-[4px] bg-gradient-to-b from-[#161a23] via-[#0e1015] to-[#08090c] border-2 border-[#090b10]"
        />
      )}

      {/* KPI Icon, Title & Value directly on the straight black container wall */}
      <div className="relative z-10 flex h-full flex-col justify-between p-4 sm:p-5.5">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="size-8 sm:size-11 rounded-full border border-white/15 bg-black/45 flex items-center justify-center text-slate-100 shrink-0 shadow-xs">
            <Icon className="size-4 sm:size-5 stroke-[1.8] text-slate-100" />
          </div>
          <div className="flex flex-col min-w-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
            <span className="text-[12px] sm:text-[15px] font-medium leading-[1.2] text-slate-200 truncate">
              {line1}
            </span>
            <span className="text-[12px] sm:text-[15px] font-medium leading-[1.2] text-slate-200 truncate">
              {line2}
            </span>
          </div>
        </div>

        <div className="mt-3 sm:mt-4 flex items-baseline min-w-0 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
          <span className="text-[22px] sm:text-[32px] font-bold text-white tracking-tight leading-none tabular-nums">
            {value}
          </span>
          <span className="text-[11px] sm:text-[13px] font-normal text-slate-300/85 ml-1">cgo</span>
        </div>
      </div>
    </article>
  );
}
