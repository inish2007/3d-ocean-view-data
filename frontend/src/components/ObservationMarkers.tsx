import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useOceanStore } from '../store/useOceanStore';
import type { ArgoProfile } from '../types/ocean';

interface MarkerProps {
  profile: ArgoProfile;
  position: [number, number, number];
  selectedDepth: number;
  isSelected: boolean;
  onSelect: (profileId: string) => void;
}

const SingleArgoMarker: React.FC<MarkerProps> = ({
  profile,
  position,
  selectedDepth,
  isSelected,
  onSelect,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  // Floating bob animation and beacon pulse
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    const offset = (profile.latitude * 10 + profile.longitude) % 10;
    groupRef.current.position.y = position[1] + Math.sin(t * 2 + offset) * 0.05;

    if (ringRef.current) {
      const scale = 1 + ((t * 1.5 + offset) % 1.5);
      ringRef.current.scale.set(scale, scale, 1);
      const ringMat = ringRef.current.material as THREE.MeshBasicMaterial;
      if (ringMat) {
        ringMat.opacity = Math.max(0, 0.7 - (scale - 1) * 0.5);
      }
    }
  });

  const markerColor = isSelected ? '#38bdf8' : hovered ? '#fbbf24' : '#f59e0b';
  const beaconColor = isSelected ? '#00f0ff' : hovered ? '#ffffff' : '#fde047';

  // Calculate vertical 3D depth sensor position
  // 0m -> 0, 2000m -> -2.2 units
  const depthOffset = -Math.min(2.3, (selectedDepth / 2000) * 2.2);

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(profile.profile_id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Expanding Sonar Pulse Ring */}
      <mesh
        ref={ringRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.15, 0]}
      >
        <ringGeometry args={[0.3, 0.45, 32]} />
        <meshBasicMaterial
          color={isSelected ? '#38bdf8' : '#f59e0b'}
          transparent
          opacity={0.6}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Mooring / Float Submerged Body */}
      <mesh position={[0, -0.3, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 0.5, 16]} />
        <meshStandardMaterial
          color="#0f172a"
          roughness={0.4}
          metalness={0.8}
        />
      </mesh>

      {/* Surface Buoy Collar (Fluorescent High-Vis Orange) */}
      <mesh position={[0, 0, 0]}>
        <torusGeometry args={[0.22, 0.08, 12, 24]} />
        <meshStandardMaterial
          color={markerColor}
          emissive={markerColor}
          emissiveIntensity={hovered || isSelected ? 0.8 : 0.3}
          roughness={0.2}
        />
      </mesh>

      {/* Antenna Mast */}
      <mesh position={[0, 0.32, 0]}>
        <cylinderGeometry args={[0.02, 0.03, 0.55, 8]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.1} />
      </mesh>

      {/* Glowing Antenna Satellite Beacon Tip */}
      <mesh position={[0, 0.62, 0]}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial
          color={beaconColor}
          emissive={beaconColor}
          emissiveIntensity={isSelected ? 2.5 : hovered ? 2.0 : 1.2}
          roughness={0.1}
        />
      </mesh>

      {/* Selected Halo Ring */}
      {isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
          <ringGeometry args={[0.5, 0.62, 32]} />
          <meshBasicMaterial color="#38bdf8" side={THREE.DoubleSide} transparent opacity={0.9} />
        </mesh>
      )}

      {/* Sub-Surface Depth Sensor Probe & Tether Line */}
      {selectedDepth > 0 && (
        <group>
          {/* Vertical Tether Cable */}
          <line>
            <bufferGeometry
              attach="geometry"
              onUpdate={(self) => {
                self.setFromPoints([
                  new THREE.Vector3(0, -0.3, 0),
                  new THREE.Vector3(0, depthOffset, 0),
                ]);
              }}
            />
            <lineBasicMaterial
              color={isSelected ? '#38bdf8' : '#38bdf8'}
              transparent
              opacity={0.7}
              linewidth={2}
            />
          </line>

          {/* CTD Sensor Payload at Depth */}
          <mesh position={[0, depthOffset, 0]}>
            <sphereGeometry args={[0.09, 16, 16]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={0.8}
            />
          </mesh>
        </group>
      )}

      {/* On-Hover 3D HTML Tooltip */}
      {(hovered || isSelected) && (
        <Html
          position={[0, 0.9, 0]}
          center
          distanceFactor={18}
          className="pointer-events-none"
        >
          <div className="bg-slate-950/95 backdrop-blur-md border border-sky-500/80 rounded-lg px-2.5 py-1.5 shadow-2xl text-[11px] text-white whitespace-nowrap min-w-[140px]">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1 mb-1">
              <span className="font-bold text-sky-400">Float #{profile.float_id}</span>
              <span className="text-[9px] bg-amber-500/20 text-amber-300 font-mono px-1 rounded">
                ARGO
              </span>
            </div>
            <div className="text-[10px] text-slate-300 space-y-0.5 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">Pos:</span>
                <span>{profile.latitude.toFixed(2)}°N, {profile.longitude.toFixed(2)}°E</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Depth:</span>
                <span className="text-sky-300 font-semibold">{profile.depth.toFixed(1)} m</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">In-situ Temp:</span>
                <span className="text-emerald-400 font-bold">
                  {profile.temperature != null ? `${profile.temperature.toFixed(2)} °C` : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Salinity:</span>
                <span className="text-sky-300">
                  {profile.salinity != null ? `${profile.salinity.toFixed(2)} PSU` : 'N/A'}
                </span>
              </div>
            </div>
          </div>
        </Html>
      )}
    </group>
  );
};

interface ObservationMarkersProps {
  width?: number;
  depth?: number;
}

export const ObservationMarkers: React.FC<ObservationMarkersProps> = ({
  width = 20,
  depth = 15,
}) => {
  const {
    observations,
    bbox,
    selectedDepth,
    selectedProfileId,
    selectProfile,
    showMarkers,
  } = useOceanStore();

  if (!showMarkers || !observations || observations.length === 0) {
    return null;
  }

  return (
    <group>
      {observations.map((p) => {
        // Map geographic Lat/Lon to 3D space
        const normX = (p.longitude - bbox.minLon) / (bbox.maxLon - bbox.minLon);
        const normZ = (p.latitude - bbox.minLat) / (bbox.maxLat - bbox.minLat);

        const x = (normX - 0.5) * width;
        const z = -(normZ - 0.5) * depth;
        const y = 0.25;

        return (
          <SingleArgoMarker
            key={p.profile_id}
            profile={p}
            position={[x, y, z]}
            selectedDepth={selectedDepth}
            isSelected={selectedProfileId === p.profile_id}
            onSelect={(id) => selectProfile(id)}
          />
        );
      })}
    </group>
  );
};
