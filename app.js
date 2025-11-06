/*
 * =============================================================
 * app.js - Lógica Principal del Juego
 * =============================================================
 */

// --- 1. CONSTANTES GLOBALES ---
const PIRAMIDE_PUNTOS = {
    1: 100, 2: 200, 3: 300, 4: 500, 5: 1000,
    6: 2000, 7: 4000, 8: 8000, 9: 16000, 10: 32000,
    11: 64000, 12: 125000, 13: 250000, 14: 500000, 15: 1000000
};
const FEEDBACK_ANIMATION_DURATION = 1000;
const GAME_END_DELAY = 3000;
const SCORE_ANIMATION_DURATION = 1000;

// --- 2. VARIABLES DE ESTADO ---
let todasLasEdiciones = [];
let timerIntervalId = null;
let timerTotalSegundos = 0;
let edicionParaConfirmar = null;
let puntajeAcumuladoAnim = 0;
let juegoActual = {
    edicion: null,
    nivelActual: 1,
    puntajeActual: 0,
    comodinesUsados: { '5050': false, 'llamada': false, 'publico': false }
};

// --- 3. REFERENCIAS A ELEMENTOS DEL DOM ---
const pantallaInicio = document.getElementById('pantalla-inicio');
const pantallaJuego = document.getElementById('pantalla-juego');
const pantallaResultado = document.getElementById('pantalla-resultado');
const seleccionEdicionContainer = document.getElementById('seleccion-edicion');
const piramidePuntajeContainer = document.getElementById('piramide-puntaje');
const preguntaTexto = document.getElementById('pregunta-texto');
const opcionesContainer = document.getElementById('opciones-container');
const comodin5050Btn = document.getElementById('comodin-5050');
const comodinLlamadaBtn = document.getElementById('comodin-llamada');
const comodinPublicoBtn = document.getElementById('comodin-publico');
const btnSalirJuego = document.getElementById('btn-salir-juego');
const btnSiguientePregunta = document.getElementById('btn-siguiente-pregunta');
const quizProgressTexto = document.getElementById('quiz-progress-texto');
const quizProgressBar = document.getElementById('quiz-progress-bar');
const puntajeActualTexto = document.getElementById('puntaje-actual-texto');
const modalTimerTitulo = document.getElementById('modal-timer-titulo');
const timerComodinTexto = document.getElementById('timer-comodin-texto');
const timerProgressBar = document.getElementById('timer-comodin-progress-bar');
const btnModalCerrarTimer = document.getElementById('btn-modal-cerrar-timer');
const btnModalConfirmarInicio = document.getElementById('btn-modal-confirmar-inicio');
const btnModalCancelarInicio = document.getElementById('btn-modal-cancelar-inicio');
const modalConfirmarTitulo = document.getElementById('modal-confirmar-titulo');
const modalConfirmarPresentacion = document.getElementById('modal-confirmar-presentacion');
const modalConfirmarPreguntas = document.getElementById('modal-confirmar-preguntas');
const modalConfirmarSalir = document.getElementById('modal-confirmar-salir');
const btnModalConfirmarSalir = document.getElementById('btn-modal-confirmar-salir');
const btnModalCancelarSalir = document.getElementById('btn-modal-cancelar-salir');
const resultadoTitulo = document.getElementById('resultado-titulo');
const resultadoPuntaje = document.getElementById('resultado-puntaje-final');
const resultadoIconoContainer = document.getElementById('resultado-icono-container');
const btnVolverInicio = document.getElementById('btn-volver-inicio');

// --- 4. INICIALIZACIÓN ---

document.addEventListener('DOMContentLoaded', () => {
    cargarDatosEdiciones();
    setupEventListeners();
});

async function cargarDatosEdiciones() {
    try {
        // --- CAMBIO ---
        // Ya no usamos fetch. Usamos la API de Electron expuesta en preload.js
        // (Si 'window.electronAPI' no existe, mostramos un error)
        if (!window.electronAPI) {
            throw new Error("Electron API no está disponible.");
        }
        
        const resultado = await window.electronAPI.leerDatos();

        if (resultado.success) {
            todasLasEdiciones = resultado.data.ediciones;
            mostrarMenuPrincipal();
        } else {
            throw new Error(resultado.error);
        }

    } catch (error) {
        console.error("Error fatal al cargar ediciones:", error);
        seleccionEdicionContainer.innerHTML = `<p style='color: red;'>Error: No se pudieron cargar las ediciones.</p>`;
    }
}

