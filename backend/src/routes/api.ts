import { Router } from 'express';
import { authenticateJWT, requireRole } from '../middleware/auth';
import { login, register, getMe, createGuestInvite } from '../controllers/authController';
import { getDevices, createDevice, updateDevice, deleteDevice, controlDevice } from '../controllers/deviceController';
import { getRooms, createRoom, deleteRoom } from '../controllers/roomController';
import { getScenes, createScene, activateScene, deleteScene } from '../controllers/sceneController';
import { getAutomations, createAutomation, toggleAutomation, deleteAutomation } from '../controllers/automationController';
import { getEnergyStats, getAuditLogs, getSystemMetrics } from '../controllers/analyticsController';

const router = Router();

// ==========================================
// AUTHENTICATION
// ==========================================
router.post('/auth/login', login);
router.post('/auth/register', register); // Protects inside controller (only first user or admin can register others)
router.get('/auth/me', authenticateJWT, getMe);
router.post('/auth/guest-invite', authenticateJWT, requireRole(['ADMIN']), createGuestInvite);

// ==========================================
// ROOMS
// ==========================================
router.get('/rooms', authenticateJWT, getRooms);
router.post('/rooms', authenticateJWT, requireRole(['ADMIN']), createRoom);
router.delete('/rooms/:id', authenticateJWT, requireRole(['ADMIN']), deleteRoom);

// ==========================================
// DEVICES
// ==========================================
router.get('/devices', authenticateJWT, getDevices);
router.post('/devices', authenticateJWT, requireRole(['ADMIN']), createDevice);
router.put('/devices/:id', authenticateJWT, requireRole(['ADMIN']), updateDevice);
router.delete('/devices/:id', authenticateJWT, requireRole(['ADMIN']), deleteDevice);
router.post('/devices/:id/control', authenticateJWT, controlDevice);

// ==========================================
// SCENES
// ==========================================
router.get('/scenes', authenticateJWT, getScenes);
router.post('/scenes', authenticateJWT, createScene);
router.post('/scenes/:id/activate', authenticateJWT, activateScene);
router.delete('/scenes/:id', authenticateJWT, deleteScene);

// ==========================================
// AUTOMATIONS
// ==========================================
router.get('/automations', authenticateJWT, getAutomations);
router.post('/automations', authenticateJWT, createAutomation);
router.patch('/automations/:id/toggle', authenticateJWT, toggleAutomation);
router.delete('/automations/:id', authenticateJWT, deleteAutomation);

// ==========================================
// ANALYTICS & AUDITS
// ==========================================
router.get('/analytics/energy', authenticateJWT, getEnergyStats);
router.get('/analytics/logs', authenticateJWT, getAuditLogs);
router.get('/analytics/metrics', authenticateJWT, getSystemMetrics);

export default router;
