# Arquitectura Técnica · Cifora (Cotizador Ejecutivo)

## 1. Visión General de Cifora

**Cifora** es una Aplicación Web Progresiva (PWA) para la generación dinámica de cotizaciones comerciales con cálculo fiscal en tiempo real, exportación a PDF, sincronización en la nube y experiencia adaptable (Modo Claro **Alabastro Cálido** `#FAF9F6` / Modo Oscuro **Carbón Cálido** `#141210`).

### Stack Tecnológico
- **Framework:** Angular v21 (`Standalone Components`, `@if` / `@for`, `ChangeDetectionStrategy.OnPush`).
- **Reactividad:** Angular Signals (`signal`, `computed`, `effect`) e interoperabilidad declarativa con RxJS (`toSignal`, `toObservable`).
- **Formularios:** Typed Reactive Forms (`NonNullableFormBuilder`, `FormGroup`, `FormArray`, `ControlContainer`).
- **Estilos y Animaciones:** Tailwind CSS v4 (`@theme`, tokens semánticos `canvas`, `surface`, `ink`, `accent-primary` `#D97706`, `accent-secondary` `#0D9488`) + `@angular/animations` + propiedades CSS dinámicas (`@property` y `conic-gradient` para `FormAmberOrbitDirective`).
- **Backend y Persistencia:** Firebase Authentication (Google OAuth + Correo/Contraseña) y Cloud Firestore (`@angular/fire`).
- **Exportación Documental:** `jsPDF` + `jspdf-autotable` con carga diferida (*dynamic import*) para mantener ligero el bundle inicial.
- **PWA:** `@angular/service-worker` (`ngsw-config.json`, `SwUpdate` con recarga automática en `VERSION_READY`) y `manifest.webmanifest`.

### Arquitectura Reactiva (`OnPush` + `toSignal` sin `NG0100`)
Todos los componentes utilizan `ChangeDetectionStrategy.OnPush`. Para evitar mutaciones manuales dentro de suscripciones y eliminar por diseño el error `NG0100 (ExpressionChangedAfterItHasBeenCheckedError)`:
- En `src/app/features/cotizaciones/components/cotizador-page/cotizador-page.component.ts`, los valores de `FormArray` se proyectan de forma declarativa mediante `toSignal(this.formService.conceptosArray.valueChanges.pipe(startWith(...), map(...)))`.
- Los desgloses fiscales (`Subtotal`, `IVA 16% / 0%`, `Total Neto`) se derivan con `computed()` sobre esos Signals usando aritmética entera en centavos y milésimas en `CalculadoraFiscalService`.
- Los flujos en tiempo real de Firestore (`obtenerPorUsuario`, `obtenerPorId$`) se enlazan con `toObservable` + `switchMap` + `toSignal`, sin suscripciones manuales que fuguen memoria.

---

## 2. Mapa de Carpetas

