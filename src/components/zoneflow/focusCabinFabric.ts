import * as THREE from 'three';

// A single tile for all seat inserts. Mipmaps keep fine threads from shimmering at a distance.
export function cabinFabric(business: boolean) {
  const size = 64, pixels = new Uint8Array(size * size * 4);
  const base = business ? [124,105,91] : [63,88,107];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const yarn = (((x >> 2) + (y >> 2)) % 2 ? x : y) % 4;
    const thread = [8, 4, -4, -10][yarn] + ((x * 47 + y * 31) % 7 - 3);
    const stripe = business ? 0 : x % 32 < 2 ? 11 : 0;
    pixels.set([base[0]+thread+stripe, base[1]+thread+stripe, base[2]+thread+stripe, 255], (y*size+x)*4);
  }
  const map = new THREE.DataTexture(pixels, size, size);
  map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4,3); map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
  const material = new THREE.MeshStandardMaterial({ map, bumpMap:map, bumpScale:.004, roughness:.93 });
  return { material, dispose() { material.dispose(); map.dispose(); } };
}
