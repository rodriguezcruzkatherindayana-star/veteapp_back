
import { Router } from 'express';
import prisma from '../config/prisma.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = Router();

// LISTAR MASCOTAS DEL USUARIO AUTENTICADO
router.get('/', authMiddleware, async (req, res) => {
  try {
    const pets = await prisma.pet.findMany({
      where: {
        userId: req.user.userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json(pets);
  } catch (error) {
    console.error('Error al listar mascotas:', error);
    res.status(500).json({
      message: 'Error al consultar las mascotas',
    });
  }
});

// REGISTRAR MASCOTA
router.post('/', authMiddleware, async (req, res) => {
  try {
    const {
      name,
      type,
      breed,
      birthDate,
      weight,
      photoUrl,
      observations,
    } = req.body ?? {};

    if (!name || !type) {
      return res.status(400).json({
        message: 'El nombre y el tipo de mascota son obligatorios',
      });
    }

    const validTypes = ['DOG', 'CAT', 'BIRD', 'OTHER'];

    if (!validTypes.includes(type)) {
      return res.status(400).json({
        message: 'Tipo de mascota no válido',
      });
    }

    const pet = await prisma.pet.create({
      data: {
        userId: req.user.userId,
        name: name.trim(),
        type,
        breed: breed || null,
        birthDate: birthDate ? new Date(birthDate) : null,
        weight: weight !== undefined && weight !== null
          ? Number(weight)
          : null,
        photoUrl: photoUrl || null,
        observations: observations || null,
      },
    });

    res.status(201).json({
      message: 'Mascota registrada correctamente',
      pet,
    });
  } catch (error) {
    console.error('Error al registrar mascota:', error);
    res.status(500).json({
      message: 'Error al registrar la mascota',
    });
  }
});

// ACTUALIZAR MASCOTA
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const existingPet = await prisma.pet.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.userId,
      },
    });

    if (!existingPet) {
      return res.status(404).json({
        message: 'Mascota no encontrada',
      });
    }

    const {
      name,
      type,
      breed,
      birthDate,
      weight,
      photoUrl,
      observations,
    } = req.body ?? {};

    const validTypes = ['DOG', 'CAT', 'BIRD', 'OTHER'];

    if (type && !validTypes.includes(type)) {
      return res.status(400).json({
        message: 'Tipo de mascota no válido',
      });
    }

    const pet = await prisma.pet.update({
      where: { id: existingPet.id },
      data: {
        ...(name !== undefined && { name: name.trim() }),
        ...(type !== undefined && { type }),
        ...(breed !== undefined && { breed }),
        ...(birthDate !== undefined && {
          birthDate: birthDate ? new Date(birthDate) : null,
        }),
        ...(weight !== undefined && {
          weight: weight === null || weight === '' ? null : Number(weight),
        }),
        ...(photoUrl !== undefined && { photoUrl }),
        ...(observations !== undefined && { observations }),
      },
    });

    res.json({
      message: 'Mascota actualizada correctamente',
      pet,
    });
  } catch (error) {
    console.error('Error al actualizar mascota:', error);
    res.status(500).json({
      message: 'Error al actualizar la mascota',
    });
  }
});

// ELIMINAR MASCOTA
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const existingPet = await prisma.pet.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.userId,
      },
    });

    if (!existingPet) {
      return res.status(404).json({
        message: 'Mascota no encontrada',
      });
    }

    await prisma.pet.delete({
      where: { id: existingPet.id },
    });

    res.json({
      message: 'Mascota eliminada correctamente',
    });
  } catch (error) {
    console.error('Error al eliminar mascota:', error);
    res.status(500).json({
      message: 'Error al eliminar la mascota',
    });
  }
});

export default router;
