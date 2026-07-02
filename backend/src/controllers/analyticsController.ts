import { Response } from 'express';
import prisma from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';

export const getEnergyStats = async (req: AuthenticatedRequest, res: Response) => {
  try {
    // Fetch last 7 days records
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const records = await prisma.energyRecord.findMany({
      where: {
        timestamp: {
          gte: oneWeekAgo,
        },
      },
      include: {
        device: true,
      },
      orderBy: {
        timestamp: 'asc',
      },
    });

    // Aggregate by device type (LIGHT, THERMOSTAT, SPEAKER, etc.)
    const categoryTotals: Record<string, number> = {};
    // Group by day of week (e.g. "Mon", "Tue")
    const dailyTotals: Record<string, Record<string, number>> = {};

    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    // Initialize days
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const label = weekdays[d.getDay()];
      dailyTotals[label] = { LIGHT: 0, THERMOSTAT: 0, SPEAKER: 0, SENSOR: 0, total: 0 };
    }

    records.forEach((record) => {
      const type = record.device.type;
      const amount = record.consumptionKwh;

      // Add to category totals
      categoryTotals[type] = (categoryTotals[type] || 0) + amount;

      // Add to daily totals
      const dateLabel = weekdays[new Date(record.timestamp).getDay()];
      if (dailyTotals[dateLabel]) {
        dailyTotals[dateLabel][type] = (dailyTotals[dateLabel][type] || 0) + amount;
        dailyTotals[dateLabel].total += amount;
      }
    });

    // Format daily totals as array for Recharts
    const chartData = Object.entries(dailyTotals).map(([day, values]) => ({
      name: day,
      ...values,
      // Round for clean layout
      total: parseFloat(values.total.toFixed(2)),
      LIGHT: parseFloat((values.LIGHT || 0).toFixed(2)),
      THERMOSTAT: parseFloat((values.THERMOSTAT || 0).toFixed(2)),
      SPEAKER: parseFloat((values.SPEAKER || 0).toFixed(2)),
    }));

    // Format category totals
    const categoryData = Object.entries(categoryTotals).map(([name, value]) => ({
      name,
      value: parseFloat(value.toFixed(2)),
    }));

    return res.json({
      chartData,
      categoryData,
      totalConsumptionKwh: parseFloat(records.reduce((sum, r) => sum + r.consumptionKwh, 0).toFixed(2)),
    });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAuditLogs = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const logs = await prisma.auditLog.findMany({
      include: {
        user: {
          select: {
            name: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 100, // Limit to recent 100 records
    });
    return res.json(logs);
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getSystemMetrics = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const activeDevices = await prisma.device.count({ where: { status: 'ONLINE' } });
    const totalDevices = await prisma.device.count();
    const totalRooms = await prisma.room.count();
    
    // Count active guests whose expiry is in the future
    const activeGuests = await prisma.user.count({
      where: {
        role: 'GUEST',
        guestExpiresAt: {
          gt: new Date(),
        },
      },
    });

    // Mock calculations
    const co2SavedKg = parseFloat((activeDevices * 0.15).toFixed(1));

    return res.json({
      devices: {
        active: activeDevices,
        total: totalDevices,
      },
      rooms: totalRooms,
      activeGuests,
      co2SavedKg,
    });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};
