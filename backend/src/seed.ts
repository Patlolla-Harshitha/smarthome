import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // 1. Clear database
  console.log('🧹 Clearing existing data...');
  await prisma.energyRecord.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.sceneAction.deleteMany();
  await prisma.scene.deleteMany();
  await prisma.automation.deleteMany();
  await prisma.device.deleteMany();
  await prisma.room.deleteMany();
  await prisma.user.deleteMany();

  // 2. Create Users
  console.log('👥 Creating users...');
  const salt = await bcrypt.genSalt(10);
  const adminPassword = await bcrypt.hash('password123', salt);
  const memberPassword = await bcrypt.hash('password123', salt);
  const guestPassword = await bcrypt.hash('password123', salt);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@smarthome.io',
      name: 'Alex Rivera',
      passwordHash: adminPassword,
      role: 'ADMIN',
    },
  });

  const member = await prisma.user.create({
    data: {
      email: 'sarah@smarthome.io',
      name: 'Sarah Rivera',
      passwordHash: memberPassword,
      role: 'MEMBER',
    },
  });

  const guest = await prisma.user.create({
    data: {
      email: 'guest@smarthome.io',
      name: 'Emma Guest',
      passwordHash: guestPassword,
      role: 'GUEST',
      guestExpiresAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
    },
  });

  // 3. Create Rooms
  console.log('🚪 Creating rooms...');
  const livingRoom = await prisma.room.create({ data: { name: 'Living Room', icon: 'Sofa' } });
  const kitchen = await prisma.room.create({ data: { name: 'Kitchen', icon: 'Utensils' } });
  const bedroom = await prisma.room.create({ data: { name: 'Master Bedroom', icon: 'Bed' } });
  const backyard = await prisma.room.create({ data: { name: 'Backyard', icon: 'Trees' } });

  // 4. Create Devices
  console.log('🔌 Creating devices...');
  
  // Living Room Devices
  const lrLight = await prisma.device.create({
    data: {
      name: 'Main Chandelier',
      type: 'LIGHT',
      status: 'ONLINE',
      stateJson: JSON.stringify({ power: true, brightness: 80, color: '#ffb966' }),
      roomId: livingRoom.id,
    },
  });

  const lrThermostat = await prisma.device.create({
    data: {
      name: 'Nest Thermostat',
      type: 'THERMOSTAT',
      status: 'ONLINE',
      stateJson: JSON.stringify({ power: true, mode: 'heat', temperature: 71, targetTemperature: 72 }),
      roomId: livingRoom.id,
    },
  });

  const lrSpeaker = await prisma.device.create({
    data: {
      name: 'Sonos Soundbar',
      type: 'SPEAKER',
      status: 'ONLINE',
      stateJson: JSON.stringify({ power: false, volume: 30, playing: false, track: 'Mellifluous Whispers - LoFi Chill' }),
      roomId: livingRoom.id,
    },
  });

  // Kitchen Devices
  const kitLight = await prisma.device.create({
    data: {
      name: 'Pendant Lights',
      type: 'LIGHT',
      status: 'ONLINE',
      stateJson: JSON.stringify({ power: false, brightness: 100, color: '#ffffff' }),
      roomId: kitchen.id,
    },
  });

  const kitFridge = await prisma.device.create({
    data: {
      name: 'Smart Fridge Sensor',
      type: 'SENSOR',
      status: 'ONLINE',
      stateJson: JSON.stringify({ temperature: 36, doorOpen: false }),
      roomId: kitchen.id,
    },
  });

  // Bedroom Devices
  const brLight = await prisma.device.create({
    data: {
      name: 'Bedside Lamps',
      type: 'LIGHT',
      status: 'ONLINE',
      stateJson: JSON.stringify({ power: false, brightness: 30, color: '#ff7700' }),
      roomId: bedroom.id,
    },
  });

  const brAC = await prisma.device.create({
    data: {
      name: 'Bedroom AC',
      type: 'THERMOSTAT',
      status: 'ONLINE',
      stateJson: JSON.stringify({ power: true, mode: 'cool', temperature: 69, targetTemperature: 68 }),
      roomId: bedroom.id,
    },
  });

  // Backyard Devices
  const byLight = await prisma.device.create({
    data: {
      name: 'Floodlights',
      type: 'LIGHT',
      status: 'ONLINE',
      stateJson: JSON.stringify({ power: false, brightness: 100, color: '#ffffff' }),
      roomId: backyard.id,
    },
  });

  const byLock = await prisma.device.create({
    data: {
      name: 'Back Door Lock',
      type: 'LOCK',
      status: 'ONLINE',
      stateJson: JSON.stringify({ locked: true }),
      roomId: backyard.id,
    },
  });

  const byCamera = await prisma.device.create({
    data: {
      name: 'Patio Security Cam',
      type: 'CAMERA',
      status: 'ONLINE',
      stateJson: JSON.stringify({ power: true, recording: true, motionDetected: false }),
      roomId: backyard.id,
    },
  });

  // 5. Create Scenes & Actions
  console.log('🎬 Creating scenes and scene actions...');

  // Movie Night Scene
  const sceneMovie = await prisma.scene.create({
    data: {
      name: 'Movie Night',
      icon: 'Film',
    },
  });
  await prisma.sceneAction.createMany({
    data: [
      { sceneId: sceneMovie.id, deviceId: lrLight.id, targetStateJson: JSON.stringify({ power: true, brightness: 15, color: '#330066' }) },
      { sceneId: sceneMovie.id, deviceId: lrSpeaker.id, targetStateJson: JSON.stringify({ power: true, volume: 45, playing: true, track: 'Cinematic Ambient Score' }) },
    ],
  });

  // Bedtime Scene
  const sceneBedtime = await prisma.scene.create({
    data: {
      name: 'Bedtime Preset',
      icon: 'Moon',
    },
  });
  await prisma.sceneAction.createMany({
    data: [
      { sceneId: sceneBedtime.id, deviceId: lrLight.id, targetStateJson: JSON.stringify({ power: false }) },
      { sceneId: sceneBedtime.id, deviceId: kitLight.id, targetStateJson: JSON.stringify({ power: false }) },
      { sceneId: sceneBedtime.id, deviceId: brLight.id, targetStateJson: JSON.stringify({ power: true, brightness: 10, color: '#ff5500' }) },
      { sceneId: sceneBedtime.id, deviceId: byLock.id, targetStateJson: JSON.stringify({ locked: true }) },
      { sceneId: sceneBedtime.id, deviceId: lrThermostat.id, targetStateJson: JSON.stringify({ power: true, mode: 'eco', targetTemperature: 65 }) },
    ],
  });

  // Away Mode Scene
  const sceneAway = await prisma.scene.create({
    data: {
      name: 'Away Mode',
      icon: 'Plane',
    },
  });
  await prisma.sceneAction.createMany({
    data: [
      { sceneId: sceneAway.id, deviceId: lrLight.id, targetStateJson: JSON.stringify({ power: false }) },
      { sceneId: sceneAway.id, deviceId: kitLight.id, targetStateJson: JSON.stringify({ power: false }) },
      { sceneId: sceneAway.id, deviceId: brLight.id, targetStateJson: JSON.stringify({ power: false }) },
      { sceneId: sceneAway.id, deviceId: byLight.id, targetStateJson: JSON.stringify({ power: false }) },
      { sceneId: sceneAway.id, deviceId: byLock.id, targetStateJson: JSON.stringify({ locked: true }) },
      { sceneId: sceneAway.id, deviceId: lrThermostat.id, targetStateJson: JSON.stringify({ power: false }) },
      { sceneId: sceneAway.id, deviceId: brAC.id, targetStateJson: JSON.stringify({ power: false }) },
    ],
  });

  // 6. Create Automations
  console.log('🤖 Creating automations...');
  await prisma.automation.createMany({
    data: [
      {
        name: 'Backyard Intruder Spotlight',
        triggerType: 'SENSOR',
        triggerConditionJson: JSON.stringify({ deviceId: byCamera.id, attribute: 'motionDetected', value: true }),
        actionTargetJson: JSON.stringify({ deviceId: byLight.id, state: { power: true, brightness: 100 } }),
        isActive: true,
      },
      {
        name: 'Morning Kitchen Warmup',
        triggerType: 'TIME',
        triggerConditionJson: JSON.stringify({ time: '07:00' }),
        actionTargetJson: JSON.stringify({ deviceId: kitLight.id, state: { power: true, brightness: 60, color: '#ffd29e' } }),
        isActive: false,
      },
    ],
  });

  // 7. Create Mock Energy Logs
  console.log('📊 Creating mock energy data for past 7 days...');
  const deviceList = [lrLight, lrThermostat, kitLight, brAC, byLight];
  const now = new Date();
  const records = [];

  for (let d = 0; d < 7; d++) {
    for (let h = 0; h < 24; h += 2) { // Seed every 2 hours to avoid database bloat while providing rich history
      const timestamp = new Date(now.getTime() - d * 24 * 60 * 60 * 1000 - h * 60 * 60 * 1000);
      for (const device of deviceList) {
        // Base consumption depending on device type
        let baseKwh = 0.05; // standard light
        if (device.type === 'THERMOSTAT') {
          baseKwh = 1.2; // AC/Heater high consumption
        }
        // Add random variance
        const variance = Math.random() * (baseKwh * 0.4) - (baseKwh * 0.2);
        const finalKwh = Math.max(0.01, baseKwh + variance);

        records.push({
          deviceId: device.id,
          consumptionKwh: parseFloat(finalKwh.toFixed(3)),
          timestamp,
        });
      }
    }
  }

  await prisma.energyRecord.createMany({ data: records });

  // 8. Create Audit Logs
  console.log('📜 Creating initial audit logs...');
  await prisma.auditLog.createMany({
    data: [
      { userId: admin.id, action: 'Initialized SmartHome platform & paired 10 devices' },
      { userId: admin.id, action: 'Configured scene: Movie Night' },
      { userId: member.id, action: 'Activated scene: Bedtime Preset' },
    ],
  });

  console.log('✨ Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
