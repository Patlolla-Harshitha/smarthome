import { Response } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';

const deviceCreateSchema = z.object({
  name: z.string().min(2),
  type: z.enum(['LIGHT', 'THERMOSTAT', 'CAMERA', 'LOCK', 'SENSOR', 'SPEAKER']),
  status: z.enum(['ONLINE', 'OFFLINE']).default('ONLINE'),
  stateJson: z.string().default('{}'),
  roomId: z.number(),
});

export const getDevices = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const devices = await prisma.device.findMany({
      include: {
        room: {
          select: {
            id: true,
            name: true,
            icon: true,
          },
        },
      },
    });
    return res.json(devices);
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const createDevice = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = deviceCreateSchema.parse(req.body);

    // Verify room exists
    const room = await prisma.room.findUnique({ where: { id: data.roomId } });
    if (!room) {
      return res.status(404).json({ error: 'Room not found.' });
    }

    const device = await prisma.device.create({
      data,
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: `Added device "${device.name}" to room "${room.name}"`,
      },
    });

    return res.status(201).json(device);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateDevice = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const updateSchema = z.object({
      name: z.string().min(2).optional(),
      status: z.enum(['ONLINE', 'OFFLINE']).optional(),
      roomId: z.number().optional(),
    });

    const data = updateSchema.parse(req.body);
    const deviceId = parseInt(id);

    const existingDevice = await prisma.device.findUnique({ where: { id: deviceId } });
    if (!existingDevice) {
      return res.status(404).json({ error: 'Device not found.' });
    }

    const device = await prisma.device.update({
      where: { id: deviceId },
      data,
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: `Modified details of device "${device.name}"`,
      },
    });

    return res.json(device);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteDevice = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const deviceId = parseInt(id);

    const device = await prisma.device.findUnique({ where: { id: deviceId } });
    if (!device) {
      return res.status(404).json({ error: 'Device not found.' });
    }

    await prisma.device.delete({ where: { id: deviceId } });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: `Deleted device "${device.name}"`,
      },
    });

    return res.json({ message: 'Device deleted successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const controlDevice = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const deviceId = parseInt(id);

    const device = await prisma.device.findUnique({ where: { id: deviceId } });
    if (!device) {
      return res.status(404).json({ error: 'Device not found.' });
    }

    // RBAC check: GUEST role cannot control security devices (LOCK and CAMERA)
    if (req.user!.role === 'GUEST' && (device.type === 'LOCK' || device.type === 'CAMERA')) {
      return res.status(403).json({ error: 'Access denied. Guests cannot operate security devices (locks or cameras).' });
    }

    const controlSchema = z.record(z.any());
    const targetState = controlSchema.parse(req.body);

    const currentState = JSON.parse(device.stateJson);
    const updatedState = { ...currentState, ...targetState };

    const updatedDevice = await prisma.device.update({
      where: { id: deviceId },
      data: {
        stateJson: JSON.stringify(updatedState),
      },
    });

    // Write audit log for key actions
    let actionLog = `Controlled ${device.name}`;
    if (device.type === 'LIGHT' && targetState.power !== undefined) {
      actionLog = `Turned ${targetState.power ? 'ON' : 'OFF'} light "${device.name}"`;
    } else if (device.type === 'LOCK' && targetState.locked !== undefined) {
      actionLog = `${targetState.locked ? 'Locked' : 'Unlocked'} door "${device.name}"`;
    } else if (device.type === 'THERMOSTAT' && targetState.targetTemperature !== undefined) {
      actionLog = `Adjusted thermostat "${device.name}" to ${targetState.targetTemperature}°F`;
    } else if (device.type === 'SPEAKER' && targetState.playing !== undefined) {
      actionLog = `${targetState.playing ? 'Started playing' : 'Paused'} audio on "${device.name}"`;
    }

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: actionLog,
      },
    });

    // Append a mock energy record if the state change represents power draw
    if (targetState.power === true) {
      let mockKwh = 0.05;
      if (device.type === 'THERMOSTAT') mockKwh = 1.8;
      await prisma.energyRecord.create({
        data: {
          deviceId: device.id,
          consumptionKwh: mockKwh,
        },
      });
    }

    return res.json(updatedDevice);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
};
