import * as THREE from 'three';
import type { MasteryLevel, MemoryLocus, MemoryPalace } from '../types/palace';
import { buildSculpture } from './sculptures';
import {
  THEME_PALETTES,
  createContactShadowTexture,
  createFloorTexture,
  createLocusPlaqueTexture,
  createMedallionTexture,
  createSkyDomeTexture,
  createStoneTexture,
} from './textures';

export interface LocusAnchor3D {
  locus: MemoryLocus;
  position: THREE.Vector3;
  cameraPosition: THREE.Vector3;
  lookAt: THREE.Vector3;
  hitMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  haloMaterial: THREE.MeshStandardMaterial;
  plaqueMaterial: THREE.MeshBasicMaterial;
  plaqueMesh: THREE.Mesh;
  updateSculpture: (elapsed: number, selected: boolean) => void;
}

export interface RoomAnchor3D {
  roomId: string;
  name: string;
  center: THREE.Vector3;
  cameraPosition: THREE.Vector3;
}

export interface BuiltPalaceScene {
  root: THREE.Group;
  locusAnchors: LocusAnchor3D[];
  roomAnchors: RoomAnchor3D[];
  hitMeshes: THREE.Mesh[];
  overviewPosition: THREE.Vector3;
  overviewTarget: THREE.Vector3;
  aerialPosition: THREE.Vector3;
  aerialTarget: THREE.Vector3;
  boundsRadius: number;
  update: (elapsed: number, selectedLocusId: string | null) => void;
  updateLocusVisuals: (
    loci: MemoryLocus[],
    recallMode: boolean,
    maxAnisotropy: number
  ) => void;
  dispose: () => void;
}

const MASTERY_RING_HEX: Record<MasteryLevel, number> = {
  unseen: 0xd4a359,
  review: 0xd97757,
  familiar: 0x5fa8d3,
  mastered: 0x4fb38a,
};

function createFlutedColumnGeometry(height: number, radius: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(radius * 1.45, 0),
    new THREE.Vector2(radius * 1.45, 0.24),
    new THREE.Vector2(radius * 1.25, 0.36),
    new THREE.Vector2(radius * 1.05, 0.5),
    new THREE.Vector2(radius * 0.92, height - 0.55),
    new THREE.Vector2(radius * 1.25, height - 0.32),
    new THREE.Vector2(radius * 1.48, height - 0.16),
    new THREE.Vector2(radius * 1.48, height),
  ];
  return new THREE.LatheGeometry(pts, 18);
}

function createArchPortal(
  width: number,
  height: number,
  depth: number,
  stoneMat: THREE.Material,
  trimMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const pillarW = 0.65;
  const colGeo = new THREE.BoxGeometry(pillarW, height * 0.68, depth);

  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(colGeo, stoneMat);
    pillar.position.set(side * (width / 2), (height * 0.68) / 2, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(pillarW + 0.18, 0.2, depth + 0.18),
      trimMat
    );
    cap.position.set(side * (width / 2), height * 0.68, 0);
    group.add(cap);
  }

  // Semicircular arch ring
  const archRadius = width / 2;
  const archGeo = new THREE.TorusGeometry(archRadius, depth * 0.42, 10, 28, Math.PI);
  const arch = new THREE.Mesh(archGeo, stoneMat);
  arch.position.set(0, height * 0.68, 0);
  arch.castShadow = true;
  group.add(arch);

  const keystone = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.56, depth + 0.2),
    trimMat
  );
  keystone.position.set(0, height * 0.68 + archRadius, 0);
  group.add(keystone);

  return group;
}

