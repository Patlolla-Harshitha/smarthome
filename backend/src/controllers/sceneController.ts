import { Response } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';

const sceneActionSchema = z.object({
  deviceId: z.number(),
  targetStateJson: z.string(),
});

const sceneCreateSchema = z.object({
  name: z.string().min(2),
  icon: z.string().default('Film'),
  actions: z.array(sceneActionSchema),
});

export const getScenes = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const scenes = await prisma.scene.findMany({
      include: {
        sceneActions: {
          include: {
            device: {
              select: {
                id: true,
                name: true,
                type: true,
              },
            },
          },
        },
      },
    });
    return res.json(scenes);
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const createScene = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, icon, actions } = sceneCreateSchema.parse(req.body);

    const existingScene = await prisma.scene.findUnique({ where: { name } });
    if (existingScene) {
      return res.status(400).json({ error: 'Scene name already exists.' });
    }

    const scene = await prisma.scene.create({
      data: {
        name,
        icon,
        sceneActions: {
          create: actions.map((act) => ({
            deviceId: act.deviceId,
            targetStateJson: act.targetStateJson,
          })),
        },
      },
      include: {
        sceneActions: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: `Created Scene "${scene.name}" with ${actions.length} action(s)`,
      },
    });

    return res.status(201).json(scene);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const activateScene = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const sceneId = parseInt(id);

    const scene = await prisma.scene.findUnique({
      where: { id: sceneId },
      include: { sceneActions: { include: { device: true } } },
    });

    if (!scene) {
      return res.status(404).json({ error: 'Scene not found.' });
    }

    // Role-based security check for Guests:
    // If guest, check if the scene controls security devices (locks or cameras)
    if (req.user!.role === 'GUEST') {
      const containsSecurityDevice = scene.sceneActions.some(
        (action) => action.device.type === 'LOCK' || action.device.type === 'CAMERA'
      );
      if (containsSecurityDevice) {
        return res.status(403).json({
          error: 'Access denied. Guests cannot trigger scenes containing security locks or cameras.',
        });
      }
    }

    // Deactivate other scenes visually, set this one active
    await prisma.scene.updateMany({
      data: { isActive: false },
    });

    await prisma.scene.update({
      where: { id: sceneId },
      data: { isActive: true },
    });

    // Execute actions
    for (const action of scene.sceneActions) {
      const currentState = JSON.parse(action.device.stateJson);
      const targetState = JSON.parse(action.targetStateJson);
      const mergedState = { ...currentState, ...targetState };

      await prisma.device.update({
        where: { id: action.deviceId },
        data: {
          stateJson: JSON.stringify(mergedState),
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: `Activated Scene: "${scene.name}"`,
      },
    });

    return res.json({ message: `Scene "${scene.name}" activated successfully.` });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteScene = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const sceneId = parseInt(id);

    const scene = await prisma.scene.findUnique({ where: { id: sceneId } });
    if (!scene) {
      return res.status(404).json({ error: 'Scene not found.' });
    }

    await prisma.scene.delete({ where: { id: sceneId } });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: `Deleted Scene "${scene.name}"`,
      },
    });

    return res.json({ message: 'Scene deleted successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};
