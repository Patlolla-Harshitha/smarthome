import { Response } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';

const roomSchema = z.object({
  name: z.string().min(2),
  icon: z.string().default('Sofa'),
});

export const getRooms = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const rooms = await prisma.room.findMany({
      include: {
        _count: {
          select: { devices: true },
        },
      },
    });
    return res.json(rooms);
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const createRoom = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = roomSchema.parse(req.body);

    const existingRoom = await prisma.room.findUnique({
      where: { name: data.name },
    });

    if (existingRoom) {
      return res.status(400).json({ error: 'Room with this name already exists.' });
    }

    const room = await prisma.room.create({ data });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: `Created room "${room.name}"`,
      },
    });

    return res.status(201).json(room);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteRoom = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const roomId = parseInt(id);

    const room = await prisma.room.findUnique({ where: { id: roomId } });
    if (!room) {
      return res.status(404).json({ error: 'Room not found.' });
    }

    await prisma.room.delete({ where: { id: roomId } });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: `Deleted room "${room.name}" and all associated devices`,
      },
    });

    return res.json({ message: 'Room deleted successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};
