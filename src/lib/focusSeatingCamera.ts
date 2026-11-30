type SeatPoint = { x: number; z: number };

// Fit both rows and the tops of their avatars from inside the room, below its ceiling.
export function seatingCamera(seats: SeatPoint[], ceiling: number, back: number, aspect: number, maxEye = 7) {
  const eye = Math.min(maxEye, ceiling - .65);
  const z = back - .7;
  const targetZ = (Math.min(...seats.map(s => s.z)) + Math.max(...seats.map(s => s.z))) / 2;
  const targetY = 1.2;
  const tilt = Math.atan2(eye - targetY, z - targetZ);
  const cos = Math.cos(tilt), sin = Math.sin(tilt);
  let tangent = 0;
  for (const seat of seats) for (const y of [0, 2.65]) for (const offset of [-1, 1]) {
    const forward = z - (seat.z + offset), up = y - eye;
    const depth = Math.max(.1, forward * cos - up * sin);
    tangent = Math.max(tangent, Math.abs(up * cos + forward * sin) / depth,
      (Math.abs(seat.x) + .8) / (Math.max(.1, aspect) * depth));
  }
  return { eye, z, targetY, targetZ, fov: Math.max(40, Math.atan(tangent * 1.08) * 360 / Math.PI) };
}
