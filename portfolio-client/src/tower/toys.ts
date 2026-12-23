import * as THREE from "three";

/* Shapes shared by the small glazed figures. */

type Triple = [number, number, number];

/** Ball stretched and turned into place. */
export const blob = (at: Triple, size: Triple, turn: Triple = [0, 0, 0]) =>
  new THREE.SphereGeometry(1, 22, 16).applyMatrix4(
    new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size)),
  );

/** Outline given as [radius, height], rounded off. */
export const outline = (points: readonly (readonly number[])[], steps = 44) =>
  new THREE.CatmullRomCurve3(points.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, "centripetal")
    .getPoints(steps)
    .map(({ x, y }) => new THREE.Vector2(Math.max(0, x), y));

/**
 * A turned body in two halves. The picture on the front is projected straight on, and covers `wide` to
 * either side of the middle and the heights from `low` to `high`. The back stays plain.
 */
export function halves(line: THREE.Vector2[], { wide, low, high, flat = 1 }: { wide: number; low: number; high: number; flat?: number }) {
  const front = new THREE.LatheGeometry(line, 48, -Math.PI / 2, Math.PI).scale(1, 1, flat);
  const { position, uv } = front.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / (wide * 2) + 0.5, (position.getY(i) - low) / (high - low));
  return { front, back: new THREE.LatheGeometry(line, 40, Math.PI / 2, Math.PI).scale(1, 1, flat) };
}