```text
cotizador-app/
├── public/
│   ├── manifest.webmanifest                 # Metadatos PWA de Cifora e iconos
│   ├── favicon.ico                          # Fallback ICO transparente
│   └── icons/                               # Iconos PNG adaptados al PWA
├── src/
│   ├── index.html                           # Título Cifora y favicon SVG vectorial
│   ├── styles.css                           # Paleta Ejecutivo Cálido, dark mode y @property de órbita ámbar
│   ├── assets/
│   │   └── icons/
│   │       └── cifora-logo.svg              # Icono vectorial minimalista sin fondo (currentColor + #D97706)
│   └── app/
│       ├── app.ts / app.html / app.config.ts / app.routes.ts
│       ├── shared/
│       │   ├── components/
│       │   │   └── cifora-logo/             # CiforaLogoComponent (SVG adaptable inline)
│       │   └── directives/
│       │       └── deslizar-eliminar.directive.ts  # Gesto Pointer Events táctil/mouse para eliminar
│       ├── core/
│       │   ├── animations/
│       │   │   └── cotizador.animations.ts  # Triggers de Splash, rutas, cascada de tarjetas y filas
│       │   ├── auth/
│       │   │   ├── adapters/                # FirebaseAuthAdapter
│       │   │   ├── components/              # SplashComponent, LoginComponent, AuthHeaderComponent, SessionTimeoutModalComponent
│       │   │   ├── guards/                  # authGuard, publicOnlyGuard
│       │   │   ├── models/                  # UsuarioPerfil
│       │   │   ├── ports/                   # AuthProviderPort
│       │   │   ├── services/                # AuthStateService, SessionTimeoutService
│       │   │   └── tokens/                  # AUTH_PORT_TOKEN
│       │   ├── audio/
│       │   │   ├── ports/                   # SoundFeedbackPort, SOUND_FEEDBACK_TOKEN
│       │   │   └── services/                # WebAudioFeedbackService (síntesis Web Audio API nativa)
│       │   ├── notifications/
│       │   │   ├── components/              # NotificacionToastComponent
│       │   │   ├── ports/                   # NotificadorPort
│       │   │   └── services/                # BrowserNotificationService, NotificacionToastService, NotificacionEstadoService, CompositeNotificadorService
│       │   ├── pwa/
│       │   │   └── services/                # PwaInstallService
│       │   ├── theme/
│       │   │   └── services/                # ThemeService (Alabastro / Carbón oscuro)
│       │   └── user/
│       │       ├── models/                  # UsuarioDocumento, NegocioInfo, PreferenciasCotizacion
│       │       ├── ports/                   # UsuarioRepository, USUARIO_REPO_TOKEN
│       │       └── repositories/            # FirestoreUsuarioRepository
│       └── features/
│           ├── perfil/
│           │   └── components/perfil-page/  # PerfilPageComponent (ajustes personales, negocio y tema)
│           └── cotizaciones/
│               ├── models/                  # ClienteInfo, ConceptoItem, DesgloseTotales, CotizacionCompleta
│               ├── ports/                   # CotizacionRepository, ExportadorDocumento
│               ├── repositories/            # FirestoreCotizacionRepository
│               ├── tokens/                  # EXPORTADOR_TOKEN
│               ├── pipes/                   # ImporteConceptoPipe (puro)
│               ├── directives/              # FormAmberOrbitDirective (borde giratorio -> sólido al validar)
│               ├── services/                # CotizacionFormService, CalculadoraFiscalService, JspdfExportadorService
│               └── components/              # CotizadorPageComponent, ClienteFormComponent, ConceptosTableComponent, ResumenTotalesComponent, HistorialCotizacionesComponent
```

---

## 3. Principios SOLID Aplicados en el Código

### S — Principio de Responsabilidad Única (*Single Responsibility Principle*)
Cada clase, servicio, directiva y componente cumple una única razón de cambio:
- `src/app/features/cotizaciones/services/cotizacion-form.service.ts` (`CotizacionFormService`): construye, valida y reinicia exclusivamente el formulario tipado de la cotización (`cliente` y `FormArray` de `conceptos`).
- `src/app/features/cotizaciones/services/calculadora-fiscal.service.ts` (`CalculadoraFiscalService`): realiza únicamente el cálculo aritmético exacto en centavos/milésimas (`Subtotal`, `IVA`, `Total Neto`), completamente desacoplado de Angular UI o Firestore.
- `src/app/core/pwa/services/pwa-install.service.ts` (`PwaInstallService`): encapsula de forma aislada los eventos `beforeinstallprompt` y `appinstalled` para exponer el Signal `canInstall`.
- `src/app/core/audio/services/web-audio-feedback.service.ts` (`WebAudioFeedbackService`): encapsula exclusivamente la inicialización perezosa de `AudioContext` (`resume()` si está suspendido) y la síntesis minimalista con ondas `sine` (`playNotificationOn`, `playNotificationOff`, `playQuoteGenerated`).
- `src/app/core/notifications/services/notificacion-estado.service.ts` (`NotificacionEstadoService`): gestiona el estado `notificationsEnabled` persistido en `localStorage` (`'cifora_notifications_enabled'`) y coordina el disparo sonoro del toggle del Header.
- `src/app/features/cotizaciones/directives/form-amber-orbit.directive.ts` (`FormAmberOrbitDirective`): controla únicamente el estado visual del borde ámbar (`idle` → `orbit` → `complete`) a partir de `statusChanges`/`valueChanges` y foco del contenedor.
- Componentes presentacionales puros (`ClienteFormComponent`, `ConceptosTableComponent`, `ResumenTotalesComponent`, `HistorialCotizacionesComponent`): delegan persistencia, cálculos y exportación al coordinador `CotizadorPageComponent` mediante `input()` y `output()`.

