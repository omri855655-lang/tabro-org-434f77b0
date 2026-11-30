import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { FOCUS_SEATS } from '../src/lib/focusRoom.ts';
import { seatingCamera } from '../src/lib/focusSeatingCamera.ts';

test('seating view keeps the floor and seated participants inside the frame on phone and desktop', () => {
  for (const aspect of [.72, 1, 2.1]) for (const [height, back, xs, zs] of [
    [5, 13, .105, .32], [4.5, 10, .16, .22], [6.4, 10, .2, .22], [10, 10, .2, .22],
  ]) {
    const seats = FOCUS_SEATS.map(s => ({ x: (s.x - 50) * xs, z: (s.y - 28) * zs - 5.5 }));
    const shot = seatingCamera(seats, height, back, aspect);
    assert.ok(shot.eye < height && shot.z < back);
    const camera = new PerspectiveCamera(shot.fov, aspect, .08, 60);
    camera.position.set(0, shot.eye, shot.z);
    camera.lookAt(0, shot.targetY, shot.targetZ);
    camera.updateMatrixWorld();
    for (const {x, z} of seats) for (const y of [0, 2.65]) {
      const p = new Vector3(x, y, z).project(camera);
      assert.ok([p.x, p.y, p.z].every(v => Math.abs(v) < 1), 'seat outside the frame');
    }
  }
});
