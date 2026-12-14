# NOESIS ORBIS | The Universe of Knowledge

Aplicación web progresiva (PWA) educativa integral con arquitectura **local-first**, persistencia aislada por perfil en **IndexedDB (Dexie.js)**, protección criptográfica opcional mediante **Web Crypto API (PBKDF2-SHA256)** e internacionalización bilingüe (`ES` / `EN`).

## Estructura del Proyecto
- `src/types/models.ts`: Modelo de datos relacional completo (20 entidades).
- `src/db/database.ts`: Esquema Dexie/IndexedDB, aislamiento por perfil, eliminación en cascada y exportación/importación JSON.
- `src/crypto/security.ts`: Derivación de claves PBKDF2-SHA256 con salt aleatorio.
- `src/i18n/translations.ts`: Diccionario completo Español / Inglés.
- `src/departments/`: Los 8 departamentos interconectados (`ATRIUM`, `ARCHIVUM`, `NOESIS`, `ACADEMIA`, `MNEMOS`, `ORBIS`, `NEXUS`, `SAPIENTIA`) + Centro de Operaciones y Configuración.
- `public/manifest.json` & `public/sw.js`: Soporte instalable PWA y caché offline.

## Instalación y Ejecución
```bash
npm install
npm run dev
```

## Compilación para Producción / Despliegue Estático
```bash
npm run build
```
La carpeta `dist/` resultante puede subirse directamente a Vercel, Netlify, GitHub Pages o Cloudflare Pages.
