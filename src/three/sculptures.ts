import * as THREE from 'three';
import type { MotionStyle, SculptureArchetype, SculptureMotif } from '../types/palace';

export interface BuiltSculpture {
  group: THREE.Group;
  update: (elapsed: number, selected: boolean) => void;
}

interface MotifMaterials {
  primary: THREE.MeshPhysicalMaterial;
  brass: THREE.MeshPhysicalMaterial;
  dark: THREE.MeshPhysicalMaterial;
  ivory: THREE.MeshPhysicalMaterial;
  glow: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
}

interface AnimRig {
  spinParts: { obj: THREE.Object3D; speedX: number; speedY: number; speedZ: number }[];
  swayParts: { obj: THREE.Object3D; axis: 'x' | 'z'; amp: number; freq: number }[];
  pulseParts: THREE.Object3D[];
}

function addShadowFlags(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

/**
 * Builds a recognizable, multi-part 3D symbolic motif anchored cleanly around local origin.
 * Returns { group, topY } where topY indicates where a crowning accent motif can perch.
 */
function createMotifModel(
  motif: SculptureMotif,
  mats: MotifMaterials,
  rig: AnimRig
): { group: THREE.Group; topY: number } {
  const g = new THREE.Group();
  let topY = 0.85;

  switch (motif) {
    case 'bus': {
      // Double-decker / coach bus with wheels, cabin levels, glowing windows, headlights
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 0.56), mats.dark);
      chassis.position.y = 0.14;
      g.add(chassis);

      const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.34, 0.52), mats.primary);
      lowerBody.position.y = 0.35;
      g.add(lowerBody);

      const upperBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.32, 0.5), mats.primary);
      upperBody.position.y = 0.7;
      g.add(upperBody);

      const deckBelt = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.045, 0.54), mats.brass);
      deckBelt.position.y = 0.53;
      g.add(deckBelt);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.05, 0.48), mats.ivory);
      roof.position.y = 0.88;
      g.add(roof);

      // Glowing upper and lower window bands
      const lowerWin = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 0.535), mats.glow);
      lowerWin.position.y = 0.38;
      g.add(lowerWin);

      const upperWin = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.14, 0.515), mats.glow);
      upperWin.position.y = 0.72;
      g.add(upperWin);

      // Windshield
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.42), mats.glass);
      windshield.position.set(0.56, 0.66, 0);
      g.add(windshield);

      // Headlights
      for (const side of [-1, 1]) {
        const hl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), mats.glow);
        hl.position.set(0.57, 0.24, side * 0.17);
        g.add(hl);
      }

      // 4 wheels with brass hubs
      const wheelGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.07, 16);
      wheelGeo.rotateX(Math.PI / 2);
      const hubGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.08, 12);
      hubGeo.rotateX(Math.PI / 2);
      for (const wx of [-0.36, 0.36]) {
        for (const wz of [-0.27, 0.27]) {
          const wheel = new THREE.Mesh(wheelGeo, mats.dark);
          wheel.position.set(wx, 0.11, wz);
          const hub = new THREE.Mesh(hubGeo, mats.brass);
          hub.position.set(wx, 0.11, wz);
          g.add(wheel, hub);
        }
      }
      topY = 0.91;
      break;
    }

    case 'aircraft': {
      // Swept-wing jetliner
      const plane = new THREE.Group();
      plane.position.y = 0.48;
      plane.rotation.z = 0.12;
      g.add(plane);

      const fuselage = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.13, 0.95, 8, 18),
        mats.ivory
      );
      fuselage.rotation.z = Math.PI / 2;
      plane.add(fuselage);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.27), mats.primary);
      plane.add(stripe);

      const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), mats.glow);
      cockpit.scale.set(1.4, 0.75, 0.85);
      cockpit.position.set(0.46, 0.04, 0);
      plane.add(cockpit);

      // Main swept wings + twin turbines
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.64), mats.brass);
        wing.position.set(-0.04, -0.02, side * 0.38);
        wing.rotation.y = side * -0.36;
        plane.add(wing);

        const engine = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.05, 0.22, 12),
          mats.dark
        );
        engine.rotation.z = Math.PI / 2;
        engine.position.set(0.02, -0.07, side * 0.32);
        plane.add(engine);

        const hStab = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.24), mats.primary);
        hStab.position.set(-0.48, 0.02, side * 0.14);
        hStab.rotation.y = side * -0.3;
        plane.add(hStab);
      }

      // Vertical tail fin
      const tailShape = new THREE.Shape();
      tailShape.moveTo(0, 0);
      tailShape.lineTo(-0.22, 0.34);
      tailShape.lineTo(-0.34, 0.34);
      tailShape.lineTo(-0.24, 0);
      tailShape.closePath();
      const tail = new THREE.Mesh(
        new THREE.ExtrudeGeometry(tailShape, { depth: 0.03, bevelEnabled: false }),
        mats.primary
      );
      tail.position.set(-0.3, 0.08, -0.015);
      plane.add(tail);

      topY = 0.72;
      break;
    }

    case 'antlers': {
      // Sculpted twin branching golden stag antlers
      for (const side of [-1, 1]) {
        const mainCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.08, 0, 0),
          new THREE.Vector3(side * 0.24, 0.26, 0.04),
          new THREE.Vector3(side * 0.44, 0.56, -0.04),
          new THREE.Vector3(side * 0.52, 0.86, 0.06),
        ]);
        const beam = new THREE.Mesh(
          new THREE.TubeGeometry(mainCurve, 20, 0.038, 8, false),
          mats.brass
        );
        g.add(beam);

        // Brow tine & royal tines
        const tines: [THREE.Vector3, THREE.Vector3][] = [
          [new THREE.Vector3(side * 0.2, 0.22, 0.03), new THREE.Vector3(side * 0.22, 0.44, 0.26)],
          [new THREE.Vector3(side * 0.36, 0.44, 0), new THREE.Vector3(side * 0.58, 0.68, 0.16)],
          [new THREE.Vector3(side * 0.45, 0.64, 0), new THREE.Vector3(side * 0.34, 0.9, -0.14)],
        ];
        tines.forEach(([s, e]) => {
          const mid = s.clone().lerp(e, 0.5).add(new THREE.Vector3(0, 0.06, 0));
          const tine = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3([s, mid, e]), 12, 0.024, 7, false),
            mats.brass
          );
          g.add(tine);
        });
      }
      topY = 0.9;
      break;
    }

    case 'anchor': {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.026, 10, 24), mats.brass);
      ring.position.y = 0.88;
      g.add(ring);

      const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.74, 12), mats.dark);
      shank.position.y = 0.44;
      g.add(shank);

      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.06), mats.brass);
      stock.position.y = 0.7;
      g.add(stock);

      const flukeArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.04, 10, 28, Math.PI),
        mats.primary
      );
      flukeArc.rotation.z = Math.PI;
      flukeArc.position.y = 0.34;
      g.add(flukeArc);

      for (const side of [-1, 1]) {
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 4), mats.brass);
        tip.position.set(side * 0.32, 0.38, 0);
        tip.rotation.z = side * -0.45;
        g.add(tip);
      }
      topY = 0.98;
      break;
    }

    case 'compass': {
      const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.7, 0.12, 32), mats.brass);
      bezel.position.y = 0.06;
      g.add(bezel);

      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.13, 32), mats.dark);
      dial.position.y = 0.07;
      g.add(dial);

      // 4 cardinal points
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const point = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.48, 4), i === 0 ? mats.glow : mats.ivory);
        point.rotation.z = Math.PI / 2;
        point.rotation.y = a;
        point.position.set(Math.cos(a) * 0.24, 0.17, -Math.sin(a) * 0.24);
        g.add(point);
      }

      const needleGroup = new THREE.Group();
      needleGroup.position.y = 0.21;
      const needleN = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.44, 4), mats.primary);
      needleN.rotation.z = -Math.PI / 2;
      needleN.position.x = 0.22;
      const needleS = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.44, 4), mats.brass);
      needleS.rotation.z = Math.PI / 2;
      needleS.position.x = -0.22;
      needleGroup.add(needleN, needleS);
      g.add(needleGroup);
      rig.spinParts.push({ obj: needleGroup, speedX: 0, speedY: 0.65, speedZ: 0 });
      topY = 0.26;
      break;
    }

    case 'beacon': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.16, 8), mats.dark);
      base.position.y = 0.08;
      g.add(base);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.64, 0.04), mats.brass);
        m.position.set(Math.cos(a) * 0.24, 0.48, Math.sin(a) * 0.24);
        g.add(m);
      }
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 1), mats.glow);
      core.scale.set(1, 1.35, 1);
      core.position.y = 0.48;
      g.add(core);
      rig.spinParts.push({ obj: core, speedX: 0, speedY: 0.85, speedZ: 0 });
      rig.pulseParts.push(core);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.22, 8), mats.primary);
      cap.position.y = 0.9;
      g.add(cap);
      topY = 1.02;
      break;
    }

    case 'rocket': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.72, 20), mats.ivory);
      body.position.y = 0.46;
      g.add(body);

      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 20), mats.primary);
      nose.position.y = 0.99;
      g.add(nose);

      const port = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.022, 10, 20), mats.brass);
      port.position.set(0, 0.56, 0.19);
      const glass = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), mats.glow);
      glass.position.set(0, 0.56, 0.18);
      g.add(port, glass);

      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.26, 0.22), mats.primary);
        fin.position.set(Math.sin(a) * 0.23, 0.22, Math.cos(a) * 0.23);
        fin.rotation.y = a;
        g.add(fin);
      }

      const thruster = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.18, 12), mats.glow);
      thruster.rotation.x = Math.PI;
      thruster.position.y = 0.08;
      g.add(thruster);
      rig.pulseParts.push(thruster);
      topY = 1.15;
      break;
    }

    case 'ship': {
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.92, 8), mats.dark);
      hull.rotation.z = Math.PI / 2;
      hull.scale.set(0.75, 1, 1.35);
      hull.position.y = 0.18;
      g.add(hull);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 0.34), mats.brass);
      deck.position.y = 0.32;
      g.add(deck);

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.88, 10), mats.brass);
      mast.position.y = 0.74;
      g.add(mast);

      const sail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.52, 0.44), mats.ivory);
      sail.position.set(0.06, 0.76, 0);
      sail.rotation.y = 0.18;
      g.add(sail);

      const pennant = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 4), mats.primary);
      pennant.rotation.z = -Math.PI / 2;
      pennant.position.set(0.1, 1.16, 0);
      g.add(pennant);
      topY = 1.18;
      break;
    }

    case 'crown': {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 0.2, 24), mats.brass);
      band.position.y = 0.12;
      g.add(band);

      const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), mats.primary);
      cushion.scale.set(1, 0.65, 1);
      cushion.position.y = 0.24;
      g.add(cushion);

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.28, 6), mats.brass);
        spire.position.set(Math.cos(a) * 0.33, 0.32, Math.sin(a) * 0.33);
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), mats.glow);
        gem.position.set(Math.cos(a) * 0.33, 0.48, Math.sin(a) * 0.33);
        g.add(spire, gem);
      }
      topY = 0.54;
      break;
    }

    case 'key': {
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.042, 12, 28), mats.brass);
      bow.position.set(-0.34, 0.34, 0);
      g.add(bow);

      const innerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), mats.glow);
      innerGem.position.set(-0.34, 0.34, 0);
      g.add(innerGem);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.78, 12), mats.brass);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.set(0.18, 0.34, 0);
      g.add(shaft);

      for (const offset of [0.36, 0.48]) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.04), mats.primary);
        tooth.position.set(offset, 0.23, 0);
        g.add(tooth);
      }
      topY = 0.58;
      break;
    }

    case 'tower': {
      const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.44, 8), mats.ivory);
      tier1.position.y = 0.22;
      const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.44, 8), mats.primary);
      tier2.position.y = 0.64;
      const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.1, 8), mats.brass);
      gallery.position.y = 0.9;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 8), mats.brass);
      spire.position.y = 1.16;
      g.add(tier1, tier2, gallery, spire);
      topY = 1.38;
      break;
    }

    case 'bridge': {
      for (const side of [-1, 1]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.56, 0.38), mats.ivory);
        pier.position.set(side * 0.44, 0.28, 0);
        g.add(pier);
      }
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.38, 0.06, 10, 24, Math.PI),
        mats.primary
      );
      arch.position.y = 0.16;
      g.add(arch);

      const roadway = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.42), mats.brass);
      roadway.position.y = 0.58;
      g.add(roadway);
      topY = 0.64;
      break;
    }

    case 'heart': {
      const corePts = [
        new THREE.Vector2(0.01, -0.32),
        new THREE.Vector2(0.2, -0.14),
        new THREE.Vector2(0.28, 0.12),
        new THREE.Vector2(0.2, 0.3),
        new THREE.Vector2(0.02, 0.34),
      ];
      const core = new THREE.Mesh(new THREE.LatheGeometry(corePts, 24), mats.primary);
      core.position.y = 0.42;
      core.scale.set(1.05, 1, 0.85);
      g.add(core);
      rig.pulseParts.push(core);

      for (const side of [-1, 1]) {
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3([
              new THREE.Vector3(side * 0.06, 0.64, 0),
              new THREE.Vector3(side * 0.18, 0.88, 0.04),
              new THREE.Vector3(side * 0.3, 0.76, -0.04),
            ]),
            16,
            0.036,
            8,
            false
          ),
          mats.brass
        );
        g.add(tube);
      }

      const valve = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mats.glow);
      valve.position.set(0, 0.45, 0.24);
      g.add(valve);
      topY = 0.9;
      break;
    }

    case 'brain': {
      for (const side of [-1, 1]) {
        const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 16), mats.primary);
        lobe.scale.set(0.85, 0.92, 1.25);
        lobe.position.set(side * 0.16, 0.42, 0);
        g.add(lobe);
      }
      const cortexRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 10, 36), mats.glow);
      cortexRing.rotation.x = Math.PI / 2 - 0.22;
      cortexRing.position.y = 0.44;
      g.add(cortexRing);
      rig.spinParts.push({ obj: cortexRing, speedX: 0, speedY: 0.6, speedZ: 0.15 });
      topY = 0.72;
      break;
    }

    case 'dna_helix': {
      const helix = new THREE.Group();
      const ptsA: THREE.Vector3[] = [];
      const ptsB: THREE.Vector3[] = [];
      const h = 1.05;
      const r = 0.24;
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        const a = t * Math.PI * 3;
        ptsA.push(new THREE.Vector3(Math.cos(a) * r, t * h, Math.sin(a) * r));
        ptsB.push(new THREE.Vector3(Math.cos(a + Math.PI) * r, t * h, Math.sin(a + Math.PI) * r));
      }
      helix.add(
        new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA), 32, 0.028, 8, false), mats.primary),
        new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsB), 32, 0.028, 8, false), mats.brass)
      );
      for (let i = 1; i <= 6; i++) {
        const t = i / 7;
        const rung = new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.015, r * 2, 8),
          i % 2 === 0 ? mats.glow : mats.ivory
        );
        rung.position.y = t * h;
        rung.rotation.z = Math.PI / 2;
        rung.rotation.y = -(t * Math.PI * 3);
        helix.add(rung);
      }
      g.add(helix);
      rig.spinParts.push({ obj: helix, speedX: 0, speedY: 0.45, speedZ: 0 });
      topY = h;
      break;
    }

    case 'atom': {
      const nuc = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 2), mats.glow);
      nuc.position.y = 0.56;
      g.add(nuc);
      rig.pulseParts.push(nuc);

      for (let i = 0; i < 3; i++) {
        const ringG = new THREE.Group();
        ringG.position.y = 0.56;
        ringG.rotation.set(0.45 * (i + 1), i * 1.05, 0.25);
        const torus = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.02, 10, 40), mats.brass);
        const elec = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 14), mats.primary);
        elec.position.x = 0.52;
        ringG.add(torus, elec);
        g.add(ringG);
        rig.spinParts.push({ obj: ringG, speedX: 0.2, speedY: 0.55 - i * 0.1, speedZ: 0.12 });
      }
      topY = 1.08;
      break;
    }

    case 'tree': {
      const trunk = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0.07, 0.34, 0.03),
            new THREE.Vector3(-0.04, 0.68, -0.02),
          ]),
          16,
          0.07,
          8,
          false
        ),
        mats.dark
      );
      g.add(trunk);

      const puffs = [
        { x: 0, y: 0.84, z: 0, r: 0.32 },
        { x: 0.24, y: 0.66, z: 0.1, r: 0.22 },
        { x: -0.24, y: 0.72, z: -0.08, r: 0.22 },
      ];
      puffs.forEach((p, idx) => {
        const crown = new THREE.Mesh(
          new THREE.IcosahedronGeometry(p.r, 1),
          idx === 0 ? mats.primary : mats.brass
        );
        crown.scale.set(1.2, 0.72, 1.15);
        crown.position.set(p.x, p.y, p.z);
        g.add(crown);
      });
      topY = 1.06;
      break;
    }

    case 'crystal': {
      const shards = [
        { x: 0, z: 0, h: 1.05, r: 0.17, tx: 0, tz: 0 },
        { x: 0.2, z: 0.1, h: 0.75, r: 0.11, tx: 0.12, tz: -0.22 },
        { x: -0.18, z: 0.12, h: 0.68, r: 0.1, tx: 0.14, tz: 0.22 },
        { x: 0.05, z: -0.2, h: 0.6, r: 0.09, tx: -0.2, tz: -0.08 },
      ];
      shards.forEach((s, idx) => {
        const mesh = new THREE.Mesh(
          new THREE.ConeGeometry(s.r, s.h, 6),
          idx === 0 ? mats.primary : idx === 1 ? mats.glow : mats.ivory
        );
        mesh.position.set(s.x, s.h * 0.48, s.z);
        mesh.rotation.set(s.tx, idx * 0.7, s.tz);
        g.add(mesh);
      });
      topY = 1.05;
      break;
    }

    case 'book': {
      const holder = new THREE.Group();
      holder.position.y = 0.28;
      holder.rotation.x = 0.3;
      g.add(holder);

      for (const side of [-1, 1]) {
        const cov = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.58), mats.primary);
        cov.position.set(side * 0.24, 0, 0);
        cov.rotation.z = side * -0.18;
        const page = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.055, 0.52), mats.ivory);
        page.position.set(side * 0.22, 0.04, 0);
        page.rotation.z = side * -0.15;
        holder.add(cov, page);
      }
      const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.58, 10), mats.brass);
      spine.rotation.x = Math.PI / 2;
      spine.position.y = -0.03;
      holder.add(spine);
      topY = 0.55;
      break;
    }

    case 'hourglass': {
      const cap = new THREE.CylinderGeometry(0.38, 0.4, 0.08, 8);
      const bCap = new THREE.Mesh(cap, mats.dark);
      bCap.position.y = 0.04;
      const tCap = new THREE.Mesh(cap, mats.dark);
      tCap.position.y = 1.08;
      g.add(bCap, tCap);

      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 10), mats.brass);
        rod.position.set(Math.cos(a) * 0.28, 0.56, Math.sin(a) * 0.28);
        g.add(rod);
      }

      const sandLo = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.26, 18), mats.glow);
      sandLo.position.y = 0.21;
      const sandHi = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 18), mats.glow);
      sandHi.rotation.x = Math.PI;
      sandHi.position.y = 0.84;
      g.add(sandLo, sandHi);
      topY = 1.12;
      break;
    }

    case 'scale': {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.98, 12), mats.brass);
      post.position.y = 0.49;
      g.add(post);

      const beamG = new THREE.Group();
      beamG.position.y = 0.94;
      g.add(beamG);
      beamG.add(new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.045, 0.045), mats.brass));
      for (const side of [-1, 1]) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), mats.dark);
        rod.position.set(side * 0.44, -0.21, 0);
        const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.1, 0.05, 16), mats.brass);
        pan.position.set(side * 0.44, -0.44, 0);
        const wt = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), side === -1 ? mats.primary : mats.ivory);
        wt.position.set(side * 0.44, -0.34, 0);
        beamG.add(rod, pan, wt);
      }
      rig.swayParts.push({ obj: beamG, axis: 'z', amp: 0.14, freq: 1.3 });
      topY = 1.02;
      break;
    }

    case 'harp': {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.26), mats.dark);
      foot.position.y = 0.05;
      g.add(foot);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.045, 1.02, 12), mats.brass);
      col.position.set(-0.22, 0.56, 0);
      g.add(col);

      const arch = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.22, 1.06, 0),
            new THREE.Vector3(0.02, 1.16, 0),
            new THREE.Vector3(0.24, 0.9, 0),
            new THREE.Vector3(0.2, 0.1, 0),
          ]),
          28,
          0.045,
          10,
          false
        ),
        mats.primary
      );
      g.add(arch);
      for (let i = 0; i < 5; i++) {
        const t = (i + 1) / 6;
        const x = THREE.MathUtils.lerp(-0.16, 0.16, t);
        const h = THREE.MathUtils.lerp(0.94, 0.78, t);
        const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, h, 6), mats.glow);
        str.position.set(x, 0.1 + h / 2, 0);
        g.add(str);
      }
      topY = 1.16;
      break;
    }

    case 'flask': {
      const pts = [
        new THREE.Vector2(0.01, 0),
        new THREE.Vector2(0.28, 0.08),
        new THREE.Vector2(0.32, 0.32),
        new THREE.Vector2(0.14, 0.62),
        new THREE.Vector2(0.1, 0.88),
        new THREE.Vector2(0.14, 0.94),
      ];
      g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 24), mats.primary));
      const liquid = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), mats.glow);
      liquid.position.y = 0.28;
      g.add(liquid);
      rig.pulseParts.push(liquid);
      topY = 0.96;
      break;
    }

    case 'gear': {
      const gearGroup = new THREE.Group();
      gearGroup.position.y = 0.52;
      g.add(gearGroup);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.075, 10, 28), mats.brass);
      gearGroup.add(rim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 16), mats.primary);
      hub.rotation.x = Math.PI / 2;
      gearGroup.add(hub);

      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.1), mats.brass);
        tooth.position.set(Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0);
        tooth.rotation.z = a;
        gearGroup.add(tooth);
      }
      for (let i = 0; i < 4; i++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 0.05), mats.dark);
        spoke.rotation.z = (i / 4) * Math.PI;
        gearGroup.add(spoke);
      }
      rig.spinParts.push({ obj: gearGroup, speedX: 0, speedY: 0, speedZ: 0.48 });
      topY = 0.98;
      break;
    }

    case 'sword': {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.88, 4), mats.ivory);
      blade.position.y = 0.68;
      blade.scale.set(1, 1, 0.35);
      g.add(blade);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.09), mats.brass);
      guard.position.y = 0.24;
      g.add(guard);
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.2, 10), mats.primary);
      hilt.position.y = 0.12;
      g.add(hilt);
      const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), mats.glow);
      pommel.position.y = 0.04;
      g.add(pommel);
      topY = 1.12;
      break;
    }

    case 'shield': {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.quadraticCurveTo(0.38, 0.24, 0.38, 0.72);
      s.lineTo(0, 0.86);
      s.lineTo(-0.38, 0.72);
      s.quadraticCurveTo(-0.38, 0.24, 0, 0);
      const plate = new THREE.Mesh(
        new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02 }),
        mats.primary
      );
      plate.position.z = -0.035;
      g.add(plate);
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), mats.brass);
      boss.position.set(0, 0.48, 0.06);
      g.add(boss);
      topY = 0.9;
      break;
    }

    case 'bell': {
      const pts = [
        new THREE.Vector2(0.36, 0.08),
        new THREE.Vector2(0.28, 0.26),
        new THREE.Vector2(0.22, 0.58),
        new THREE.Vector2(0.14, 0.74),
        new THREE.Vector2(0.01, 0.78),
      ];
      const bellG = new THREE.Group();
      bellG.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 24), mats.brass));
      const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), mats.glow);
      clapper.position.y = 0.12;
      bellG.add(clapper);
      g.add(bellG);
      rig.swayParts.push({ obj: bellG, axis: 'z', amp: 0.14, freq: 1.8 });
      topY = 0.82;
      break;
    }

    case 'clock': {
      const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.1, 28), mats.brass);
      bezel.rotation.x = Math.PI / 2;
      bezel.position.y = 0.48;
      g.add(bezel);
      const face = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.11, 28), mats.ivory);
      face.rotation.x = Math.PI / 2;
      face.position.y = 0.48;
      g.add(face);
      const hHand = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.22, 0.03), mats.dark);
      hHand.position.set(0, 0.56, 0.065);
      const mHand = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.3, 0.03), mats.primary);
      mHand.rotation.z = -0.9;
      mHand.position.set(0.11, 0.54, 0.07);
      g.add(hHand, mHand);
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 8, 16), mats.brass);
      crown.position.y = 0.98;
      g.add(crown);
      topY = 1.06;
      break;
    }

    case 'eye': {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.32, 22, 22), mats.ivory);
      sclera.position.y = 0.46;
      g.add(sclera);
      const iris = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 20), mats.primary);
      iris.rotation.x = Math.PI / 2;
      iris.position.set(0, 0.46, 0.27);
      g.add(iris);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), mats.glow);
      pupil.position.set(0, 0.46, 0.3);
      g.add(pupil);
      const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.024, 10, 32), mats.brass);
      orbitRing.position.y = 0.46;
      g.add(orbitRing);
      rig.spinParts.push({ obj: orbitRing, speedX: 0.2, speedY: 0.5, speedZ: 0 });
      topY = 0.92;
      break;
    }

    case 'flame': {
      const torchCup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.12, 0.2, 16), mats.brass);
      torchCup.position.y = 0.1;
      g.add(torchCup);
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 12), mats.primary);
      outer.position.y = 0.54;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 10), mats.glow);
      inner.position.y = 0.48;
      g.add(outer, inner);
      rig.pulseParts.push(outer, inner);
      topY = 0.92;
      break;
    }

    case 'wave': {
      const waveCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.46, 0.1, 0),
        new THREE.Vector3(-0.18, 0.56, 0),
        new THREE.Vector3(0.18, 0.72, 0),
        new THREE.Vector3(0.36, 0.48, 0),
        new THREE.Vector3(0.18, 0.32, 0),
      ]);
      const crest = new THREE.Mesh(
        new THREE.TubeGeometry(waveCurve, 28, 0.11, 10, false),
        mats.primary
      );
      crest.scale.set(1, 1, 2.2);
      g.add(crest);
      const foam = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), mats.ivory);
      foam.position.set(0.18, 0.34, 0);
      g.add(foam);
      topY = 0.82;
      break;
    }

    case 'mecha_bot': {
      // Stylized armored Transformer/Mecha torso with shoulder pauldrons, glowing visor, and chest armor
      const waist = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.28), mats.dark);
      waist.position.y = 0.14;
      g.add(waist);

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.36), mats.primary);
      torso.position.y = 0.44;
      g.add(torso);

      // Flexed "AB" armor plates across abdomen
      for (const row of [0.22, 0.32]) {
        for (const side of [-1, 1]) {
          const abPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.06), mats.brass);
          abPlate.position.set(side * 0.09, row, 0.18);
          g.add(abPlate);
        }
      }

      // Chest core emblem
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mats.glow);
      crest.position.set(0, 0.5, 0.2);
      g.add(crest);
      rig.pulseParts.push(crest);

      // Broad shoulder pauldrons & back wing doors
      for (const side of [-1, 1]) {
        const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.34), mats.primary);
        pauldron.position.set(side * 0.45, 0.54, 0);
        pauldron.rotation.z = side * -0.18;
        g.add(pauldron);

        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.05), mats.brass);
        wing.position.set(side * 0.34, 0.66, -0.22);
        wing.rotation.z = side * -0.42;
        wing.rotation.y = side * 0.25;
        g.add(wing);
      }

      // Helmeted head with twin antennae horns & glowing visor
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), mats.primary);
      head.position.y = 0.8;
      g.add(head);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.04), mats.glow);
      visor.position.set(0, 0.82, 0.13);
      g.add(visor);
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.18, 4), mats.brass);
        horn.position.set(side * 0.12, 0.96, 0);
        horn.rotation.z = side * -0.35;
        g.add(horn);
      }
      topY = 1.04;
      break;
    }

    case 'iron_helmet': {
      // Sculpted armored hero helmet + glowing arc-reactor collar
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.18, 20), mats.primary);
      collar.position.y = 0.09;
      g.add(collar);

      const reactorRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 10, 24), mats.brass);
      reactorRing.position.set(0, 0.13, 0.34);
      const reactorCore = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 16), mats.glow);
      reactorCore.rotation.x = Math.PI / 2;
      reactorCore.position.set(0, 0.13, 0.34);
      g.add(reactorRing, reactorCore);
      rig.pulseParts.push(reactorCore);

      const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.32, 22, 20), mats.primary);
      cranium.scale.set(0.88, 1.15, 1.02);
      cranium.position.y = 0.56;
      g.add(cranium);

      // Gold faceplate mask
      const faceplate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.16), mats.brass);
      faceplate.position.set(0, 0.52, 0.22);
      g.add(faceplate);

      // Glowing eye slits
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.038, 0.04), mats.glow);
        eye.position.set(side * 0.09, 0.58, 0.3);
        eye.rotation.z = side * 0.12;
        g.add(eye);
      }
      topY = 0.94;
      break;
    }

    case 'capture_orb': {
      // Iconic split capture sphere with equatorial band and glowing latch button
      const lower = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
        mats.ivory
      );
      lower.position.y = 0.46;
      const upper = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        mats.primary
      );
      upper.position.y = 0.46;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.425, 0.045, 10, 36), mats.dark);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.46;
      const btnFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 18), mats.dark);
      btnFrame.rotation.x = Math.PI / 2;
      btnFrame.position.set(0, 0.46, 0.42);
      const btnCore = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 14), mats.glow);
      btnCore.position.set(0, 0.46, 0.45);
      g.add(lower, upper, band, btnFrame, btnCore);
      rig.pulseParts.push(btnCore);
      topY = 0.92;
      break;
    }

    case 'electric_totem': {
      // Tall-eared electric creature totem with zig-zag lightning bolt tail
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 18), mats.primary);
      body.scale.set(1, 1.15, 0.95);
      body.position.y = 0.36;
      g.add(body);

      // Cheek sparks
      for (const side of [-1, 1]) {
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), mats.glow);
        cheek.position.set(side * 0.22, 0.46, 0.22);
        g.add(cheek);

        // Tall tipped ears
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.44, 10), mats.primary);
        ear.position.set(side * 0.22, 0.84, 0);
        ear.rotation.z = side * -0.32;
        const earTip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.16, 10), mats.dark);
        earTip.position.set(side * 0.29, 1.0, 0);
        earTip.rotation.z = side * -0.32;
        g.add(ear, earTip);
      }

      // Zig-zag lightning bolt tail behind
      const boltPts = [
        new THREE.Vector3(0, 0.22, -0.28),
        new THREE.Vector3(0.22, 0.42, -0.36),
        new THREE.Vector3(0.05, 0.56, -0.4),
        new THREE.Vector3(0.32, 0.84, -0.46),
      ];
      const tail = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(boltPts), 16, 0.045, 4, false),
        mats.brass
      );
      g.add(tail);
      topY = 1.06;
      break;
    }

    case 'trophy': {
      // Championship victory cup & twin handles ("WON the fight")
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.18, 12), mats.dark);
      plinth.position.y = 0.09;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.3, 14), mats.brass);
      stem.position.y = 0.32;
      const cupPts = [
        new THREE.Vector2(0.08, 0.46),
        new THREE.Vector2(0.26, 0.62),
        new THREE.Vector2(0.34, 0.94),
        new THREE.Vector2(0.3, 0.94),
      ];
      const cup = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 24), mats.brass);
      g.add(plinth, stem, cup);

      for (const side of [-1, 1]) {
        const handle = new THREE.Mesh(
          new THREE.TorusGeometry(0.16, 0.028, 8, 20, Math.PI),
          mats.brass
        );
        handle.rotation.z = side * -Math.PI / 2;
        handle.position.set(side * 0.3, 0.74, 0);
        g.add(handle);
      }

      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mats.glow);
      star.position.y = 1.04;
      g.add(star);
      rig.spinParts.push({ obj: star, speedX: 0, speedY: 0.7, speedZ: 0 });
      rig.pulseParts.push(star);
      topY = 1.18;
      break;
    }

    case 'laser_blade': {
      const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.28, 14), mats.dark);
      pommel.position.y = 0.14;
      const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.07, 0.1, 14), mats.brass);
      emitter.position.y = 0.32;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 0.82, 14), mats.glow);
      beam.position.y = 0.78;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), mats.glow);
      tip.position.y = 1.19;
      g.add(pommel, emitter, beam, tip);
      rig.pulseParts.push(beam);
      topY = 1.22;
      break;
    }

    case 'starfighter': {
      const shipGroup = new THREE.Group();
      shipGroup.position.y = 0.44;
      shipGroup.rotation.x = -0.18;
      g.add(shipGroup);

      const hull = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.05, 6), mats.ivory);
      hull.rotation.x = Math.PI / 2;
      hull.scale.set(1.1, 1, 0.45);
      shipGroup.add(hull);

      const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), mats.glow);
      cockpit.position.set(0, 0.08, 0.08);
      shipGroup.add(cockpit);

      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.03, 0.44), mats.primary);
        wing.position.set(side * 0.34, 0, -0.14);
        wing.rotation.y = side * -0.45;
        const blaster = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 8), mats.brass);
        blaster.rotation.x = Math.PI / 2;
        blaster.position.set(side * 0.54, 0, 0.04);
        shipGroup.add(wing, blaster);
      }
      topY = 0.7;
      break;
    }

    case 'microphone': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.1, 20), mats.dark);
      base.position.y = 0.05;
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.035, 0.56, 12), mats.brass);
      stand.position.y = 0.36;
      const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.18, 8, 18), mats.ivory);
      head.position.y = 0.78;
      const grille = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 8, 24), mats.brass);
      grille.position.y = 0.78;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), mats.glow);
      star.position.set(0, 0.78, 0.18);
      g.add(base, stand, head, grille, star);
      rig.pulseParts.push(star);
      topY = 1.04;
      break;
    }

    case 'mountain':
    default: {
      const peak1 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.92, 6), mats.primary);
      peak1.position.set(-0.1, 0.46, 0);
      const snow1 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 6), mats.ivory);
      snow1.position.set(-0.1, 0.78, 0);
      const peak2 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.68, 6), mats.dark);
      peak2.position.set(0.24, 0.34, 0.08);
      g.add(peak1, snow1, peak2);
      topY = 0.94;
      break;
    }
  }

  return { group: g, topY };
}

