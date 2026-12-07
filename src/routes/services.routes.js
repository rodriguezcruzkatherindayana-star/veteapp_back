
import { Router } from 'express';
import prisma from '../config/prisma.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = Router();

// Obtener los servicios del proveedor autenticado
router.get('/mine', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'PROVIDER') {
      return res.status(403).json({
        message: 'Solo los proveedores pueden consultar sus servicios.',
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

    const services = await prisma.service.findMany({
      where: { providerId: provider.id },
      orderBy: { createdAt: 'desc' },
    });

    return res.json(services);
  } catch (error) {
    console.error('Error al consultar servicios:', error);
    return res.status(500).json({
      message: 'No fue posible consultar los servicios.',
    });
  }
});

// Registrar un servicio
router.post('/', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'PROVIDER') {
      return res.status(403).json({
        message: 'Solo los proveedores pueden registrar servicios.',
      });
    }

    const {
      name,
      category,
      description,
      price,
      duration,
    } = req.body ?? {};

    if (!name || !category || price === undefined || duration === undefined) {
      return res.status(400).json({
        message: 'Completa los campos obligatorios.',
      });
    }

    const numericPrice = Number(price);
    const numericDuration = Number(duration);

    if (
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0 ||
      !Number.isInteger(numericDuration) ||
      numericDuration <= 0
    ) {
      return res.status(400).json({
        message: 'El precio y la duración deben ser valores válidos.',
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

    const service = await prisma.service.create({
      data: {
        providerId: provider.id,
        name: name.trim(),
        category: category.trim(),
        description: description?.trim() || null,
        price: numericPrice,
        duration: numericDuration,
      },
    });

    return res.status(201).json({
      message: 'Servicio registrado correctamente.',
      service,
    });
  } catch (error) {
    console.error('Error al registrar servicio:', error);
    return res.status(500).json({
      message: 'No fue posible registrar el servicio.',
    });
  }
});


// Editar un servicio
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'PROVIDER') {
      return res.status(403).json({
        message: 'Solo los proveedores pueden editar servicios.',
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

    const { name, category, description, price, duration } = req.body ?? {};

    const service = await prisma.service.findFirst({
      where: {
        id: req.params.id,
        providerId: provider.id,
      },
    });

    if (!service) {
      return res.status(404).json({
        message: 'Servicio no encontrado.',
      });
    }

    const data = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({ message: 'Nombre no válido.' });
      }
      data.name = name.trim();
    }

    if (category !== undefined) {
      if (typeof category !== 'string' || !category.trim()) {
        return res.status(400).json({ message: 'Categoría no válida.' });
      }
      data.category = category.trim();
    }

    if (description !== undefined) {
      data.description = description?.trim() || null;
    }

    if (price !== undefined) {
      const numericPrice = Number(price);
      if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
        return res.status(400).json({ message: 'Precio no válido.' });
      }
      data.price = numericPrice;
    }

    if (duration !== undefined) {
      const numericDuration = Number(duration);
      if (!Number.isInteger(numericDuration) || numericDuration <= 0) {
        return res.status(400).json({ message: 'Duración no válida.' });
      }
      data.duration = numericDuration;
    }

    const updatedService = await prisma.service.update({
      where: { id: service.id },
      data,
    });

    return res.json({
      message: 'Servicio actualizado correctamente.',
      service: updatedService,
    });
  } catch (error) {
    console.error('Error al editar servicio:', error);
    return res.status(500).json({
      message: 'No fue posible editar el servicio.',
    });
  }
});


// Desactivar un servicio
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'PROVIDER') {
      return res.status(403).json({
        message: 'Solo los proveedores pueden desactivar servicios.',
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

    const service = await prisma.service.findFirst({
      where: {
        id: req.params.id,
        providerId: provider.id,
      },
    });

    if (!service) {
      return res.status(404).json({
        message: 'Servicio no encontrado.',
      });
    }

    const updatedService = await prisma.service.update({
      where: { id: service.id },
      data: { active: false },
    });

    return res.json({
      message: 'Servicio desactivado correctamente.',
      service: updatedService,
    });
  } catch (error) {
    console.error('Error al desactivar servicio:', error);
    return res.status(500).json({
      message: 'No fue posible desactivar el servicio.',
    });
  }
});

export default router;
