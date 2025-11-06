# 🎮 Millonario Quiz Educativo

Aplicación de escritorio offline tipo "¿Quién Quiere Ser Millonario?" diseñada como herramienta de evaluación educativa. El proyecto está enfocado en docentes de zonas rurales de Colombia que carecen de conexión a internet estable y buscan una forma dinámica de crear y presentar quizzes a sus estudiantes.

## 🌟 Características Principales

* **Juego Interactivo:** Interfaz clásica de "Millonario" con preguntas, 4 opciones, y pirámide de puntaje dinámica.
* **Comodines Funcionales:** Incluye 50:50, Llamada a un Amigo (temporizador) y Pregunta al Público (temporizador).
* **100% Offline:** Funciona en un solo archivo `.exe` portable que no requiere instalación ni conexión a internet.
* **Gestor de Ediciones (CRUD):** Los docentes pueden:
    * **Crear** nuevas ediciones (quizzes) con un número variable de preguntas.
    * **Editar** ediciones existentes (cambiar títulos, preguntas, respuestas).
    * **Eliminar** ediciones que ya no necesiten.
* **Persistencia Real:** Todos los cambios hechos por el docente se guardan automáticamente en el disco. Las nuevas ediciones estarán disponibles la próxima vez que se abra la aplicación.

## 🛠️ Stack Tecnológico

* **Frontend:** HTML5, CSS3, JavaScript (Vanilla ES6+)
* **Framework de Escritorio:** [Electron.js](https://www.electronjs.org/)
* **Empaquetador:** [electron-builder](https://www.electron.build/)
* **Gestión de Paquetes:** npm
* **Manejo de Datos:** Node.js `fs` (File System) para leer y escribir archivos JSON locales.

---

## 👩‍🏫 Para la Docente (Usuario Final)

1.  Copia el archivo `MillonarioQuiz_Portable.exe` (que se encuentra en la carpeta `/dist/`) a tu USB o al escritorio de tu computador.
2.  Haz doble clic en el archivo para abrirlo. ¡No necesitas instalar nada!
3.  **Para Jugar:** Selecciona una edición de la pantalla principal y presiona "¡Jugar!".
4.  **Para Crear:** Haz clic en el botón `+` en la esquina inferior derecha para acceder al "Creador de Ediciones".
5.  **Guardado:** Cuando crees o edites una edición, solo presiona "Guardar Cambios". Tus cambios se guardarán automáticamente y de forma permanente en la aplicación.

## 💻 Para Desarrolladores (Continuar el Proyecto)

Si deseas modificar o mejorar el código fuente, sigue estos pasos:

### 1. Requisitos Previos

* Tener [Node.js](https://nodejs.org/es) instalado.

### 2. Instalación

1.  Clona este repositorio en tu máquina local:
    ```bash
    git clone [https://github.com/Jeda-ca/-Quien-quiere-ser-millonario-.git](https://github.com/Jeda-ca/-Quien-quiere-ser-millonario-.git)
    ```
2.  Navega a la carpeta del proyecto:
    ```bash
    cd -Quien-quiere-ser-millonario-
    ```
3.  Instala todas las dependencias (como Electron):
    ```bash
    npm install
    ```

### 3. Ejecutar en Modo Desarrollo

Para correr la aplicación en una ventana de escritorio (con acceso a las herramientas de desarrollador y recarga en caliente), usa:

```bash
npm start
