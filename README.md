# Titanium Fitness

Prototipo de un sistema de gestión para gimnasios: socios, cobro de cuotas, control de acceso (check-in) y dashboard para el dueño y el staff, más un portal para el socio.

| Parte | Stack | Deploy |
|---|---|---|
| `backend/` | Node + Express 5 + TypeScript, validación con zod, JWT | Render (`https://titanium-fitness-api.onrender.com/api/v1`) |
| `frontend/` | React + Vite + TypeScript + Tailwind, TanStack Query | Vercel |
| `docs/` | Colección y entornos de Postman (local y deploy) | — |

> **Prototipo:** el backend todavía no tiene base de datos. Los datos viven en memoria y salen de `backend/src/mocks/`, así que **se reinician cada vez que el servidor arranca**. En el plan gratuito de Render pasa cada vez que el servicio se duerme. La primera request después de un rato puede tardar hasta ~50 s.

## Cómo correrlo en local

Requisitos: Node `^20.19.0` o `>=22.13.0`.

```bash
# Backend: http://localhost:3000/api/v1
cd backend
cp sample.env .env
npm install
npm run dev

# Frontend: http://localhost:5173 (en otra terminal)
cd frontend
cp sample.env .env
npm install
npm run dev
```

Para comprobar que el backend responde: `GET http://localhost:3000/api/v1/health`.

## Variables de entorno

**Backend** (`backend/sample.env`)

| Variable | Default | Notas |
|---|---|---|
| `PORT` | `3000` | |
| `NODE_ENV` | `development` | En Render tiene que ser `production`. |
| `API_PREFIX` | `/api/v1` | |
| `CORS_ORIGIN` | `http://localhost:5173` | En producción, la URL del frontend en Vercel. |
| `JWT_SECRET` | — | **Obligatoria en producción.** Si falta y `NODE_ENV` no es `production`, se usa un secreto de desarrollo conocido. En Render tiene que ser un valor largo y aleatorio. |
| `JWT_EXPIRES_IN` | `8h` | |

**Frontend** (`frontend/sample.env`)

| Variable | Notas |
|---|---|
| `VITE_API_URL` | URL base de la API. Vite la incorpora **al momento del build**, así que tiene que estar configurada en Vercel antes de deployar. Si falta, el frontend apunta a `http://localhost:3000/api/v1`. |

## Usuarios de demo

| Rol | Email | Contraseña |
|---|---|---|
| ADMIN (dueño) | `fer@titanium.com` | `Admin123!` |
| STAFF | `lauti@titanium.com` | `Staff123!` |
| STAFF | `ale@titanium.com` | `Staff123!` |
| SOCIO | `socio@titanium.com` | `Socio123!` |

La pantalla de login tiene botones para entrar directo con cada uno.

## Qué incluye

- **Auth y roles:** login con JWT. ADMIN y STAFF usan el backoffice, SOCIO usa su portal. Los permisos se validan también en el backend.
- **Dashboard:** socios activos, vencimientos próximos y recaudación.
- **Socios:** alta, búsqueda, filtros, detalle y activar/desactivar (desactivar solo ADMIN).
- **Pagos:** cobro de cuotas por plan, historial, reporte de caja y anulación (solo ADMIN).
- **Asistencias:** terminal de check-in por DNI con anti-passback, historial con filtros, exportación a PDF/Excel, y corrección o eliminación de ingresos (eliminar solo ADMIN).
- **Portal del socio:** estado de su cuota y su plan.

### Limitaciones conocidas del prototipo

- Datos en memoria, sin persistencia (ver arriba).
- El cambio de contraseña en "Mi perfil" está simulado, y el mail de "Olvidé mi contraseña" no se envía de verdad.
- Las cuentas creadas desde "Registrarse" no quedan vinculadas a un socio, así que su portal muestra "cuenta no vinculada".
- El QR del portal y del check-in es ilustrativo.

## Scripts

| Carpeta | Comando | Qué hace |
|---|---|---|
| `backend` | `npm run dev` | Servidor con recarga automática |
| `backend` | `npm run build` / `npm start` | Compila a `dist/` y lo ejecuta |
| `backend` | `npm test` | Tests unitarios con Vitest |
| `backend` | `npm run lint` | ESLint |
| `frontend` | `npm run dev` | Servidor de desarrollo de Vite |
| `frontend` | `npm run build` / `npm run preview` | Build de producción y vista previa |
| `frontend` | `npm run lint` | ESLint |

Para probar la API a mano, importá en Postman `docs/TitaniumFitness.postman_collection.json` y el entorno `local` o `deploy`.

## Organización del trabajo

Tablero de tareas (Trello/Jira): <!-- TODO: pegar acá el link al tablero, después de compartirlo con los docentes -->_pendiente_

Cada integrante trabajó en sus propias ramas `feature/*` y las integró en `dev` mediante pull requests:

| Integrante | Ramas |
|---|---|
| David | `feature/david-base`, `feature/david-dashboard`, `feature/david-socios` |
| Naim | `feature/naim-pagos`, `feature/naim-checkin-socios` |
| Alejo | `feature/alejo-asistencias`, `feature/alejo-asistencias-front` |

Flujo de ramas: `feature/*` → `dev` → `main`.
