# Cifora · Cotizador Ejecutivo (PWA)

Aplicación Web Progresiva (PWA) desarrollada en **Angular v21** para la generación dinámica de cotizaciones comerciales con cálculo fiscal exacto en tiempo real, exportación a PDF, sincronización en la nube con Firebase y experiencia adaptable en modo claro y oscuro.

> Para conocer a detalle la arquitectura SOLID, el mapa de carpetas, el flujo operativo completo, el sistema de notificaciones y el esquema de hosteo, consulta [`ARQUITECTURA.md`](./ARQUITECTURA.md).

---

## Características Principales

- **Cotizador reactivo en tiempo real:** cálculo preciso de Subtotal, IVA (`16%` o `0%`) y Total Neto mediante Angular Signals y aritmética en centavos (`CalculadoraFiscalService`).
- **Exportación a PDF ejecutivo:** generación local bajo demanda con `jsPDF` y `jspdf-autotable`, logotipo vectorial de Cifora, desglose por partidas, datos del emisor, condiciones comerciales y paginación automática.
- **Autenticación y nube (Firebase):** inicio de sesión con Google o Correo/Contraseña, sincronización en tiempo real del historial en Cloud Firestore y papelera para recuperar cotizaciones eliminadas.
- **Seguridad y experiencia UX:**
  - Cierre automático de sesión por inactividad configurable (`5`, `15`, `30` o `60 min`) con aviso previo de 60 segundos.
  - Indicador de progreso ámbar en formularios (`FormAmberOrbitDirective`).
  - Micro-interacciones físicas al desechar o reutilizar cotizaciones y gesto deslizable para eliminar.
  - Retroalimentación sonora minimalista generada con Web Audio API nativa.
  - Notificaciones híbridas (toast *in-app* + notificaciones nativas/PWA) y soporte instalable offline parcial mediante Service Worker (`ngsw-config.json`).

---

## Stack Tecnológico

- **Frontend:** Angular `21.2.x` (Standalone Components, Signals, Typed Forms, `@angular/animations`, `OnPush`).
- **Estilos:** Tailwind CSS `v4` (paleta *Ejecutivo Cálido*: `#1C1917`, `#FAF9F6`, `#D97706`, `#0D9488`).
- **Backend / Persistencia:** `@angular/fire` (`firebase` `12.x`) — Authentication y Cloud Firestore.
- **PDF:** `jspdf` + `jspdf-autotable` (carga diferida).
- **PWA & Hosting:** `@angular/service-worker` + Firebase Hosting.
- **Pruebas:** Vitest `v4`.

---

## Requisitos Previos

Antes de instalar el proyecto en tu equipo asegúrate de contar con:

- **Node.js** `v20 LTS` o superior (incluye `npm`).
- **Git** instalado para clonar el repositorio.
- *(Opcional, solo para publicar)* **Firebase CLI**: `npm install -g firebase-tools`.

---

## Guía de Instalación y Uso Local

### 1. Clonar el repositorio

```bash
git clone https://github.com/Dianamar06/Cifora.git
cd Cifora
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar Firebase (Authentication y Cloud Firestore)

El proyecto utiliza las credenciales web definidas en:
- `src/environments/environment.development.ts` (desarrollo)
- `src/environments/environment.ts` (producción)

Si deseas conectarlo a tu propio proyecto de Firebase:

1. Crea un proyecto en [Firebase Console](https://console.firebase.google.com/).
2. En **Authentication → Sign-in method**, habilita los proveedores **Correo electrónico/contraseña** y **Google**.
3. En **Firestore Database**, crea la base de datos y configura las reglas de seguridad para que cada usuario acceda únicamente a sus propios documentos:

   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /usuarios/{userId} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
       match /cotizaciones/{cotizacionId} {
         allow create: if request.auth != null && request.resource.data.userId == request.auth.uid;
         allow read, update, delete: if request.auth != null && resource.data.userId == request.auth.uid;
       }
     }
   }
   ```

4. Copia la configuración del SDK Web (**Configuración del proyecto → Tus apps → SDK Web**) dentro de `src/environments/environment.development.ts` y `src/environments/environment.ts`.

### 4. Iniciar el servidor de desarrollo

```bash
npm start
```

Abre tu navegador en `http://localhost:4200/`. La aplicación se recargará automáticamente al guardar cambios.

---

## Comandos Útiles

| Comando | Descripción |
| :--- | :--- |
| `npm start` | Inicia el servidor de desarrollo en `http://localhost:4200/`. |
| `npm run build` | Compila la aplicación optimizada para producción en `dist/cotizador-app/browser` incluyendo el Service Worker PWA. |
| `npm test -- --watch=false` | Ejecuta toda la suite de pruebas unitarias con Vitest. |
| `npx tsc -p tsconfig.app.json --noEmit` | Verifica el tipado estricto de TypeScript sin generar archivos. |

---

## Despliegue en Firebase Hosting (PWA)

1. Inicia sesión en Firebase CLI y selecciona tu proyecto (definido en `.firebaserc`):

   ```bash
   firebase login
   ```

2. Compila la versión de producción:

   ```bash
   npm run build
   ```

3. Publica en Firebase Hosting:

   ```bash
   firebase deploy --only hosting
   ```

> **Nota sobre PWA:** En desarrollo (`ng serve`) el Service Worker está desactivado por defecto (`isDevMode()`). Para probar la instalación PWA y el Service Worker localmente, compila con `npm run build` y sirve `dist/cotizador-app/browser` sobre HTTPS o `localhost` (por ejemplo con `npx http-server dist/cotizador-app/browser`).

---

## Equipo de Desarrollo

- *(Agrega aquí los nombres de los integrantes del equipo)*
