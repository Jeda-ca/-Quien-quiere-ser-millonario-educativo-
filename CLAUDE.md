# Millonario Quiz Educativo

App de escritorio **Electron**, offline, tipo "¿Quién quiere ser millonario?",
pensada como herramienta de evaluación para docentes de zonas rurales de
Colombia (sin internet estable). Los docentes crean, editan y eliminan
"ediciones" (quizzes) y esos cambios deben guardarse de forma permanente.

## Stack

- Electron (proceso principal + renderer)
- HTML/CSS/JavaScript vanilla (ES6+) en el frontend
- Node.js `fs` para leer/escribir JSON locales
- Empaquetado con electron-builder (`npm run dist`)
- Sin frameworks de frontend, sin TypeScript, sin bundler

## Estructura (archivos clave)

- `main.js` — proceso principal de Electron; crea la ventana y maneja los
  handlers IPC (lectura/escritura de datos, diálogos, etc.)
- `preload.js` — puente seguro entre main y renderer vía `contextBridge`;
  expone al frontend solo las funciones permitidas
- `index.html` + `app.js` + `style.css` — pantalla principal y juego
- `creador.html` + `creador.js` + `creador.css` — editor de ediciones (CRUD)
- `data/` — datos de las ediciones (JSON)
- `assets/images/` — imágenes e icono (`logo.ico`)
- `package.json` — scripts y config de electron-builder

## Comandos

- `npm install` — instala dependencias
- `npm start` — corre en modo desarrollo (OJO: aquí la persistencia "parece"
  funcionar aunque esté mal; siempre validar empaquetado)
- `npm run dist` — genera el ejecutable en `dist/`

## Reglas de arquitectura

- **Seguridad Electron:** toda comunicación renderer↔main pasa por IPC
  (`ipcMain`/`ipcRenderer`) y `contextBridge` en `preload.js`. No usar
  `nodeIntegration` en el renderer ni exponer `fs` directamente al frontend.
- **Persistencia (crítico):** los datos que el usuario modifica se escriben en
  `app.getPath('userData')`, NUNCA en rutas relativas al paquete (`__dirname`,
  `process.cwd()`) ni dentro de `app.asar` (es de solo lectura al empaquetar).
- **Datos de fábrica:** si vienen ediciones preescritas dentro del paquete, se
  usan solo como semilla: copiar a `userData` en el primer arranque y trabajar
  siempre sobre esa copia.
- No mantener rutas de escritura distintas entre desarrollo y producción; el
  mismo código debe funcionar en ambos.

## Al hacer cambios

- Diagnosticar y explicar el plan antes de editar código que toque datos.
- Respetar el contrato IPC existente (nombres de canales y funciones expuestas
  en `preload.js`); cambiar la implementación interna, no la interfaz que ya
  consumen `app.js` y `creador.js`.
- No agregar dependencias sin justificarlo.
- Envolver lecturas/escrituras de archivos en `try/catch` y degradar de forma
  segura ante JSON corrupto o ausente.
- Responder y comentar en español.

## Cómo verificar la persistencia (obligatorio)

No basta con `npm start`. Probar SIEMPRE empaquetado:
1. `npm run dist`
2. Ejecutar el `.exe` (o el `.exe` dentro de `win-unpacked/`)
3. Crear una edición nueva y guardar
4. Cerrar la app por completo
5. Reabrir y confirmar que la edición sigue ahí
6. Verificar que el archivo aparece en `%APPDATA%\Millonario Quiz Educativo\ediciones.json`

El nombre de esa carpeta se fija en `main.js` con `app.setName()` + `app.setPath('userData', ...)`,
no vía `package.json`: electron-builder reescribe el `package.json` al empaquetar y puede
descartar `productName`, lo que haría que dev y producción escribieran en carpetas distintas.