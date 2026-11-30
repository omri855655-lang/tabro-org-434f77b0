import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import type { RoomAtmosphere, RoomGraphics } from '@/lib/focusRoomJourney';
import { resolveRoomDaylight, type RoomDaylight, type RoomWeather } from '@/lib/focusAtmosphere';
import { sceneryTravel, type SceneryPreset } from '@/lib/focusScenerySettings';
import { buildParkAvenue } from './focusParkAvenue';
import { buildAirportAircraft } from './focusAirportAircraft';

/** Parked gate aircraft placement (the taxiing model scaled down) and its forward door, which the jet bridge meets. */
export const GATE = { x: -22, z: -10, scale: .8 };
export const GATE_BRIDGE_COLOR = 0xadbabd;
export function gateDoor() {
  // Model: ellipsoid fuselage (semi-axes 8 x 1.1) centred at y=3; the forward door sits at model x=-5.
  const doorX = -5, radius = 1.1 * Math.sqrt(1 - (doorX / 8) ** 2);
  return { x: GATE.x + doorX * GATE.scale, y: 3 * GATE.scale, z: GATE.z + radius * GATE.scale, radius: radius * GATE.scale };
}

/** One panoramic outdoor pass shared by the windows, with per-window crops. */
export function createRoomScenery(renderer: THREE.WebGLRenderer, windows: THREE.Mesh[], kind: RoomAtmosphere, graphics: RoomGraphics, preset: SceneryPreset = 'auto') {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, 3, .1, 220);
  camera.position.set(0, 5, 14); camera.lookAt(0, 5, -30);
  const wide = (renderer.domElement?.clientWidth ?? 0) >= 800;
  const width = Math.min(graphics === 'illustrated' ? 768 : graphics === 'cinematic' && wide ? 2304 : 1536, renderer.capabilities.maxTextureSize);
  const target = new THREE.WebGLRenderTarget(width, Math.round(width / 3));
  const resources = new Set<{ dispose: () => void }>([target]);
  const cube = new THREE.BoxGeometry(), sphere = new THREE.SphereGeometry(1, 16, 12);
  resources.add(cube); resources.add(sphere);
  const materials = new Map<number, THREE.MeshStandardMaterial>();
  const material = (color: number) => {
    if (!materials.has(color)) { const m = new THREE.MeshStandardMaterial({ color, roughness: .85 }); materials.set(color, m); resources.add(m); }
    return materials.get(color)!;
  };
  const mesh = (geometry: THREE.BufferGeometry, color: number, at: number[], size: number[], parent: THREE.Object3D = scene) => {
    const object = new THREE.Mesh(geometry, material(color)); object.position.fromArray(at); object.scale.fromArray(size); parent.add(object); return object;
  };
  const box = (color: number, at: number[], size: number[], parent?: THREE.Object3D) => mesh(cube, color, at, size, parent);
  const hemisphere = new THREE.HemisphereLight(0xeaf4ff, 0x637960, 2);
  const sun = new THREE.DirectionalLight(0xffebce, 2.5); sun.position.set(-20, 30, 15); scene.add(hemisphere, sun);
  const airport = kind === 'airport';
  const park = kind === 'park-suite' ? buildParkAvenue(scene,graphics==='illustrated') : undefined;
  if(park)resources.add(park);
  const urban = !park && !airport && (preset !== 'auto' || ['city-cafe', 'office', 'modern-library'].includes(kind));
  const high = !park && !airport && preset.endsWith('-high'), tokyo = !airport && preset.startsWith('tokyo');
  const european = !park && !airport && preset === 'auto';
  const historic = european && !urban;
  const eyeHeight = park ? 102 : high ? 24 : 5;
  camera.position.y = eyeHeight;
  if (high) {
    // Shift the frame down instead of tilting the camera, so towers stay vertical from a high floor.
    camera.fov = 74; camera.aspect = 3 / 1.236; camera.setViewOffset(3000, 1236, 0, 236, 3000, 1000);
  }
  if(park){camera.far=1000;camera.fov=48;camera.position.z=56;camera.updateProjectionMatrix();camera.lookAt(0,8,-213);}
  else camera.lookAt(0, eyeHeight, -30);
  scene.name = `living-scenery-${airport ? 'airport' : preset}`;
  // The wide panorama reaches far to the sides; the ground must extend into the fog so no edge shows.
  const ground = box(urban || airport ? 0x8e9596 : 0x657c55, [0, -.3, -150], [700, .5, 420]);
  if(park)ground.visible=false;
  const streetZ = high ? -36 : -6;
  if (graphics !== 'illustrated' && !high && !airport && !park) {
    // Foreground furniture gives windows a human scale against the distant facades.
    const terrace = kind === 'cafe' || kind === 'city-cafe';
    for (const x of [-12, -5, 6, 14]) {
      const z = urban ? streetZ + 6.8 : -9 + Math.sin(x) * 3;
      if (terrace) {
        mesh(sphere, 0x997b5c, [x,.82,z], [.68,.055,.68]);
        box(0x414642,[x,.4,z],[.1,.8,.1]);
        for (const sign of [-1,1]) {
          box(0x765e48,[x+sign*.87,.47,z],[.46,.07,.46]);
          box(0x765e48,[x+sign*1.07,.74,z],[.06,.51,.46]);
          for (const dz of [-.17,.17]) box(0x414642,[x+sign*.87,.23,z+dz],[.065,.46,.065]);
        }
      } else {
        for (const dz of [-.21,0,.21]) box(0x80664c,[x,.55,z+dz],[2.2,.09,.17]);
        for (const dx of [-.78,.78]) box(0x4c554b,[x+dx,.26,z],[.14,.52,.49]);
      }
    }
  }
  if (urban) {
    box(0x515a60, [0, .01, streetZ], [400, .04, 9]);
    for (let x = -196; x < 200; x += 7) box(0xe9e0c6, [x, .04, streetZ], [3, .02, .12]);
    // Pavements, a kerb and lamp posts give the street-level foreground real detail.
    box(0xb9b6ac, [0, .03, streetZ + 9.2], [400, .06, 9.5]); box(0xd8d4c8, [0, .09, streetZ + 4.6], [400, .14, .25]);
    box(0xb9b6ac, [0, .03, streetZ - 6.6], [400, .06, 4.2]);
    for (let x = -60; x <= 60; x += 15) { box(0x3d474c, [x, 2.2, streetZ + 5.1], [.14, 4.4, .14]); box(0x3d474c, [x + .45, 4.35, streetZ + 5.1], [1, .1, .14]); }
    if (high) for (const x of [-72, -28, 28, 72]) box(0x515a60, [x, .02, -70], [5, .04, 60]);
  } else if (!airport && !park) {
    box(0xc5baa0, [0, .01, -10], [5, .04, 90]);
    if (graphics !== 'illustrated') {
      // A tiled lawn and low stone beds give the near ground a scale beneath the distant houses.
      const n = 64, lawn = new Uint8Array(n * n * 4);
      for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
        const v = (x*23+y*47+x*y*11)%15 + 5*Math.sin(2*Math.PI*x/n) + 2*Math.cos(4*Math.PI*y/n);
        lawn.set([106+v,120+v,81+v*.8,255],4*(y*n+x));
      }
      const grass = new THREE.DataTexture(lawn,n,n);
      grass.colorSpace=THREE.SRGBColorSpace;grass.wrapS=grass.wrapT=THREE.RepeatWrapping;grass.repeat.set(160,96);
      grass.generateMipmaps=true;grass.minFilter=THREE.LinearMipmapLinearFilter;grass.magFilter=THREE.LinearFilter;grass.needsUpdate=true;
      const grassFinish = new THREE.MeshStandardMaterial({map:grass,roughness:1});
      ground.material=grassFinish; resources.add(grass);resources.add(grassFinish);
      for (const side of [-1,1]) {
        for (const z of [-18,-5]) {
          const x = side * 8;
          box(0x74664e,[x,.15,z],[5,.31,5.6]);
          for (const end of [-1,1]) {
            box(0xb1a58d,[x+end*2.5,.3,z],[.17,.61,5.85]);
            box(0xc8bda2,[x,.3,z+end*2.83],[5.15,.61,.17]);
          }
          for (let j=0;j<10;j++) mesh(sphere,j%3 ? 0x61754c : 0x8d9172,
            [x+(j%2-.5)*2,.5,z+(Math.floor(j/2)-2)*.93],[.93,.52+(j%3)*.19,.78]);
        }
        box(0xa49a83,[side*2.57,.075,-18],[.18,.15,70]);
        for(let i=0;i<15;i++){
          const x=side*(3.4+.45*Math.sin(i*2)),z=6-i*2.8;
          mesh(sphere,i%3?0x5c704e:0x778262,[x,.25,z],[.82,.45+.16*Math.cos(i),1.12]);
        }
      }
      for(let i=0;i<28;i++){
        const z=9-i*1.9;
        box(0xa49a83,[0,.035,z],[4.95,.008,.035]);
        box(0xa49a83,[i%2?.85:-.85,.035,z-.94],[.032,.008,1.86]);
      }
      if (kind !== 'cafe') {
        // A low basin breaks the central path without blocking views of the quadrangle.
        const drum = new THREE.CylinderGeometry(1,1,1,40), lip = new THREE.TorusGeometry(1,.07,8,40);
        resources.add(drum); resources.add(lip);
        mesh(drum,0xb6aa91,[0,.14,-15],[2.12,.28,2.12]);
        mesh(drum,0x9d927c,[0,.39,-15],[1.68,.36,1.68]);
        mesh(drum,0x627f7b,[0,.58,-15],[1.55,.03,1.55]);
        mesh(lip,0xd5cbb4,[0,.59,-15],[1.62,1.62,1]).rotation.x=-Math.PI/2;
      }
    }
  }
  // Layered silhouettes create depth beyond the garden or street.
  if (!park && !urban && !airport) for (let i = 0; i < 9; i++) mesh(sphere, 0x6f8d8c, [(i - 4) * 24, -6, -92 - i % 3 * 9], [27, 19 + i % 4 * 3, 12]);
  const lit = new THREE.MeshStandardMaterial({ color: 0xd6c7a4, emissive: 0xffc778, emissiveIntensity: 0 }); resources.add(lit);
  const windowGeometry = new THREE.BoxGeometry(.65, 1.05, .04); resources.add(windowGeometry);
  const windowMatrices: THREE.Matrix4[] = [];
  const facadeColors = tokyo ? [0xc9cbc6, 0xb4b9bb, 0xd8d2c4, 0xa9b0b4] : [0xb9b1a1, 0xcbb99d, 0xa7b2af, 0xbda99a];
  if (urban || historic) {
    // City rows fill the whole panorama width; the historic row stays a short quadrangle.
    const count = urban ? 25 : 11;
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * 8, z = historic ? -29-i%3*2 : high ? -46 - i % 3 * 7 : -23 - i % 3 * 3, h = historic ? 10+i%4*1.4 : high ? 10 + (i * 13) % 23 : 9 + i % 4 * 2;
      box(historic ? [0xb9b1a1, 0xcbb99d, 0xa7b2af, 0xbda99a][i % 4] : facadeColors[i % 4], [x, h / 2, z], [7.6, h, 5]);
      for (const y of [1.2, h - .5, h + .15]) box(0xe1d5bd, [x, y, z + 2.65], [8, .22, .38]);
      if (european) {
        const pitch=.58+(i%3)*.07, tile=i%3===0?0x805649:0x4d6265;
        for(const side of [-1,1]){
          const roof=box(tile,[x,h+.92,z+side*1.43],[7.96,.23,3.05/Math.cos(pitch)]);
          roof.rotation.x=side*pitch;
        }
        box(0xa5826e,[x+2.35,h+2,z+.2],[.55,2,.62]);
        box(0x604e47,[x+2.35,h+3,z+.2],[.69,.2,.75]);
        for(const wx of [x-2.5,x,x+2.5]){
          for(const side of [-1,1])box(0x516b5e,[wx+side*.6,h-2.75,z+2.59],[.28,1.45,.11]);
          box(0xe1d5bd,[wx,h-3.49,z+2.68],[1.65,.14,.39]);
          box(0x52636a,[wx,h-2.75,z+2.58],[.86,1.45,.08]);
        }
      }
      if (urban) {
        // Shop fronts sit on each facade rather than floating in front of the row.
        box(tokyo ? 0x786978 : 0x516b5e, [x, 2.55, z + 2.95], [6.4, .3, .9]);
        box(0x3f5059, [x, 1.25, z + 2.56], [5.6, 1.9, .06]);
        if (european && i%3!==0 && graphics!=='illustrated') {
          const dye=i%2 ? 0x864e40 : 0x46645d;
          for(let stripe=0;stripe<9;stripe++){
            const xx=x+(stripe-4)*.66,color=stripe%2?0xe4d7bd:dye;
            box(color,[xx,2.88,z+3.27],[.66,.065,1.49]).rotation.x=.22;
            box(color,[xx,2.61,z+3.99],[.66,.22,.06]);
          }
          for(const post of [-1.8,0,1.8])box(0x988b74,[x+post,1.3,z+2.63],[.08,2.1,.1]);
        }
        if (tokyo) box([0xc8574b, 0xd9ab3c, 0x4c84b4][i % 3], [x + 3.25, Math.min(h - 1.5, 5.5), z + 2.8], [.5, Math.min(5, h * .45), .22]);
      }
      for (let row = 0; row < Math.floor(h / 2.4); row++) for (let col = -2; col <= 2; col++) {
        const y = 2 + row * 2.4, wx = x + col * 1.25;
        if (urban && row === 0) continue;
        box(0x52636a, [wx, y, z + 2.54], [.9, 1.4, .06]);
        windowMatrices.push(new THREE.Matrix4().makeTranslation(wx, y, z + 2.59));
      }
    }
  }
  if (urban && !european) {
    // Distant towers sit behind the street facades, with a different silhouette for each city.
    for (let i = 0; i < 39; i++) {
      const x = (i - 19) * 8, h = 17 + (i * 17) % 37, z = -90 - i % 3 * 8;
      box(tokyo ? 0x899aa6 : 0x9d9b93, [x, h / 2, z], [6, h, 6]);
      for (let y = 4; y < h; y += 3) box(0x5b7280, [x, y, z + 3.05], [5.3, .65, .04]);
      if (i % 4 === 0) { box(0x98a6ad, [x, h + 2, z], [3.6, 4, 3.6]); box(0x647783, [x, h + 6, z], [.18, 5, .18]); }
    }
    if (tokyo) {
      // A lattice tower that rises clearly above the skyline from both street and high floor.
      for (const side of [-1, 1]) { const leg = box(0xbc6450, [8 + side * 2.4, 20, -80], [.8, 40, .8]); leg.rotation.z = side * .1; }
      for (const y of [10, 21, 31]) box(0xe6bda0, [8, y, -80], [7.2 - y * .17, .7, 1.4]);
      box(0xc8c7bd, [8, 46, -80], [.35, 12, .35]);
    }
  }
  if (windowMatrices.length) { const lights = new THREE.InstancedMesh(windowGeometry, lit, windowMatrices.length); windowMatrices.forEach((m, i) => lights.setMatrixAt(i, m)); lights.computeBoundingSphere(); scene.add(lights); resources.add(lights); }
  const trees = new THREE.Group(); scene.add(trees);
  if (!airport && !park) {
    const leafGeometry = new THREE.IcosahedronGeometry(1, 2); resources.add(leafGeometry);
    if (graphics !== 'illustrated') {
      const p = leafGeometry.getAttribute('position');
      for (let i=0; i<p.count; i++) {
        const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
        const radius=1+.12*Math.sin(x*13+z*7)*Math.cos(y*15)+.055*Math.sin(z*28+y*9);
        p.setXYZ(i,x*radius,y*radius,z*radius);
      }
      leafGeometry.computeVertexNormals(); leafGeometry.computeBoundingSphere();
    }
    const leaves = new THREE.InstancedMesh(leafGeometry, material(0x52754e), 96);
    const trunks = new THREE.InstancedMesh(cube, material(0x685648), 24);
    const transform = new THREE.Object3D();
    for (let i = 0; i < 24; i++) {
      const x = (i % 12 - 5.5) * 7 + Math.sin(i * 3) * 2, z = high ? -15 - Math.floor(i / 12) * 12 : -18 - Math.floor(i / 12) * 25;
      transform.position.set(x, 3, z); transform.scale.set(.32, 6, .32); transform.updateMatrix(); trunks.setMatrixAt(i, transform.matrix);
      if (graphics !== 'illustrated' && historic) {
        const disk = mesh(sphere,0x595e41,[x,.009,z],[1.48,.045,1.15]);
        disk.rotation.y=i*1.7;
        for(const side of [-1,1]) {
          const branch=box(0x685648,[x+side*.48,3.56,z],[.15,2.05,.17]);
          branch.rotation.z=-side*.47;
        }
      }
      for (let j = 0; j < 4; j++) {
        const angle = j*2.4+i*1.7, spread = 1.1 + .35*Math.sin(i);
        transform.position.set(x + Math.sin(angle)*spread, 4.8+j*.6+Math.sin(i*3)*.7, z+Math.cos(angle)*spread);
        transform.scale.set(1.8+i%3*.25,1.8+.6*Math.cos(angle),1.65);
        transform.updateMatrix(); leaves.setMatrixAt(i*4+j, transform.matrix);
        leaves.setColorAt(i*4+j,new THREE.Color().setHSL(.21+.02*Math.sin(angle),.16,.69+.15*Math.cos(angle)));
      }
    }
    leaves.computeBoundingSphere(); trunks.computeBoundingSphere(); trees.add(leaves, trunks); resources.add(leaves); resources.add(trunks);
  }
  const transit = new THREE.Group(); scene.add(transit);
  if (airport) {
    box(0x59636b, [0, .01, -23], [180, .04, 16]);
    for (let x = -80; x < 80; x += 9) box(0xf4e7b3, [x, .06, -23], [4, .02, .2]);
    buildAirportAircraft(transit, resources);
    transit.position.set(-12, 0, -24);
  } else if (urban) {
    box(0x496779, [0, .6, 0], [3.2, 1, 1.4], transit); box(0x748d99, [0, 1.3, 0], [1.7, .7, 1.25], transit); transit.position.z = streetZ;
  }
  const traffic: THREE.Group[] = [], walkers: THREE.Group[] = [];
  if (urban) {
    transit.visible = false;
    for (let i = 0; i < 8; i++) {
      const car = new THREE.Group(); car.name = `street-car-${i}`; scene.add(car); traffic.push(car);
      box(i % 3 === 0 ? (tokyo ? 0xe8e9e1 : 0xd4a638) : [0x496779, 0xa05748, 0xdee0d7][i % 3], [0, .6, 0], [3.2, .8, 1.35], car);
      box(0x516c7b, [0, 1.15, 0], [1.6, .6, 1.15], car);
      for (const x of [-1, 1]) for (const z of [-.65, .65]) mesh(sphere, 0x293236, [x, .35, z], [.34, .34, .18], car);
    }
    for (let i = 0; i < 12; i++) {
      const person = new THREE.Group(); person.name = `street-walker-${i}`; scene.add(person); walkers.push(person);
      mesh(sphere, 0xc4a38b, [0, 1.6, 0], [.18, .2, .18], person);
      box([0x44505b, 0x776358, 0x81958a][i % 3], [0, 1, 0], [.4, .8, .27], person);
      for (const x of [-.12, .12]) box(0x424853, [x, .35, 0], [.14, .7, .16], person);
    }
  }
  let departure: THREE.Group | undefined, baggageTrain: THREE.Group | undefined;
  let airfieldLights: THREE.MeshStandardMaterial[] = [];
  if (airport) {
    // A second aircraft climbs beyond the runway while the near aircraft taxis.
    departure = transit.clone(true); departure.name = 'departing-aircraft'; scene.add(departure);
    transit.name = 'taxiing-aircraft';
    // Parked at the gate inside the window panorama; the jet bridge runs from the terminal facade to the forward door.
    const parked = transit.clone(true); parked.name = 'parked-gate-aircraft'; parked.position.set(GATE.x, 0, GATE.z); parked.scale.setScalar(GATE.scale); scene.add(parked);
    if (graphics !== 'illustrated') {
      // Stand lead-in, wheel stops and a hatched equipment bay beside the gate.
      box(0xd9ad4d,[GATE.x+13,.075,GATE.z],[26,.015,.12]);
      for (const dx of [-3,-1.5,0]) box(0xd9ad4d,[GATE.x+dx,.076,GATE.z],[.14,.018,1.5]);
      for (let i=0;i<10;i++) {
        const stripe=box(0xd0c7ad,[GATE.x+i*.7,.075,GATE.z+4.8],[.12,.014,2.2]); stripe.rotation.y=.48;
      }
    }
    box(0xa7b0af, [-42, .02, -7], [56, .04, 18]);
    for (let x = -66; x <= -16; x += 5) box(0x818e90, [x, .043, -7], [.045, .008, 17.5]);
    for (const z of [-.5, -6, -11.5]) box(0x818e90, [-42, .044, z], [55, .008, .045]);
    for (let x = -60; x < -15; x += 10) box(0xd5c48c, [x, .06, -9], [.12, .03, 12]);
    const door = gateDoor(), bridgeFront = door.z + .05, bridgeBack = 9, bridgeLength = bridgeBack - bridgeFront;
    box(GATE_BRIDGE_COLOR, [door.x, door.y, (bridgeFront + bridgeBack) / 2], [2, 1.6, bridgeLength]);
    box(0x536f7e, [door.x + 1.02, door.y + .2, (bridgeFront + bridgeBack) / 2], [.04, .55, bridgeLength - 2]);
    box(0x9aa7aa, [door.x, door.y, bridgeFront + .8], [2.6, 1.9, 1.6]);
    for (const z of [bridgeFront + 3, bridgeFront + 11]) box(0x7c8c90, [door.x, (door.y - .8) / 2, z], [.4, door.y - .8, .4]);
    box(0xe1dfcf, [-17, .9, -4], [3.4, 1.5, 1.4]);
    box(0x526e7b, [-18.1, 1.3, -3.28], [.7, .6, .03]);
    box(0x59636b, [0, .02, -57], [350, .04, 10]);
    for (let x = -168; x < 175; x += 12) box(0xf4e7b3, [x, .06, -57], [5, .02, .18]);
    for (let x = -84; x <= 84; x += 7) {
      for (const z of [-30.7, -15.3]) box(0x79aeeb, [x, .12, z], [.23, .14, .23]);
    }
    box(0xc4a86a, [-40, .045, -16.5], [53, .02, .13]);
    box(0xc4a86a, [-13.5, .048, -20], [.13, .02, 7]);
    box(0xa5b2b6, [36, 6, -65], [9, 12, 9]); box(0x426372, [36, 13, -65], [13, 3, 12]);
    box(0x59636b, [36, 14.8, -65], [14, .55, 13]);
    box(0xa5b2b6, [36, 17, -65], [.22, 4.2, .22]);
    box(0xffd498, [36, 13.1, -58.96], [9.8, .52, .12]);
    box(0xffd498, [36, 19.14, -65], [.34, .22, .34]);
    for (let i = -7; i <= 7; i++) mesh(sphere, 0x778d91, [i * 26, -5, -119 - Math.cos(i) * 7], [33, 12 + 4 * Math.sin(i * 2), 12]);
    for (let i = 0; i < 5; i++) {
      const x = -48 + i * 18;
      box(0xaeb8b9, [x, 3, -76], [15, 6, 12]);
      box(0x59636b, [x, 2, -69.95], [11, 4, .12]);
      box(0xa5b2b6, [x, 6.12, -76], [15.8, .35, 12.6]);
      for (const dx of [-3, 0, 3]) box(0xaeb8b9, [x + dx, 2, -69.85], [.12, 4, .08]);
    }
    for (let x = -135; x <= 135; x += 9) for (const z of [-61.7, -52.3]) box(0xfaf1d8, [x, .13, z], [.32, .13, .24]);
    // Keep painted markings matte; only actual light fixtures illuminate at dusk.
    airfieldLights = [0x79aeeb, 0xfaf1d8, 0xffd498].map(color => {
      const lamp = material(color);
      lamp.emissive.setHex(color);
      return lamp;
    });
    baggageTrain = new THREE.Group(); baggageTrain.name = 'apron-baggage-train'; scene.add(baggageTrain);
    box(0xd5c48c, [0, .48, 0], [1.8, .56, 1], baggageTrain);
    box(0x526e7b, [.48, 1, 0], [.72, .65, .86], baggageTrain);
    for (const x of [-2.3, -4.5]) {
      box(0x59636b, [x, .35, 0], [1.9, .24, 1.15], baggageTrain);
      box(0xaeb8b9, [x, .85, 0], [1.6, .8, 1], baggageTrain);
      box(0x59636b, [x + 1.1, .32, 0], [.5, .12, .12], baggageTrain);
    }
    for (const x of [-5, -4, -2.8, -1.8, -.6, .6]) for (const z of [-.5, .5]) mesh(sphere, 0x59636b, [x, .23, z], [.23, .23, .13], baggageTrain);
  }
  // Soft billboard cumulus: lit spheres read as floating discs through the windows.
  const cloudPixels = new Uint8Array(128 * 64 * 4);
  const puffs = [[.3, .62, .2], [.5, .5, .27], [.7, .6, .21], [.42, .68, .17], [.6, .7, .16]];
  for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) {
    const u = x / 127, v = y / 63;
    let density = 0;
    for (const [px, py, r] of puffs) density += Math.exp(-(((u - px) * 1.9) ** 2 + (v - py) ** 2) / (r * r * .5));
    const alpha = Math.min(1, Math.max(0, density - .35) * 1.4) * Math.min(1, (1 - v) * 4);
    const shade = 255 - Math.round(Math.max(0, v - .55) * 70);
    cloudPixels.set([shade, shade, Math.min(255, shade + 4), Math.round(alpha * 235)], (y * 128 + x) * 4);
  }
  const cloudTexture = new THREE.DataTexture(cloudPixels, 128, 64); cloudTexture.flipY = true; cloudTexture.colorSpace = THREE.SRGBColorSpace; cloudTexture.magFilter = THREE.LinearFilter; cloudTexture.needsUpdate = true;
  const cloudMaterial = new THREE.SpriteMaterial({ map: cloudTexture, transparent: true, depthWrite: false, fog: true });
  resources.add(cloudTexture); resources.add(cloudMaterial);
  const clouds = new THREE.Group(); clouds.position.y = park ? 145 : high ? 26 : 0; if(park)clouds.position.z=-200; scene.add(clouds);
  for (let i = 0; i < 12; i++) {
    const cloud = new THREE.Sprite(cloudMaterial);
    cloud.position.set((i % 6 - 2.5) * 34 + Math.sin(i * 5) * 9, 24 + (i * 7) % 3 * 5, -70 - Math.floor(i / 6) * 34);
    cloud.scale.set(34 + (i * 13) % 4 * 6, 12 + (i * 5) % 3 * 3, 1); clouds.add(cloud);
  }
  const rainPositions = new Float32Array(500 * 3);
  for (let i = 0; i < 500; i++) rainPositions.set([Math.sin(i * 31) * 50, i % 25, -8 - (i * 17) % 55], i * 3);
  const rainGeometry = new THREE.BufferGeometry(); rainGeometry.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMaterial = new THREE.PointsMaterial({ color: 0xcadce6, size: .08, transparent: true, opacity: .6, depthWrite: false });
  const rain = new THREE.Points(rainGeometry, rainMaterial); scene.add(rain); resources.add(rainGeometry); resources.add(rainMaterial);
  const starPositions = new Float32Array(160 * 3);
  for (let i = 0; i < 160; i++) starPositions.set([Math.sin(i * 12.9898) * 120, 22 + Math.abs(Math.sin(i * 78.233)) * 50, -150 + Math.cos(i * 3.7) * 10], i * 3);
  const starGeometry = new THREE.BufferGeometry(); starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMaterial = new THREE.PointsMaterial({ color: 0xdfe8f5, size: 1.4, sizeAttenuation: false, fog: false });
  const stars = new THREE.Points(starGeometry, starMaterial); stars.visible = false; scene.add(stars); resources.add(starGeometry); resources.add(starMaterial);
  // A small vertical gradient replaces the flat colour sky for sunset, night and rain.
  const skyPixels = new Uint8Array(64 * 4);
  const skyTexture = new THREE.DataTexture(skyPixels, 1, 64); skyTexture.colorSpace = THREE.SRGBColorSpace; skyTexture.magFilter = THREE.LinearFilter; resources.add(skyTexture);
  const paintSky = ([top, middle, horizon]: number[]) => {
    const a = new THREE.Color(), b = new THREE.Color();
    // The tower camera looks down; its horizon lies near the top of the window.
    const lower = park ? .88 : .45, upper = park ? .96 : .7;
    for (let row = 0; row < 64; row++) {
      const v = row / 63;
      const raw = THREE.LinearSRGBColorSpace; // keep raw sRGB bytes; the texture itself is tagged sRGB
      if (v < lower) a.setHex(horizon, raw);
      else if (v < upper) a.setHex(horizon, raw).lerp(b.setHex(middle, raw), (v - lower) / (upper - lower));
      else a.setHex(middle, raw).lerp(b.setHex(top, raw), (v - upper) / (1 - upper));
      skyPixels.set([Math.round(a.r * 255), Math.round(a.g * 255), Math.round(a.b * 255), 255], row * 4);
    }
    skyTexture.needsUpdate = true;
  };
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const streetscape = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85});resources.add(streetscape);
  for (const object of [...scene.children]) {
    if (!(object instanceof THREE.Mesh) || object instanceof THREE.InstancedMesh || Array.isArray(object.material) || object === ground) continue;
    object.updateMatrixWorld();
    const part=object.geometry.clone().applyMatrix4(object.matrixWorld);
    let finish=object.material;
    // Keep the individually animated airfield lights separate. Fixed street/court masonry
    // shares one lighting response, so its colours need not cost a draw call each.
    if(!airport && finish instanceof THREE.MeshStandardMaterial && materials.get(finish.color.getHex())===finish){
      const colors=new THREE.Uint8BufferAttribute(new Uint8Array(part.getAttribute('position').count*3),3,true);
      const {r,g,b}=finish.color;
      for(let i=0;i<colors.count;i++)colors.setXYZ(i,r,g,b);
      part.setAttribute('color',colors);finish=streetscape;
    }
    const parts=batches.get(finish)||[];
    parts.push(part);batches.set(finish,parts);scene.remove(object);
  }
  for (const [material, parts] of batches) {
    const geometry = mergeGeometries(parts); parts.forEach(part => part.dispose());
    if (geometry) { resources.add(geometry); scene.add(new THREE.Mesh(geometry, material)); }
  }
  const restores: (() => void)[] = [];
  const targetAspect = target.width / target.height;
  windows.forEach((window, index) => {
    // Cropped UVs share one render-target texture without copying GPU pixels.
    const original = window.geometry, geometry = original.clone(), uv = geometry.getAttribute('uv');
    const slice = 1 / Math.max(1, windows.length);
    // Crop to the window's own proportions so tall arches are not stretched vertically.
    if (!original.boundingBox) original.computeBoundingBox();
    const box = original.boundingBox!, aspect = Math.max(.05, ((box.max.x - box.min.x) * Math.abs(window.scale.x)) / Math.max(.001, (box.max.y - box.min.y) * Math.abs(window.scale.y)));
    let uSpan = Math.min(slice, aspect / targetAspect), vSpan = Math.min(1, uSpan * targetAspect / aspect);
    if (!Number.isFinite(uSpan) || !Number.isFinite(vSpan)) { uSpan = slice; vSpan = 1; }
    const u0 = (index + .5) * slice - uSpan / 2, v0 = (1 - vSpan) * .5;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * uSpan, v0 + uv.getY(i) * vSpan);
    const previous = window.material, m = new THREE.MeshBasicMaterial({ map: target.texture, toneMapped: false });
    window.geometry = geometry; window.material = m; resources.add(geometry); resources.add(m);
    restores.push(() => { window.geometry = original; window.material = previous; });
  });
  let previousKey = '', last = -1, clock = 0, lastMotionClock = 0, stopped = false;
  let distantLandscape: THREE.DataTexture | undefined;
  if (!park && !urban && !airport && graphics !== 'illustrated') new RGBELoader().loadAsync('/focus-assets/forest_slope.hdr').then(texture => {
    if (stopped) { texture.dispose(); return; }
    texture.mapping = THREE.EquirectangularReflectionMapping;
    resources.add(texture); distantLandscape = texture; previousKey = '';
  }).catch(() => { /* The layered geometry remains usable when the local HDR is unavailable. */ });
  return {
    update(dt: number, daylight: RoomDaylight, weather: RoomWeather, moving: boolean, viewer?: THREE.Vector3) {
      if (stopped) return;
      if (moving) clock += Math.min(dt, .1);
      // Translate rather than pan: near objects shift more than the skyline.
      const offset = (v: number, scale: number) => Math.round(THREE.MathUtils.clamp(v*scale,-3,3)*12)/12;
      const cx = viewer ? offset(viewer.x,.35) : 0, cy = viewer ? offset(viewer.y-2,.22) : 0;
      const cz = viewer ? offset(viewer.z,.25) : 0;
      camera.position.set(cx,eyeHeight+cy,(park?56:14)+cz);
      const phase = resolveRoomDaylight(daylight), key = `${phase}:${weather}:${cx}:${cy}:${cz}`;
      const step = Math.floor(clock * (graphics === 'illustrated' ? 8 : 12));
      if (key === previousKey && step === last) return;
      previousKey = key; last = step;
      const motionClock = moving ? clock : lastMotionClock;
      const night = phase === 'night', sunset = phase === 'sunset', wet = weather === 'rain';
      const sky = night ? 0x1b2a47 : wet ? 0xa9b4ba : sunset ? 0xf0b98a : 0xcfe2ea;
      // The forest HDR suits clear daylight only; other moods need a visible sky so the windows change with them.
      paintSky(night ? [0x050b1a, 0x13213b, sky] : wet ? [0x6f7e89, 0x95a3ab, sky] : sunset ? [0x46507f, 0xd98d72, sky] : [0x5f9bd0, 0x9fc6e2, sky]);
      scene.environment = distantLandscape && !night && !wet ? distantLandscape : null;
      scene.environmentIntensity = .35;
      scene.background = skyTexture; scene.backgroundIntensity = park ? 1 : .9;
      scene.fog = park ? new THREE.Fog(sky,wet?90:195,wet?390:720) : new THREE.Fog(sky, wet ? 35 : 65, 170);
      park?.update(night,sunset);
      stars.visible = night && !wet;
      hemisphere.intensity = night ? .16 : wet ? 1.2 : sunset ? 1.3 : 2; hemisphere.color.set(night ? 0x6f86b0 : sunset ? 0xffd9b8 : 0xeaf4ff);
      sun.intensity = night ? .18 : wet ? .6 : sunset ? 2 : 2.5; sun.color.set(night ? 0x8eb8ea : sunset ? 0xff9f5a : 0xffedcc);
      sun.position.set(-20, night ? 30 : sunset ? 7 : 30, 15);
      lit.emissiveIntensity = night ? 1.6 : sunset ? .6 : 0;
      airfieldLights.forEach(lamp => { lamp.emissiveIntensity = night ? 1.15 : wet ? .68 : sunset ? .45 : .03; });
      (ground.material as THREE.MeshStandardMaterial).roughness = wet ? .28 : .85;
      trees.rotation.z = Math.sin(motionClock * .28) * .006;
      clouds.position.x = Math.sin(motionClock * .012) * 10;
      cloudMaterial.color.set(night ? 0x56627c : wet ? 0xaab4bb : sunset ? 0xffcfae : 0xffffff); cloudMaterial.opacity = night ? .5 : wet ? .95 : .9;
      if (airport) {
        transit.position.x = -sceneryTravel(motionClock, 1.8, 60);
        baggageTrain?.position.set(sceneryTravel(motionClock, 1.3, 31), 0, -12.5);
        if (departure) {
          const progress = ((motionClock + 12) % 80) / 80;
          const climb = Math.max(0, progress - .38);
          departure.position.set(160 - progress * 320, climb * Math.min(1, climb / .065) * 40, -57);
          departure.rotation.z = -.09 * Math.min(1, climb / .04);
        }
      }
      traffic.forEach((car, i) => { const direction = i % 2 ? -1 : 1; car.position.set(direction * sceneryTravel(motionClock, 4 + i % 3, i * 23), 0, streetZ + (i % 2 ? -2 : 2)); });
      walkers.forEach((person, i) => { person.position.set((i % 2 ? -1 : 1) * sceneryTravel(motionClock, .65, i * 16), 0, streetZ - 5.8 - i % 2 * 1.2); person.rotation.z = Math.sin(motionClock * 5 + i) * .025; });
      rain.visible = wet; rain.position.y = -(motionClock * 6 % 4);
      lastMotionClock = motionClock;
      const previous = renderer.getRenderTarget();
      try { renderer.setRenderTarget(target); renderer.render(scene, camera); }
      finally { renderer.setRenderTarget(previous); }
    },
    dispose() { if (stopped) return; stopped = true; restores.forEach(restore => restore()); resources.forEach(resource => resource.dispose()); scene.clear(); },
  };
}
