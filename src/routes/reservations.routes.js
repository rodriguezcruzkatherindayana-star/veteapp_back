
import { Router } from 'express';
import prisma from '../config/prisma.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = Router();

// Registrar una reserva
router.post('/', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'CLIENT') {
      return res.status(403).json({
        message: 'Solo los clientes pueden solicitar reservas.',
      });
    }

    const { petId, serviceId, date, notes } = req.body ?? {};

    if (!petId || !serviceId || !date) {
      return res.status(400).json({
        message: 'Completa los campos obligatorios.',
      });
    }

    const reservationDate = new Date(date);

    if (
      Number.isNaN(reservationDate.getTime()) ||
      reservationDate <= new Date()
    ) {
      return res.status(400).json({
        message: 'La fecha de la reserva debe ser válida y futura.',
      });
    }

    // Verificar que la mascota pertenezca al cliente
    const pet = await prisma.pet.findFirst({
      where: {
        id: petId,
        userId: req.user.userId,
      },
    });

    if (!pet) {
      return res.status(404).json({
        message: 'No se encontró la mascota del cliente.',
      });
    }

    // Verificar que el servicio exista y esté activo
    const service = await prisma.service.findFirst({
      where: {
        id: serviceId,
        active: true,
      },
      include: {
        provider: true,
      },
    });

    if (!service) {
      return res.status(404).json({
        message: 'El servicio no existe o no está disponible.',
      });
    }

    const reservation = await prisma.reservation.create({
      data: {
        userId: req.user.userId,
        petId: pet.id,
        providerId: service.providerId,
        serviceId: service.id,
        date: reservationDate,
        price: service.price,
        notes: typeof notes === 'string' ? notes.trim() || null : null,
      },
      include: {
        pet: true,
        provider: {
          select: {
            id: true,
            businessName: true,
            address: true,
            city: true,
          },
        },
        service: true,
      },
    });

    return res.status(201).json({
      message: 'Reserva creada correctamente.',
      reservation,
    });
  } catch (error) {
    console.error('Error al crear reserva:', error);
    return res.status(500).json({
      message: 'No fue posible crear la reserva.',
    });
  }
});

// Consultar reservas del cliente autenticado
router.get('/mine', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'CLIENT') {
      return res.status(403).json({
        message: 'Esta consulta es exclusiva para clientes.',
      });
    }

    const reservations = await prisma.reservation.findMany({
      where: {
        userId: req.user.userId,
      },
      include: {
        pet: true,
        provider: {
          select: {
            id: true,
            businessName: true,
            address: true,
            city: true,
          },
        },
        service: true,
      },
      orderBy: {
        date: 'desc',
      },
    });

    return res.json(reservations);
  } catch (error) {
    console.error('Error al consultar reservas:', error);
    return res.status(500).json({
      message: 'No fue posible consultar las reservas.',
    });
  }
});

// Consultar reservas recibidas por el proveedor
router.get('/provider/mine', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'PROVIDER') {
      return res.status(403).json({
        message: 'Esta consulta es exclusiva para proveedores.',
      });
    }

    const provider = await prisma.provider.findUnique({
      where: {
        userId: req.user.userId,
      },
    });

    if (!provider) {
      return res.status(404).json({
        message: 'No se encontró el perfil del proveedor.',
      });
    }

    const reservations = await prisma.reservation.findMany({
      where: {
        providerId: provider.id,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
        pet: true,
        service: true,
      },
      orderBy: {
        date: 'asc',
      },
    });

    return res.json(reservations);
  } catch (error) {
    console.error('Error al consultar reservas del proveedor:', error);
    return res.status(500).json({
      message: 'No fue posible consultar las reservas.',
    });
  }
});


 // Confirmar una reserva (proveedor)
router.patch('/:id/confirm', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'PROVIDER') {
      return res.status(403).json({
        message: 'Solo los proveedores pueden confirmar reservas.',
      });
    }

    const provider = await prisma.provider.findUnique({
      where: { userId: req.user.userId },
    });

    if (!provider) {
      return res.status(404).json({
        message: 'No se encontró el perfil del proveedor.',
      });
    }

    const reservation = await prisma.reservation.findFirst({
      where: {
        id: req.params.id,
        providerId: provider.id,
      },
    });

    if (!reservation) {
      return res.status(404).json({
        message: 'Reserva no encontrada.',
      });
    }

    if (reservation.status !== 'PENDING') {
      return res.status(400).json({
        message: 'Solo se pueden confirmar reservas pendientes.',
      });
    }

    const updated = await prisma.reservation.update({
      where: { id: reservation.id },
      data: { status: 'CONFIRMED' },
    });

    return res.json({
      message: 'Reserva confirmada correctamente.',
      reservation: updated,
    });
  } catch (error) {
    console.error('Error al confirmar reserva:', error);
    return res.status(500).json({
      message: 'No fue posible confirmar la reserva.',
    });
  }
});

// Cancelar una reserva (cliente)
router.patch('/:id/cancel', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'CLIENT') {
      return res.status(403).json({
        message: 'Solo los clientes pueden cancelar sus reservas.',
      });
    }

    const reservation = await prisma.reservation.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.userId,
      },
    });

    if (!reservation) {
      return res.status(404).json({
        message: 'Reserva no encontrada.',
      });
    }

    if (!['PENDING', 'CONFIRMED'].includes(reservation.status)) {
      return res.status(400).json({
        message: 'Esta reserva ya no puede cancelarse.',
      });
    }

    const updated = await prisma.reservation.update({
      where: { id: reservation.id },
      data: { status: 'CANCELLED' },
    });

    return res.json({
      message: 'Reserva cancelada correctamente.',
      reservation: updated,
    });
  } catch (error) {
    console.error('Error al cancelar reserva:', error);
    return res.status(500).json({
      message: 'No fue posible cancelar la reserva.',
    });
  }
});

// Completar una reserva (proveedor)
router.patch('/:id/complete', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'PROVIDER') {
      return res.status(403).json({
        message: 'Solo los proveedores pueden completar reservas.',
      });
    }

    const provider = await prisma.provider.findUnique({
      where: { userId: req.user.userId },
    });

    if (!provider) {
      return res.status(404).json({
        message: 'No se encontró el perfil del proveedor.',
      });
    }

    const reservation = await prisma.reservation.findFirst({
      where: {
        id: req.params.id,
        providerId: provider.id,
      },
    });

    if (!reservation) {
      return res.status(404).json({
        message: 'Reserva no encontrada.',
      });
    }

    if (reservation.status !== 'CONFIRMED') {
      return res.status(400).json({
        message: 'Solo se pueden completar reservas confirmadas.',
      });
    }

    const updated = await prisma.reservation.update({
      where: { id: reservation.id },
      data: { status: 'COMPLETED' },
    });

    return res.json({
      message: 'Reserva completada correctamente.',
      reservation: updated,
    });
  } catch (error) {
    console.error('Error al completar reserva:', error);
    return res.status(500).json({
      message: 'No fue posible completar la reserva.',
    });
  }
});


export default router;
