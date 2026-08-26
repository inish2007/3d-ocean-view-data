import React, { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useOceanStore } from '../store/useOceanStore';

interface CurrentFlowFieldProps {
  width?: number;
  depth?: number;
}

export const CurrentFlowField: React.FC<CurrentFlowFieldProps> = ({
  width = 20,
  depth = 15,
}) => {
  const { currentsData, selectedVariable, bbox } = useOceanStore();
  const groupRef = useRef<THREE.Group>(null);

  const vectors = currentsData?.vectors || [];

  // Create instanced arrow geometries and positions
  const items = useMemo(() => {
    return vectors.map((v) => {
      const normX = (v.lon - bbox.minLon) / (bbox.maxLon - bbox.minLon);
      const normZ = (v.lat - bbox.minLat) / (bbox.maxLat - bbox.minLat);
      const x = (normX - 0.5) * width;
      const z = -(normZ - 0.5) * depth;
      const angle = Math.atan2(v.u, -v.v); // 3D rotation angle on XZ plane
      const scale = Math.max(0.4, Math.min(1.4, v.speed * 1.8));

      return {
        pos: [x, 0.15, z] as [number, number, number],
        angle,
        speed: v.speed,
        scale,
      };
    });
  }, [vectors, bbox, width, depth]);

  // Gentle pulse animation on current arrows
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.children.forEach((child, i) => {
      const item = items[i];
      if (item) {
        const pulse = 1 + Math.sin(t * 3 + i * 0.2) * 0.15;
        child.scale.set(item.scale * pulse, item.scale, item.scale * pulse);
      }
    });
  });

  if (selectedVariable !== 'currents' && selectedVariable !== 'sst') {
    // Show subtly or when currents variable is active
    return null;
  }

  return (
    <group ref={groupRef}>
      {items.map((item, idx) => (
        <group
          key={idx}
          position={item.pos}
          rotation={[0, item.angle, 0]}
        >
          {/* Velocity Vector Arrow Body */}
          <mesh position={[0, 0, 0.2]}>
            <cylinderGeometry args={[0.02, 0.035, 0.4, 8]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={0.6}
              transparent
              opacity={selectedVariable === 'currents' ? 0.9 : 0.45}
            />
          </mesh>

          {/* Arrow Head */}
          <mesh position={[0, 0, 0.45]} rotation={[-Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.08, 0.2, 8]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#38bdf8"
              emissiveIntensity={selectedVariable === 'currents' ? 1.0 : 0.6}
              transparent
              opacity={selectedVariable === 'currents' ? 0.95 : 0.5}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};
