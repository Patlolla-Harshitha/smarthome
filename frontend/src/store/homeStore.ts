import { create } from 'zustand';
import { useAuthStore } from './authStore';

export interface Room {
  id: number;
  name: string;
  icon: string;
  _count?: {
    devices: number;
  };
}

export interface Device {
  id: number;
  name: string;
  type: 'LIGHT' | 'THERMOSTAT' | 'CAMERA' | 'LOCK' | 'SENSOR' | 'SPEAKER';
  status: 'ONLINE' | 'OFFLINE';
  stateJson: string;
  roomId: number;
  room?: {
    id: number;
    name: string;
    icon: string;
  };
}

export interface SceneAction {
  id: number;
  sceneId: number;
  deviceId: number;
  targetStateJson: string;
  device?: {
    id: number;
    name: string;
    type: string;
  };
}

export interface Scene {
  id: number;
  name: string;
  icon: string;
  isActive: boolean;
  sceneActions: SceneAction[];
}

export interface Automation {
  id: number;
  name: string;
  triggerType: 'SENSOR' | 'TIME' | 'STATE';
  triggerConditionJson: string;
  actionTargetJson: string;
  isActive: boolean;
}

export interface AuditLog {
  id: number;
  action: string;
  createdAt: string;
  user?: {
    name: string;
    email: string;
    role: string;
  };
}

export interface EnergyData {
  chartData: any[];
  categoryData: any[];
  totalConsumptionKwh: number;
}

export interface Metrics {
  devices: {
    active: number;
    total: number;
  };
  rooms: number;
  activeGuests: number;
  co2SavedKg: number;
}

interface HomeState {
  rooms: Room[];
  devices: Device[];
  scenes: Scene[];
  automations: Automation[];
  logs: AuditLog[];
  energyData: EnergyData | null;
  metrics: Metrics | null;
  isLoading: boolean;
  error: string | null;
  
  fetchEverything: () => Promise<void>;
  controlDevice: (deviceId: number, stateUpdates: Record<string, any>) => Promise<boolean>;
  activateScene: (sceneId: number) => Promise<boolean>;
  toggleAutomation: (id: number) => Promise<boolean>;
  createAutomation: (name: string, triggerType: string, condJson: string, actionJson: string) => Promise<boolean>;
  deleteAutomation: (id: number) => Promise<boolean>;
  createRoom: (name: string, icon: string) => Promise<boolean>;
  deleteRoom: (id: number) => Promise<boolean>;
  createDevice: (name: string, type: string, roomId: number) => Promise<boolean>;
  deleteDevice: (id: number) => Promise<boolean>;
  generateGuestInvite: (name: string, hours: number) => Promise<any>;
  clearError: () => void;
}

const getAuthHeaders = () => {
  const token = useAuthStore.getState().token;
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };
};

