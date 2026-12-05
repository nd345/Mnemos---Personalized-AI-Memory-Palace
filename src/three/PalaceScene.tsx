import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  CameraMode,
  LightingPreset,
  MemoryPalace,
} from '../types/palace';
import {
  type BuiltPalaceScene,
  buildPalaceScene,
} from './palaceBuilder';
import { THEME_PALETTES } from './textures';

export interface CameraTargetCommand {
  id: number;
  type: 'overview' | 'aerial' | 'walk_reset' | 'locus' | 'room';
  targetId?: string;
}

interface PalaceSceneProps {
  palace: MemoryPalace;
  selectedLocusId: string | null;
  cameraMode: CameraMode;
  lightingPreset: LightingPreset;
  recallMode: boolean;
  cameraCommand: CameraTargetCommand | null;
  onSelectLocus: (locusId: string) => void;
  onHoverLocus?: (locusId: string | null) => void;
}

const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _move = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function PalaceScene({
  palace,
  selectedLocusId,
  cameraMode,
  lightingPreset,
  recallMode,
  cameraCommand,
  onSelectLocus,
  onHoverLocus,
}: PalaceSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Refs synced from React props so the WebGL renderer mounts once and never tears down
  const selectedIdRef = useRef<string | null>(selectedLocusId);
  selectedIdRef.current = selectedLocusId;

  const cameraModeRef = useRef<CameraMode>(cameraMode);
  cameraModeRef.current = cameraMode;

  const onSelectRef = useRef(onSelectLocus);
  onSelectRef.current = onSelectLocus;

  const onHoverRef = useRef(onHoverLocus);
  onHoverRef.current = onHoverLocus;

  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const builtPalaceRef = useRef<BuiltPalaceScene | null>(null);
  const lightsRef = useRef<{
    key: THREE.DirectionalLight;
    hemi: THREE.HemisphereLight;
    rim: THREE.DirectionalLight;
  } | null>(null);

  const transitionRef = useRef<{
    active: boolean;
    camTarget: THREE.Vector3;
    lookTarget: THREE.Vector3;
  }>({
    active: false,
    camTarget: new THREE.Vector3(),
    lookTarget: new THREE.Vector3(),
  });

  // Structural signature that requires rebuilding 3D geometry (when palace id, theme, layout, or sculpture motifs change)
  const geometryKey = [
    palace.id,
    palace.theme,
    palace.layout,
    palace.loci
      .map(
        (l) =>
          `${l.id}:${l.sculptureArchetype}:${l.heroMotif ?? ''}:${l.accentMotif ?? ''}:${l.baseMotif ?? ''}:${l.primaryColorHex}:${l.accentColorHex}:${l.motionStyle}`
      )
      .join('|'),
  ].join('::');

  // 1. Mount WebGLRenderer, Scene, Camera, Lighting Rig, and Render Loop ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.15, 260);
    camera.position.set(0, 11.5, 19.5);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    container.appendChild(renderer.domElement);

    // Mandatory Studio PMREM Environment for crisp brass/glass PBR reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Balanced 3-point lighting rig (Warm Key + Cool Hemisphere Fill + Rim)
    const keyLight = new THREE.DirectionalLight(0xffe4b8, 2.3);
    keyLight.position.set(16, 24, 14);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 75;
    keyLight.shadow.camera.left = -24;
    keyLight.shadow.camera.right = 24;
    keyLight.shadow.camera.top = 24;
    keyLight.shadow.camera.bottom = -24;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0x8fb2d9, 0x3b332b, 1.05);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x9ec5e8, 0.75);
    rimLight.position.set(-18, 12, -16);
    scene.add(rimLight);

    lightsRef.current = { key: keyLight, hemi: hemiLight, rim: rimLight };

    // OrbitControls with smooth damping on GPU
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minDistance = 2.4;
    controls.maxDistance = 54;
    controls.target.set(0, 1.8, 0);
    controlsRef.current = controls;

    // User dragging cancels scripted fly-to so controls never fight the student
    const handleControlStart = () => {
      transitionRef.current.active = false;
    };
    controls.addEventListener('start', handleControlStart);

    // Keyboard state for First-Person Walk mode (WASD / Arrows)
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      keys[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Pointer picking (throttled hover + click vs drag discrimination)
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastHoverCheck = 0;

    const updatePointerCoords = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownX;
      const dy = e.clientY - pointerDownY;
      if (Math.hypot(dx, dy) > 6) return;

      const built = builtPalaceRef.current;
      if (!built || built.hitMeshes.length === 0) return;

      updatePointerCoords(e);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(built.hitMeshes, false);
      if (hits.length > 0) {
        const locusId = hits[0].object.userData.locusId as string | undefined;
        if (locusId) {
          onSelectRef.current(locusId);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 55) return;
      lastHoverCheck = now;

      const built = builtPalaceRef.current;
      if (!built || built.hitMeshes.length === 0) return;

      updatePointerCoords(e);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(built.hitMeshes, false);
      const hoveredId =
        hits.length > 0 ? (hits[0].object.userData.locusId as string) : null;
      renderer.domElement.style.cursor = hoveredId ? 'pointer' : 'grab';
      onHoverRef.current?.(hoveredId);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // WebGL context loss/restore handlers
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Responsive resize observer
    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Frame loop with proper software WebGL pacing via WebGL2 fenceSync
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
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
      } else {
        frameId = window.setTimeout(cb, 90);
      }
    }

    function tick() {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.1);
      elapsed += delta;

      // Smooth exponential damping for camera transitions
      const tr = transitionRef.current;
      if (tr.active) {
        const lambda = 4.6;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, tr.camTarget.x, lambda, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, tr.camTarget.y, lambda, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, tr.camTarget.z, lambda, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, tr.lookTarget.x, lambda, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, tr.lookTarget.y, lambda, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, tr.lookTarget.z, lambda, delta);

        if (
          camera.position.distanceToSquared(tr.camTarget) < 0.015 &&
          controls.target.distanceToSquared(tr.lookTarget) < 0.015
        ) {
          tr.active = false;
        }
      }

      // WASD / Arrow movement in Walk mode
      if (cameraModeRef.current === 'walk') {
        const forwardInput =
          (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) -
          (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
        const sideInput =
          (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) -
          (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);

        if (forwardInput !== 0 || sideInput !== 0) {
          tr.active = false;
          camera.getWorldDirection(_forward);
          _forward.y = 0;
          if (_forward.lengthSq() > 0.0001) _forward.normalize();
          _right.crossVectors(_forward, _up).normalize();

          _move
            .set(0, 0, 0)
            .addScaledVector(_forward, forwardInput)
            .addScaledVector(_right, sideInput);
          if (_move.lengthSq() > 0.0001) {
            _move.normalize().multiplyScalar(delta * 6.8);
            const limit = builtPalaceRef.current?.boundsRadius ?? 22;
            const nextX = THREE.MathUtils.clamp(camera.position.x + _move.x, -limit, limit);
            const nextZ = THREE.MathUtils.clamp(camera.position.z + _move.z, -limit, limit);
            const dx = nextX - camera.position.x;
            const dz = nextZ - camera.position.z;
            camera.position.x = nextX;
            camera.position.z = nextZ;
            camera.position.y = 1.9;
            controls.target.x += dx;
            controls.target.z += dz;
          }
        }
      }

      controls.update();

      // Animate palace sculptures, golden path motes, and billboard plaques
      const built = builtPalaceRef.current;
      if (built) {
        built.update(elapsed, selectedIdRef.current);
        for (let i = 0; i < built.locusAnchors.length; i++) {
          built.locusAnchors[i].plaqueMesh.lookAt(camera.position);
        }
      }

      renderer.render(scene, camera);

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
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      controls.removeEventListener('start', handleControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      if (builtPalaceRef.current) {
        scene.remove(builtPalaceRef.current.root);
        builtPalaceRef.current.dispose();
        builtPalaceRef.current = null;
      }

      controls.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // 2. Rebuild 3D architecture whenever the palace structure or sculptures change
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!scene || !renderer || !camera || !controls) return;

    if (builtPalaceRef.current) {
      scene.remove(builtPalaceRef.current.root);
      builtPalaceRef.current.dispose();
      builtPalaceRef.current = null;
    }

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const built = buildPalaceScene(palace, recallMode, maxAniso);
    scene.add(built.root);
    builtPalaceRef.current = built;

    // Frame the palace gracefully when a brand-new palace loads
    transitionRef.current.camTarget.copy(built.overviewPosition);
    transitionRef.current.lookTarget.copy(built.overviewTarget);
    transitionRef.current.active = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geometryKey]);

  // 3. Update mastery rings and recall-hidden plaques without rebuilding 3D geometry
  useEffect(() => {
    const built = builtPalaceRef.current;
    const renderer = rendererRef.current;
    if (!built || !renderer) return;
    built.updateLocusVisuals(
      palace.loci,
      recallMode,
      renderer.capabilities.getMaxAnisotropy()
    );
  }, [palace.loci, recallMode]);

  // 4. Apply Theme + Lighting Preset smoothly
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const lights = lightsRef.current;
    if (!scene || !renderer || !lights) return;

    const pal = THEME_PALETTES[palace.theme];
    const baseFog = new THREE.Color(pal.fogColor);

    if (lightingPreset === 'golden') {
      lights.key.color.setHex(pal.keyLight);
      lights.key.intensity = 2.45;
      lights.key.position.set(18, 20, 14);
      lights.hemi.color.setHex(pal.hemiSky);
      lights.hemi.groundColor.setHex(pal.hemiGround);
      lights.hemi.intensity = 1.05;
      lights.rim.color.setHex(0xe8b97e);
      lights.rim.intensity = 0.85;
      renderer.toneMappingExposure = 1.1;
      scene.background = baseFog;
      scene.fog = new THREE.FogExp2(baseFog.getHex(), 0.0155);
    } else if (lightingPreset === 'moonlit') {
      const moonFog = new THREE.Color('#0E1320');
      lights.key.color.setHex(0x9ec0e8);
      lights.key.intensity = 1.75;
      lights.key.position.set(-14, 26, -12);
      lights.hemi.color.setHex(0x526b96);
      lights.hemi.groundColor.setHex(0x161a24);
      lights.hemi.intensity = 0.9;
      lights.rim.color.setHex(0xd4a359);
      lights.rim.intensity = 0.95;
      renderer.toneMappingExposure = 0.98;
      scene.background = moonFog;
      scene.fog = new THREE.FogExp2(moonFog.getHex(), 0.018);
    } else {
      // Noon Atrium — bright alabaster daylight clarity
      const dayFog = baseFog.clone().lerp(new THREE.Color('#475569'), 0.45);
      lights.key.color.setHex(0xfffaf0);
      lights.key.intensity = 2.85;
      lights.key.position.set(8, 34, 12);
      lights.hemi.color.setHex(0xc8dcf0);
      lights.hemi.groundColor.setHex(0x5a534a);
      lights.hemi.intensity = 1.35;
      lights.rim.color.setHex(0xbad6f5);
      lights.rim.intensity = 0.7;
      renderer.toneMappingExposure = 1.16;
      scene.background = dayFog;
      scene.fog = new THREE.FogExp2(dayFog.getHex(), 0.012);
    }
  }, [palace.theme, lightingPreset]);

  // 5. Respond to Camera Commands (fly to locus, room, overview, aerial, or walk mode)
  useEffect(() => {
    if (!cameraCommand) return;
    const built = builtPalaceRef.current;
    const controls = controlsRef.current;
    if (!built || !controls) return;

    const tr = transitionRef.current;

    if (cameraCommand.type === 'overview') {
      controls.minDistance = 2.4;
      controls.maxDistance = 54;
      tr.camTarget.copy(built.overviewPosition);
      tr.lookTarget.copy(built.overviewTarget);
      tr.active = true;
    } else if (cameraCommand.type === 'aerial') {
      controls.minDistance = 6;
      controls.maxDistance = 64;
      tr.camTarget.copy(built.aerialPosition);
      tr.lookTarget.copy(built.aerialTarget);
      tr.active = true;
    } else if (cameraCommand.type === 'walk_reset') {
      controls.minDistance = 0.5;
      controls.maxDistance = 12;
      const first = built.locusAnchors[0];
      if (first) {
        tr.camTarget.set(first.cameraPosition.x, 1.9, first.cameraPosition.z);
        tr.lookTarget.set(first.position.x, 1.85, first.position.z);
      } else {
        tr.camTarget.set(0, 1.9, 6);
        tr.lookTarget.set(0, 1.8, 0);
      }
      tr.active = true;
    } else if (cameraCommand.type === 'locus' && cameraCommand.targetId) {
      const anchor = built.locusAnchors.find((a) => a.locus.id === cameraCommand.targetId);
      if (anchor) {
        if (cameraModeRef.current === 'walk') {
          tr.camTarget.set(anchor.cameraPosition.x, 1.9, anchor.cameraPosition.z);
        } else {
          tr.camTarget.copy(anchor.cameraPosition);
        }
        tr.lookTarget.copy(anchor.lookAt);
        tr.active = true;
      }
    } else if (cameraCommand.type === 'room' && cameraCommand.targetId) {
      const room = built.roomAnchors.find((r) => r.roomId === cameraCommand.targetId);
      if (room) {
        tr.camTarget.copy(room.cameraPosition);
        tr.lookTarget.copy(room.center);
        tr.active = true;
      }
    }
  }, [cameraCommand]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0D1017]">
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0D1017]/95 text-center p-6 z-20">
          <div className="max-w-md space-y-2">
            <h2 className="font-display text-2xl text-[#F5F2EB]">
              3D Viewport Paused
            </h2>
            <p className="text-sm text-[#A9B1C0]">
              WebGL rendering context was interrupted. Refresh or click a locus to restore the palace scene.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
