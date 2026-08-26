import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useOceanStore } from '../store/useOceanStore';
import { generateCanvasTexture, type GenericGridPoint } from '../utils/colormap';

interface OceanSurfaceProps {
  width?: number;   // X dimension (Lon span: 75° to 95° -> 20 units)
  depth?: number;   // Z dimension (Lat span: 5° to 20° -> 15 units)
  segments?: number;
}

export const OceanSurface: React.FC<OceanSurfaceProps> = ({
  width = 20,
  depth = 15,
  segments = 80,
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);

  const {
    selectedVariable,
    sstData,
    salinityData,
    chlorophyllData,
    currentsData,
    bbox,
    wireframe,
    waveAnimation,
    setHoveredPoint,
  } = useOceanStore();

  // Generate dynamic Canvas Texture for the selected variable
  const dynamicTexture = useMemo(() => {
    let points: GenericGridPoint[] = [];
    let minVal = 25.0;
    let maxVal = 31.0;

    if (selectedVariable === 'sst' && sstData?.grid) {
      points = sstData.grid.map((p) => ({ lat: p.lat, lon: p.lon, val: p.sst }));
      minVal = sstData.stats?.min ?? 25.0;
      maxVal = sstData.stats?.max ?? 31.0;
    } else if (selectedVariable === 'salinity' && salinityData?.grid) {
      points = salinityData.grid.map((p) => ({ lat: p.lat, lon: p.lon, val: p.salinity }));
      minVal = salinityData.stats?.min ?? 31.0;
      maxVal = salinityData.stats?.max ?? 36.5;
    } else if (selectedVariable === 'chlorophyll' && chlorophyllData?.grid) {
      points = chlorophyllData.grid.map((p) => ({ lat: p.lat, lon: p.lon, val: p.chlorophyll }));
      minVal = chlorophyllData.stats?.min ?? 0.05;
      maxVal = chlorophyllData.stats?.max ?? 2.5;
    } else if (selectedVariable === 'currents' && currentsData?.vectors) {
      points = currentsData.vectors.map((p) => ({ lat: p.lat, lon: p.lon, val: p.speed }));
      minVal = currentsData.stats?.min ?? 0.05;
      maxVal = currentsData.stats?.max ?? 1.2;
    }

    if (points.length === 0 && sstData?.grid) {
      points = sstData.grid.map((p) => ({ lat: p.lat, lon: p.lon, val: p.sst }));
    }

    return generateCanvasTexture(
      points,
      bbox.minLat,
      bbox.maxLat,
      bbox.minLon,
      bbox.maxLon,
      minVal,
      maxVal,
      selectedVariable,
      512,
      512
    );
  }, [selectedVariable, sstData, salinityData, chlorophyllData, currentsData, bbox]);

  // Update material texture when new dynamicTexture is generated
  useEffect(() => {
    if (materialRef.current && dynamicTexture) {
      materialRef.current.map = dynamicTexture;
      materialRef.current.needsUpdate = true;
    }
  }, [dynamicTexture]);

  // Clone base geometry positions for wave displacement animation
  const baseGeometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(width, depth, segments, segments);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, [width, depth, segments]);

  const originalPositions = useMemo(() => {
    return (baseGeometry.attributes.position.array as Float32Array).slice();
  }, [baseGeometry]);

  // Wave animation loop
  useFrame(({ clock }) => {
    if (!meshRef.current) return;

    const geo = meshRef.current.geometry as THREE.BufferGeometry;
    const posAttr = geo.attributes.position;
    const posArray = posAttr.array as Float32Array;
    const t = clock.getElapsedTime();

    if (waveAnimation) {
      for (let i = 0; i < posArray.length; i += 3) {
        const x = originalPositions[i];
        const z = originalPositions[i + 2];
        const wave1 = Math.sin(x * 0.4 + t * 1.2) * 0.12;
        const wave2 = Math.cos(z * 0.5 + t * 0.9) * 0.10;
        const wave3 = Math.sin((x + z) * 0.6 + t * 1.5) * 0.05;
        posArray[i + 1] = wave1 + wave2 + wave3;
      }
      posAttr.needsUpdate = true;
      geo.computeVertexNormals();
    } else {
      for (let i = 0; i < posArray.length; i += 3) {
        posArray[i + 1] = 0;
      }
      posAttr.needsUpdate = true;
    }
  });

  // Handle pointer hover to inspect real variable value at coordinates
  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (!e.point) return;

    const normX = (e.point.x + width / 2) / width;
    const normZ = (e.point.z + depth / 2) / depth;

    const lon = bbox.minLon + normX * (bbox.maxLon - bbox.minLon);
    const lat = bbox.maxLat - normZ * (bbox.maxLat - bbox.minLat);

    if (lon < bbox.minLon || lon > bbox.maxLon || lat < bbox.minLat || lat > bbox.maxLat) {
      return;
    }

    let val = 28.5;
    let units = '°C';

    if (selectedVariable === 'sst' && sstData?.grid) {
      units = '°C';
      let minDistSq = Infinity;
      for (const pt of sstData.grid) {
        const dLat = pt.lat - lat;
        const dLon = pt.lon - lon;
        const distSq = dLat * dLat + dLon * dLon;
        if (distSq < minDistSq) {
          minDistSq = distSq;
          val = pt.sst;
        }
      }
    } else if (selectedVariable === 'salinity' && salinityData?.grid) {
      units = 'PSU';
      let minDistSq = Infinity;
      for (const pt of salinityData.grid) {
        const dLat = pt.lat - lat;
        const dLon = pt.lon - lon;
        const distSq = dLat * dLat + dLon * dLon;
        if (distSq < minDistSq) {
          minDistSq = distSq;
          val = pt.salinity;
        }
      }
    } else if (selectedVariable === 'chlorophyll' && chlorophyllData?.grid) {
      units = 'mg/m³';
      let minDistSq = Infinity;
      for (const pt of chlorophyllData.grid) {
        const dLat = pt.lat - lat;
        const dLon = pt.lon - lon;
        const distSq = dLat * dLat + dLon * dLon;
        if (distSq < minDistSq) {
          minDistSq = distSq;
          val = pt.chlorophyll;
        }
      }
    } else if (selectedVariable === 'currents' && currentsData?.vectors) {
      units = 'm/s';
      let minDistSq = Infinity;
      for (const pt of currentsData.vectors) {
        const dLat = pt.lat - lat;
        const dLon = pt.lon - lon;
        const distSq = dLat * dLat + dLon * dLon;
        if (distSq < minDistSq) {
          minDistSq = distSq;
          val = pt.speed;
        }
      }
    }

    setHoveredPoint({
      lat: Number(lat.toFixed(2)),
      lon: Number(lon.toFixed(2)),
      value: Number(val.toFixed(2)),
      variable: selectedVariable,
      units,
      screenX: e.nativeEvent.clientX,
      screenY: e.nativeEvent.clientY,
    });
  };

  const handlePointerOut = () => {
    setHoveredPoint(null);
  };

  return (
    <mesh
      ref={meshRef}
      geometry={baseGeometry}
      onPointerMove={handlePointerMove}
      onPointerOut={handlePointerOut}
      receiveShadow
    >
      <meshStandardMaterial
        ref={materialRef}
        wireframe={wireframe}
        roughness={0.15}
        metalness={0.3}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
};
