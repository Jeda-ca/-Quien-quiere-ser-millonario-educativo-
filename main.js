/*
 * 1. Crea la ventana principal de la aplicación.
 * 2. Carga 'index.html' en esa ventana.
 * 3. Escucha eventos del 'preload.js' para interactuar con el SO.
 */

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

// --- MANEJO DE DATOS ---

// Esta es la ruta donde la app *instalada* guardará los datos
const DATA_PATH = path.join(app.getPath('userData'), 'ediciones.json');
// Esta es la ruta a los datos *originales* dentro de tu proyecto
const ASSETS_DATA_PATH = path.join(__dirname, 'data', 'ediciones.json');

/**
 * Asegura que el archivo de datos exista en el directorio de datos del usuario.
 * Si es la primera vez que se corre la app, copia el JSON original.
 */
function inicializarDatos() {
    if (!fs.existsSync(DATA_PATH)) {
        try {
            fs.copyFileSync(ASSETS_DATA_PATH, DATA_PATH);
        } catch (error) {
            console.error('Error al copiar el archivo de datos inicial:', error);
        }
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
        // Escribe los datos en el archivo JSON (en la carpeta de usuario)
        fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
        return { success: true };
    } catch (error) {
        console.error('Error al guardar los datos:', error);
        return { success: false, error: error.message };
    }
});

// --- Listener para Leer Datos ---
ipcMain.handle('leer-datos', (event) => {
    try {
        // Intenta leer los datos guardados por el usuario
        const data = fs.readFileSync(DATA_PATH, 'utf-8');
        return { success: true, data: JSON.parse(data) };
    } catch (error) {
        // Si falla (ej. 1ra vez), usa el archivo original
        try {
            const data = fs.readFileSync(ASSETS_DATA_PATH, 'utf-8');
            return { success: true, data: JSON.parse(data) };
        } catch (errorOriginal) {
            console.error('Error al leer los datos originales:', errorOriginal);
            return { success: false, error: errorOriginal.message };
        }
    }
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