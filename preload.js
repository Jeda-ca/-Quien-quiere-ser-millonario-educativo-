/*
 * Expone APIs de Electron/Node.js de forma segura al proceso
 * de renderizado (tu app web 'index.html' y 'creador.html').
 */

const { contextBridge, ipcRenderer } = require('electron');

// Expone un objeto global 'window.electronAPI'
contextBridge.exposeInMainWorld('electronAPI', {
  
  /**
   * Envía los datos al proceso 'main' (main.js) para ser guardados.
   * @param {object} data - El objeto 'allData' (que contiene 'ediciones').
   */
  guardarDatos: (data) => ipcRenderer.invoke('guardar-datos', data),

  /**
   * Pide los datos al proceso 'main' (main.js) para ser leídos.
   */
  leerDatos: () => ipcRenderer.invoke('leer-datos')
});