### O — Principio Abierto/Cerrado (*Open/Closed Principle*)
El núcleo del cotizador está abierto a nuevos formatos de exportación o canales de notificación sin modificar `CotizadorPageComponent`:
- `src/app/features/cotizaciones/ports/exportador-documento.port.ts` (`ExportadorDocumento`): contrato abstracto (`exportar(cotizacion: CotizacionCompleta): Promise<void>`) implementado por `src/app/features/cotizaciones/services/jspdf-exportador.service.ts` (`JspdfExportadorService`). Agregar exportación a Excel, CSV o XML solo requiere crear una nueva implementación y registrarla en `EXPORTADOR_TOKEN`.
- `src/app/core/notifications/ports/notificador.port.ts` (`NotificadorPort`): contrato implementado por `BrowserNotificationService`, `NotificacionToastService` y compuesto por `CompositeNotificadorService` (`src/app/core/notifications/services/composite-notificador.service.ts`), permitiendo añadir nuevos canales (p. ej. correo o push remoto) sin alterar las páginas que notifican eventos.

### L — Principio de Sustitución de Liskov (*Liskov Substitution Principle*)
Las implementaciones concretas respetan exactamente el contrato y las invariantes de sus puertos:
- `src/app/features/cotizaciones/repositories/firestore-cotizacion.repository.ts` (`FirestoreCotizacionRepository`) implementa `CotizacionRepository` (`src/app/features/cotizaciones/ports/cotizacion-repository.port.ts`) con soporte completo para `guardar`, `obtenerPorUsuario`, `moverAPapelera`, `restaurar` y `eliminar`.
- `src/app/core/auth/adapters/firebase-auth.adapter.ts` (`FirebaseAuthAdapter`) implementa `AuthProviderPort` (`src/app/core/auth/ports/auth-provider.port.ts`).
- En las pruebas unitarias (`cotizador-page.component.spec.ts`, `perfil-page.component.spec.ts`, `app.spec.ts`), cualquier implementación en memoria (*stub*) sustituye sin fricción a Firebase/Firestore conservando exactamente el comportamiento esperado por los consumidores.

### I — Principio de Segregación de Interfaces (*Interface Segregation Principle*)
Ningún módulo ni componente está forzado a depender de campos o contratos que no utiliza:
- Modelos de dominio granulares en `src/app/features/cotizaciones/models/`:
  - `cliente-info.model.ts` (`ClienteInfo`)
  - `concepto-item.model.ts` (`ConceptoItem`)
  - `desglose-totales.model.ts` (`DesgloseTotales`, `TasaIva`)
  - `cotizacion-completa.model.ts` (`CotizacionCompleta`)
- Modelos de identidad y perfil separados en `src/app/core/auth/models/usuario-perfil.model.ts` (`UsuarioPerfil`) y `src/app/core/user/models/usuario-documento.model.ts` (`UsuarioDocumento`, `NegocioInfo`, `PreferenciasCotizacion`).
- Los subformularios `ClienteFormComponent` y `ConceptosTableComponent` inyectan `ControlContainer` de Angular para acoplarse únicamente a su propio subgrupo (`FormGroup<ClienteFormControls>`) o arreglo (`FormArray<FormGroup<ConceptoFormControls>>`), sin recibir el formulario raíz completo.

