import React, { useRef, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Grid } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { OceanSurface } from './OceanSurface';
import { ObservationMarkers } from './ObservationMarkers';
import { CurrentFlowField } from './CurrentFlowField';
import { useOceanStore } from '../store/useOceanStore';

const SceneContent: React.FC = () => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const cameraResetTrigger = useOceanStore((s) => s.cameraResetTrigger);

  // Reset camera when trigger changes
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
  }, [cameraResetTrigger]);

  return (
    <>
      {/* Dynamic Camera */}
      <PerspectiveCamera
        makeDefault
        position={[0, 16, 22]}
        fov={45}
        near={0.1}
        far={1000}
      />

      {/* Orbit Controls with full rotate / zoom / pan support */}
      <OrbitControls
        ref={controlsRef}
        enableRotate={true}
        enableZoom={true}
        enablePan={true}
        enableDamping={true}
        dampingFactor={0.06}
        maxPolarAngle={Math.PI / 2 - 0.05} // Prevent camera from dipping below seafloor
        minDistance={5}
        maxDistance={60}
        target={[0, 0, 0]}
      />

      {/* Environmental Lighting */}
      <ambientLight intensity={0.8} />
      <directionalLight
        position={[20, 30, 15]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />
      <pointLight position={[-15, 10, -10]} intensity={0.6} color="#38bdf8" />
      <pointLight position={[15, -2, 10]} intensity={0.4} color="#0284c7" />

      {/* Spatial Reference Grid & Indian Ocean Bathymetric Frame */}
      <Grid
        position={[0, -2.55, 0]}
        args={[30, 30]}
        cellSize={2}
        cellThickness={0.8}
        cellColor="#0c4a6e"
        sectionSize={5}
        sectionThickness={1.2}
        sectionColor="#0284c7"
        fadeDistance={50}
        fadeStrength={1.5}
      />

      {/* 3D Ocean Surface Mesh with Real Dynamic Variable Mapping */}
      <OceanSurface width={20} depth={15} segments={90} />

      {/* Animated 3D Current Velocity Streamlines */}
      <CurrentFlowField width={20} depth={15} />

      {/* Real In-Situ Argo Float 3D Observation Markers */}
      <ObservationMarkers width={20} depth={15} />
    </>
  );
};

export const OceanScene: React.FC = () => {
  return (
    <div className="w-full h-full relative select-none bg-radial from-slate-950 via-slate-900 to-black">
      <Canvas
        shadows
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        }}
      >
        <SceneContent />
      </Canvas>
    </div>
  );
};
