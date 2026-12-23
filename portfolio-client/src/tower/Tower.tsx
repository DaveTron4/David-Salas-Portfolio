import { memo, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { cds } from "./cds";
import { columnGeometry, kit } from "./kit";
import {
  approach,
  BAY_X,
  BUTTON_X,
  EJECT,
  FEET,
  frameStep,
  FRONT,
  MODULE_H,
  MODULES,
  moved,
  slotY,
  smooth,
  TOWER_POS,
  TOWER_YAW,
} from "./layout";
import Part, { Pressable } from "./Part";

function EjectButton({ pressed, onPress }: { pressed: boolean; onPress: () => void }) {
  const [hover, setHover] = useState(false);
  const material = hover ? kit.buttonHover : kit.button;
  return (
    <group position={[BUTTON_X - 0.02, 0, FRONT + 0.052]}>
      {/* Shadow gap around the button */}
      <Part size={[0.31, 0.136, 0.02]} bevel={0.006} material={kit.interior} castShadow={false} />
      <Pressable position-z={pressed ? 0.012 : 0.034} onPress={onPress} onHover={setHover}>
        <Part size={[0.29, 0.116, 0.05]} bevel={0.02} material={material} />
        {[-0.022, 0.022].map((y) => (
          <Part key={y} size={[0.22, 0.014, 0.014]} bevel={0.006} position={[0, y, 0.026]} material={material} />
        ))}
      </Pressable>
    </group>
  );
}

function Tray({ out, reducedMotion }: { out: boolean; reducedMotion: boolean }) {
  const ref = useRef<Group>(null!);
  const t = useRef(0);
  useFrame((state, delta) => {
    const target = out ? 1 : 0;
    if (t.current === target) return;
    t.current = approach(t.current, target, frameStep(delta, reducedMotion) / 0.45);
    ref.current.position.z = smooth(t.current) * EJECT;
    moved(state, "station");
  });
  return (
    <group ref={ref}>
      <Part size={[1.31, 0.016, 1.48]} bevel={0.004} position={[0, -0.064, 0.05]} material={kit.tray} />
      {[-1, 1].map((side) => (
        <Part
          key={side}
          size={[0.018, 0.055, 1.46]}
          bevel={0.004}
          position={[side * 0.65, -0.04, 0.05]}
          material={kit.tray}
        />
      ))}
      <Part size={[1.316, 0.058, 0.03]} bevel={0.008} position={[0, -0.05, FRONT]} material={kit.tray} />
      <Part size={[0.42, 0.014, 0.012]} bevel={0.004} position={[0, -0.05, FRONT + 0.016]} material={kit.tray} />
    </group>
  );
}

function Module({ y }: { y: number }) {
  const column = useMemo(() => columnGeometry(0.49, 0.93, -0.8, FRONT, MODULE_H - 0.012), []);
  useEffect(() => () => column.dispose(), [column]);
  return (
    <group position-y={y}>
      <Part size={[0.085, MODULE_H - 0.012, 1.62]} bevel={0.014} position={[-0.8875, MODULE_H / 2, 0]} material={kit.casing} />
      <Part size={[1.42, 0.05, 1.6]} position={[-0.2, 0.031, 0]} material={kit.casing} />
      <Part size={[1.42, 0.05, 1.6]} position={[-0.2, MODULE_H - 0.031, 0]} material={kit.casing} />
      <Part size={[1.4, MODULE_H - 0.06, 0.03]} position={[BAY_X, MODULE_H / 2, -0.77]} material={kit.interior} />
      <Part size={[0.012, MODULE_H - 0.1, 1.5]} position={[-0.842, MODULE_H / 2, -0.03]} material={kit.interior} />
      <Part size={[0.012, MODULE_H - 0.1, 1.5]} position={[0.488, MODULE_H / 2, -0.03]} material={kit.interior} />
      <mesh geometry={column} position-y={0.006} material={kit.casing} castShadow receiveShadow />
      {/* Moulded grooves on the outer side */}
      {[-0.5, -0.42, -0.34, -0.26].map((z) => (
        <Part key={z} size={[0.006, MODULE_H - 0.5, 0.02]} bevel={0.002} position={[0.9285, MODULE_H / 2, z]} material={kit.interior} />
      ))}
    </group>
  );
}

function Tower({
  out,
  toggleTray,
  reducedMotion,
}: {
  out: ReadonlySet<number>;
  toggleTray: (i: number) => void;
  reducedMotion: boolean;
}) {
  return (
    <group position={TOWER_POS} rotation-y={TOWER_YAW}>
      {Array.from({ length: MODULES }, (_, m) => (
        <Module key={m} y={m * MODULE_H} />
      ))}
      <Part size={[1.88, 0.045, 1.72]} bevel={0.014} position={[0, MODULES * MODULE_H + 0.02, 0.01]} material={kit.casingDark} />
      {[-0.78, 0.78].flatMap((x) =>
        [-0.66, 0.66].map((z) => (
          <mesh key={`${x}${z}`} position={[x, -FEET / 2, z]} material={kit.blackPlastic} castShadow>
            <cylinderGeometry args={[0.08, 0.07, FEET, 24]} />
          </mesh>
        )),
      )}
      {cds.map((cd, i) => (
        <group key={cd.id} position-y={slotY(i)}>
          <group position-x={BAY_X}>
            <Tray out={out.has(i)} reducedMotion={reducedMotion} />
          </group>
          <EjectButton pressed={out.has(i)} onPress={() => toggleTray(i)} />
        </group>
      ))}
    </group>
  );
}

export default memo(Tower);
