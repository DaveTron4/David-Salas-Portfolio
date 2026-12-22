import { useEffect, useMemo, type ComponentProps } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import type { Material } from "three";
import { boxGeometry } from "./kit";
import { setCursor } from "./layout";

/** A box with a fine machined edge. */
export default function Part({
  size,
  bevel = 0.008,
  ...props
}: { size: [number, number, number]; bevel?: number; material?: Material } & ComponentProps<"mesh">) {
  const [w, h, d] = size;
  const geometry = useMemo(() => boxGeometry(w, h, d, bevel), [w, h, d, bevel]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} castShadow receiveShadow {...props} />;
}

/** Group that acts as a button. */
export function Pressable({
  onPress,
  onHover,
  ...props
}: { onPress: () => void; onHover?: (hover: boolean) => void } & ComponentProps<"group">) {
  return (
    <group
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onPress();
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setCursor("pointer");
        onHover?.(true);
      }}
      onPointerOut={() => {
        setCursor("");
        onHover?.(false);
      }}
      {...props}
    />
  );
}
