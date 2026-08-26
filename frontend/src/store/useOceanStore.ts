import { create } from 'zustand';
import type {
  VariableType,
  BoundingBox,
  SSTResponse,
  SalinityResponse,
  ChlorophyllResponse,
  CurrentsResponse,
  HoveredPoint,
  ArgoProfile,
  ArgoProfileDetail,
  ObservationsResponse,
  ComparisonResponse
} from '../types/ocean';

export interface TimelineData {
  sst_timestamps: string[];
  latest_sst_time: string | null;
  argo_time_span: {
    start: string | null;
    end: string | null;
    total_cycles: number;
  };
  depth_range: {
    min: number;
    max: number;
    standard_layers: number[];
  };
}

interface OceanState {
  // Variable Selection
  selectedVariable: VariableType;
  setSelectedVariable: (variable: VariableType) => void;

  // Spatial Bounds
  bbox: BoundingBox;
  setBBox: (bbox: BoundingBox) => void;

  // Depth & Time Dimensions (Phase 4)
  selectedDepth: number;
  setSelectedDepth: (depth: number) => void;
  selectedTime: string | null;
  setSelectedTime: (time: string | null) => void;
  timelineData: TimelineData | null;
  fetchTimeline: () => Promise<void>;

  // Multi-Variable Ocean Data Layers (Phase 6)
  sstData: SSTResponse | null;
  salinityData: SalinityResponse | null;
  chlorophyllData: ChlorophyllResponse | null;
  currentsData: CurrentsResponse | null;
  isLoading: boolean;
  error: string | null;
  fetchVariableData: () => Promise<void>;
  fetchSSTData: () => Promise<void>;
  fetchSalinityData: () => Promise<void>;
  fetchChlorophyllData: () => Promise<void>;
  fetchCurrentsData: () => Promise<void>;

  // Real In-situ Argo Observations
  observations: ArgoProfile[];
  isObservationsLoading: boolean;
  observationsError: string | null;
  selectedProfileId: string | null;
  selectedProfileDetail: ArgoProfileDetail | null;
  isDetailLoading: boolean;
  showMarkers: boolean;
  toggleShowMarkers: () => void;
  fetchObservations: () => Promise<void>;
  selectProfile: (profileId: string | null) => Promise<void>;
  clearSelectedProfile: () => void;

  // Model vs Observation Comparison (Phase 5)
  comparisonData: ComparisonResponse | null;
  isComparisonLoading: boolean;
  comparisonError: string | null;
  fetchComparison: (lat: number, lon: number, depth?: number, profileId?: string) => Promise<void>;
  activePanelTab: 'details' | 'comparison';
  setActivePanelTab: (tab: 'details' | 'comparison') => void;

  // Interaction State
  hoveredPoint: HoveredPoint | null;
  setHoveredPoint: (point: HoveredPoint | null) => void;

  // 3D Scene Controls
  wireframe: boolean;
  setWireframe: (wireframe: boolean) => void;
  toggleWireframe: () => void;
  waveAnimation: boolean;
  toggleWaveAnimation: () => void;
  cameraResetTrigger: number;
  triggerCameraReset: () => void;
}

