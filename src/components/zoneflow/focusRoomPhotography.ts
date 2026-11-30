import * as THREE from 'three';
import type { RoomAtmosphere } from '@/lib/focusRoomJourney';

type Fixture = 'shade' | 'globe' | 'lantern' | 'rail';
type Shot = { fixture: Fixture; height: number; metal: number; lamp: number; x: number; eye: number; fov: number };
const shot = (fixture: Fixture, height: number, metal: number, lamp: number, x: number, eye: number, fov: number): Shot =>
  ({ fixture, height, metal, lamp, x, eye, fov });

export const roomShots: Record<RoomAtmosphere, Shot> = {
  library: shot('shade', 2.6, 0x85643a, 0xffdea1, -.28, 2.45, 54),
  grand: shot('globe', 4.8, 0x64533c, 0xffe2b5, .17, 3.9, 63),
  intimate: shot('shade', 2.15, 0x854f33, 0xffcb8d, -.36, 2.05, 52),
  'modern-library': shot('rail', 3.2, 0x536562, 0xfff1d7, .25, 2.65, 58),
  'heritage-library': shot('lantern', 3.1, 0x684d33, 0xffd295, -.31, 3.15, 56),
  'monastery-library': shot('lantern', 2.55, 0x403c36, 0xffc38d, .21, 2.45, 55),
  plane: shot('rail', 2.45, 0x515e66, 0xffe3b8, -.08, 2.65, 65),
  'business-plane': shot('shade', 2.25, 0x645449, 0xffd39d, .12, 2.45, 61),
  airport: shot('rail', 3.75, 0x495c67, 0xffecd6, -.23, 2.55, 59),
  cafe: shot('shade', 2.4, 0x815335, 0xffc989, .34, 2.15, 51),
  'city-cafe': shot('globe', 2.75, 0x48483e, 0xffcd91, -.33, 2.2, 55),
  'park-suite': shot('rail', 4.9, 0x7b644b, 0xffe6c7, -.14, 3.15, 61),
  office: shot('rail', 2.85, 0x4e605c, 0xfff1dd, -.24, 2.5, 58),
};

// Shared geometry and one local, non-shadow-casting light per room. The
// luminous surfaces remain visible from other seats without extra lights.
export function buildRoomFixtures(scene: THREE.Scene, style: Shot, width: number, front: number, back: number) {
  const root = new THREE.Group();
  const trim = new THREE.MeshStandardMaterial({ color: style.metal, metalness: .72, roughness: .36 });
  const diffuser = new THREE.MeshStandardMaterial({ color: style.lamp, emissive: style.lamp, roughness: .5 });
  const box = new THREE.BoxGeometry();
  const shade = new THREE.CylinderGeometry(.14, .32, .27, 24, 1, true);
  trim.side = THREE.DoubleSide;
  const globe = new THREE.SphereGeometry(1, 20, 12);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) => {
    const part = new THREE.Mesh(g,m);
    part.position.set(x,y,z); part.scale.set(w,h,d); root.add(part);
  };
  const x = width - .48;
  for (const side of [-1,1]) for (const z of [front + 4, (front + back)/2, back - 3]) {
    const y = style.height;
    add(box,trim,side*(width-.23),y+.15,z,.5,.07,.09);
    if (style.fixture === 'rail') {
      add(box,trim,side*x,y,z,.13,.12,1.85);
      add(box,diffuser,side*(x-.02),y-.067,z,.11,.019,1.78);
    } else if (style.fixture === 'lantern') {
      add(box,diffuser,side*x,y-.05,z,.22,.4,.22);
      for (const dy of [-.27,.17]) add(box,trim,side*x,y+dy,z,.3,.06,.3);
      for (const dx of [-.12,.12]) for (const dz of [-.12,.12])
        add(box,trim,side*x+dx,y-.05,z+dz,.025,.4,.025);
    } else {
      const r = style.fixture === 'globe' ? .2 : .13;
      add(globe,diffuser,side*x,y-.1,z,r,r,r);
      if (style.fixture === 'shade') add(shade,trim,side*x,y,z,1,1,1);
    }
  }
  const light = new THREE.PointLight(style.lamp, 12, 12);
  light.position.set((style.x < 0 ? -1 : 1)*(x-.35), style.height-.3, back-3);
  root.add(light); scene.add(root);
  return {
    update(dark: boolean, cloudy: boolean) {
      diffuser.emissiveIntensity = dark ? 2 : cloudy ? 1.2 : .72;
      light.intensity = dark ? 22 : cloudy ? 15 : 9;
    },
    dispose() { root.removeFromParent(); box.dispose(); shade.dispose(); globe.dispose(); trim.dispose(); diffuser.dispose(); light.dispose(); },
  };
}
