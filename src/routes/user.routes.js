import { Router } from 'express';
import authMiddleware from '../middlewares/auth.middleware.js';
import prisma from '../config/prisma.js';

const router = Router();

router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: 'Usuario no encontrado',
      });
    }

    res.json({
      message: 'Perfil obtenido correctamente',
      user,
    });
  } catch (error) {
    res.status(500).json({
      message: 'Error al consultar el perfil',
    });
  }
});

export default router;