function mostrarMenuPrincipal() {
    seleccionEdicionContainer.innerHTML = '';
    todasLasEdiciones.forEach(edicion => {
        const boton = document.createElement('button');
        boton.className = 'btn-edicion';
        boton.textContent = edicion.titulo;
        boton.addEventListener('click', () => abrirModalConfirmarInicio(edicion));
        seleccionEdicionContainer.appendChild(boton);
    });
}

function poblarPiramidePuntaje(numPreguntas) {
    piramidePuntajeContainer.innerHTML = '';
    const nivelesDisponibles = Object.keys(PIRAMIDE_PUNTOS);

    for (let i = 0; i < numPreguntas; i++) {
        const nivel = nivelesDisponibles[i];
        if (!nivel) break; 

        const li = document.createElement('li');
        li.className = 'nivel-puntaje';
        li.dataset.nivel = nivel; 
        li.innerHTML = `
            <span>${nivel}</span> 
            <span>$${PIRAMIDE_PUNTOS[nivel].toLocaleString('es-CO')}</span>
        `;
        piramidePuntajeContainer.appendChild(li);
    }
}

function setupEventListeners() {
    opcionesContainer.querySelectorAll('.opcion').forEach(boton => {
        boton.addEventListener('click', (e) => seleccionarRespuesta(e.currentTarget.dataset.opcion));
    });
    
    comodin5050Btn.addEventListener('click', usarComodin5050);
    comodinLlamadaBtn.addEventListener('click', usarComodinLlamada);
    comodinPublicoBtn.addEventListener('click', usarComodinPublico);

    btnSalirJuego.addEventListener('click', () => mostrarModal('modal-confirmar-salir'));
    btnVolverInicio.addEventListener('click', () => mostrarPantalla('pantalla-inicio'));

    btnSiguientePregunta.addEventListener('click', () => {
        btnSiguientePregunta.style.display = 'none';
        juegoActual.nivelActual++;
        cargarPregunta(juegoActual.nivelActual);
    });

    // Modales
    btnModalConfirmarInicio.addEventListener('click', () => {
        if (edicionParaConfirmar) {
            iniciarJuego(edicionParaConfirmar);
            edicionParaConfirmar = null;
        }
        cerrarModal('modal-confirmar-inicio');
    });
    btnModalCancelarInicio.addEventListener('click', () => cerrarModal('modal-confirmar-inicio'));

    btnModalConfirmarSalir.addEventListener('click', () => {
        cerrarModal('modal-confirmar-salir');
        mostrarPantalla('pantalla-inicio');
    });
    btnModalCancelarSalir.addEventListener('click', () => cerrarModal('modal-confirmar-salir'));

    btnModalCerrarTimer.addEventListener('click', () => {
        detenerTimerComodin();
        cerrarModal('modal-comodin-timer');
    });
}


// --- 5. LÓGICA DE FLUJO DEL JUEGO ---

function mostrarPantalla(idPantalla) {
    document.querySelectorAll('.pantalla').forEach(p => p.classList.remove('activa'));
    document.getElementById(idPantalla).classList.add('activa');
}

function iniciarJuego(idEdicion) {
    const edicionSeleccionada = todasLasEdiciones.find(e => e.id === idEdicion);
    
    juegoActual = {
        edicion: edicionSeleccionada,
        nivelActual: 1,
        puntajeActual: 0,
        comodinesUsados: { '5050': false, 'llamada': false, 'publico': false }
    };
    
    document.querySelectorAll('.comodin').forEach(btn => {
        btn.classList.remove('usado');
        btn.disabled = false;
    });
    
    detenerTimerComodin();
    btnSiguientePregunta.style.display = 'none';
    resultadoIconoContainer.classList.remove('win', 'loss');
    
    puntajeAcumuladoAnim = 0;
    puntajeActualTexto.textContent = "$0";

    poblarPiramidePuntaje(edicionSeleccionada.preguntas.length);

    mostrarPantalla('pantalla-juego');
    cargarPregunta(juegoActual.nivelActual);
}

