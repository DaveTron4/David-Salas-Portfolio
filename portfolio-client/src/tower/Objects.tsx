import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { models, type PropModel } from "./models";

/** Scanned object at its real size. */
export function Thing({ model, ...props }: { model: PropModel; position: [number, number, number]; "rotation-y"?: number; scale?: number }) {
  return (
    <group {...props}>
      {models[model].map(({ name, geometry, material }) => (
        <mesh key={name} geometry={geometry} material={material} castShadow receiveShadow />
      ))}
    </group>
  );
}

/** Where the hands of the scan point, in turns past twelve. */
const SCANNED = { hour: 10 / 12 + 9 / 720, minute: 9.4 / 60, second: 28.5 / 60 };

/** Wall clock that tells the visitor's time. */
export function Clock({ position }: { position: [number, number, number] }) {
  const hands = useRef<Record<string, THREE.Mesh | null>>({});
  useFrame(() => {
    const now = new Date();
    const [h, m, s] = [now.getHours(), now.getMinutes(), now.getSeconds()];
    const turn = (name: keyof typeof SCANNED, at: number) => {
      const hand = hands.current[name];
      if (hand) hand.rotation.z = -(at - SCANNED[name]) * Math.PI * 2;
    };
    turn("hour", (h % 12) / 12 + m / 720);
    turn("minute", m / 60 + s / 3600);
    turn("second", s / 60);
  });
  return (
    <group position={position}>
      {models.clock.map(({ name, geometry, material }) => {
        const hand = name.includes("minute") ? "minute" : name.includes("second") ? "second" : name.includes("hour") ? "hour" : null;
        return (
          <mesh
            key={name}
            ref={(mesh) => {
              if (hand) hands.current[hand] = mesh;
            }}
            geometry={geometry}
            material={material}
            castShadow={!hand}
            receiveShadow
          />
        );
      })}
    </group>
  );
}