### D — Principio de Inversión de Dependencias (*Dependency Inversion Principle*)
Los módulos de alto nivel (`AuthStateService`, `CotizadorPageComponent`, `PerfilPageComponent`) dependen exclusivamente de abstracciones inyectadas con `inject()` y configuradas en `src/app/app.config.ts`:
- `AUTH_PORT_TOKEN` (`src/app/core/auth/tokens/auth-port.token.ts`) → vinculado a `FirebaseAuthAdapter`.
- `USUARIO_REPO_TOKEN` (`src/app/core/user/ports/usuario-repository.port.ts`) → vinculado a `FirestoreUsuarioRepository`.
- `COTIZACION_REPO_TOKEN` (`src/app/features/cotizaciones/ports/cotizacion-repository.port.ts`) → vinculado a `FirestoreCotizacionRepository`.
- `EXPORTADOR_TOKEN` (`src/app/features/cotizaciones/tokens/exportador.token.ts`) → vinculado a `JspdfExportadorService`.
- `NOTIFICADOR_TOKEN` (`src/app/core/notifications/ports/notificador.port.ts`) → vinculado a `CompositeNotificadorService`.
- `SOUND_FEEDBACK_TOKEN` (`src/app/core/audio/ports/sound-feedback.port.ts`) → vinculado a `WebAudioFeedbackService`. Tanto `NotificacionEstadoService` (usado por el Header en `/cotizador` y `/perfil`) como `CotizadorPageComponent` (al guardar o exportar PDF con éxito) invocan la interfaz `SoundFeedbackPort` sin acoplarse directamente a la `AudioContext` del navegador, facilitando sustituir el motor de audio o inyectar un *stub* en pruebas unitarias.

---

## 4. Flujo Completo de Funcionamiento de la App

### Diagrama de Flujo General

```mermaid
flowchart TD
    Inicio["1. Arranque PWA (App + SwUpdate)"] --> Splash{"¿AuthStateService resolvió sesión?"}
    Splash -- "undefined (cargando)" --> PantallaSplash["SplashComponent visible"]
    PantallaSplash --> Splash
    Splash -- "Sin sesión (null)" --> GuardLogin["publicOnlyGuard -> /login"]
    GuardLogin --> Login["LoginComponent (Google OAuth o Correo/Contraseña)"]
    Login --> AuthOk["FirebaseAuthAdapter autentica usuario"]
    AuthOk --> Cotizador["authGuard -> /cotizador (CotizadorPageComponent)"]
    Splash -- "Sesión activa" --> Cotizador

    Cotizador --> SyncFS["Sincronización en tiempo real Firestore (toObservable + switchMap + toSignal)"]
    SyncFS --> HistorialLive["HistorialCotizacionesComponent (activas + papelera)"]
    SyncFS --> PerfilNegocio["UsuarioDocumento (datos fiscales del negocio emisor)"]

    Cotizador --> Edicion["Llenado de ClienteFormComponent y ConceptosTableComponent"]
    Edicion --> Orbit["FormAmberOrbitDirective: giro ámbar mientras inválido -> borde sólido al validar"]
    Edicion --> Calculo["Conceptos -> toSignal() -> CalculadoraFiscalService -> ResumenTotalesComponent"]

    Calculo --> AccionGuardar{"¿Acción del usuario?"}
    AccionGuardar -- "Guardar en Firestore" --> ValidarG{"¿cotizacionForm.valid?"}
    AccionGuardar -- "Descargar PDF" --> ValidarP{"¿cotizacionForm.valid?"}
    ValidarG -- "No" --> ErrorForm["markAllAsTouched + banner de validación (sin sonido)"]
    ValidarP -- "No" --> ErrorForm

    ValidarG -- "Sí" --> SaveFS["COTIZACION_REPO_TOKEN.guardar() en Cloud Firestore"]
    SaveFS --> ExitoSonido["SOUND_FEEDBACK_TOKEN.playQuoteGenerated() + CompositeNotificadorService"]
    ValidarP -- "Sí" --> ExportPDF["EXPORTADOR_TOKEN.exportar() (jsPDF lazy) con datos del negocio"]
    ExportPDF --> ExitoSonido

    HistorialLive --> AccionHist{"Acción en tarjeta del historial"}
    AccionHist -- "Reutilizar" --> AnimReutilizar["@reutilizarTarjeta + @reutilizarEnEditor + badge 'Cotización lista para reutilizar'"]
    AnimReutilizar --> Edicion
    AccionHist -- "Eliminar / Deslizar" --> AnimTirar["@tirarCotizacion (~400ms) -> moverAPapelera() (eliminadaEn)"]
    AnimTirar --> Papelera["Sección Papelera + banner 'Recuperar'"]
    Papelera -- "Restaurar" --> Restaurar["restaurar() (eliminadaEn = null) vuelve al historial"]
    Papelera -- "Eliminar definitivo" --> BorrarDoc["COTIZACION_REPO_TOKEN.eliminar() borra el documento"]
```

### Paso a Paso del Ciclo Operativo

