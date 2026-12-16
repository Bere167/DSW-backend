export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'DSW Tienda Informática API',
    version: '1.0.0',
  },
  servers: [
    { url: 'http://localhost:4000', description: 'Servidor local' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/api/producto': {
      get: {
        summary: 'Lista productos activos',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
        ],
        responses: {
          200: { description: 'Listado de productos' },
        },
      },
    },
    '/api/usuario/login': {
      post: {
        summary: 'Inicia sesión',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['user_usuario', 'contraseña'],
                properties: {
                  user_usuario: { type: 'string' },
                  contraseña: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Token JWT generado' },
          401: { description: 'Credenciales incorrectas' },
        },
      },
    },
    '/api/usuario/profile': {
      get: {
        summary: 'Obtiene el perfil del usuario autenticado',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Perfil del usuario' },
          401: { description: 'Token ausente o inválido' },
        },
      },
      put: {
        summary: 'Actualiza el perfil del usuario autenticado',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Perfil actualizado' },
          401: { description: 'Token ausente o inválido' },
        },
      },
    },
    '/api/pago/preferencia/{idPedido}': {
      post: {
        summary: 'Crea una preferencia de Mercado Pago para un pedido',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'idPedido', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          201: { description: 'Preferencia creada con initPoint' },
          400: { description: 'Pedido inválido o sin productos' },
          401: { description: 'Token ausente o inválido' },
          403: { description: 'El pedido pertenece a otro usuario' },
        },
      },
    },
    '/api/pago/webhook': {
      post: {
        summary: 'Recibe notificaciones de pago de Mercado Pago',
        responses: {
          200: { description: 'Notificación recibida' },
        },
      },
    },
    '/api/pedido/crear-desde-carrito': {
      post: {
        summary: 'Crea un pedido desde el carrito',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['items'],
                properties: {
                  items: {
                    type: 'array',
                    items: {
                      type: 'object',
                      required: ['id_producto', 'cantidad'],
                      properties: {
                        id_producto: { type: 'integer' },
                        cantidad: { type: 'integer', minimum: 1 },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Pedido creado' },
          400: { description: 'Datos o stock inválidos' },
        },
      },
    },
  },
};
