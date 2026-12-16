import 'dotenv/config'
import express from "express"
import { corsMiddleware } from "./middleware/cors.js";
import { tipoproductoRouter } from "./tipoproducto/tipoproducto.routers.js";
import { productoRouter } from "./producto/producto.router.js";
import { usuarioRouter } from "./usuario/usuario.routers.js";
import { productosPedidoRouter } from './productos_pedido/prod_ped.routers.js';
import { pedidoRouter } from "./pedido/pedido.routters.js";
import { errorMiddleware } from './middleware/error.js';
import swaggerUi from 'swagger-ui-express';
import { openApiDocument } from './shared/openapi.js';
import { closeDatabase, connectDatabase } from './shared/db/orm.js';
import { pagoRouter } from './pago/pago.router.js';


const app = express()
app.use(corsMiddleware)
app.use(express.json())

// archivos estáticos para subir imágenes
app.use('/uploads', express.static('uploads'));

app.get('/openapi.json', (_req, res) => {
  res.json(openApiDocument);
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

app.use('/api/tipoproducto', tipoproductoRouter)
app.use('/api/producto', productoRouter)
app.use('/api/usuario', usuarioRouter)
app.use('/api/pedido', pedidoRouter)
app.use('/api/productos_pedido', productosPedidoRouter);
app.use('/api/pago', pagoRouter);

//para cuando el url esta mal escrito
app.use((req, res) => {
  return res.status(404).send({ message: 'Ruta no encontrada' })
})

app.use(errorMiddleware);

const port = Number(process.env.PORT || 4000);

export { app };

export async function startServer(): Promise<void> {
  await connectDatabase();

  app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}/`);
  });
}

if (process.env.NODE_ENV !== 'test') {
  startServer().catch(error => {
    console.error('No se pudo iniciar el servidor:', error);
    process.exitCode = 1;
  });
}

async function shutdown(signal: string): Promise<void> {
  console.log(`Recibiendo ${signal}, cerrando conexiones...`);
  await closeDatabase();
  process.exit(0);
}

process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));
