
import express from 'express';
import cors from 'cors';
import prisma from './config/prisma.js';

import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import petsRoutes from './routes/pets.routes.js';
import providersRoutes from './routes/providers.routes.js';
import servicesRoutes from './routes/services.routes.js';
import reservationsRoutes from './routes/reservations.routes.js';

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

app.use(express.urlencoded({ extended: true }));

// Rutas
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/pets', petsRoutes);
app.use('/api/providers', providersRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/reservations', reservationsRoutes);

// Ruta principal
app.get('/', (req, res) => {
  res.json({
    message: 'Bienvenido a la API de VeteApp',
    status: 'online',
  });
});

// Verificar API y conexión con PostgreSQL
app.get('/api/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      status: 'ok',
      message: 'API funcionando correctamente',
      database: 'connected',
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'No fue posible conectar con PostgreSQL',
    });
  }
});

export default app;
