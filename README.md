# DSW Backend

API de tienda informática desarrollada con Express, TypeScript, MikroORM y MySQL.

## Requisitos

- Node.js 22
- pnpm
- MySQL Server

## Configuración

Copia el archivo de ejemplo:

```powershell
Copy-Item .env.example .env
```

Completa las variables en `.env`:

```env
PORT=4000
SECRET=clave-jwt-segura
DB_HOST=localhost
DB_NAME=tiendainformatica
DB_NAME_TEST=tiendainformatica_test
DB_USER=root
DB_PASS=tu-contrasena
CORS_ORIGINS=http://localhost:3000,http://localhost:5173,http://127.0.0.1:5173
MP_ACCESS_TOKEN=tu_access_token
MP_FRONTEND_URL=http://127.0.0.1:5173
MP_BACKEND_URL=http://127.0.0.1:4000
```

## Comandos

Instalar dependencias:

```powershell
pnpm install
```

Compilar:

```powershell
pnpm run build
```

Ejecutar en modo desarrollo:

```powershell
pnpm run start:dev
```

Ejecutar pruebas:

```powershell
pnpm test
```

Las pruebas de integración recrean la base indicada por `DB_NAME_TEST`; no apuntes esa variable a una base con datos que quieras conservar.

Aplicar migraciones:

```powershell
pnpm migrate
pnpm migrate:test
```

Deshacer la última migración (el down puede eliminar tablas y datos de esa migración):

```powershell
pnpm migrate:undo
```

## Documentación

Con el servidor iniciado:

- Swagger: http://localhost:4000/api-docs
- OpenAPI JSON: http://localhost:4000/openapi.json

## Endpoints principales

- `GET /api/producto`
- `POST /api/usuario/add`
- `POST /api/usuario/login`
- `GET /api/usuario/profile`
- `POST /api/pedido/crear-desde-carrito`
- `POST /api/pago/preferencia/:idPedido`
- `POST /api/pago/webhook`

## Pagos de prueba

Configura `MP_ACCESS_TOKEN` con una credencial de prueba y reinicia el backend.

Mercado Pago recomienda usar las cuentas y tarjetas de prueba oficiales:

- https://www.mercadopago.com.ar/developers/es/docs/checkout-pro/additional-content/test-cards
- https://www.mercadopago.com.ar/developers/es/docs/checkout-pro/additional-content/test-user

Usa un usuario, un email y una tarjeta de prueba diferentes de tus credenciales reales.

La integración redirige a:

- `/pagos/success?pedido=<id>`
- `/pagos/pending?pedido=<id>`
- `/pagos/failure?pedido=<id>`

El webhook confirma pagos y descuenta/restaura stock dentro de una transacción.

Para probar pagos localmente con retorno automático y webhook, inicia Cloudflare Tunnel hacia el frontend Docker (puerto 80):

```powershell
& 'C:\Program Files (x86)\cloudflared\cloudflared.exe' tunnel --url http://localhost:80
```

Cloudflare mostrará una URL HTTPS temporal. Usa ese mismo origen en `MP_FRONTEND_URL` y `MP_BACKEND_URL` dentro de `.env`, y recrea el backend. El frontend Nginx recibe las URLs de retorno y reenvía `/api/pago/webhook` al backend. La URL cambia cada vez que reinicies el túnel.

Después configura en Mercado Pago:

```text
https://tu-tunnel.trycloudflare.com/api/pago/webhook
```

El webhook local solo es para pruebas. Para producción usa HTTPS con dominio propio y un túnel o servidor público estable.

## Docker

Desde el backend puedes iniciar MySQL, backend y frontend:

```powershell
# Inicia Docker Desktop primero
# Ejecuta desde la carpeta raíz del backend
docker compose up --build
```

Compose busca el frontend en `../Frontend-dsw` por defecto. Si los repositorios están en carpetas separadas, configura `FRONTEND_CONTEXT` con la ruta al frontend antes de iniciar Compose:

```powershell
$env:FRONTEND_CONTEXT = 'C:/ruta/a/Frontend-dsw'
docker compose up --build
```

La aplicación estará disponible en `http://localhost`. El backend estará en `http://localhost:4000`.

Las rutas protegidas requieren el encabezado:

```http
Authorization: Bearer <token>
```
