import { useEffect, useState } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { kit } from "./kit";
import Part from "./Part";

const [W, H] = [6.2, 3.49];

/**
 * Video for the monitor. Save an MP4 in public/tower/ and put its address here, such as
 * "/tower/monitor.mp4". It plays silently in a loop. Until then the screen shows its wallpaper.
 */
const VIDEO: string = "";

/** Starts the video and returns its picture once there is one. */
function useVideo() {
  const [video, setVideo] = useState<THREE.VideoTexture | null>(null);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    if (!VIDEO) return;
    const element = document.createElement("video");
    Object.assign(element, { src: VIDEO, muted: true, loop: true, playsInline: true });
    const texture = new THREE.VideoTexture(element);
    texture.colorSpace = THREE.SRGBColorSpace;
    let next = 0;
    const draw = () => {
      invalidate();
      next = element.requestVideoFrameCallback?.(draw) ?? 0;
    };
    element.addEventListener("playing", () => {
      setVideo(texture);
      draw();
    }, { once: true });
    element.play().catch(() => {});
    return () => {
      element.cancelVideoFrameCallback?.(next);
      element.pause();
      element.removeAttribute("src");
      texture.dispose();
    };
  }, [invalidate]);
  return video;
}

/** Slim monitor with a light bar. Stands on y = 0. */
export default function Monitor({ position }: { position: [number, number, number] }) {
  const video = useVideo();
  return (
    <group position={position}>
      <Part size={[2.1, 0.05, 1.1]} bevel={0.02} position={[0, 0.025, -0.05]} material={kit.blackSteel} />
      <Part size={[0.5, 1.6, 0.14]} bevel={0.03} position={[0, 0.8, -0.3]} material={kit.blackSteel} />
      <group position={[0, 0.42 + H / 2, 0]}>
        <Part size={[W + 0.1, H + 0.12, 0.09]} bevel={0.03} material={kit.blackPlastic} />
        <Part size={[W * 0.6, H * 0.6, 0.16]} bevel={0.06} position={[0, -0.2, -0.1]} material={kit.blackPlastic} />
        <mesh position={[0, 0.01, 0.047]}>
          <planeGeometry args={[W, H]} />
          <meshStandardMaterial color="#000000" emissive="#ffffff" emissiveMap={video ?? kit.wallpaper} emissiveIntensity={0.72} roughness={0.35} />
        </mesh>
        {/* Light bar */}
        <mesh position={[0, H / 2 + 0.17, 0.1]} rotation-z={Math.PI / 2} material={kit.blackSteel} castShadow>
          <cylinderGeometry args={[0.09, 0.09, 4.9, 24]} />
        </mesh>
        <Part size={[0.4, 0.26, 0.3]} bevel={0.05} position={[0, H / 2 + 0.17, 0]} material={kit.blackPlastic} />
        <mesh position={[0, H / 2 + 0.085, 0.12]} rotation-x={Math.PI / 2}>
          <planeGeometry args={[4.6, 0.07]} />
          <meshBasicMaterial color={[2.4, 1.7, 1]} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}
