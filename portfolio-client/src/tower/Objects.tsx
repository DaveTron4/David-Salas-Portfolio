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