export const useOceanStore = create<OceanState>((set, get) => ({
  selectedVariable: 'sst',
  setSelectedVariable: (selectedVariable) => {
    set({ selectedVariable });
    get().fetchVariableData();
  },

  bbox: {
    minLat: 5.0,
    maxLat: 20.0,
    minLon: 75.0,
    maxLon: 95.0,
  },
  setBBox: (bbox) => set({ bbox }),

  // Phase 4: Depth & Time State
  selectedDepth: 0,
  setSelectedDepth: (depth: number) => {
    set({ selectedDepth: depth });
    get().fetchObservations();
    const { selectedProfileDetail, comparisonData } = get();
    if (selectedProfileDetail) {
      get().fetchComparison(
        selectedProfileDetail.latitude,
        selectedProfileDetail.longitude,
        depth,
        selectedProfileDetail.profile_id
      );
    } else if (comparisonData) {
      get().fetchComparison(comparisonData.query.lat, comparisonData.query.lon, depth);
    }
  },

  selectedTime: null,
  setSelectedTime: (time: string | null) => {
    set({ selectedTime: time });
    get().fetchVariableData();
    get().fetchObservations();
    const { comparisonData } = get();
    if (comparisonData) {
      get().fetchComparison(
        comparisonData.query.lat,
        comparisonData.query.lon,
        get().selectedDepth,
        comparisonData.query.profile_id
      );
    }
  },

  timelineData: null,
  fetchTimeline: async () => {
    try {
      const resp = await fetch('/api/ocean/timeline');
      if (resp.ok) {
        const data: TimelineData = await resp.json();
        set({
          timelineData: data,
          selectedTime: get().selectedTime || data.latest_sst_time,
        });
      }
    } catch (err) {
      console.error('Failed to fetch timeline data:', err);
    }
  },

  // Multi-Variable Ocean Data State
  sstData: null,
  salinityData: null,
  chlorophyllData: null,
  currentsData: null,
  isLoading: false,
  error: null,

  fetchVariableData: async () => {
    const { selectedVariable } = get();
    if (selectedVariable === 'sst') {
      await get().fetchSSTData();
    } else if (selectedVariable === 'salinity') {
      await get().fetchSalinityData();
    } else if (selectedVariable === 'chlorophyll') {
      await get().fetchChlorophyllData();
    } else if (selectedVariable === 'currents') {
      await get().fetchCurrentsData();
    }
  },

  fetchSSTData: async () => {
    const { bbox, selectedTime } = get();
    set({ isLoading: true, error: null });

    try {
      const params = new URLSearchParams({
        min_lat: bbox.minLat.toString(),
        max_lat: bbox.maxLat.toString(),
        min_lon: bbox.minLon.toString(),
        max_lon: bbox.maxLon.toString(),
      });

      if (selectedTime) {
        params.append('time', selectedTime);
      }

      const response = await fetch(`/api/ocean/sst?${params.toString()}`);
      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status}`);
      }

      const data: SSTResponse = await response.json();
      set({ sstData: data, isLoading: false });
    } catch (err: any) {
      console.error('Failed to fetch SST data:', err);
      set({
        error: err.message || 'Failed to fetch SST data',
        isLoading: false,
      });
    }
  },

  fetchSalinityData: async () => {
    const { bbox, selectedTime } = get();
    set({ isLoading: true, error: null });
    try {
      const params = new URLSearchParams({
        min_lat: bbox.minLat.toString(),
        max_lat: bbox.maxLat.toString(),
        min_lon: bbox.minLon.toString(),
        max_lon: bbox.maxLon.toString(),
      });
      if (selectedTime) params.append('time', selectedTime);
      const resp = await fetch(`/api/ocean/salinity?${params.toString()}`);
      if (resp.ok) {
        const data: SalinityResponse = await resp.json();
        set({ salinityData: data, isLoading: false });
      }
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  fetchChlorophyllData: async () => {
    const { bbox, selectedTime } = get();
    set({ isLoading: true, error: null });
    try {
      const params = new URLSearchParams({
        min_lat: bbox.minLat.toString(),
        max_lat: bbox.maxLat.toString(),
        min_lon: bbox.minLon.toString(),
        max_lon: bbox.maxLon.toString(),
      });
      if (selectedTime) params.append('time', selectedTime);
      const resp = await fetch(`/api/ocean/chlorophyll?${params.toString()}`);
      if (resp.ok) {
        const data: ChlorophyllResponse = await resp.json();
        set({ chlorophyllData: data, isLoading: false });
      }
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  fetchCurrentsData: async () => {
    const { bbox, selectedTime } = get();
    set({ isLoading: true, error: null });
    try {
      const params = new URLSearchParams({
        min_lat: bbox.minLat.toString(),
        max_lat: bbox.maxLat.toString(),
        min_lon: bbox.minLon.toString(),
        max_lon: bbox.maxLon.toString(),
      });
      if (selectedTime) params.append('time', selectedTime);
      const resp = await fetch(`/api/ocean/currents?${params.toString()}`);
      if (resp.ok) {
        const data: CurrentsResponse = await resp.json();
        set({ currentsData: data, isLoading: false });
      }
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  // Observations State & Actions
  observations: [],
  isObservationsLoading: false,
  observationsError: null,
  selectedProfileId: null,
  selectedProfileDetail: null,
  isDetailLoading: false,
  showMarkers: true,
  toggleShowMarkers: () => set((state) => ({ showMarkers: !state.showMarkers })),

  fetchObservations: async () => {
    const { bbox, selectedDepth } = get();
    set({ isObservationsLoading: true, observationsError: null });

    try {
      const params = new URLSearchParams({
        min_lat: bbox.minLat.toString(),
        max_lat: bbox.maxLat.toString(),
        min_lon: bbox.minLon.toString(),
        max_lon: bbox.maxLon.toString(),
        depth: selectedDepth.toString(),
      });

      const response = await fetch(`/api/observations?${params.toString()}`);
      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status}`);
      }

      const data: ObservationsResponse = await response.json();
      set({ observations: data.profiles || [], isObservationsLoading: false });
    } catch (err: any) {
      console.error('Failed to fetch observations:', err);
      set({
        observationsError: err.message || 'Failed to fetch observations',
        isObservationsLoading: false,
      });
    }
  },

  selectProfile: async (profileId: string | null) => {
    if (!profileId) {
      set({ selectedProfileId: null, selectedProfileDetail: null, comparisonData: null });
      return;
    }

    set({ selectedProfileId: profileId, isDetailLoading: true });
    try {
      const response = await fetch(`/api/observations/${profileId}`);
      if (!response.ok) {
        throw new Error(`Failed to load profile ${profileId}`);
      }
      const detail: ArgoProfileDetail = await response.json();
      set({ selectedProfileDetail: detail, isDetailLoading: false });

      const currentDepth = get().selectedDepth;
      get().fetchComparison(detail.latitude, detail.longitude, currentDepth, profileId);
    } catch (err: any) {
      console.error('Error loading profile detail:', err);
      set({ isDetailLoading: false });
    }
  },

  clearSelectedProfile: () =>
    set({
      selectedProfileId: null,
      selectedProfileDetail: null,
      comparisonData: null,
    }),

  // Phase 5: Model vs Observation Comparison State & Actions
  comparisonData: null,
  isComparisonLoading: false,
  comparisonError: null,
  activePanelTab: 'comparison',
  setActivePanelTab: (tab) => set({ activePanelTab: tab }),

  fetchComparison: async (lat: number, lon: number, depth: number = 0, profileId?: string) => {
    const { selectedTime } = get();
    set({ isComparisonLoading: true, comparisonError: null });

    try {
      const params = new URLSearchParams({
        lat: lat.toString(),
        lon: lon.toString(),
        depth: depth.toString(),
      });

      if (selectedTime) {
        params.append('time', selectedTime);
      }
      if (profileId) {
        params.append('profile_id', profileId);
      }

      const resp = await fetch(`/api/comparison?${params.toString()}`);
      if (!resp.ok) {
        throw new Error(`Comparison API returned HTTP ${resp.status}`);
      }

      const data: ComparisonResponse = await resp.json();
      set({ comparisonData: data, isComparisonLoading: false });
    } catch (err: any) {
      console.error('Failed to fetch comparison:', err);
      set({
        comparisonError: err.message || 'Comparison failed',
        isComparisonLoading: false,
      });
    }
  },

  hoveredPoint: null,
  setHoveredPoint: (hoveredPoint) => set({ hoveredPoint }),

  wireframe: false,
  setWireframe: (wireframe) => set({ wireframe }),
  toggleWireframe: () => set((state) => ({ wireframe: !state.wireframe })),

  waveAnimation: true,
  toggleWaveAnimation: () => set((state) => ({ waveAnimation: !state.waveAnimation })),

  cameraResetTrigger: 0,
  triggerCameraReset: () => set((state) => ({ cameraResetTrigger: state.cameraResetTrigger + 1 })),
}));
