import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { FontLoader, type FontData } from "three/examples/jsm/loaders/FontLoader.js";
import data from "./letters.json";
import { kit } from "./kit";
import { NAME_CAP, NAME_Y, WALL_Z } from "./layout";

/** Font size that gives capitals the height NAME_CAP. */
const SIZE = NAME_CAP / 0.7;
const SPACE = 0.2;
const LINE = NAME_CAP * 1.16;
/** Pairs whose slopes leave a hole at normal spacing, in font sizes. */
const KERNING: Record<string, number> = { AV: -0.045, VI: -0.004 };

/** The name as cut steel letters standing off the wall. */
export default function Letters({ stacked }: { stacked: boolean }) {
  const letters = useMemo(() => {
    const font = new FontLoader().parse(data as unknown as FontData);
    const glyphs = data.glyphs as Record<string, { ha: number }>;
    const lines = stacked ? ["DAVID", "SALAS"] : ["DAVID SALAS"];
    return lines.flatMap((line, row) => {
      let x = 0;
      const placed = [...line].map((char, i) => {
        const at = x;
        x += (char === " " ? SPACE : glyphs[char].ha / 1000 + (KERNING[char + line[i + 1]] ?? 0)) * SIZE;
        return { char, at };
      });
      const width = x;
      return placed
        .filter(({ char }) => char !== " ")
        .map(({ char, at }) => ({
          x: at - width / 2,
          y: NAME_Y + (lines.length - 1 - row) * LINE,
          geometry: new THREE.ExtrudeGeometry(font.generateShapes(char, SIZE), {
            depth: 0.15,
            curveSegments: 10,
            bevelSize: 0.01,
            bevelThickness: 0.012,
            bevelOffset: -0.01,
            bevelSegments: 2,
          }),
        }));
    });
  }, [stacked]);
  useEffect(() => () => letters.forEach(({ geometry }) => geometry.dispose()), [letters]);

  return (
    <group position-z={WALL_Z + 0.14}>
      {letters.map(({ x, y, geometry }, i) => (
        <mesh key={i} geometry={geometry} position={[x, y, 0]} material={kit.letters} castShadow receiveShadow />
      ))}
    </group>
  );
}
