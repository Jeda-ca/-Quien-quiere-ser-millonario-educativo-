/*
 * 1. Crea la ventana principal de la aplicación.
 * 2. Carga 'index.html' en esa ventana.
 * 3. Escucha eventos del 'preload.js' para interactuar con el SO.
 */

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

// --- NOMBRE Y CARPETA DE DATOS ---

// Fijamos el nombre en código (no vía package.json) porque electron-builder
// reescribe el package.json al empaquetar y puede descartar 'productName'.
// Así la carpeta de datos es la MISMA en 'npm start' y en el .exe empaquetado.
const NOMBRE_APP = 'Millonario Quiz Educativo';
app.setName(NOMBRE_APP);
// Electron cachea 'userData' al arrancar, así que un setName tardío no siempre
// lo recalcula: lo fijamos de forma explícita.
app.setPath('userData', path.join(app.getPath('appData'), NOMBRE_APP));

// --- MANEJO DE DATOS ---

// Carpeta con permisos de escritura y persistente: %APPDATA%\Millonario Quiz Educativo
const RUTA_USER_DATA = app.getPath('userData');
// Único destino de escritura de la app
const DATA_PATH = path.join(RUTA_USER_DATA, 'ediciones.json');
// Archivo intermedio para que el guardado sea atómico
const DATA_TMP = DATA_PATH + '.tmp';
// Datos de fábrica dentro del paquete (app.asar): SOLO LECTURA, nunca se escribe aquí
const SEED_PATH = path.join(__dirname, 'data', 'ediciones.json');
// Carpeta que usaban versiones anteriores (venía del 'name' del package.json)
const LEGADO_PATH = path.join(app.getPath('appData'), 'millonario-quiz', 'ediciones.json');

/**
 * Comprueba que el objeto tenga la forma que espera el frontend.
 * app.js y creador.js asumen 'data.ediciones' como arreglo; sin esto revientan.
 */
function datosValidos(obj) {
    return !!obj && typeof obj === 'object' && Array.isArray(obj.ediciones);
}

/**
 * Lee y parsea un JSON sin lanzar nunca.
 * Devuelve el objeto si es válido, o null si no existe, está vacío,
 * está corrupto o no tiene la forma esperada.
 */
function leerJSONSeguro(ruta) {
    try {
        // Se quita el BOM: el Bloc de notas lo añade al guardar en UTF-8 y
        // haría fallar JSON.parse, descartando por error un archivo bueno.
        const texto = fs.readFileSync(ruta, 'utf-8').replace(/^\uFEFF/, '');
        if (!texto.trim()) return null; // archivo vacío = tan inservible como uno corrupto
        const obj = JSON.parse(texto);
        return datosValidos(obj) ? obj : null;
    } catch (error) {
        return null;
    }
}

/**
 * Crea la carpeta de datos si no existe. Sin esto, copiar o escribir falla con ENOENT.
 */
function asegurarCarpeta() {
    fs.mkdirSync(RUTA_USER_DATA, { recursive: true });
}

/**
 * Escritura atómica: primero al archivo temporal, luego rename sobre el definitivo.
 * Un rename en el mismo volumen es atómico en Windows, así que ante un corte de luz
 * queda el archivo viejo íntegro o el nuevo íntegro, nunca uno a medias.
 */
function escribirDatos(data) {
    asegurarCarpeta();
    fs.writeFileSync(DATA_TMP, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(DATA_TMP, DATA_PATH);
}

/**
 * Aparta un archivo dañado en vez de sobrescribirlo, por si el trabajo del
 * docente se puede recuperar a mano.
 */
function respaldarCorrupto() {
    try {
        fs.renameSync(DATA_PATH, `${DATA_PATH}.corrupto-${Date.now()}.bak`);
    } catch (error) {
        console.error('No se pudo respaldar el archivo corrupto:', error);
    }
}

/**
 * Deja siempre un 'ediciones.json' utilizable en userData:
 * si ya hay datos válidos no toca nada; si no, migra de la carpeta vieja
 * y, en último caso, siembra desde los datos de fábrica del paquete.
 */
function inicializarDatos() {
    try {
        asegurarCarpeta();

        // Ya hay datos buenos: no hacer nada.
        if (leerJSONSeguro(DATA_PATH)) return;

        // Existe pero no sirve (vacío o corrupto): apartarlo antes de reemplazarlo.
        if (fs.existsSync(DATA_PATH)) respaldarCorrupto();

        // Migración desde la carpeta que usaban versiones anteriores.
        // El archivo viejo no se borra: queda como respaldo natural.
        const legado = leerJSONSeguro(LEGADO_PATH);
        if (legado) {
            escribirDatos(legado);
            return;
        }

        // Primer arranque: sembrar desde los datos de fábrica (lectura del paquete).
        escribirDatos(leerJSONSeguro(SEED_PATH) || { ediciones: [] });
    } catch (error) {
        console.error('Error al inicializar los datos:', error);
    }
}

function createWindow () {
    const win = new BrowserWindow({
        width: 1280, // Un poco más grande para el escritorio
        height: 800,
        webPreferences: {
        // Adjunta el script 'preload.js' a la ventana
        preload: path.join(__dirname, 'preload.js')
        }
    });

    win.loadFile('index.html');

    // Opcional: Abre las DevTools (para depurar)
    // win.webContents.openDevTools();
}

// --- Listener para Guardar Datos ---
// Escucha el evento 'guardar-datos' que definimos en preload.js
ipcMain.handle('guardar-datos', (event, data) => {
    try {
        // Un guardado con datos malformados dejaría el archivo bueno inservible.
        if (!datosValidos(data)) {
            throw new Error('Datos inválidos: falta el arreglo "ediciones".');
        }
        escribirDatos(data);
        return { success: true };
    } catch (error) {
        console.error('Error al guardar los datos:', error);
        return { success: false, error: error.message };
    }
});

// --- Listener para Leer Datos ---
ipcMain.handle('leer-datos', (event) => {
    // Datos del usuario en userData: el caso normal.
    const datos = leerJSONSeguro(DATA_PATH);
    if (datos) return { success: true, data: datos };

    // Falta o está dañado. Reparamos el archivo en disco antes de responder:
    // si sólo devolviéramos los datos de fábrica (como antes), el siguiente
    // guardado sobrescribiría las ediciones del docente sin avisar.
    console.warn('ediciones.json ausente o corrupto en userData; regenerando.');
    inicializarDatos();

    return {
        success: true,
        data: leerJSONSeguro(DATA_PATH) || leerJSONSeguro(SEED_PATH) || { ediciones: [] }
    };
});


// --- Ciclo de Vida de la App ---
app.whenReady().then(() => {
  inicializarDatos();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
