
import app from './app.js';
import prisma from './config/prisma.js';

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`VeteApp API ejecutándose en el puerto ${PORT}`);
});

const shutdown = async () => {
  console.log('Cerrando servidor...');
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
