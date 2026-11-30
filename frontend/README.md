# Titanium Fitness · Frontend

SPA en React + Vite + TypeScript + Tailwind. Usa TanStack Query para los datos y axios (`src/api/httpClient.ts`) para hablar con la API.

La guía completa (cómo correr todo el proyecto, usuarios demo y limitaciones del prototipo) está en el [README de la raíz](../README.md).

## Correrlo

```bash
cp sample.env .env   # define VITE_API_URL
npm install
npm run dev          # http://localhost:5173
```

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Chequeo de tipos (`tsc -b`) y build de producción en `dist/` |
| `npm run preview` | Sirve el build localmente |
| `npm run lint` | ESLint |

## Deploy (Vercel)

- Configurá `VITE_API_URL` en el proyecto de Vercel **antes** del build, porque Vite la incorpora al compilar. Si falta, la app apunta a `http://localhost:3000/api/v1`.
- `vercel.json` redirige todas las rutas a `index.html` para que funcione el router del lado del cliente.

## Estructura

```
src/
  api/         cliente HTTP y manejo de errores
  components/  UI compartida (tablas, filtros, paginación, exportación)
  context/     sesión (AuthContext)
  features/    socios, pagos y asistencias (páginas, API y tipos)
  hooks/       hooks compartidos (por ejemplo, filtros y paginación en la URL)
  layouts/     layout principal con la navegación
  pages/       auth, dashboard, portal del socio y perfil
  router/      rutas y guardas por rol
  types/       tipos compartidos
```
