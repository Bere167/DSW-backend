import { Router } from 'express';
import { validateToken } from '../middleware/token.js';
import { crearPreferencia, webhookPago } from './pago.controler.js';

export const pagoRouter = Router();

pagoRouter.post('/preferencia/:idPedido', validateToken, crearPreferencia);
pagoRouter.post('/webhook', webhookPago);