function cargarPregunta(nivel) {
    detenerTimerComodin();

    const pregunta = juegoActual.edicion.preguntas[nivel - 1];
    const totalPreguntas = juegoActual.edicion.preguntas.length;

    if (!pregunta) {
        finalizarJuego(true); // Ganó
        return;
    }
    
    quizProgressTexto.textContent = `Pregunta ${nivel} / ${totalPreguntas}`;
    quizProgressBar.style.width = `${(nivel / totalPreguntas) * 100}%`;
    
    preguntaTexto.textContent = pregunta.pregunta;
    
    pregunta.opciones.forEach(opcion => {
        const btnOpcion = document.querySelector(`.opcion[data-opcion="${opcion.letra}"]`);
        const textoOpcion = document.getElementById(`opcion-texto-${opcion.letra}`);
        
        textoOpcion.textContent = opcion.texto;
        btnOpcion.classList.remove('correcta', 'incorrecta', 'anim-correcta', 'anim-incorrecta');
        btnOpcion.disabled = false;
    });
    
    document.querySelectorAll('.nivel-puntaje').forEach(li => {
        li.classList.toggle('actual', li.dataset.nivel == nivel);
    });
}

function seleccionarRespuesta(opcionSeleccionada) {
    detenerTimerComodin();
    cerrarModal('modal-comodin-timer');
    
    const preguntaActual = juegoActual.edicion.preguntas[juegoActual.nivelActual - 1];
    const respuestaCorrecta = preguntaActual.respuestaCorrecta;
    
    opcionesContainer.querySelectorAll('.opcion').forEach(btn => btn.disabled = true);
    
    const botonSeleccionado = document.querySelector(`.opcion[data-opcion="${opcionSeleccionada}"]`);
    const botonCorrecto = document.querySelector(`.opcion[data-opcion="${respuestaCorrecta}"]`);
    
    if (opcionSeleccionada === respuestaCorrecta) {
        // RESPUESTA CORRECTA
        const puntosGanados = PIRAMIDE_PUNTOS[juegoActual.nivelActual];
        juegoActual.puntajeActual = puntosGanados;
        
        botonSeleccionado.classList.add('anim-correcta');
        
        setTimeout(() => {
            botonSeleccionado.classList.remove('anim-correcta');
            botonSeleccionado.classList.add('correcta');
            animarPuntaje(juegoActual.puntajeActual);
            btnSiguientePregunta.style.display = 'block';
        }, FEEDBACK_ANIMATION_DURATION);
        
    } else {
        // RESPUESTA INCORRECTA
        botonSeleccionado.classList.add('anim-incorrecta');
        
        setTimeout(() => {
            botonSeleccionado.classList.remove('anim-incorrecta');
            botonSeleccionado.classList.add('incorrecta');
            botonCorrecto.classList.add('correcta');
            
            setTimeout(() => {
                finalizarJuego(false); // Perdió
            }, GAME_END_DELAY);

        }, FEEDBACK_ANIMATION_DURATION);
    }
}

function animarPuntaje(nuevoPuntaje) {
    const inicio = puntajeAcumuladoAnim;
    const fin = nuevoPuntaje;
    const duracion = SCORE_ANIMATION_DURATION;
    let tiempoInicio = null;

    function paso(tiempoActual) {
        if (!tiempoInicio) tiempoInicio = tiempoActual;
        const progreso = Math.min((tiempoActual - tiempoInicio) / duracion, 1);
        
        const puntajeMostrado = Math.floor(progreso * (fin - inicio) + inicio);
        puntajeActualTexto.textContent = `$${puntajeMostrado.toLocaleString('es-CO')}`;
        
        if (progreso < 1) {
            requestAnimationFrame(paso);
        } else {
            puntajeActualTexto.textContent = `$${fin.toLocaleString('es-CO')}`;
            puntajeAcumuladoAnim = fin;
        }
    }
    requestAnimationFrame(paso);
}


function finalizarJuego(esVictoria) {
    btnSiguientePregunta.style.display = 'none';
    resultadoIconoContainer.classList.remove('win', 'loss');

    if (esVictoria) {
        resultadoTitulo.textContent = "¡Felicidades, has ganado!";
        resultadoIconoContainer.classList.add('win');
    } else {
        resultadoTitulo.textContent = "¡Juego Terminado!";
        resultadoIconoContainer.classList.add('loss');
    }
    resultadoPuntaje.textContent = `$${juegoActual.puntajeActual.toLocaleString('es-CO')}`;
    
    mostrarPantalla('pantalla-resultado');
}


