import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { boxGeometry } from "./kit";

type Triple = [number, number, number];
export type Box = { size: Triple; at: Triple; bevel?: number; turn?: Triple };

/** Many parts of one material as a single mesh, which is far quicker to draw. */
export const mergeBoxes = (boxes: Box[]) =>
  mergeGeometries(
    boxes.map(({ size: [w, h, d], at, bevel = 0.008, turn = [0, 0, 0] }) =>
      boxGeometry(w, h, d, bevel).applyMatrix4(
        new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)).setPosition(...at),
      ),
    ),
  );

/** Straight round bars between pairs of points. */
export const mergeRods = (rods: { from: Triple; to: Triple; r: number }[], sides = 8) =>
  mergeGeometries(
    rods.map(({ from, to, r }) => {
      const a = new THREE.Vector3(...from);
      const along = new THREE.Vector3(...to).sub(a);
      const length = along.length();
      const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.clone().normalize());
      return new THREE.CylinderGeometry(r, r, length, sides)
        .applyQuaternion(turn)
        .translate(...a.addScaledVector(along, 0.5).toArray());
    }),
  );