const ARCHETYPE_TO_MOTIFS: Record<
  SculptureArchetype,
  { hero: SculptureMotif; accent?: SculptureMotif; base?: SculptureMotif }
> = {
  orrery: { hero: 'atom', base: 'compass' },
  hourglass: { hero: 'hourglass', accent: 'key' },
  crystal_spire: { hero: 'crystal', accent: 'crown' },
  mechanical_heart: { hero: 'heart', accent: 'gear' },
  floating_tome: { hero: 'book', accent: 'flame' },
  botanical_tree: { hero: 'tree', accent: 'bell' },
  balance_scale: { hero: 'scale', accent: 'crown' },
  resonant_harp: { hero: 'harp', accent: 'wave' },
  alchemical_vessel: { hero: 'flask', accent: 'flame' },
  beacon_lantern: { hero: 'beacon', base: 'compass' },
  helical_dna: { hero: 'dna_helix', accent: 'atom' },
  compass_monolith: { hero: 'tower', base: 'compass' },
};

export function buildSculpture(
  archetype: SculptureArchetype,
  primaryHex: string,
  accentHex: string,
  motionStyle: MotionStyle,
  scaleFactor = 1,
  motifs?: {
    heroMotif?: SculptureMotif;
    accentMotif?: SculptureMotif;
    baseMotif?: SculptureMotif;
  }
): BuiltSculpture {
  const root = new THREE.Group();
  const animRoot = new THREE.Group();
  root.add(animRoot);

  const primary = new THREE.Color(primaryHex);
  const accent = new THREE.Color(accentHex);

  const mats: MotifMaterials = {
    primary: new THREE.MeshPhysicalMaterial({
      color: primary,
      roughness: 0.34,
      metalness: 0.2,
      clearcoat: 0.35,
    }),
    brass: new THREE.MeshPhysicalMaterial({
      color: accent,
      roughness: 0.2,
      metalness: 0.86,
      anisotropy: 0.55,
    }),
    dark: new THREE.MeshPhysicalMaterial({
      color: 0x2a2726,
      roughness: 0.5,
      metalness: 0.65,
    }),
    ivory: new THREE.MeshPhysicalMaterial({
      color: 0xeae4d7,
      roughness: 0.58,
      metalness: 0.05,
    }),
    glow: new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 0.78,
      roughness: 0.24,
      metalness: 0.1,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xaad4f5,
      roughness: 0.12,
      metalness: 0.15,
      transparent: true,
      opacity: 0.65,
    }),
  };

  const rig: AnimRig = {
    spinParts: [],
    swayParts: [],
    pulseParts: [],
  };

  const fallback = ARCHETYPE_TO_MOTIFS[archetype] ?? ARCHETYPE_TO_MOTIFS.compass_monolith;
  const heroKind = motifs?.heroMotif ?? fallback.hero;
  const baseKind = motifs?.baseMotif ?? fallback.base;
  const accentKind = motifs?.accentMotif ?? fallback.accent;

  let cursorY = 0;

  // 1. Optional grounding base motif (e.g., compass rose, gear, shield, wave, mountain)
  if (baseKind && baseKind !== heroKind) {
    const baseModel = createMotifModel(baseKind, mats, rig);
    baseModel.group.scale.setScalar(0.95);
    baseModel.group.position.y = 0;
    animRoot.add(baseModel.group);
    cursorY = Math.min(0.45, baseModel.topY * 0.75);
  }

  // 2. Primary hero mnemonic sculpture (e.g., double-decker bus, aircraft, heart, book, rocket)
  const heroModel = createMotifModel(heroKind, mats, rig);
  heroModel.group.scale.setScalar(1.06);
  heroModel.group.position.y = cursorY;
  animRoot.add(heroModel.group);

  const heroTop = cursorY + heroModel.topY * 1.06;

  // 3. Crowning / paired accent motif (e.g., golden antlers perched on top of the bus!)
  if (accentKind && accentKind !== heroKind) {
    const accentModel = createMotifModel(accentKind, mats, rig);
    const accentScale = accentKind === 'antlers' ? 0.85 : 0.58;
    accentModel.group.scale.setScalar(accentScale);
    accentModel.group.position.y = heroTop - 0.04;
    animRoot.add(accentModel.group);
  }

  root.scale.setScalar(scaleFactor);
  addShadowFlags(root);

  const phaseOffset = Math.random() * Math.PI * 2;

  const update = (elapsed: number, selected: boolean) => {
    const t = elapsed + phaseOffset;
    const boost = selected ? 1.55 : 1.0;

    if (motionStyle === 'levitate') {
      animRoot.position.y = Math.sin(t * 1.4) * 0.07 + 0.04;
      animRoot.rotation.y = Math.sin(t * 0.45) * 0.24;
    } else if (motionStyle === 'orbit' || motionStyle === 'rotate_gears') {
      animRoot.rotation.y = t * 0.26 * boost;
      animRoot.position.y = Math.sin(t * 1.1) * 0.03;
    } else if (motionStyle === 'pendulum') {
      animRoot.rotation.y = Math.sin(t * 0.7) * 0.28;
    } else if (motionStyle === 'pulse_rings') {
      animRoot.position.y = Math.sin(t * 1.8) * 0.04 + 0.02;
    }

    for (let i = 0; i < rig.spinParts.length; i++) {
      const p = rig.spinParts[i];
      p.obj.rotation.x = t * p.speedX * boost;
      p.obj.rotation.y = t * p.speedY * boost;
      p.obj.rotation.z = t * p.speedZ * boost;
    }

    for (let i = 0; i < rig.swayParts.length; i++) {
      const s = rig.swayParts[i];
      s.obj.rotation[s.axis] = Math.sin(t * s.freq * boost) * s.amp;
    }

    for (let i = 0; i < rig.pulseParts.length; i++) {
      const scale = 1 + Math.sin(t * 2.4 + i) * (selected ? 0.1 : 0.045);
      rig.pulseParts[i].scale.setScalar(scale);
    }

    mats.glow.emissiveIntensity = selected
      ? 1.15 + Math.sin(t * 3.5) * 0.25
      : 0.65 + Math.sin(t * 1.8) * 0.12;
  };

  return { group: root, update };
}