1. **Arranque, Service Worker y Splash Screen (`App`)**
   - Al abrir Cifora, `App` (`src/app/app.ts`) verifica actualizaciones de la PWA mediante `SwUpdate` (`VERSION_READY` activa y recarga automáticamente).
   - Mientras `AuthStateService.usuario()` permanece en `undefined` (Firebase Auth resolviendo la sesión persistida), `App` muestra `SplashComponent` con el logotipo vectorial de Cifora en ámbar sobre carbón cálido.
   - Una vez resuelta la sesión, `authGuard` protege `/cotizador` y `/perfil`, mientras que `publicOnlyGuard` redirige usuarios ya autenticados desde `/login` hacia `/cotizador`.

2. **Sincronización en Tiempo Real con Cloud Firestore (`CotizadorPageComponent`)**
   - Al entrar a `/cotizador`, `toObservable(this.authState.usuario)` dispara dos flujos reactivos enlazados con `switchMap` y convertidos a Signals con `toSignal`:
     - **Historial de cotizaciones (`COTIZACION_REPO_TOKEN.obtenerPorUsuario`)**: escucha cambios en tiempo real filtrados por `userId`. Se divide mediante `computed()` en `historialCotizaciones` (`!eliminadaEn`) y `papeleraCotizaciones` (`Boolean(eliminadaEn)`).
     - **Perfil y negocio emisor (`USUARIO_REPO_TOKEN.obtenerPorId$`)**: obtiene `UsuarioDocumento` para inyectar automáticamente los datos del negocio (`nombreComercial`, `rfc`, `correoContacto`, `telefono`) al generar PDFs o guardar.

3. **Edición Guiada y Cálculo Fiscal Declarativo**
   - El usuario captura los datos en `ClienteFormComponent` y agrega o modifica partidas en `ConceptosTableComponent` (ambos conectados por `ControlContainer` al formulario tipado de `CotizacionFormService`).
   - `FormAmberOrbitDirective` observa foco y estado de validez de cada bloque: muestra un haz giratorio ámbar (`#D97706`) mientras el bloque se está llenando con campos inválidos y lo transforma en un borde sólido continuo al completarse.
   - Cada cambio en `conceptosArray` fluye declarativamente (`valueChanges` → `toSignal` → `computed`) hacia `CalculadoraFiscalService`, actualizando al instante `Subtotal`, `IVA (16% / 0%)` y `Total Neto` en `ResumenTotalesComponent` sin errores `NG0100`.

4. **Guardado, Exportación PDF y Retroalimentación Sonora**
   - Al pulsar **Guardar Cotización** o **Descargar PDF**, `construirCotizacionSiValida()` valida el formulario completo. Si faltan campos, marca controles como tocados y muestra un banner de alerta sin emitir audio.
   - Si es válido:
     - **Guardar:** persiste el documento en Cloud Firestore mediante `COTIZACION_REPO_TOKEN.guardar(...)`.
     - **PDF:** carga de forma diferida `jsPDF` + `jspdf-autotable` vía `EXPORTADOR_TOKEN.exportar(cotizacion)` e incluye el encabezado de **Cifora** y los datos del `negocioEmisor`.
   - Solo al resolverse con éxito cualquiera de estas dos acciones, `CotizadorPageComponent` ejecuta `soundFeedback.playQuoteGenerated()` (timbre armónico de 3 notas) y dispara `CompositeNotificadorService` si las notificaciones están activas.

5. **Reutilización, Papelera y Recuperación en el Historial (`HistorialCotizacionesComponent`)**
   - **Reutilizar:** al elegir una tarjeta del historial, se ejecuta la animación física `@reutilizarTarjeta` (giro 360° del icono en verde `#0D9488` y pulso), se cargan cliente, conceptos, folio y tasa de IVA en `CotizacionFormService`, y `cotizacionReutilizadaTrigger` activa `@reutilizarEnEditor` (destello `#0D9488`, entrada escalonada de partidas y toast temporal de 2.5 s `"Cotización lista para reutilizar"`), sin emitir sonido.
   - **Desechar a Papelera:** mediante el botón eliminar o el gesto táctil/mouse de `DeslizarEliminarDirective`, la tarjeta ejecuta `@tirarCotizacion` (~400 ms de inclinación y caída) antes de llamar `moverAPapelera(id)` (que marca `eliminadaEn`).
   - **Recuperar o Borrar Definitivamente:** desde el banner de recuperación rápida o desde la vista de **Papelera**, el usuario puede restaurar la cotización (`restaurar(id)` limpia `eliminadaEn`) o eliminarla permanentemente de Firestore (`eliminar(id)`).

