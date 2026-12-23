import { useEffect, useMemo, type ComponentProps } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import type { Material } from "three";
import { boxGeometry } from "./kit";
import { BACK_CURSOR, setCursor } from "./layout";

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
  cursor = "pointer",
  ...props
}: { onPress: () => void; cursor?: string; onHover?: (hover: boolean) => void } & ComponentProps<"group">) {
  return (
    <group
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onPress();
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setCursor(cursor);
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

/** Invisible surface around a close-up: the pointer becomes an arrow over it, and a click steps back. */
export function BackTo({ onBack, children, ...props }: { onBack: () => void } & ComponentProps<"mesh">) {
  // It disappears under the pointer, so nothing would reset the cursor
  useEffect(() => () => setCursor(""), []);
  return (
    <mesh
      onClick={(e) => {
        e.stopPropagation();
        onBack();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setCursor(BACK_CURSOR);
      }}
      onPointerOut={() => setCursor("")}
      {...props}
    >
      {children ?? <meshBasicMaterial visible={false} />}
    </mesh>
  );
}