export function buildPalaceScene(
  palace: MemoryPalace,
  recallMode: boolean,
  maxAnisotropy: number
): BuiltPalaceScene {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const pal = THEME_PALETTES[palace.theme];

  const floorTex = createFloorTexture(palace.theme, maxAnisotropy);
  const stoneTex = createStoneTexture(pal.stonePrimary, maxAnisotropy);
  const shadowTex = createContactShadowTexture();
  const skyTex = createSkyDomeTexture(pal.skyTop, pal.skyHorizon);
  disposables.push(floorTex, stoneTex, shadowTex, skyTex);

  // Sky dome
  const skyGeo = new THREE.SphereGeometry(140, 28, 20);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  root.add(skyDome);
  disposables.push(skyGeo, skyMat);

  // Shared architectural PBR materials
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: palace.theme === 'courtyard' ? 0.86 : 0.48,
    metalness: 0.08,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: new THREE.Color(pal.stonePrimary),
    roughness: 0.72,
    metalness: 0.05,
  });
  const stoneDarkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(pal.stoneSecondary),
    roughness: 0.78,
    metalness: 0.08,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(pal.trimMetal),
    roughness: 0.24,
    metalness: 0.86,
    anisotropy: 0.55,
  });
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  });
  disposables.push(floorMat, stoneMat, stoneDarkMat, brassMat, shadowMat);

  // Distant grounded horizon terrace & cypress silhouettes (no floating void!)
  const horizonGeo = new THREE.CylinderGeometry(95, 110, 1.2, 48);
  const horizonMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(pal.fogColor).multiplyScalar(0.75),
    roughness: 0.95,
    metalness: 0.0,
  });
  const horizonGround = new THREE.Mesh(horizonGeo, horizonMat);
  horizonGround.position.y = -0.78;
  horizonGround.receiveShadow = true;
  root.add(horizonGround);
  disposables.push(horizonGeo, horizonMat);

  // Instanced distant architectural cypress silhouette grove along outer horizon
  const treeCount = 36;
  const treeGeo = new THREE.ConeGeometry(1.1, 6.4, 7);
  const treeMat = new THREE.MeshStandardMaterial({
    color: palace.theme === 'conservatory' ? 0x264439 : 0x1a222d,
    roughness: 0.92,
    metalness: 0.02,
  });
  const trees = new THREE.InstancedMesh(treeGeo, treeMat, treeCount);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2 + (i % 3) * 0.08;
    const dist = 54 + (i % 4) * 7.5;
    const scaleY = 0.82 + (i % 5) * 0.14;
    dummy.position.set(Math.cos(angle) * dist, 2.6 * scaleY - 0.3, Math.sin(angle) * dist);
    dummy.scale.set(0.85 + (i % 3) * 0.15, scaleY, 0.85 + (i % 3) * 0.15);
    dummy.rotation.y = angle;
    dummy.updateMatrix();
    trees.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.54, 0.18, 0.13 + (i % 4) * 0.025);
    trees.setColorAt(i, tint);
  }
  trees.computeBoundingSphere();
  root.add(trees);
  disposables.push(treeGeo, treeMat);

  // Compute spatial placement for rooms and loci based on layout
  const lociCount = Math.max(1, palace.loci.length);
  const locusPositions: THREE.Vector3[] = [];
  const locusCameraPositions: THREE.Vector3[] = [];
  const roomAnchors: RoomAnchor3D[] = [];
  let overviewPosition = new THREE.Vector3(0, 14, 21);
  let overviewTarget = new THREE.Vector3(0, 1.4, 0);
  let aerialPosition = new THREE.Vector3(0, 29, 10);
  let aerialTarget = new THREE.Vector3(0, 0, 0);
  let boundsRadius = 22;

  const colHeight = 6.2;
  const columnGeo = createFlutedColumnGeometry(colHeight, 0.36);
  const shadowPlaneGeo = new THREE.PlaneGeometry(2.6, 2.6);
  shadowPlaneGeo.rotateX(-Math.PI / 2);
  disposables.push(columnGeo, shadowPlaneGeo);

  if (palace.layout === 'rotunda') {
    const plazaRadius = 15.2;
    boundsRadius = plazaRadius + 3;

    // Stepped circular marble rotunda deck
    const baseDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(plazaRadius + 1.4, plazaRadius + 2.0, 0.42, 64),
      stoneDarkMat
    );
    baseDeck.position.y = -0.21;
    baseDeck.receiveShadow = true;
    root.add(baseDeck);

    const floorMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(plazaRadius, plazaRadius, 0.08, 64),
      floorMat
    );
    floorMesh.position.y = -0.04;
    floorMesh.receiveShadow = true;
    root.add(floorMesh);

    // Central floor compass medallion (offset +0.02 on Y + polygonOffset)
    const medTex = createMedallionTexture(palace.theme, pal.trimMetal, maxAnisotropy);
    disposables.push(medTex);
    const medMat = new THREE.MeshStandardMaterial({
      map: medTex,
      transparent: true,
      roughness: 0.42,
      metalness: 0.4,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const medMesh = new THREE.Mesh(new THREE.CircleGeometry(6.2, 48), medMat);
    medMesh.rotation.x = -Math.PI / 2;
    medMesh.position.y = 0.022;
    root.add(medMesh);
    disposables.push(medMat);

    // Central architectural focal astrolabe / pavilion pedestal
    const centerPlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.9, 0.55, 24),
      stoneMat
    );
    centerPlinth.position.y = 0.275;
    centerPlinth.receiveShadow = true;
    centerPlinth.castShadow = true;
    root.add(centerPlinth);

    const centerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.05, 12, 48),
      brassMat
    );
    centerRing.position.y = 1.85;
    centerRing.rotation.x = 0.42;
    root.add(centerRing);

    const centerRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.04, 12, 48),
      brassMat
    );
    centerRing2.position.y = 1.85;
    centerRing2.rotation.y = Math.PI / 3;
    centerRing2.rotation.x = -0.5;
    root.add(centerRing2);

    // Perimeter fluted colonnade (16 columns + open classical ring architrave)
    const colCount = 16;
    const colRadius = plazaRadius - 1.1;
    for (let i = 0; i < colCount; i++) {
      const angle = (i / colCount) * Math.PI * 2;
      const col = new THREE.Mesh(columnGeo, stoneMat);
      col.position.set(Math.cos(angle) * colRadius, 0, Math.sin(angle) * colRadius);
      col.castShadow = true;
      col.receiveShadow = true;
      root.add(col);
    }

    const cornice = new THREE.Mesh(
      new THREE.TorusGeometry(colRadius, 0.42, 12, 64),
      stoneMat
    );
    cornice.rotation.x = Math.PI / 2;
    cornice.position.y = colHeight + 0.15;
    cornice.castShadow = true;
    root.add(cornice);

    const brassBand = new THREE.Mesh(
      new THREE.TorusGeometry(colRadius - 0.15, 0.07, 10, 64),
      brassMat
    );
    brassBand.rotation.x = Math.PI / 2;
    brassBand.position.y = colHeight - 0.18;
    root.add(brassBand);

    // Open ribbed dome skylight ribs (high and airy so orbit view stays unobstructed)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * colRadius, colHeight + 0.2, Math.sin(a) * colRadius),
        new THREE.Vector3(Math.cos(a) * (colRadius * 0.62), colHeight + 4.0, Math.sin(a) * (colRadius * 0.62)),
        new THREE.Vector3(Math.cos(a) * 3.6, colHeight + 5.6, Math.sin(a) * 3.6),
      ]);
      const rib = new THREE.Mesh(
        new THREE.TubeGeometry(ribCurve, 20, 0.16, 8, false),
        brassMat
      );
      root.add(rib);
    }

    const oculus = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.22, 10, 48), brassMat);
    oculus.rotation.x = Math.PI / 2;
    oculus.position.y = colHeight + 5.6;
    root.add(oculus);

    // Arrange loci clockwise around an inner ceremonial ring
    const locusRadius = 9.4;
    for (let i = 0; i < lociCount; i++) {
      const angle = (i / lociCount) * Math.PI * 2 - Math.PI / 2;
      const pos = new THREE.Vector3(Math.cos(angle) * locusRadius, 0, Math.sin(angle) * locusRadius);
      locusPositions.push(pos);
      const camPos = new THREE.Vector3(
        Math.cos(angle) * (locusRadius - 4.4),
        2.6,
        Math.sin(angle) * (locusRadius - 4.4)
      );
      locusCameraPositions.push(camPos);
    }

    // Group room anchors by average angle of loci belonging to each room
    palace.rooms.forEach((room, rIdx) => {
      const roomLociIndices = palace.loci
        .map((l, idx) => (l.roomId === room.id ? idx : -1))
        .filter((idx) => idx >= 0);
      const avgAngle =
        roomLociIndices.length > 0
          ? roomLociIndices.reduce((acc, idx) => acc + ((idx / lociCount) * Math.PI * 2 - Math.PI / 2), 0) /
            roomLociIndices.length
          : (rIdx / Math.max(1, palace.rooms.length)) * Math.PI * 2;
      const center = new THREE.Vector3(Math.cos(avgAngle) * 7.2, 1.4, Math.sin(avgAngle) * 7.2);
      const camPos = new THREE.Vector3(Math.cos(avgAngle) * 1.6, 4.6, Math.sin(avgAngle) * 1.6);
      roomAnchors.push({ roomId: room.id, name: room.name, center, cameraPosition: camPos });
    });

    overviewPosition = new THREE.Vector3(0, 11.5, 19.5);
    overviewTarget = new THREE.Vector3(0, 1.8, 0);
    aerialPosition = new THREE.Vector3(0, 29, 8.5);
    aerialTarget = new THREE.Vector3(0, 0, 0);
  } else if (palace.layout === 'gallery') {
    const spacingZ = 4.6;
    const totalLength = Math.max(20, Math.ceil(lociCount / 2) * spacingZ + 10);
    const halfL = totalLength / 2;
    const width = 13.4;
    boundsRadius = halfL + 6;

    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(width + 1.8, 0.42, totalLength + 2.4),
      stoneDarkMat
    );
    deck.position.y = -0.21;
    deck.receiveShadow = true;
    root.add(deck);

    const floorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.08, totalLength),
      floorMat
    );
    floorMesh.position.y = -0.04;
    floorMesh.receiveShadow = true;
    root.add(floorMesh);

    // Central brass inlaid runner strip
    const runner = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, totalLength - 2.2),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(pal.trimMetal),
        roughness: 0.4,
        metalness: 0.65,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    runner.rotation.x = -Math.PI / 2;
    runner.position.y = 0.022;
    root.add(runner);

    // Side colonnades & cross arches
    const bayCount = Math.max(4, Math.ceil(totalLength / 5.2));
    for (let i = 0; i <= bayCount; i++) {
      const z = -halfL + 2 + (i / bayCount) * (totalLength - 4);
      for (const side of [-1, 1]) {
        const col = new THREE.Mesh(columnGeo, stoneMat);
        col.position.set(side * (width / 2 - 1.1), 0, z);
        col.castShadow = true;
        col.receiveShadow = true;
        root.add(col);
      }

      // Vaulted cross rib overhead
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-(width / 2 - 1.1), colHeight, z),
        new THREE.Vector3(0, colHeight + 3.1, z),
        new THREE.Vector3(width / 2 - 1.1, colHeight, z),
      ]);
      const rib = new THREE.Mesh(
        new THREE.TubeGeometry(archCurve, 20, 0.16, 8, false),
        i % 2 === 0 ? stoneMat : brassMat
      );
      root.add(rib);
    }

    // Grand entry & terminus portals
    const portalFront = createArchPortal(5.4, 6.2, 0.72, stoneMat, brassMat);
    portalFront.position.set(0, 0, halfL - 1.2);
    root.add(portalFront);

    const portalBack = createArchPortal(5.4, 6.2, 0.72, stoneMat, brassMat);
    portalBack.position.set(0, 0, -halfL + 1.2);
    root.add(portalBack);

    // Place loci along alternating left & right alcoves from entry (+Z) to sanctum (-Z)
    for (let i = 0; i < lociCount; i++) {
      const t = lociCount === 1 ? 0.5 : i / (lociCount - 1);
      const z = THREE.MathUtils.lerp(halfL - 4.4, -halfL + 4.4, t);
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * 3.85;
      locusPositions.push(new THREE.Vector3(x, 0, z));
      locusCameraPositions.push(new THREE.Vector3(-side * 1.2, 2.5, z + 2.2));
    }

    palace.rooms.forEach((room, idx) => {
      const z = THREE.MathUtils.lerp(
        halfL - 5,
        -halfL + 5,
        palace.rooms.length === 1 ? 0.5 : idx / (palace.rooms.length - 1)
      );
      roomAnchors.push({
        roomId: room.id,
        name: room.name,
        center: new THREE.Vector3(0, 1.5, z),
        cameraPosition: new THREE.Vector3(0, 4.2, z + 7.5),
      });
    });

    overviewPosition = new THREE.Vector3(10.5, 10.5, halfL + 7.5);
    overviewTarget = new THREE.Vector3(0, 1.6, 0);
    aerialPosition = new THREE.Vector3(0, 28, 12);
    aerialTarget = new THREE.Vector3(0, 0, 0);
  } else {
    // Winged Sanctum: connected multi-chamber circular/octagonal halls along a grand axis
    const roomCount = Math.max(1, palace.rooms.length);
    const roomRadius = 7.4;
    const roomSpacing = 17.5;
    const totalSpan = (roomCount - 1) * roomSpacing;
    boundsRadius = totalSpan / 2 + roomRadius + 5;

    const roomCenters = new Map<string, THREE.Vector3>();

    palace.rooms.forEach((room, rIdx) => {
      const z = totalSpan / 2 - rIdx * roomSpacing;
      const center = new THREE.Vector3(0, 0, z);
      roomCenters.set(room.id, center);

      const hallBase = new THREE.Mesh(
        new THREE.CylinderGeometry(roomRadius + 0.9, roomRadius + 1.3, 0.42, 8),
        stoneDarkMat
      );
      hallBase.position.set(0, -0.21, z);
      hallBase.receiveShadow = true;
      root.add(hallBase);

      const hallFloor = new THREE.Mesh(
        new THREE.CylinderGeometry(roomRadius, roomRadius, 0.08, 8),
        floorMat
      );
      hallFloor.position.set(0, -0.04, z);
      hallFloor.receiveShadow = true;
      root.add(hallFloor);

      // Room-tinted floor medallion
      const medTex = createMedallionTexture(palace.theme, room.accentHex, maxAnisotropy);
      disposables.push(medTex);
      const medMat = new THREE.MeshStandardMaterial({
        map: medTex,
        transparent: true,
        roughness: 0.45,
        metalness: 0.35,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const med = new THREE.Mesh(new THREE.CircleGeometry(3.8, 36), medMat);
      med.rotation.x = -Math.PI / 2;
      med.position.set(0, 0.022, z);
      root.add(med);
      disposables.push(medMat);

      // 8 corner columns around each octagonal chamber
      for (let c = 0; c < 8; c++) {
        const a = (c / 8) * Math.PI * 2 + Math.PI / 8;
        const col = new THREE.Mesh(columnGeo, stoneMat);
        col.position.set(Math.cos(a) * (roomRadius - 0.8), 0, z + Math.sin(a) * (roomRadius - 0.8));
        col.castShadow = true;
        col.receiveShadow = true;
        root.add(col);
      }

      const ringBeam = new THREE.Mesh(
        new THREE.TorusGeometry(roomRadius - 0.8, 0.28, 8, 8),
        brassMat
      );
      ringBeam.rotation.x = Math.PI / 2;
      ringBeam.rotation.z = Math.PI / 8;
      ringBeam.position.set(0, colHeight, z);
      root.add(ringBeam);

      // Connecting bridge + arched portal to next chamber
      if (rIdx < roomCount - 1) {
        const bridgeZ = z - roomSpacing / 2;
        const bridgeLen = roomSpacing - roomRadius * 1.75;
        const bridge = new THREE.Mesh(
          new THREE.BoxGeometry(4.4, 0.36, bridgeLen + 2.4),
          floorMat
        );
        bridge.position.set(0, -0.18, bridgeZ);
        bridge.receiveShadow = true;
        root.add(bridge);

        const portal = createArchPortal(3.8, 5.4, 0.65, stoneMat, brassMat);
        portal.position.set(0, 0, bridgeZ);
        root.add(portal);
      }

      roomAnchors.push({
        roomId: room.id,
        name: room.name,
        center: new THREE.Vector3(0, 1.5, z),
        cameraPosition: new THREE.Vector3(0, 5.4, z + 7.2),
      });
    });

    // Place each locus cleanly around its assigned chamber
    const roomBuckets = new Map<string, number[]>();
    palace.loci.forEach((l, idx) => {
      const list = roomBuckets.get(l.roomId) ?? [];
      list.push(idx);
      roomBuckets.set(l.roomId, list);
    });

    palace.loci.forEach((locus, idx) => {
      const center = roomCenters.get(locus.roomId) ?? new THREE.Vector3(0, 0, 0);
      const bucket = roomBuckets.get(locus.roomId) ?? [idx];
      const slot = bucket.indexOf(idx);
      const countInRoom = bucket.length;
      const angle =
        countInRoom === 1
          ? 0
          : -Math.PI * 0.72 + (slot / Math.max(1, countInRoom - 1)) * (Math.PI * 1.44);
      const r = countInRoom === 1 ? 0 : 4.2;
      const pos = new THREE.Vector3(center.x + Math.cos(angle) * r, 0, center.z + Math.sin(angle) * r);
      locusPositions.push(pos);

      const dirToCenter = center.clone().sub(pos);
      if (dirToCenter.lengthSq() < 0.01) dirToCenter.set(0, 0, 1);
      dirToCenter.normalize();
      const camPos = pos
        .clone()
        .addScaledVector(dirToCenter, 3.9)
        .add(new THREE.Vector3(0, 2.5, 0));
      locusCameraPositions.push(camPos);
    });

    overviewPosition = new THREE.Vector3(14, 12.5, totalSpan / 2 + 11);
    overviewTarget = new THREE.Vector3(0, 1.4, 0);
    aerialPosition = new THREE.Vector3(0, Math.max(26, totalSpan + 14), 10);
    aerialTarget = new THREE.Vector3(0, 0, 0);
  }

  // Build Golden Ariadne's Thread spline connecting loci in exact study order
  let pathCurve: THREE.CatmullRomCurve3 | null = null;
  const pathMotes: THREE.Mesh[] = [];
  if (locusPositions.length >= 2) {
    const splinePts = locusPositions.map((p) => new THREE.Vector3(p.x, 0.06, p.z));
    pathCurve = new THREE.CatmullRomCurve3(splinePts, palace.layout === 'rotunda', 'catmullrom', 0.45);
    const tubeGeo = new THREE.TubeGeometry(pathCurve, Math.max(48, lociCount * 14), 0.048, 8, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(pal.trimMetal),
      emissive: new THREE.Color(pal.trimMetal),
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.8,
    });
    const thread = new THREE.Mesh(tubeGeo, tubeMat);
    root.add(thread);
    disposables.push(tubeGeo, tubeMat);

    // Animated travelling memory motes along the golden thread
    const moteGeo = new THREE.SphereGeometry(0.085, 10, 10);
    const moteMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.accentGlow) });
    disposables.push(moteGeo, moteMat);
    for (let m = 0; m < 6; m++) {
      const mote = new THREE.Mesh(moteGeo, moteMat);
      root.add(mote);
      pathMotes.push(mote);
    }
  }

  // Build each Locus Station (plinth + mastery ring + sculpture + plaque + raycast proxy)
  const locusAnchors: LocusAnchor3D[] = [];
  const hitMeshes: THREE.Mesh[] = [];

  const plinthLowerGeo = new THREE.CylinderGeometry(0.95, 1.08, 0.24, 24);
  const plinthUpperGeo = new THREE.CylinderGeometry(0.76, 0.84, 0.78, 24);
  const plinthCapGeo = new THREE.CylinderGeometry(0.84, 0.8, 0.1, 24);
  const haloGeo = new THREE.TorusGeometry(0.98, 0.036, 10, 40);
  haloGeo.rotateX(Math.PI / 2);
  const hitGeo = new THREE.CylinderGeometry(1.15, 1.15, 3.2, 12);
  const plaqueGeo = new THREE.PlaneGeometry(2.1, 0.52);
  disposables.push(plinthLowerGeo, plinthUpperGeo, plinthCapGeo, haloGeo, hitGeo, plaqueGeo);

  palace.loci.forEach((locus, idx) => {
    const pos = locusPositions[idx] ?? new THREE.Vector3(0, 0, 0);
    const camPos = locusCameraPositions[idx] ?? pos.clone().add(new THREE.Vector3(0, 2.5, 4));
    const stationGroup = new THREE.Group();
    stationGroup.position.copy(pos);
    root.add(stationGroup);

    // Soft contact shadow grounded at y=0.02
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowMat);
    shadowPlane.position.y = 0.02;
    stationGroup.add(shadowPlane);

    // Multi-tiered architectural pedestal (bottom-center grounded at y=0)
    const lower = new THREE.Mesh(plinthLowerGeo, stoneDarkMat);
    lower.position.y = 0.12;
    lower.receiveShadow = true;
    lower.castShadow = true;
    stationGroup.add(lower);

    const upper = new THREE.Mesh(plinthUpperGeo, stoneMat);
    upper.position.y = 0.63;
    upper.receiveShadow = true;
    upper.castShadow = true;
    stationGroup.add(upper);

    const cap = new THREE.Mesh(plinthCapGeo, brassMat);
    cap.position.y = 1.07;
    cap.receiveShadow = true;
    stationGroup.add(cap);

    // Mastery ring halo around pedestal base
    const ringHex = MASTERY_RING_HEX[locus.mastery] ?? 0xd4a359;
    const haloMaterial = new THREE.MeshStandardMaterial({
      color: ringHex,
      emissive: ringHex,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.75,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMaterial);
    haloMesh.position.y = 0.26;
    stationGroup.add(haloMesh);
    disposables.push(haloMaterial);

    // Bespoke multi-part composable 3D sculpture seated atop plinth (y = 1.12)
    const builtSculpture = buildSculpture(
      locus.sculptureArchetype,
      locus.primaryColorHex,
      locus.accentColorHex,
      locus.motionStyle,
      locus.scaleFactor,
      {
        heroMotif: locus.heroMotif,
        accentMotif: locus.accentMotif,
        baseMotif: locus.baseMotif,
      }
    );
    builtSculpture.group.position.y = 1.12;
    stationGroup.add(builtSculpture.group);

    // Floating crisp canvas plaque above sculpture
    const plaqueTex = createLocusPlaqueTexture(
      locus.index,
      locus.term,
      locus.mnemonicTitle,
      locus.accentColorHex,
      recallMode,
      maxAnisotropy
    );
    const plaqueMaterial = new THREE.MeshBasicMaterial({
      map: plaqueTex,
      transparent: true,
      depthWrite: false,
    });
    const plaqueMesh = new THREE.Mesh(plaqueGeo, plaqueMaterial);
    plaqueMesh.position.y = 3.25;
    stationGroup.add(plaqueMesh);
    disposables.push(plaqueTex, plaqueMaterial);

    // Invisible simplified proxy cylinder for high-performance raycasting
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.y = 1.65;
    hitMesh.userData.locusId = locus.id;
    stationGroup.add(hitMesh);
    hitMeshes.push(hitMesh);
    disposables.push(hitMat);

    locusAnchors.push({
      locus,
      position: pos.clone(),
      cameraPosition: camPos,
      lookAt: new THREE.Vector3(pos.x, 1.95, pos.z),
      hitMesh,
      haloMesh,
      haloMaterial,
      plaqueMaterial,
      plaqueMesh,
      updateSculpture: builtSculpture.update,
    });
  });

  // Reusable scratch vector (zero GC in render loop)
  const _motePos = new THREE.Vector3();

  const update = (elapsed: number, selectedLocusId: string | null) => {
    for (let i = 0; i < locusAnchors.length; i++) {
      const anchor = locusAnchors[i];
      const isSelected = anchor.locus.id === selectedLocusId;
      anchor.updateSculpture(elapsed, isSelected);
      anchor.haloMaterial.emissiveIntensity = isSelected
        ? 1.35 + Math.sin(elapsed * 4) * 0.28
        : 0.45;
      const haloScale = isSelected ? 1.08 + Math.sin(elapsed * 3) * 0.03 : 1.0;
      anchor.haloMesh.scale.set(haloScale, 1, haloScale);
    }

    if (pathCurve && pathMotes.length > 0) {
      for (let i = 0; i < pathMotes.length; i++) {
        const u = (elapsed * 0.055 + i / pathMotes.length) % 1;
        pathCurve.getPointAt(u, _motePos);
        pathMotes[i].position.set(_motePos.x, 0.12 + Math.sin(elapsed * 3 + i) * 0.03, _motePos.z);
      }
    }
  };

  const updateLocusVisuals = (
    loci: MemoryLocus[],
    isRecall: boolean,
    anisotropy: number
  ) => {
    const byId = new Map(loci.map((l) => [l.id, l]));
    for (const anchor of locusAnchors) {
      const latest = byId.get(anchor.locus.id);
      if (!latest) continue;
      anchor.locus = latest;
      const hex = MASTERY_RING_HEX[latest.mastery] ?? 0xd4a359;
      anchor.haloMaterial.color.setHex(hex);
      anchor.haloMaterial.emissive.setHex(hex);

      const oldTex = anchor.plaqueMaterial.map;
      const nextTex = createLocusPlaqueTexture(
        latest.index,
        latest.term,
        latest.mnemonicTitle,
        latest.accentColorHex,
        isRecall,
        anisotropy
      );
      anchor.plaqueMaterial.map = nextTex;
      anchor.plaqueMaterial.needsUpdate = true;
      oldTex?.dispose();
      disposables.push(nextTex);
    }
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });
  };

  return {
    root,
    locusAnchors,
    roomAnchors,
    hitMeshes,
    overviewPosition,
    overviewTarget,
    aerialPosition,
    aerialTarget,
    boundsRadius,
    update,
    updateLocusVisuals,
    dispose,
  };
}
