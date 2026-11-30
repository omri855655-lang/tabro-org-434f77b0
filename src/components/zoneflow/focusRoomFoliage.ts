import * as THREE from 'three';

// Shape each leaf around a raised midrib; the two halves catch window light differently.
export function buildRoomPlant(palm: boolean, stone: boolean) {
  const root = new THREE.Group();
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  const leafCount = palm ? 27 : 20, steps = 10;
  for (let i = 0; i < leafCount; i++) {
    const angle = i * 2.39996, c = Math.cos(angle), s = Math.sin(angle);
    const level = (i % 7) / 6, reach = (.45 + .39 * level) * (palm ? 1.14 : .9);
    const baseY = .56 + i / leafCount * (palm ? .27 : .72);
    const rise = (palm ? 1.46 : .77) + (1 - level) * .58;
    const shade = new THREE.Color([0x354f36, 0x58704b, 0x495f37, 0x788154][i % 4]);
    const first = positions.length / 3;
    for (let j = 0; j <= steps; j++) {
      const t = j / steps, blade = Math.sin(t * Math.PI);
      const width = .004 + (palm ? .057 : .15) * blade * Math.min(1, t * 5);
      const r = reach * t ** 1.45, y = baseY + rise * t - (palm ? .84 : .48) * t ** 3;
      for (const edge of [-1, 0, 1]) {
        positions.push(c * r - s * width * edge, y + (edge === 0 ? width * .35 : 0), s * r + c * width * edge);
        const light = .73 + .22 * t + (edge === 0 ? .13 : 0);
        colors.push(shade.r * light, shade.g * light, shade.b * light);
      }
      if (j) for (const side of [0, 1]) {
        const a = first + (j - 1) * 3 + side;
        indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
      }
    }
  }
  const leaves = new THREE.BufferGeometry();
  leaves.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  leaves.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  leaves.setIndex(indices); leaves.computeVertexNormals();
  const green = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .67 });
  const vessel = new THREE.LatheGeometry([[.21,.025],[.24,.04],[.32,.53],[.35,.55],[.35,.61],[.308,.61],[.3,.55]]
    .map(([x,y]) => new THREE.Vector2(x,y)), 28);
  const glaze = new THREE.MeshStandardMaterial({ color: stone ? 0xb8afa0 : 0x9d6851, roughness: stone ? .84 : .54 });
  const earth = new THREE.CylinderGeometry(.307,.3,.025,24);
  const loam = new THREE.MeshStandardMaterial({ color: 0x392a21, roughness: 1 });
  const soil = new THREE.Mesh(earth, loam); soil.position.y = .56;
  const stems = new THREE.CylinderGeometry(.016,.032,.8,6);
  const stem = new THREE.Mesh(stems, loam); stem.position.y = .96;
  root.add(new THREE.Mesh(vessel, glaze), soil, stem, new THREE.Mesh(leaves, green));
  root.children.forEach(part => { part.castShadow = true; part.receiveShadow = true; });
  return { root, dispose() {
    root.removeFromParent(); [vessel, earth, stems, leaves, glaze, loam, green].forEach(part => part.dispose());
  } };
}
