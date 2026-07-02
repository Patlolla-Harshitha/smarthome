import React, { useState, useEffect, useRef } from 'react';
import { useAuthStore } from '../store/authStore';
import { useHomeStore, Device, Room } from '../store/homeStore';
import {
  LayoutDashboard,
  Sofa,
  Sparkles,
  Zap,
  History,
  Settings,
  LogOut,
  Moon,
  Sun,
  Plus,
  Trash2,
  Lock,
  Unlock,
  Lightbulb,
  Thermometer,
  Volume2,
  Play,
  Pause,
  Camera,
  Activity,
  User,
  Share2,
  ShieldAlert,
  ArrowRight,
  Flame,
  Snowflake,
  RefreshCw,
  Radio,
  FileSpreadsheet,
  CheckCircle2,
  TrendingDown
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';

export default function Dashboard() {
  const { user, logout } = useAuthStore();
  const {
    rooms,
    devices,
    scenes,
    automations,
    logs,
    energyData,
    metrics,
    isLoading,
    error,
    fetchEverything,
    controlDevice,
    activateScene,
    toggleAutomation,
    createAutomation,
    deleteAutomation,
    createRoom,
    deleteRoom,
    createDevice,
    deleteDevice,
    generateGuestInvite,
    clearError
  } = useHomeStore();

  const [activeTab, setActiveTab] = useState<'overview' | 'rooms' | 'automations' | 'energy' | 'logs' | 'admin'>('overview');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [selectedRoom, setSelectedRoom] = useState<number | null>(null);

  // Modals / Forms states
  const [showAddRoom, setShowAddRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomIcon, setNewRoomIcon] = useState('Sofa');

  const [showAddDevice, setShowAddDevice] = useState(false);
  const [newDeviceName, setNewDeviceName] = useState('');
  const [newDeviceType, setNewDeviceType] = useState('LIGHT');
  const [newDeviceRoom, setNewDeviceRoom] = useState<number>(0);

  const [showAddAutomation, setShowAddAutomation] = useState(false);
  const [newAutoName, setNewAutoName] = useState('');
  const [newAutoTrigger, setNewAutoTrigger] = useState('SENSOR');
  const [newAutoTriggerVal, setNewAutoTriggerVal] = useState('');
  const [newAutoActionVal, setNewAutoActionVal] = useState('');

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteGuestName, setInviteGuestName] = useState('');
  const [inviteGuestHours, setInviteGuestHours] = useState(24);
  const [guestInviteResult, setGuestInviteResult] = useState<any>(null);

  // Sync background updates every 10 seconds to simulate real-time dashboard events
  useEffect(() => {
    fetchEverything();
    const interval = setInterval(() => {
      fetchEverything();
    }, 10000);
    return () => clearInterval(interval);
  }, [fetchEverything]);

  // Handle local dark/light theme trigger
  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  const handleControlDevice = async (deviceId: number, updates: Record<string, any>) => {
    await controlDevice(deviceId, updates);
  };

  const handleActivateScene = async (sceneId: number) => {
    await activateScene(sceneId);
  };

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName) return;
    const ok = await createRoom(newRoomName, newRoomIcon);
    if (ok) {
      setNewRoomName('');
      setShowAddRoom(false);
    }
  };

  const handleAddDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetRoomId = newDeviceRoom || (rooms[0] ? rooms[0].id : 0);
    if (!newDeviceName || !targetRoomId) return;
    const ok = await createDevice(newDeviceName, newDeviceType, targetRoomId);
    if (ok) {
      setNewDeviceName('');
      setShowAddDevice(false);
    }
  };

  const handleAddAutomation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAutoName || !newAutoTriggerVal || !newAutoActionVal) return;
    const triggerObj = { attribute: 'state', value: newAutoTriggerVal };
    const actionObj = { state: { power: true } };
    const ok = await createAutomation(
      newAutoName,
      newAutoTrigger,
      JSON.stringify(triggerObj),
      JSON.stringify(actionObj)
    );
    if (ok) {
      setNewAutoName('');
      setNewAutoTriggerVal('');
      setNewAutoActionVal('');
      setShowAddAutomation(false);
    }
  };

  const handleGenerateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteGuestName) return;
    const result = await generateGuestInvite(inviteGuestName, inviteGuestHours);
    if (result) {
      setGuestInviteResult(result);
    }
  };

  // Render mock live security camera feed on Canvas
  const CameraFeed = ({ device }: { device: Device }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const state = JSON.parse(device.stateJson);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let animationFrameId: number;
      let frame = 0;

      const draw = () => {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        if (!state.power) {
          // Off state
          ctx.fillStyle = '#94a3b8';
          ctx.font = '14px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('CAMERA OFFLINE', canvas.width / 2, canvas.height / 2);
          return;
        }

        // Draw grids & scanline
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.15)';
        ctx.lineWidth = 1;
        for (let i = 0; i < canvas.width; i += 30) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, canvas.height);
          ctx.stroke();
        }
        for (let i = 0; i < canvas.height; i += 30) {
          ctx.beginPath();
          ctx.moveTo(0, i);
          ctx.lineTo(canvas.width, i);
          ctx.stroke();
        }

        // Simulated noise/pixels
        ctx.fillStyle = 'rgba(16, 185, 129, 0.05)';
        for (let i = 0; i < 15; i++) {
          ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 4, 4);
        }

        // Animated scanline
        const scanY = (frame * 1.5) % canvas.height;
        ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
        ctx.fillRect(0, scanY, canvas.width, 4);

        // Security guidelines crosshair
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.3)';
        ctx.strokeRect(40, 30, canvas.width - 80, canvas.height - 60);

        // Green recording details
        ctx.fillStyle = '#10b981';
        ctx.font = '10px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('• REC LIVE', 12, 20);
        ctx.fillText(`CAM_0${device.id}`, 12, 35);

        // Date text
        const nowStr = new Date().toLocaleTimeString();
        ctx.textAlign = 'right';
        ctx.fillText(nowStr, canvas.width - 12, 20);

        // Motion alarm
        if (state.motionDetected || (frame % 100 > 75)) {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.15)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = '#ef4444';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('⚠️ MOTION DETECTED', canvas.width / 2, canvas.height - 20);
        }

        frame++;
        animationFrameId = requestAnimationFrame(draw);
      };

      draw();

      return () => {
        cancelAnimationFrame(animationFrameId);
      };
    }, [state.power, state.motionDetected, device.id]);

    return (
      <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 'var(--radius-sm)' }}>
        <canvas ref={canvasRef} width={340} height={190} style={{ display: 'block', width: '100%', height: '100%' }} />
      </div>
    );
  };

  const renderOverview = () => {
    const favoriteDevices = devices.slice(0, 4); // show favorite devices

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
        {/* Metric widgets banner */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
          <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-md)', background: 'var(--color-primary-glow)', display: 'flex', alignItems: 'center', justifySelf: 'center', justifyContent: 'center' }}>
              <Zap size={22} color="var(--color-primary)" />
            </div>
            <div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Eco System Pulse</p>
              <h3 style={{ fontSize: '24px', color: 'var(--text-primary)' }}>
                {energyData ? `${energyData.totalConsumptionKwh} kWh` : '0 kWh'}
              </h3>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-md)', background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle2 size={22} color="var(--color-success)" />
            </div>
            <div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Online Devices</p>
              <h3 style={{ fontSize: '24px', color: 'var(--text-primary)' }}>
                {metrics ? `${metrics.devices.active} / ${metrics.devices.total}` : '0 / 0'}
              </h3>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-md)', background: 'rgba(59, 130, 246, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sofa size={22} color="var(--color-info)" />
            </div>
            <div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Total Zones</p>
              <h3 style={{ fontSize: '24px', color: 'var(--text-primary)' }}>
                {metrics ? metrics.rooms : 0} Rooms
              </h3>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-md)', background: 'var(--color-warning-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingDown size={22} color="var(--color-warning)" />
            </div>
            <div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Carbon Mitigated</p>
              <h3 style={{ fontSize: '24px', color: 'var(--text-primary)' }}>
                {metrics ? `${metrics.co2SavedKg} kg` : '0 kg'}
              </h3>
            </div>
          </div>
        </div>

        {/* Security & Presets Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
          {/* Security armed state panel */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '18px' }}>Security Perimeter</h3>
              <span style={{ fontSize: '12px', background: 'rgba(16, 185, 129, 0.15)', color: 'var(--color-success)', padding: '4px 8px', borderRadius: 'var(--radius-sm)', fontWeight: 600 }}>SECURED</span>
            </div>
            <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
              <button className="btn-primary" style={{ flex: 1, padding: '12px', fontSize: '14px', justifyContent: 'center' }}>
                <Lock size={16} /> Arm Perimeter
              </button>
              <button className="btn-secondary" style={{ flex: 1, padding: '12px', fontSize: '14px', justifyContent: 'center' }}>
                <Unlock size={16} /> Disarm
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {devices.filter(d => d.type === 'LOCK').map(lock => {
                const state = JSON.parse(lock.stateJson);
                return (
                  <div key={lock.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', fontSize: '13px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{lock.name}</span>
                    <strong style={{ color: state.locked ? 'var(--color-success)' : 'var(--color-error)' }}>
                      {state.locked ? '🔒 Locked' : '🔓 Unlocked'}
                    </strong>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick preset scenes card */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '18px', marginBottom: '20px' }}>Quick Presets (Scenes)</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
              {scenes.map((scene) => (
                <button
                  key={scene.id}
                  onClick={() => handleActivateScene(scene.id)}
                  className="btn-secondary"
                  style={{
                    padding: '16px 12px',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    borderColor: scene.isActive ? 'var(--color-primary)' : 'var(--border-color)',
                    background: scene.isActive ? 'var(--color-primary-glow)' : 'var(--bg-tertiary)',
                  }}
                >
                  <Sparkles size={20} color={scene.isActive ? 'var(--color-primary)' : 'var(--text-secondary)'} />
                  <span style={{ fontSize: '13px', fontWeight: 600 }}>{scene.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Favorite devices quick grid */}
        <div>
          <h3 style={{ fontSize: '18px', marginBottom: '16px' }}>Quick Control Center</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
            {favoriteDevices.map((device) => (
              <div key={device.id} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h4 style={{ fontSize: '15px' }}>{device.name}</h4>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{device.room?.name || 'Unassigned'}</span>
                  </div>
                  {device.type === 'LIGHT' && <Lightbulb size={20} color="var(--color-primary)" />}
                  {device.type === 'THERMOSTAT' && <Thermometer size={20} color="var(--color-warning)" />}
                  {device.type === 'LOCK' && <Lock size={20} color="var(--color-success)" />}
                  {device.type === 'SPEAKER' && <Volume2 size={20} color="var(--color-info)" />}
                </div>

                {/* Device Type Custom Interactive Controls */}
                {renderDeviceControlWidget(device)}
              </div>
            ))}
          </div>
        </div>

        {/* Mini Energy Curve graph */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '18px', marginBottom: '20px' }}>Current Energy Profile</h3>
          <div style={{ height: '200px', width: '100%' }}>
            {energyData && energyData.chartData ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={energyData.chartData}>
                  <defs>
                    <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--bg-tertiary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-sm)',
                      color: 'var(--text-primary)'
                    }}
                  />
                  <Area type="monotone" dataKey="total" stroke="var(--color-primary)" fillOpacity={1} fill="url(#colorTotal)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>No statistics recorded.</div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderDeviceControlWidget = (device: Device) => {
    const state = JSON.parse(device.stateJson);

    if (device.type === 'LIGHT') {
      const isPower = !!state.power;
      const brightness = state.brightness !== undefined ? state.brightness : 80;
      const color = state.color || '#ffb966';

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Power Grid</span>
            <label style={{ display: 'inline-flex', alignItems: 'center', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={isPower}
                onChange={() => handleControlDevice(device.id, { power: !isPower })}
                style={{ display: 'none' }}
              />
              <span style={{
                width: '44px',
                height: '24px',
                background: isPower ? 'var(--color-primary)' : 'var(--bg-tertiary)',
                borderRadius: '12px',
                padding: '2px',
                display: 'block',
                position: 'relative',
                border: '1px solid var(--border-color)',
                transition: 'background var(--transition-fast)'
              }}>
                <span style={{
                  width: '18px',
                  height: '18px',
                  background: '#ffffff',
                  borderRadius: '50%',
                  display: 'block',
                  position: 'absolute',
                  left: isPower ? '22px' : '2px',
                  transition: 'left var(--transition-fast)',
                  boxShadow: 'var(--shadow-sm)'
                }} />
              </span>
            </label>
          </div>

          {isPower && (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
                  <span>Luminance Level</span>
                  <span>{brightness}%</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={brightness}
                  onChange={(e) => handleControlDevice(device.id, { brightness: parseInt(e.target.value) })}
                  style={{
                    width: '100%',
                    accentColor: 'var(--color-primary)',
                    background: 'var(--bg-tertiary)',
                    height: '6px',
                    borderRadius: '3px',
                    cursor: 'pointer'
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Color Hue</span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {['#ffb966', '#ffffff', '#8b5cf6', '#ff77aa'].map((c) => (
                    <button
                      key={c}
                      onClick={() => handleControlDevice(device.id, { color: c })}
                      style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        background: c,
                        border: color === c ? '2px solid #ffffff' : '1px solid rgba(0,0,0,0.2)',
                        cursor: 'pointer',
                        padding: 0
                      }}
                    />
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      );
    }

    if (device.type === 'THERMOSTAT') {
      const isPower = !!state.power;
      const targetTemp = state.targetTemperature !== undefined ? state.targetTemperature : 72;
      const currentTemp = state.temperature !== undefined ? state.temperature : 71;
      const mode = state.mode || 'cool';

      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
          <div className="thermostat-dial">
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Current: {currentTemp}°
            </span>
            <span style={{ fontSize: '36px', fontWeight: 'bold', color: 'var(--text-primary)', margin: '4px 0' }}>
              {targetTemp}°F
            </span>
            <span style={{ fontSize: '10px', color: mode === 'heat' ? 'var(--color-warning)' : 'var(--color-info)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              {mode === 'heat' ? <Flame size={12} /> : <Snowflake size={12} />} {mode.toUpperCase()}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
            <button
              onClick={() => handleControlDevice(device.id, { targetTemperature: targetTemp - 1 })}
              className="btn-secondary"
              style={{ flex: 1, padding: '8px', justifyContent: 'center' }}
            >
              -1°
            </button>
            <button
              onClick={() => handleControlDevice(device.id, { targetTemperature: targetTemp + 1 })}
              className="btn-secondary"
              style={{ flex: 1, padding: '8px', justifyContent: 'center' }}
            >
              +1°
            </button>
          </div>

          <div style={{ display: 'flex', gap: '6px', width: '100%' }}>
            {['cool', 'heat', 'eco'].map((m) => (
              <button
                key={m}
                onClick={() => handleControlDevice(device.id, { mode: m, power: true })}
                className="btn-secondary"
                style={{
                  flex: 1,
                  padding: '6px',
                  fontSize: '11px',
                  justifyContent: 'center',
                  borderColor: mode === m ? 'var(--color-primary)' : 'var(--border-color)',
                  background: mode === m ? 'var(--color-primary-glow)' : 'transparent'
                }}
              >
                {m.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (device.type === 'LOCK') {
      const isLocked = !!state.locked;
      const isGuest = user?.role === 'GUEST';

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Status</span>
            <strong style={{ color: isLocked ? 'var(--color-success)' : 'var(--color-error)' }}>
              {isLocked ? '🔒 SECURE' : '🔓 OPEN'}
            </strong>
          </div>

          <button
            onClick={() => handleControlDevice(device.id, { locked: !isLocked })}
            className={isLocked ? 'btn-secondary' : 'btn-primary'}
            disabled={isGuest}
            style={{
              padding: '10px',
              fontSize: '13px',
              justifyContent: 'center',
              background: isGuest ? 'var(--bg-tertiary)' : undefined,
              opacity: isGuest ? 0.5 : 1,
              cursor: isGuest ? 'not-allowed' : 'pointer'
            }}
          >
            {isLocked ? 'Unlock Door' : 'Lock Door'}
          </button>
          {isGuest && (
            <span style={{ fontSize: '10px', color: 'var(--color-error)', textAlign: 'center' }}>
              ⚠️ Guest role cannot operate lock sensors.
            </span>
          )}
        </div>
      );
    }

    if (device.type === 'CAMERA') {
      const isPower = !!state.power;
      const isGuest = user?.role === 'GUEST';

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {isPower ? (
            <CameraFeed device={device} />
          ) : (
            <div style={{ height: '190px', background: '#09090b', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '12px' }}>
              CAMERA OFFLINE
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Live Feed Controller</span>
            <button
              onClick={() => handleControlDevice(device.id, { power: !isPower })}
              className="btn-secondary"
              disabled={isGuest}
              style={{
                padding: '6px 12px',
                fontSize: '11px',
                opacity: isGuest ? 0.5 : 1,
                cursor: isGuest ? 'not-allowed' : 'pointer'
              }}
            >
              {isPower ? 'Turn Off' : 'Turn On'}
            </button>
          </div>
          {isGuest && (
            <span style={{ fontSize: '10px', color: 'var(--color-error)', textAlign: 'center' }}>
              ⚠️ Guest role cannot view or toggle security feeds.
            </span>
          )}
        </div>
      );
    }

    if (device.type === 'SPEAKER') {
      const isPower = !!state.power;
      const isPlaying = !!state.playing;
      const volume = state.volume !== undefined ? state.volume : 30;
      const track = state.track || 'Smart Home Jams';

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Power</span>
            <button
              onClick={() => handleControlDevice(device.id, { power: !isPower })}
              className="btn-secondary"
              style={{
                padding: '6px 12px',
                fontSize: '11px',
                borderColor: isPower ? 'var(--color-primary)' : 'var(--border-color)',
                background: isPower ? 'var(--color-primary-glow)' : 'transparent'
              }}
            >
              {isPower ? 'ONLINE' : 'STANDBY'}
            </button>
          </div>

          {isPower && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--bg-tertiary)', padding: '10px', borderRadius: 'var(--radius-sm)' }}>
                <button
                  onClick={() => handleControlDevice(device.id, { playing: !isPlaying })}
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: 'var(--color-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  {isPlaying ? <Pause size={14} color="#ffffff" /> : <Play size={14} color="#ffffff" style={{ marginLeft: '2px' }} />}
                </button>
                <div style={{ overflow: 'hidden', flex: 1 }}>
                  <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                    {track}
                  </p>
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                    {isPlaying ? 'Now Playing' : 'Paused'}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
                  <span>Volume</span>
                  <span>{volume}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={volume}
                  onChange={(e) => handleControlDevice(device.id, { volume: parseInt(e.target.value) })}
                  style={{
                    width: '100%',
                    accentColor: 'var(--color-primary)',
                    background: 'var(--bg-tertiary)',
                    height: '6px',
                    borderRadius: '3px',
                    cursor: 'pointer'
                  }}
                />
              </div>
            </>
          )}
        </div>
      );
    }

    if (device.type === 'SENSOR') {
      const temp = state.temperature !== undefined ? state.temperature : 70;
      const isDoorOpen = !!state.doorOpen;

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', background: 'var(--bg-tertiary)', padding: '12px', borderRadius: 'var(--radius-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Interior Temp</span>
            <strong>{temp}°F</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Aperture Status</span>
            <strong style={{ color: isDoorOpen ? 'var(--color-warning)' : 'var(--color-success)' }}>
              {isDoorOpen ? '⚠️ AJAR' : '✓ CLOSED'}
            </strong>
          </div>
        </div>
      );
    }

    return null;
  };

  const renderRooms = () => {
    const isAdmin = user?.role === 'ADMIN';
    const activeRoomId = selectedRoom || (rooms[0] ? rooms[0].id : null);
    const filteredDevices = devices.filter((d) => d.roomId === activeRoomId);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
        {/* Rooms Top Selector Grid */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {rooms.map((room) => (
              <button
                key={room.id}
                onClick={() => setSelectedRoom(room.id)}
                className="btn-secondary"
                style={{
                  padding: '10px 16px',
                  borderColor: activeRoomId === room.id ? 'var(--color-primary)' : 'var(--border-color)',
                  background: activeRoomId === room.id ? 'var(--color-primary-glow)' : 'var(--bg-secondary)'
                }}
              >
                <Sofa size={16} style={{ marginRight: '6px' }} />
                {room.name}
              </button>
            ))}
          </div>

          {isAdmin && (
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setShowAddRoom(true)} className="btn-primary" style={{ padding: '8px 14px', fontSize: '13px' }}>
                <Plus size={16} /> New Room
              </button>
              <button onClick={() => setShowAddDevice(true)} className="btn-primary" style={{ padding: '8px 14px', fontSize: '13px', background: 'var(--color-success)', boxShadow: '0 2px 8px rgba(16, 185, 129, 0.4)' }}>
                <Plus size={16} /> Pair Device
              </button>
            </div>
          )}
        </div>

        {/* Selected Room Details */}
        {activeRoomId ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '22px' }}>
                {rooms.find((r) => r.id === activeRoomId)?.name} ({(filteredDevices.length)} Devices)
              </h3>
              {isAdmin && (
                <button
                  onClick={() => {
                    if (confirm('Are you sure you want to delete this room and all its devices?')) {
                      deleteRoom(activeRoomId);
                      setSelectedRoom(null);
                    }
                  }}
                  className="btn-secondary"
                  style={{ color: 'var(--color-error)', borderColor: 'var(--color-error-glow)', padding: '6px 12px', fontSize: '12px' }}
                >
                  <Trash2 size={14} /> Delete Room
                </button>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
              {filteredDevices.map((device) => (
                <div key={device.id} className="glass-panel" style={{ padding: '24px', position: 'relative' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                    <div>
                      <h4 style={{ fontSize: '16px', fontWeight: 600 }}>{device.name}</h4>
                      <span style={{
                        fontSize: '10px',
                        background: device.status === 'ONLINE' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                        color: device.status === 'ONLINE' ? 'var(--color-success)' : 'var(--color-error)',
                        padding: '2px 6px',
                        borderRadius: 'var(--radius-sm)',
                        fontWeight: 600,
                        marginTop: '4px',
                        display: 'inline-block'
                      }}>
                        {device.status}
                      </span>
                    </div>

                    {isAdmin && (
                      <button
                        onClick={() => {
                          if (confirm(`Unpair and delete ${device.name}?`)) deleteDevice(device.id);
                        }}
                        style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-muted)' }}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>

                  {/* Device Control UI depending on type */}
                  {renderDeviceControlWidget(device)}
                </div>
              ))}

              {filteredDevices.length === 0 && (
                <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '40px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', color: 'var(--text-muted)' }}>
                  No devices connected to this room yet.
                </div>
              )}
            </div>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '80px', color: 'var(--text-muted)' }}>
            No rooms available. Create a room to begin pairing smart devices.
          </div>
        )}
      </div>
    );
  };

  const renderAutomations = () => {
    const isGuest = user?.role === 'GUEST';

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontSize: '22px' }}>Orchestration Rules</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>Define condition-based automatic routines for devices</p>
          </div>
          {!isGuest && (
            <button onClick={() => setShowAddAutomation(true)} className="btn-primary" style={{ padding: '8px 14px', fontSize: '13px' }}>
              <Plus size={16} /> Create Rule
            </button>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {automations.map((auto) => {
            const trigger = JSON.parse(auto.triggerConditionJson);
            const action = JSON.parse(auto.actionTargetJson);

            return (
              <div key={auto.id} className="glass-panel" style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <h4 style={{ fontSize: '16px', fontWeight: 600 }}>{auto.name}</h4>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>IF</span>
                    <span>Trigger: {auto.triggerType} ({trigger.attribute || 'time'} is {trigger.value || trigger.time})</span>
                    <ArrowRight size={14} color="var(--text-muted)" />
                    <span style={{ color: 'var(--color-success)', fontWeight: 600 }}>THEN</span>
                    <span>Control device state</span>
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  {/* Status Toggle Switch */}
                  <label style={{ display: 'inline-flex', alignItems: 'center', cursor: isGuest ? 'not-allowed' : 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={auto.isActive}
                      disabled={isGuest}
                      onChange={() => toggleAutomation(auto.id)}
                      style={{ display: 'none' }}
                    />
                    <span style={{
                      width: '40px',
                      height: '22px',
                      background: auto.isActive ? 'var(--color-success)' : 'var(--bg-tertiary)',
                      borderRadius: '11px',
                      padding: '2px',
                      display: 'block',
                      position: 'relative',
                      border: '1px solid var(--border-color)',
                      transition: 'background var(--transition-fast)'
                    }}>
                      <span style={{
                        width: '16px',
                        height: '16px',
                        background: '#ffffff',
                        borderRadius: '50%',
                        display: 'block',
                        position: 'absolute',
                        left: auto.isActive ? '20px' : '2px',
                        transition: 'left var(--transition-fast)'
                      }} />
                    </span>
                  </label>

                  {!isGuest && (
                    <button
                      onClick={() => deleteAutomation(auto.id)}
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-muted)' }}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {automations.length === 0 && (
            <div style={{ textAlign: 'center', padding: '60px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', color: 'var(--text-muted)' }}>
              No automation rules configured. Click "Create Rule" to define your first background routine.
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderEnergy = () => {
    if (!energyData) {
      return (
        <div style={{ textAlign: 'center', padding: '80px', color: 'var(--text-muted)' }}>
          Collecting energy diagnostics... Check back shortly.
        </div>
      );
    }

    const COLORS = ['#8b5cf6', '#10b981', '#f59e0b', '#3b82f6'];

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
        <div>
          <h3 style={{ fontSize: '22px' }}>Resource Consumption & Energy Analytics</h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>Real-time statistics of power and heat configurations</p>
        </div>

        {/* Charts Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
          {/* Main Bar Chart */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h4 style={{ fontSize: '16px', marginBottom: '20px' }}>Daily Energy Usage (kWh)</h4>
            <div style={{ height: '280px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={energyData.chartData}>
                  <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                  <Tooltip contentStyle={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }} />
                  <Bar dataKey="LIGHT" stackId="a" fill="#8b5cf6" name="Lights" />
                  <Bar dataKey="THERMOSTAT" stackId="a" fill="#f59e0b" name="Climate Control" />
                  <Bar dataKey="SPEAKER" stackId="a" fill="#3b82f6" name="Audio Grid" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Pie Donut breakdown */}
          <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column' }}>
            <h4 style={{ fontSize: '16px', marginBottom: '20px' }}>Category Breakdown</h4>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', height: '240px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={energyData.categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {energyData.categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap', fontSize: '12px' }}>
              {energyData.categoryData.map((entry, index) => (
                <div key={entry.name} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: COLORS[index % COLORS.length] }} />
                  <span style={{ color: 'var(--text-secondary)' }}>{entry.name}: <strong>{entry.value} kWh</strong></span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Optimization recommendations */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h4 style={{ fontSize: '16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingDown color="var(--color-success)" /> Eco-Insights & Recommendations
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ padding: '12px 16px', background: 'var(--bg-tertiary)', borderLeft: '3px solid var(--color-success)', borderRadius: 'var(--radius-sm)', fontSize: '13px' }}>
              <strong>AC Optimization:</strong> Turning up target bedroom temperature by 1°F saves roughly 5.2% HVAC consumption daily.
            </div>
            <div style={{ padding: '12px 16px', background: 'var(--bg-tertiary)', borderLeft: '3px solid var(--color-primary)', borderRadius: 'var(--radius-sm)', fontSize: '13px' }}>
              <strong>Light Auto-Off:</strong> Setup a scene or automation to turn off pendant kitchen lights when no motion is detected for 15 mins.
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderLogs = () => {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div>
          <h3 style={{ fontSize: '22px' }}>Audit Logs & Activity Trail</h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>Historically recorded changes to device operations and authentication</p>
        </div>

        <div className="glass-panel" style={{ overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: 'var(--bg-tertiary)', borderBottom: '1px solid var(--border-color)' }}>
                <th style={{ padding: '16px 20px', fontWeight: 600, color: 'var(--text-muted)', fontSize: '12px', textTransform: 'uppercase' }}>Timestamp</th>
                <th style={{ padding: '16px 20px', fontWeight: 600, color: 'var(--text-muted)', fontSize: '12px', textTransform: 'uppercase' }}>Operator Profile</th>
                <th style={{ padding: '16px 20px', fontWeight: 600, color: 'var(--text-muted)', fontSize: '12px', textTransform: 'uppercase' }}>Scope Action</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '14px 20px', color: 'var(--text-muted)', fontSize: '13px' }}>
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td style={{ padding: '14px 20px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: 500 }}>{log.user?.name || 'System Auto-Engine'}</span>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{log.user?.role || 'SYSTEM'}</span>
                    </div>
                  </td>
                  <td style={{ padding: '14px 20px', color: 'var(--text-primary)' }}>
                    {log.action}
                  </td>
                </tr>
              ))}

              {logs.length === 0 && (
                <tr>
                  <td colSpan={3} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    No audit records registered.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderAdmin = () => {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
        <div>
          <h3 style={{ fontSize: '22px' }}>System Controls & Access Delegation</h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>Issue temporary credentials and audit RBAC security parameters</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
          {/* Guest portal generator */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h4 style={{ fontSize: '16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Share2 color="var(--color-primary)" size={18} /> Temporary Guest Invite Generator
            </h4>
            <form onSubmit={handleGenerateInvite} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px' }}>Guest User Name</label>
                <input
                  type="text"
                  placeholder="e.g. John Doe (Contractor)"
                  value={inviteGuestName}
                  onChange={(e) => setInviteGuestName(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', color: '#ffffff', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px' }}>Access Window (Hours)</label>
                <select
                  value={inviteGuestHours}
                  onChange={(e) => setInviteGuestHours(parseInt(e.target.value))}
                  style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', color: '#ffffff', outline: 'none' }}
                >
                  <option value={2}>2 Hours</option>
                  <option value={12}>12 Hours</option>
                  <option value={24}>24 Hours (1 Day)</option>
                  <option value={72}>72 Hours (3 Days)</option>
                  <option value={168}>168 Hours (1 Week)</option>
                </select>
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                Create Invitation Link
              </button>
            </form>

            {guestInviteResult && (
              <div style={{ marginTop: '20px', padding: '16px', background: 'rgba(139, 92, 246, 0.1)', border: '1px solid var(--color-primary)', borderRadius: 'var(--radius-sm)', fontSize: '13px' }}>
                <p style={{ fontWeight: 600, marginBottom: '8px', color: 'var(--color-primary)' }}>✓ Guest Credentials Generated</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px' }}>
                  <span><strong>Login Email:</strong> {guestInviteResult.email}</span>
                  <span><strong>Password:</strong> {guestInviteResult.password}</span>
                  <span><strong>Expires:</strong> {new Date(guestInviteResult.expiresAt).toLocaleString()}</span>
                </div>
              </div>
            )}
          </div>

          {/* System status specs */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h4 style={{ fontSize: '16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldAlert color="var(--color-warning)" size={18} /> Security Guard & RBAC Policy
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px', lineHeight: 1.4, color: 'var(--text-secondary)' }}>
              <p>The system enforces strict <strong>Role-Based Access Control</strong> at both API controllers and UI layers:</p>
              <ul style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <li><strong>Admin</strong>: Can create/delete rooms, pair new devices, write orchestration automation scripts, and issue guest logins.</li>
                <li><strong>Member</strong>: Full control on devices, HVAC dials, light levels, scenes, and log checks. No setting/room deletion rights.</li>
                <li><strong>Guest</strong>: Restricted access block. Cannot manipulate security components (locks, security cameras) or create rules. Has an automated expiration epoch.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg-primary)' }}>
      {/* Sidebar Navigation */}
      <div style={{
        width: '260px',
        borderRight: '1px solid var(--border-color)',
        background: 'var(--bg-secondary)',
        display: 'flex',
        flexDirection: 'column',
        padding: '24px 0'
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '0 24px', marginBottom: '32px' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: 'var(--radius-md)',
            background: 'linear-gradient(135deg, var(--color-primary) 0%, #6d28d9 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Sofa size={18} color="#ffffff" />
          </div>
          <div>
            <h2 style={{ fontSize: '18px', color: 'var(--text-primary)' }}>SmartHome Services</h2>
            <span style={{ fontSize: '10px', color: 'var(--color-primary)', fontWeight: 600, letterSpacing: '0.05em' }}>PREMIUM SAAS</span>
          </div>
        </div>

        {/* Tab Links */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, padding: '0 12px' }}>
          <button
            onClick={() => setActiveTab('overview')}
            className="btn-secondary"
            style={{
              padding: '12px 16px',
              border: 'none',
              background: activeTab === 'overview' ? 'var(--color-primary-glow)' : 'transparent',
              color: activeTab === 'overview' ? 'var(--color-primary)' : 'var(--text-secondary)',
              justifyContent: 'flex-start',
              fontWeight: activeTab === 'overview' ? 600 : 500
            }}
          >
            <LayoutDashboard size={18} /> Control Overview
          </button>

          <button
            onClick={() => setActiveTab('rooms')}
            className="btn-secondary"
            style={{
              padding: '12px 16px',
              border: 'none',
              background: activeTab === 'rooms' ? 'var(--color-primary-glow)' : 'transparent',
              color: activeTab === 'rooms' ? 'var(--color-primary)' : 'var(--text-secondary)',
              justifyContent: 'flex-start',
              fontWeight: activeTab === 'rooms' ? 600 : 500
            }}
          >
            <Sofa size={18} /> Rooms & Zones
          </button>

          <button
            onClick={() => setActiveTab('automations')}
            className="btn-secondary"
            style={{
              padding: '12px 16px',
              border: 'none',
              background: activeTab === 'automations' ? 'var(--color-primary-glow)' : 'transparent',
              color: activeTab === 'automations' ? 'var(--color-primary)' : 'var(--text-secondary)',
              justifyContent: 'flex-start',
              fontWeight: activeTab === 'automations' ? 600 : 500
            }}
          >
            <Sparkles size={18} /> Orchestrations
          </button>

          <button
            onClick={() => setActiveTab('energy')}
            className="btn-secondary"
            style={{
              padding: '12px 16px',
              border: 'none',
              background: activeTab === 'energy' ? 'var(--color-primary-glow)' : 'transparent',
              color: activeTab === 'energy' ? 'var(--color-primary)' : 'var(--text-secondary)',
              justifyContent: 'flex-start',
              fontWeight: activeTab === 'energy' ? 600 : 500
            }}
          >
            <Zap size={18} /> Energy Analytics
          </button>

          <button
            onClick={() => setActiveTab('logs')}
            className="btn-secondary"
            style={{
              padding: '12px 16px',
              border: 'none',
              background: activeTab === 'logs' ? 'var(--color-primary-glow)' : 'transparent',
              color: activeTab === 'logs' ? 'var(--color-primary)' : 'var(--text-secondary)',
              justifyContent: 'flex-start',
              fontWeight: activeTab === 'logs' ? 600 : 500
            }}
          >
            <History size={18} /> Audit Logs
          </button>

          {user?.role === 'ADMIN' && (
            <button
              onClick={() => setActiveTab('admin')}
              className="btn-secondary"
              style={{
                padding: '12px 16px',
                border: 'none',
                background: activeTab === 'admin' ? 'var(--color-primary-glow)' : 'transparent',
                color: activeTab === 'admin' ? 'var(--color-primary)' : 'var(--text-secondary)',
                justifyContent: 'flex-start',
                fontWeight: activeTab === 'admin' ? 600 : 500
              }}
            >
              <Settings size={18} /> System Settings
            </button>
          )}
        </div>

        {/* Footer User Info */}
        <div style={{ padding: '0 16px', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={16} color="var(--text-secondary)" />
            </div>
            <div style={{ overflow: 'hidden' }}>
              <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{user?.name}</p>
              <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'block' }}>{user?.role}</span>
            </div>
          </div>

          <button onClick={logout} className="btn-secondary" style={{ width: '100%', justifyContent: 'center', padding: '8px', fontSize: '13px', color: 'var(--color-error)' }}>
            <LogOut size={14} /> Log Out
          </button>
        </div>
      </div>

      {/* Main Workspace Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100vh', overflowY: 'auto' }}>
        {/* Header bar */}
        <div style={{
          height: '70px',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '0 40px',
          background: 'var(--bg-secondary)',
          position: 'sticky',
          top: 0,
          zIndex: 10
        }}>
          <div>
            <h3 style={{ fontSize: '16px', color: 'var(--text-primary)' }}>
              {activeTab === 'overview' && 'Overview Control Center'}
              {activeTab === 'rooms' && 'Rooms & Devices'}
              {activeTab === 'automations' && 'Orchestration Engine'}
              {activeTab === 'energy' && 'Grid Consumption Dashboard'}
              {activeTab === 'logs' && 'Platform Audit Logs'}
              {activeTab === 'admin' && 'Settings Configuration'}
            </h3>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            {/* Quick theme toggle */}
            <button
              onClick={toggleTheme}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: 'var(--text-primary)'
              }}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {/* Quick sync reload */}
            <button
              onClick={() => fetchEverything()}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: 'var(--text-primary)'
              }}
            >
              <RefreshCw size={16} className={isLoading ? 'animate-fan-slow' : ''} />
            </button>
          </div>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div style={{
            background: 'var(--color-error-glow)',
            color: 'var(--color-error)',
            padding: '12px 40px',
            fontSize: '13px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid var(--color-error)'
          }}>
            <span><strong>Control Alert:</strong> {error}</span>
            <button
              onClick={clearError}
              style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--color-error)', fontWeight: 'bold' }}
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Workspace Contents */}
        <div style={{ padding: '40px', flex: 1 }}>
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'rooms' && renderRooms()}
          {activeTab === 'automations' && renderAutomations()}
          {activeTab === 'energy' && renderEnergy()}
          {activeTab === 'logs' && renderLogs()}
          {activeTab === 'admin' && renderAdmin()}
        </div>
      </div>

      {/* ==========================================
         MODALS AND OVERLAYS
         ========================================== */}

      {/* 1. Add Room Modal */}
      {showAddRoom && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '400px', padding: '30px' }}>
            <h3 style={{ fontSize: '18px', marginBottom: '20px' }}>Create New Zone</h3>
            <form onSubmit={handleAddRoom} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px' }}>Room Name</label>
                <input
                  type="text"
                  placeholder="e.g. Dining Room, Attic"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', color: '#ffffff', outline: 'none' }}
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>Create Room</button>
                <button type="button" onClick={() => setShowAddRoom(false)} className="btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Add Device Modal */}
      {showAddDevice && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '400px', padding: '30px' }}>
            <h3 style={{ fontSize: '18px', marginBottom: '20px' }}>Pair New Device</h3>
            <form onSubmit={handleAddDevice} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px' }}>Device Name</label>
                <input
                  type="text"
                  placeholder="e.g. Ceiling Spotlights"
                  value={newDeviceName}
                  onChange={(e) => setNewDeviceName(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', color: '#ffffff', outline: 'none' }}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px' }}>Device Category</label>
                <select
                  value={newDeviceType}
                  onChange={(e) => setNewDeviceType(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', color: '#ffffff', outline: 'none' }}
                >
                  <option value="LIGHT">Smart Light</option>
                  <option value="THERMOSTAT">Climate Thermostat</option>
                  <option value="LOCK">Smart Door Lock</option>
                  <option value="SPEAKER">Sonos Speaker Grid</option>
                  <option value="SENSOR">Smart Sensor</option>
                  <option value="CAMERA">Security Camera</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px' }}>Assign Zone</label>
                <select
                  value={newDeviceRoom}
                  onChange={(e) => setNewDeviceRoom(parseInt(e.target.value))}
                  style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', color: '#ffffff', outline: 'none' }}
                >
                  {rooms.map((room) => (
                    <option key={room.id} value={room.id}>{room.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>Pair Device</button>
                <button type="button" onClick={() => setShowAddDevice(false)} className="btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Add Automation Modal */}
      {showAddAutomation && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '400px', padding: '30px' }}>
            <h3 style={{ fontSize: '18px', marginBottom: '20px' }}>Create Orchestration Rule</h3>
            <form onSubmit={handleAddAutomation} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px' }}>Rule Identifier</label>
                <input
                  type="text"
                  placeholder="e.g. Night Lock Routine"
                  value={newAutoName}
                  onChange={(e) => setNewAutoName(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', color: '#ffffff', outline: 'none' }}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px' }}>Trigger Condition Type</label>
                <select
                  value={newAutoTrigger}
                  onChange={(e) => setNewAutoTrigger(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', color: '#ffffff', outline: 'none' }}
                >
                  <option value="SENSOR">Sensor Reading</option>
                  <option value="TIME">Time of Day</option>
                  <option value="STATE">Device State Trigger</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px' }}>Condition Value</label>
                <input
                  type="text"
                  placeholder="e.g. motionDetected:true or 22:00"
                  value={newAutoTriggerVal}
                  onChange={(e) => setNewAutoTriggerVal(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', color: '#ffffff', outline: 'none' }}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '6px' }}>Target Action State</label>
                <input
                  type="text"
                  placeholder="e.g. power:false or locked:true"
                  value={newAutoActionVal}
                  onChange={(e) => setNewAutoActionVal(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', color: '#ffffff', outline: 'none' }}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>Save Rule</button>
                <button type="button" onClick={() => setShowAddAutomation(false)} className="btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
