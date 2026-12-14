# Punto de venta (punt-venta)

Punto de venta sencillo para negocios pequeños que venden directamente al mostrador. Incluye ventas directas, apartados con abonos, catálogo de productos e historial de ventas con corte.

## Funciones

- Inicio de sesión con usuario y contraseña, y con cuenta de Google (opcional)
- Venta directa con descuento y método de pago. Descuenta inventario.
- Apartados con cliente, abonos, liquidación y cancelación (la cancelación regresa el inventario)
- Catálogo de categorías y productos (solo administrador)
- Historial de ventas con filtros por fecha y estado, y resumen por método de pago

## Tecnologías

- **Backend:** Node.js, Express, Prisma, Zod, JWT, bcrypt
- **Frontend:** React, Vite, Tailwind CSS, React Router
- **Base de datos:** PostgreSQL en [Neon](https://neon.tech)
- **Despliegue:** [Render](https://render.com) (Web Service para la API y Static Site para el frontend)

## Estructura

```
punt-venta/
├── backend/
│   ├── prisma/            # Esquema, migraciones y seed
│   ├── src/
│   │   ├── lib/           # Cliente de Prisma
│   │   ├── middleware/    # Autenticación y roles
│   │   └── routes/        # Auth, productos, categorías, ventas, clientes, apartados
│   └── .env               # Variables locales (no se sube a GitHub)
└── frontend/
    └── src/
        ├── components/    # Protección de rutas
        └── pages/         # Login, POS, Apartados, Catálogo, Ventas
```

## Requisitos

- Node.js 20 o superior
- Una base de datos PostgreSQL (por ejemplo, en Neon)

## Instalación local

### Backend

```bash
cd backend
npm install
```

Crea `backend/.env`:

```env
DATABASE_URL="postgresql://USUARIO:CONTRASEÑA@HOST/neondb?sslmode=require"
JWT_SECRET="una-cadena-larga-y-aleatoria"
CORS_ORIGIN="http://localhost:5173"
GOOGLE_CLIENT_ID="opcional"
```

Luego:

```bash
npx prisma migrate dev
npm run seed
npm run dev
```

La API queda en `http://localhost:3000`.

### Frontend

```bash
cd frontend
npm install
```

Crea `frontend/.env`:

```env
VITE_API_URL="http://localhost:3000"
VITE_GOOGLE_CLIENT_ID="opcional"
```

Luego:

```bash
npm run dev
```

La app queda en `http://localhost:5173`.

## Scripts principales (backend)

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor con recarga automática |
| `npm start` | Servidor en modo producción |
| `npm run seed` | Crea el rol admin y el usuario administrador inicial |
| `npx prisma studio` | Explorador visual de la base de datos |

## Despliegue en Render

1. **Backend (Web Service):** Root Directory `backend`, Build Command `npm install && npx prisma generate`, Start Command `npx prisma migrate deploy && npm start`. Variables: `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` (URL del frontend) y, si usas Google, `GOOGLE_CLIENT_ID`.
2. **Frontend (Static Site):** Root Directory `frontend`, Build Command `npm install && npm run build`, Publish Directory `dist`. Variables: `VITE_API_URL` (URL del backend) y, si usas Google, `VITE_GOOGLE_CLIENT_ID`. Agrega una regla de rewrite `/*` → `/index.html`.

Las variables `VITE_*` se incluyen al compilar, así que si cambian hay que volver a desplegar el frontend.

## Seguridad

- Nunca subas `.env` al repositorio.
- Cambia la contraseña del administrador inicial después de crearlo.
- Cada persona debe tener su propia cuenta. Así el historial registra quién hizo cada venta.

## Pendientes

- Pantalla para administrar usuarios
- Ajustes de inventario con motivo
- Impresión de tickets
- Cookies `httpOnly` en lugar de token en `localStorage`
