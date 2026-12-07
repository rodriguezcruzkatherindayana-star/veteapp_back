
import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

import prisma from '../config/prisma.js';

const router = Router();


 // Consultar proveedores aprobados
router.get('/', async (req, res) => {
  try {
    const providers = await prisma.provider.findMany({
      where: {
        approved: true,
      },
      select: {
        id: true,
        businessName: true,
        description: true,
        address: true,
        city: true,
        rating: true,
      },
      orderBy: {
        businessName: 'asc',
      },
    });

    return res.json(providers);
  } catch (error) {
    console.error('Error al consultar proveedores:', error);
    return res.status(500).json({
      message: 'No fue posible consultar los proveedores.',
    });
  }
});

// Consultar servicios activos de un proveedor
router.get('/:id/services', async (req, res) => {
  try {
    const provider = await prisma.provider.findFirst({
      where: {
        id: req.params.id,
        approved: true,
      },
    });

    if (!provider) {
      return res.status(404).json({
        message: 'Proveedor no encontrado o no disponible.',
      });
    }

    const services = await prisma.service.findMany({
      where: {
        providerId: provider.id,
        active: true,
      },
      select: {
        id: true,
        name: true,
        category: true,
        description: true,
        price: true,
        duration: true,
      },
      orderBy: {
        name: 'asc',
      },
    });

    return res.json(services);
  } catch (error) {
    console.error('Error al consultar servicios del proveedor:', error);
    return res.status(500).json({
      message: 'No fue posible consultar los servicios.',
    });
  }
});


// REGISTRAR PROVEEDOR
router.post('/register', async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      password,
      phone,
      businessName,
      description,
      address,
      city,
    } = req.body ?? {};

    if (
      !firstName ||
      !lastName ||
      !email ||
      !password ||
      !businessName
    ) {
      return res.status(400).json({
        message: 'Completa todos los campos obligatorios.',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: 'La contraseña debe tener al menos 8 caracteres.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return res.status(409).json({
        message: 'Este correo electrónico ya está registrado.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        phone: phone?.trim() || null,
        role: 'PROVIDER',
        provider: {
          create: {
            businessName: businessName.trim(),
            description: description?.trim() || null,
            address: address?.trim() || null,
            city: city?.trim() || null,
          },
        },
      },
      include: {
        provider: true,
      },
    });

    const token = jwt.sign(
      {
        userId: user.id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' },
    );

    const { password: _, ...safeUser } = user;

    return res.status(201).json({
      message: 'Proveedor registrado correctamente.',
      token,
      user: safeUser,
    });
  } catch (error) {
    console.error('Error al registrar proveedor:', error);

    return res.status(500).json({
      message: 'No fue posible registrar el proveedor.',
    });
  }
});

export default router;