// --- 6. LÓGICA DE COMODINES ---

function usarComodin5050() {
    if (juegoActual.comodinesUsados['5050']) return;
    juegoActual.comodinesUsados['5050'] = true;
    comodin5050Btn.classList.add('usado');
    comodin5050Btn.disabled = true;

    const preguntaActual = juegoActual.edicion.preguntas[juegoActual.nivelActual - 1];
    const respuestaCorrecta = preguntaActual.respuestaCorrecta;
    const todasOpciones = preguntaActual.opciones.map(opt => opt.letra);
    const opcionesIncorrectas = todasOpciones.filter(opcion => opcion !== respuestaCorrecta);

    opcionesIncorrectas.sort(() => Math.random() - 0.5);
    const opcionesADeshabilitar = [opcionesIncorrectas[0], opcionesIncorrectas[1]];

    opcionesADeshabilitar.forEach(opcionLetra => {
        const boton = document.querySelector(`.opcion[data-opcion="${opcionLetra}"]`);
        boton.disabled = true;
        document.getElementById(`opcion-texto-${opcionLetra}`).textContent = '---';
    });
}

function usarComodinLlamada() {
    if (juegoActual.comodinesUsados.llamada) return;
    juegoActual.comodinesUsados.llamada = true;
    modalTimerTitulo.textContent = "Llamada a un Amigo";
    iniciarTimerComodin(60, comodinLlamadaBtn);
}

function usarComodinPublico() {
    if (juegoActual.comodinesUsados.publico) return;
    juegoActual.comodinesUsados.publico = true;
    modalTimerTitulo.textContent = "Pregunta al Público";
    iniciarTimerComodin(40, comodinPublicoBtn);
}

function iniciarTimerComodin(segundos, comodinBtn) {
    comodinBtn.classList.add('usado');
    comodinBtn.disabled = true;
    
    const otroBtn = (comodinBtn.id === 'comodin-llamada') ? comodinPublicoBtn : comodinLlamadaBtn;
    if (!otroBtn.classList.contains('usado')) {
        otroBtn.disabled = true;
    }

    timerTotalSegundos = segundos;
    let tiempoRestante = segundos;

    const formatearTiempo = (s) => {
        const minutos = Math.floor(s / 60);
        const segundos = s % 60;
        return `${minutos.toString().padStart(2, '0')}:${segundos.toString().padStart(2, '0')}`;
    };

    timerProgressBar.style.width = '100%';
    timerComodinTexto.textContent = formatearTiempo(tiempoRestante);
    mostrarModal('modal-comodin-timer');

    timerIntervalId = setInterval(() => {
        tiempoRestante--;
        const porcentaje = (tiempoRestante / timerTotalSegundos) * 100;
        timerProgressBar.style.width = `${porcentaje}%`;

        if (tiempoRestante < 0) {
            detenerTimerComodin();
            cerrarModal('modal-comodin-timer');
        } else {
            timerComodinTexto.textContent = formatearTiempo(tiempoRestante);
        }
    }, 1000);
}

function detenerTimerComodin() {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
    timerProgressBar.style.width = '100%';
    
    if (!juegoActual.comodinesUsados.publico) comodinPublicoBtn.disabled = false;
    if (!juegoActual.comodinesUsados.llamada) comodinLlamadaBtn.disabled = false;
}


// --- 7. LÓGICA DE MODALES ---

function mostrarModal(idModal) {
    document.getElementById(idModal).classList.add('activa');
}

function cerrarModal(idModal) {
    document.getElementById(idModal).classList.remove('activa');
}

function abrirModalConfirmarInicio(edicion) {
    edicionParaConfirmar = edicion.id;
    modalConfirmarTitulo.textContent = edicion.titulo;
    modalConfirmarPresentacion.textContent = edicion.presentacion;
    modalConfirmarPreguntas.textContent = `${edicion.preguntas.length} Preguntas`;
    mostrarModal('modal-confirmar-inicio');
}
