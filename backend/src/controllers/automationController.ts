import { Response } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';

const automationSchema = z.object({
  name: z.string().min(2),
  triggerType: z.enum(['SENSOR', 'TIME', 'STATE']),
  triggerConditionJson: z.string(),
  actionTargetJson: z.string(),
  isActive: z.boolean().default(true),
});

export const getAutomations = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const automations = await prisma.automation.findMany();
    return res.json(automations);
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const createAutomation = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = automationSchema.parse(req.body);

    const automation = await prisma.automation.create({ data });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: `Created Automation Rule "${automation.name}"`,
      },
    });

    return res.status(201).json(automation);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const toggleAutomation = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const authId = parseInt(id);

    const existing = await prisma.automation.findUnique({ where: { id: authId } });
    if (!existing) {
      return res.status(404).json({ error: 'Automation rule not found.' });
    }

    const updated = await prisma.automation.update({
      where: { id: authId },
      data: {
        isActive: !existing.isActive,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: `${updated.isActive ? 'Enabled' : 'Disabled'} Automation Rule "${updated.name}"`,
      },
    });

    return res.json(updated);
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteAutomation = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const authId = parseInt(id);

    const existing = await prisma.automation.findUnique({ where: { id: authId } });
    if (!existing) {
      return res.status(404).json({ error: 'Automation rule not found.' });
    }

    await prisma.automation.delete({ where: { id: authId } });

    await prisma.auditLog.create({
      data: {
        userId: req.user!.id,
        action: `Deleted Automation Rule "${existing.name}"`,
      },
    });

    return res.json({ message: 'Automation deleted successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};