export const useHomeStore = create<HomeState>((set, get) => ({
  rooms: [],
  devices: [],
  scenes: [],
  automations: [],
  logs: [],
  energyData: null,
  metrics: null,
  isLoading: false,
  error: null,

  clearError: () => set({ error: null }),

  fetchEverything: async () => {
    const token = useAuthStore.getState().token;
    if (!token) return;
    set({ isLoading: true, error: null });
    
    try {
      const headers = getAuthHeaders();
      
      const [roomsRes, devicesRes, scenesRes, automationsRes, logsRes, energyRes, metricsRes] = await Promise.all([
        fetch('/api/rooms', { headers }),
        fetch('/api/devices', { headers }),
        fetch('/api/scenes', { headers }),
        fetch('/api/automations', { headers }),
        fetch('/api/analytics/logs', { headers }),
        fetch('/api/analytics/energy', { headers }),
        fetch('/api/analytics/metrics', { headers }),
      ]);

      const [rooms, devices, scenes, automations, logs, energyData, metrics] = await Promise.all([
        roomsRes.json(),
        devicesRes.json(),
        scenesRes.json(),
        automationsRes.json(),
        logsRes.json(),
        energyRes.json(),
        metricsRes.json(),
      ]);

      set({
        rooms: Array.isArray(rooms) ? rooms : [],
        devices: Array.isArray(devices) ? devices : [],
        scenes: Array.isArray(scenes) ? scenes : [],
        automations: Array.isArray(automations) ? automations : [],
        logs: Array.isArray(logs) ? logs : [],
        energyData: energyData && !energyData.error ? energyData : null,
        metrics: metrics && !metrics.error ? metrics : null,
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: 'Failed to fetch home configurations.', isLoading: false });
    }
  },

  controlDevice: async (deviceId, stateUpdates) => {
    const devices = get().devices;
    const originalDevices = [...devices];
    
    // 1. Optimistic Update
    const updatedDevices = devices.map((d) => {
      if (d.id === deviceId) {
        const currentState = JSON.parse(d.stateJson);
        const newState = { ...currentState, ...stateUpdates };
        return { ...d, stateJson: JSON.stringify(newState) };
      }
      return d;
    });

    set({ devices: updatedDevices });

    // 2. Network Request
    try {
      const response = await fetch(`/api/devices/${deviceId}/control`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(stateUpdates),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Control action denied.');
      }

      // Sync exact response state
      set({
        devices: get().devices.map((d) => (d.id === deviceId ? data : d)),
      });

      // Quick reload analytics / logs in background
      fetch('/api/analytics/logs', { headers: getAuthHeaders() })
        .then(res => res.json())
        .then(logs => {
          if (Array.isArray(logs)) set({ logs });
        });
      fetch('/api/analytics/metrics', { headers: getAuthHeaders() })
        .then(res => res.json())
        .then(metrics => {
          if (!metrics.error) set({ metrics });
        });

      return true;
    } catch (err: any) {
      // Rollback
      set({ devices: originalDevices, error: err.message });
      return false;
    }
  },

  activateScene: async (sceneId) => {
    set({ isLoading: true });
    try {
      const response = await fetch(`/api/scenes/${sceneId}/activate`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to activate scene.');
      }

      // Re-fetch everything to sync states, logs, and energy graphs
      await get().fetchEverything();
      return true;
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      return false;
    }
  },

  toggleAutomation: async (id) => {
    try {
      const response = await fetch(`/api/automations/${id}/toggle`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to toggle rule.');
      }

      set({
        automations: get().automations.map((a) => (a.id === id ? data : a)),
      });
      return true;
    } catch (err: any) {
      set({ error: err.message });
      return false;
    }
  },

  createAutomation: async (name, triggerType, condJson, actionJson) => {
    try {
      const response = await fetch('/api/automations', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          name,
          triggerType,
          triggerConditionJson: condJson,
          actionTargetJson: actionJson,
          isActive: true,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to create automation.');
      }

      set({ automations: [...get().automations, data] });
      return true;
    } catch (err: any) {
      set({ error: err.message });
      return false;
    }
  },

  deleteAutomation: async (id) => {
    try {
      const response = await fetch(`/api/automations/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete automation.');
      }

      set({
        automations: get().automations.filter((a) => a.id !== id),
      });
      return true;
    } catch (err: any) {
      set({ error: err.message });
      return false;
    }
  },

  createRoom: async (name, icon) => {
    try {
      const response = await fetch('/api/rooms', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ name, icon }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to create room.');
      }

      set({ rooms: [...get().rooms, data] });
      return true;
    } catch (err: any) {
      set({ error: err.message });
      return false;
    }
  },

  deleteRoom: async (id) => {
    try {
      const response = await fetch(`/api/rooms/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete room.');
      }

      // Re-fetch since devices in that room will be deleted cascade in DB
      await get().fetchEverything();
      return true;
    } catch (err: any) {
      set({ error: err.message });
      return false;
    }
  },

  createDevice: async (name, type, roomId) => {
    try {
      // Default configurations for state based on device type
      let defaultState = {};
      if (type === 'LIGHT') {
        defaultState = { power: false, brightness: 80, color: '#ffffff' };
      } else if (type === 'THERMOSTAT') {
        defaultState = { power: false, mode: 'eco', temperature: 72, targetTemperature: 72 };
      } else if (type === 'LOCK') {
        defaultState = { locked: true };
      } else if (type === 'SPEAKER') {
        defaultState = { power: false, volume: 20, playing: false, track: 'Relaxing Instrumentals' };
      } else if (type === 'SENSOR') {
        defaultState = { temperature: 70, doorOpen: false };
      } else if (type === 'CAMERA') {
        defaultState = { power: true, recording: true, motionDetected: false };
      }

      const response = await fetch('/api/devices', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          name,
          type,
          status: 'ONLINE',
          stateJson: JSON.stringify(defaultState),
          roomId,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to create device.');
      }

      await get().fetchEverything(); // refresh with room relation
      return true;
    } catch (err: any) {
      set({ error: err.message });
      return false;
    }
  },

  deleteDevice: async (id) => {
    try {
      const response = await fetch(`/api/devices/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete device.');
      }

      await get().fetchEverything();
      return true;
    } catch (err: any) {
      set({ error: err.message });
      return false;
    }
  },

  generateGuestInvite: async (name, hours) => {
    try {
      const response = await fetch('/api/auth/guest-invite', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ name, hours }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate invitation.');
      }

      // Trigger log refresh
      fetch('/api/analytics/logs', { headers: getAuthHeaders() })
        .then(res => res.json())
        .then(logs => {
          if (Array.isArray(logs)) set({ logs });
        });

      return data;
    } catch (err: any) {
      set({ error: err.message });
      return null;
    }
  },
}));
