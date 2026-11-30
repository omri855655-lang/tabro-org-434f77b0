import assert from 'node:assert/strict';
import test from 'node:test';
import { Scene } from 'three';
import { buildRoomPlant } from '../src/components/zoneflow/focusRoomFoliage.ts';
import { cabinFabric } from '../src/components/zoneflow/focusCabinFabric.ts';

test('two planted silhouettes have finite geometry, four draws each and release their resources', () => {
  for (const palm of [false, true]) {
    const scene = new Scene(), plant = buildRoomPlant(palm, !palm);
    scene.add(plant.root); assert.equal(plant.root.children.length, 4);
    const seen = new Set();
    for (const mesh of plant.root.children) {
      assert.ok(mesh.geometry.getAttribute('position').array.every(Number.isFinite));
      seen.add(mesh.geometry); seen.add(mesh.material);
    }
    let released = 0;
    seen.forEach(part => part.addEventListener('dispose', () => released++));
    plant.dispose(); assert.equal(scene.children.length, 0); assert.equal(released, seen.size);
  }
});

test('economy and business use different mipmapped cloth tiles and dispose them on exit', () => {
  const standard = cabinFabric(false), premium = cabinFabric(true);
  assert.notDeepEqual(standard.material.map.image.data, premium.material.map.image.data);
  for (const fabric of [standard, premium]) {
    const texture = fabric.material.map; assert.ok(texture.generateMipmaps);
    let released = 0;
    for (const part of [texture, fabric.material]) part.addEventListener('dispose', () => released++);
    fabric.dispose(); assert.equal(released, 2);
  }
});