6. **Preferencias Globales: Tema, Notificaciones, Seguridad y Perfil (`/perfil`)**
   - Desde `AuthHeaderComponent` (presente en `/cotizador` y `/perfil`), el usuario puede instalar la PWA (`PwaInstallService`), alternar Modo Claro/Oscuro (`ThemeService`) o activar/silenciar notificaciones (`NotificacionEstadoService`), persistiendo en `'cifora_notifications_enabled'` y reproduciendo `playNotificationOn()` (con animación `.cifora-bell-swing`) o `playNotificationOff()` (campana en `#78716C`).
   - En `/perfil` (`PerfilPageComponent`), el usuario edita su nombre, datos fiscales de su negocio, métricas de resumen y el **tiempo de cierre automático por inactividad** (`5`, `15`, `30` o `60 min`, por defecto `15 min`).
   - **Cierre automático de sesión (`SessionTimeoutService` + `SessionTimeoutModalComponent`):** supervisa eventos de actividad (`pointerdown`, `keydown`, `wheel`, `touchstart`, `scroll`), `visibilitychange` y sincronización entre pestañas (`cifora_last_activity_at`). Faltando 60 s muestra un diálogo para extender la sesión (`Continuar conectado`) o cerrarla al instante; si el contador llega a cero, cierra la sesión en Firebase Auth y redirige a `/login` con el aviso informativo correspondiente.

---

## 5. Cómo se Añadieron las Notificaciones

El sistema de notificaciones combina alertas visuales *in-app* (toasts), notificaciones nativas del sistema/PWA y retroalimentación sonora desacoplada bajo principios SOLID:

### Arquitectura y Flujo de Notificaciones

```mermaid
flowchart LR
    UI["AuthHeaderComponent / CotizadorPageComponent / PerfilPageComponent"] --> Estado["NotificacionEstadoService ('cifora_notifications_enabled')"]
    Estado -- "Activar (permiso concedido)" --> SoundOn["SOUND_FEEDBACK_TOKEN.playNotificationOn()"]
    Estado -- "Desactivar" --> SoundOff["SOUND_FEEDBACK_TOKEN.playNotificationOff()"]
    UI -- "Evento exitoso (Guardar / PDF / Recuperar)" --> Token["NOTIFICADOR_TOKEN"]
    Token --> Comp["CompositeNotificadorService"]
    Comp --> Toast["NotificacionToastService -> app-notificacion-toast (4.5s)"]
    Comp --> Browser["BrowserNotificationService"]
    Browser -- "SW activo" --> SWNotif["ServiceWorkerRegistration.showNotification()"]
    Browser -- "Sin SW" --> WebNotif["new Notification()"]
```

### Piezas Implementadas
1. **Contrato desacoplado (`src/app/core/notifications/ports/notificador.port.ts`)**
   - Define `NotificadorPort` (`solicitarPermiso(): Promise<boolean>`, `notificar(titulo, cuerpo): void`) y el `InjectionToken` `NOTIFICADOR_TOKEN`, vinculado en `src/app/app.config.ts` a `CompositeNotificadorService`.
2. **Canal 1 — Ventana emergente *in-app* (`NotificacionToastService` y `NotificacionToastComponent`)**
   - `NotificacionToastService` (`providedIn: 'root'`) expone el Signal `toastActual` con tipos `'exito' | 'info' | 'alerta'` y temporizador automático de `4500 ms`.
   - `NotificacionToastComponent` (`<app-notificacion-toast />` montado en `src/app/app.html`) renderiza el toast globalmente con el trigger `@toastEmergente`.
