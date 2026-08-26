export interface SSTGridPoint {
  lat: number;
  lon: number;
  sst: number;
}

export interface BoundingBox {
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
}

export interface SSTStats {
  min: number | null;
  max: number | null;
  mean: number | null;
  count: number;
}

export interface SSTResponse {
  variable: string;
  units: string;
  timestamp: string | null;
  data_source: string;
  bbox: {
    min_lat: number;
    max_lat: number;
    min_lon: number;
    max_lon: number;
  };
  stats: SSTStats;
  grid: SSTGridPoint[];
}

export interface SalinityGridPoint {
  lat: number;
  lon: number;
  salinity: number;
}

export interface SalinityResponse {
  variable: string;
  units: string;
  timestamp: string | null;
  data_source: string;
  bbox: {
    min_lat: number;
    max_lat: number;
    min_lon: number;
    max_lon: number;
  };
  stats: {
    min: number;
    max: number;
    mean: number;
    count: number;
  };
  grid: SalinityGridPoint[];
}

export interface ChlorophyllGridPoint {
  lat: number;
  lon: number;
  chlorophyll: number;
}

export interface ChlorophyllResponse {
  variable: string;
  units: string;
  timestamp: string | null;
  data_source: string;
  bbox: {
    min_lat: number;
    max_lat: number;
    min_lon: number;
    max_lon: number;
  };
  stats: {
    min: number;
    max: number;
    mean: number;
    count: number;
  };
  grid: ChlorophyllGridPoint[];
}

export interface CurrentVector {
  lat: number;
  lon: number;
  u: number;
  v: number;
  speed: number;
  heading: number;
}

export interface CurrentsResponse {
  variable: string;
  units: string;
  timestamp: string | null;
  data_source: string;
  bbox: {
    min_lat: number;
    max_lat: number;
    min_lon: number;
    max_lon: number;
  };
  stats: {
    min: number;
    max: number;
    mean: number;
    count: number;
  };
  vectors: CurrentVector[];
}

export interface ArgoProfile {
  profile_id: string;
  float_id: string;
  timestamp: string | null;
  latitude: number;
  longitude: number;
  depth: number;
  temperature: number | null;
  salinity: number | null;
  min_depth: number | null;
  max_depth: number | null;
  total_levels: number;
  surface_temp: number | null;
  surface_salinity: number | null;
  data_source: string;
}

export interface DepthLevel {
  depth: number;
  temperature: number | null;
  salinity: number | null;
}

export interface ArgoProfileDetail {
  profile_id: string;
  float_id: string;
  timestamp: string | null;
  latitude: number;
  longitude: number;
  data_source: string;
  total_levels: number;
  levels: DepthLevel[];
}

export interface ObservationsResponse {
  count: number;
  target_depth: number;
  bbox: {
    min_lat: number;
    max_lat: number;
    min_lon: number;
    max_lon: number;
  };
  profiles: ArgoProfile[];
}

export interface ModelComparisonData {
  source: string;
  variable: string;
  value: number;
  unit: string;
  latitude: number;
  longitude: number;
  timestamp: string | null;
  distance_km: number;
}

export interface ObservationComparisonData {
  source: string;
  variable: string;
  profile_id: string;
  float_id: string;
  value: number | null;
  unit: string;
  salinity: number | null;
  depth: number;
  latitude: number;
  longitude: number;
  timestamp: string | null;
  distance_km: number;
}

export interface DeltaComparisonData {
  difference: number | null;
  absolute_difference: number | null;
  percent_difference: number | null;
  analysis: string;
}

export interface ComparisonResponse {
  query: {
    lat: number;
    lon: number;
    depth: number;
    profile_id?: string;
  };
  model: ModelComparisonData;
  observation: ObservationComparisonData;
  comparison: DeltaComparisonData;
}

export type VariableType = 'sst' | 'salinity' | 'chlorophyll' | 'currents';

export interface HoveredPoint {
  lat: number;
  lon: number;
  value: number;
  variable: VariableType;
  units: string;
  screenX: number;
  screenY: number;
}