3. **Canal 2 — Notificación nativa y de PWA (`BrowserNotificationService`)**
   - Verifica `isPlatformBrowser` y soporte `'Notification' in window` antes de interactuar con la API del navegador.
   - `solicitarPermiso()` comprueba `'granted'` / `'denied'` y solicita `Notification.requestPermission()` cuando corresponde.
   - `notificar()` comprueba si existe un Service Worker registrado (`navigator.serviceWorker.getRegistration()`): si existe, dispara `registration.showNotification(...)` con `icon: 'icons/icon-192x192.png'` y `badge: 'icons/icon-72x72.png'` (compatible con PWA instalada en móvil y escritorio); en caso contrario, usa `new Notification(...)`.
4. **Adaptador compuesto (`CompositeNotificadorService`)**
   - Delega `solicitarPermiso()` a `BrowserNotificationService` y al llamar `notificar()` dispara simultáneamente el toast en pantalla (`NotificacionToastService.mostrar(..., 'exito')`) y la notificación nativa/PWA.
5. **Estado persistido y feedback sonoro (`NotificacionEstadoService`)**
   - Guarda la preferencia del usuario en `localStorage` bajo `'cifora_notifications_enabled'` (verificando compatibilidad cuando el navegador tiene `Notification.permission === 'granted'`).
   - Al activar con permiso concedido reproduce `playNotificationOn()` y emite la alerta inicial `"Notificaciones activas"`. Si el usuario negó permisos en el navegador, muestra un toast `'alerta'` explicando cómo habilitarlos. Al silenciar, cierra el toast activo y reproduce `playNotificationOff()`.

---

## 6. Cómo se Añadió el Hosteo (Firebase Hosting + PWA)

Cifora se despliega como aplicación estática SPA + PWA sobre **Firebase Hosting**, aprovechando la compilación de producción de Angular y la estrategia de actualización controlada del Service Worker:

### Configuración de Proyecto y Salida de Build
- **Proyecto Firebase (`.firebaserc`):** vincula el alias `default` al proyecto `cotizador-ejecutivo`.
- **Builder de producción (`angular.json`):** `ng build` utiliza `@angular/build:application` con configuración `production` por defecto:
  - Genera los archivos del navegador en `dist/cotizador-app/browser`.
  - Aplica `"outputHashing": "all"` para invalidación automática de caché en bundles JS/CSS.
  - Integra el Service Worker mediante `"serviceWorker": "ngsw-config.json"`.
  - Incluye el `manifest.webmanifest`, `public/` (iconos PNG y `favicon.ico`) y `src/assets/` (icono vectorial `assets/icons/cifora-logo.svg`).

### Reglas de Hosteo (`firebase.json`)
- **Directorio público:** `"public": "dist/cotizador-app/browser"`, ignorando `firebase.json`, archivos ocultos y `node_modules`.
- **Enrutamiento SPA (`rewrites`):** redirige `"source": "**"` hacia `"/index.html"`, permitiendo recargar o abrir directamente rutas internas de Angular (`/login`, `/cotizador`, `/perfil`) sin errores 404.
- **Cabeceras de caché (`headers`):** aplica `Cache-Control: no-cache, no-store, must-revalidate` específicamente sobre `/@(ngsw-worker.js|ngsw.json|index.html)`. Esto garantiza que Firebase Hosting no sirva versiones cacheadas del manifiesto del Service Worker ni del `index.html` tras un nuevo despliegue.

### Caché PWA y Actualización Automática (`ngsw-config.json` + `App`)
- **Grupos de recursos (`ngsw-config.json`):**
  - Grupo `app` (`installMode: "prefetch"`): precarga `/favicon.ico`, `/assets/icons/cifora-logo.svg`, `/index.html`, `/index.csr.html`, `/manifest.webmanifest`, `/*.css` y `/*.js`.
  - Grupo `assets` (`installMode: "lazy"`, `updateMode: "prefetch"`): cachea bajo demanda imágenes y tipografías.
- **Auto-recarga al desplegar (`src/app/app.ts`):** `App` se suscribe a `SwUpdate.versionUpdates` filtrando `VERSION_READY`, activa la nueva versión (`activateUpdate()`) y recarga la página (`document.location.reload()`) para que los usuarios reciban inmediatamente los cambios publicados.

### Flujo de Publicación
1. Compilar la aplicación en modo producción: `npm run build` (`ng build`), generando `dist/cotizador-app/browser`.
2. Publicar en Firebase Hosting: `firebase deploy --only hosting`.
