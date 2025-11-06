/*
 * =============================================================
 * creador.js - Lógica del Editor de Ediciones
 * =============================================================
 */

// --- 1. VARIABLES GLOBALES Y DE ESTADO ---
let allData = { ediciones: [] };
let edicionIdParaEliminar = null;

// --- 2. REFERENCIAS AL DOM ---
const listaEdicionesUI = document.getElementById('lista-ediciones-existentes');
const editorForm = document.getElementById('editor-form');
const preguntasContainerUI = document.getElementById('preguntas-container');
const edicionIdInput = document.getElementById('edicion-id');
const edicionTituloInput = document.getElementById('edicion-titulo');
const edicionPresentacionInput = document.getElementById('edicion-presentacion');
const btnNuevaEdicion = document.getElementById('btn-nueva-edicion');
const btnAddPregunta = document.getElementById('btn-add-pregunta');
const modalConfirmarEliminar = document.getElementById('modal-confirmar-eliminar');
const btnModalConfirmarEliminar = document.getElementById('btn-modal-confirmar-eliminar');
const btnModalCancelarEliminar = document.getElementById('btn-modal-cancelar-eliminar');
const modalGuardadoExitoso = document.getElementById('modal-guardado-exitoso');
const btnModalCerrarGuardado = document.getElementById('btn-modal-cerrar-guardado');

// --- 3. INICIALIZACIÓN ---

document.addEventListener('DOMContentLoaded', () => {
    cargarEdicionesExistentes();
    setupEventListeners();
});

function setupEventListeners() {
    editorForm.addEventListener('submit', handleGuardarEdicion);
    btnNuevaEdicion.addEventListener('click', limpiarFormulario);
    btnAddPregunta.addEventListener('click', () => agregarBloquePregunta());
    btnModalCancelarEliminar.addEventListener('click', () => cerrarModal('modal-confirmar-eliminar'));
    btnModalConfirmarEliminar.addEventListener('click', confirmarEliminacion);
    btnModalCerrarGuardado.addEventListener('click', () => cerrarModal('modal-guardado-exitoso'));
}

async function cargarEdicionesExistentes() {
    try {
        // --- CAMBIO ---
        // Ya no usamos fetch. Usamos la API de Electron expuesta en preload.js
        if (!window.electronAPI) {
            throw new Error("Electron API no está disponible.");
        }
        
        const resultado = await window.electronAPI.leerDatos();
        
        if (resultado.success) {
            allData = resultado.data;
            renderizarListaEdiciones();
            
            if (allData.ediciones.length > 0) {
                cargarEdicionEnFormulario(allData.ediciones[0].id);
            } else {
                limpiarFormulario();
            }
        } else {
            throw new Error(resultado.error);
        }

    } catch (error) {
        console.error("Error cargando ediciones:", error);
        listaEdicionesUI.innerHTML = "<li style='color: red;'>Error al cargar ediciones.</li>";
    }
}

// --- 4. RENDERIZADO Y MANIPULACIÓN DEL DOM ---

function renderizarListaEdiciones() {
    listaEdicionesUI.innerHTML = '';
    allData.ediciones.forEach(edicion => {
        const li = document.createElement('li');
        li.className = 'edicion-item';
        li.innerHTML = `
            <span class="edicion-item-titulo">${edicion.titulo}</span>
            <div class="edicion-item-botones">
                <button type="button" class="btn-icono editar" data-id="${edicion.id}" title="Editar">✏️</button>
                <button type="button" class="btn-icono eliminar" data-id="${edicion.id}" title="Eliminar">🗑️</button>
            </div>
        `;
        listaEdicionesUI.appendChild(li);
    });

    listaEdicionesUI.querySelectorAll('.editar').forEach(btn => {
        btn.addEventListener('click', (e) => cargarEdicionEnFormulario(e.currentTarget.dataset.id));
    });
    listaEdicionesUI.querySelectorAll('.eliminar').forEach(btn => {
        btn.addEventListener('click', (e) => abrirModalEliminar(e.currentTarget.dataset.id));
    });
}

function agregarBloquePregunta(pregunta = null) {
    const nivel = preguntasContainerUI.children.length + 1;
    
    const div = document.createElement('div');
    div.className = 'question-block';
    div.dataset.nivel = nivel;

    const p = pregunta || { 
        pregunta: '', 
        opciones: [{letra: 'A', texto: ''}, {letra: 'B', texto: ''}, {letra: 'C', texto: ''}, {letra: 'D', texto: ''}], 
        respuestaCorrecta: 'A' 
    };

    div.innerHTML = `
        <div class="question-block-header">
            <h4>Pregunta ${nivel}</h4>
            <button type="button" class="btn-eliminar-pregunta">Eliminar</button>
        </div>
        <div class="form-group">
            <label for="pregunta-texto-${nivel}">Texto de la Pregunta:</label>
            <textarea id="pregunta-texto-${nivel}" rows="3" required>${p.pregunta}</textarea>
        </div>
        <div class="question-options-grid">
            <div class="form-group">
                <label for="opcion-A-${nivel}">Opción A:</label>
                <input type="text" id="opcion-A-${nivel}" value="${p.opciones[0].texto}" required>
            </div>
            <div class="form-group">
                <label for="opcion-B-${nivel}">Opción B:</label>
                <input type="text" id="opcion-B-${nivel}" value="${p.opciones[1].texto}" required>
            </div>
            <div class="form-group">
                <label for="opcion-C-${nivel}">Opción C:</label>
                <input type="text" id="opcion-C-${nivel}" value="${p.opciones[2].texto}" required>
            </div>
            <div class="form-group">
                <label for="opcion-D-${nivel}">Opción D:</label>
                <input type="text" id="opcion-D-${nivel}" value="${p.opciones[3].texto}" required>
            </div>
        </div>
        <div class="form-group opcion-correcta-group">
            <label for="respuesta-correcta-${nivel}">Respuesta Correcta:</label>
            <select id="respuesta-correcta-${nivel}" required>
                <option value="A" ${p.respuestaCorrecta === 'A' ? 'selected' : ''}>Opción A</option>
                <option value="B" ${p.respuestaCorrecta === 'B' ? 'selected' : ''}>Opción B</option>
                <option value="C" ${p.respuestaCorrecta === 'C' ? 'selected' : ''}>Opción C</option>
                <option value="D" ${p.respuestaCorrecta === 'D' ? 'selected' : ''}>Opción D</option>
            </select>
        </div>
    `;

    div.querySelector('.btn-eliminar-pregunta').addEventListener('click', () => {
        div.remove();
        actualizarNivelesPreguntas();
    });

    preguntasContainerUI.appendChild(div);
}

function actualizarNivelesPreguntas() {
    const bloques = preguntasContainerUI.querySelectorAll('.question-block');
    bloques.forEach((bloque, index) => {
        const nivel = index + 1;
        bloque.dataset.nivel = nivel;
        bloque.querySelector('h4').textContent = `Pregunta ${nivel}`;
    });
}

function limpiarFormulario() {
    editorForm.reset();
    edicionIdInput.value = '';
    preguntasContainerUI.innerHTML = '';
    agregarBloquePregunta(); // Añade el primer bloque de pregunta
    edicionTituloInput.focus();
}

function cargarEdicionEnFormulario(id) {
    const edicion = allData.ediciones.find(e => e.id === id);
    if (!edicion) {
        console.error("No se encontró la edición con ID:", id);
        return;
    }

    editorForm.reset();
    preguntasContainerUI.innerHTML = '';

    edicionIdInput.value = edicion.id;
    edicionTituloInput.value = edicion.titulo;
    edicionPresentacionInput.value = edicion.presentacion;

    edicion.preguntas.forEach(pregunta => {
        agregarBloquePregunta(pregunta);
    });
}


// --- 5. LÓGICA DE GUARDADO Y ELIMINACIÓN ---

async function handleGuardarEdicion(e) {
    e.preventDefault(); 

    const bloquesPregunta = preguntasContainerUI.querySelectorAll('.question-block');
    if (bloquesPregunta.length < 1) {
        alert("Error: Debes tener al menos 1 pregunta por edición.");
        return;
    }
    
    try {
        const edicionGuardada = leerFormularioComoJSON();
        
        const index = allData.ediciones.findIndex(e => e.id === edicionGuardada.id);

        if (index > -1) {
            // Actualizar edición existente
            allData.ediciones[index] = edicionGuardada;
        } else {
            // Añadir nueva edición
            allData.ediciones.push(edicionGuardada);
        }

        renderizarListaEdiciones();
        const resultado = await window.electronAPI.guardarDatos(allData);
        if (resultado.success) {
            // Mostramos el modal de éxito, pero el texto es diferente
            mostrarModalGuardadoExitoso(true);
        } else {
            throw new Error(resultado.error);
        }

    } catch (error) {
        console.error("Error al guardar:", error);
        alert(`Error al guardar: ${error.message}`);
    }
}

function leerFormularioComoJSON() {
    const id = edicionIdInput.value || `edicion-${Date.now()}`;
    const titulo = edicionTituloInput.value;
    const presentacion = edicionPresentacionInput.value;
    
    if (!titulo || !presentacion) {
        throw new Error("El título y la presentación no pueden estar vacíos.");
    }

    const preguntas = [];
    const bloquesPregunta = preguntasContainerUI.querySelectorAll('.question-block');

    bloquesPregunta.forEach((bloque, index) => {
        const nivel = index + 1;
        const preguntaTexto = bloque.querySelector(`#pregunta-texto-${nivel}`).value;
        
        const opciones = [
            { letra: 'A', texto: bloque.querySelector(`#opcion-A-${nivel}`).value },
            { letra: 'B', texto: bloque.querySelector(`#opcion-B-${nivel}`).value },
            { letra: 'C', texto: bloque.querySelector(`#opcion-C-${nivel}`).value },
            { letra: 'D', texto: bloque.querySelector(`#opcion-D-${nivel}`).value },
        ];
        
        const respuestaCorrecta = bloque.querySelector(`#respuesta-correcta-${nivel}`).value;

        if (!preguntaTexto || opciones.some(opt => !opt.texto)) {
            throw new Error(`La pregunta ${nivel} tiene campos vacíos.`);
        }

        preguntas.push({
            nivel,
            pregunta: preguntaTexto,
            opciones,
            respuestaCorrecta
        });
    });

    return { id, titulo, presentacion, preguntas };
}

function abrirModalEliminar(id) {
    edicionIdParaEliminar = id;
    mostrarModal('modal-confirmar-eliminar');
}

async function confirmarEliminacion() {
    if (!edicionIdParaEliminar) return;

    allData.ediciones = allData.ediciones.filter(e => e.id !== edicionIdParaEliminar);
    
    renderizarListaEdiciones();
    
    if (edicionIdInput.value === edicionIdParaEliminar) {
        limpiarFormulario();
    }
    
    edicionIdParaEliminar = null;
    cerrarModal('modal-confirmar-eliminar');
    const resultado = await window.electronAPI.guardarDatos(allData);
    if (!resultado.success) {
        alert(`Error al guardar la eliminación: ${resultado.error}`);
    } else {
        mostrarModalGuardadoExitoso(false);
    }
}

const modalGuardadoP = modalGuardadoExitoso.querySelector('p');
const modalGuardadoInstruccion = modalGuardadoExitoso.querySelector('p[style*="bold"]');

function mostrarModalGuardadoExitoso(esGuardado) {
    if (esGuardado) {
        modalGuardadoP.textContent = "Tu archivo 'ediciones.json' ha sido actualizado.";
        modalGuardadoInstruccion.textContent = "Los cambios se han guardado permanentemente.";
    } else {
        modalGuardadoP.textContent = "Edición eliminada.";
        modalGuardadoInstruccion.textContent = "Los cambios se han guardado.";
    }
    mostrarModal('modal-guardado-exitoso');
}

// --- 6. UTILERÍAS DE MODALES ---

function mostrarModal(idModal) {
    document.getElementById(idModal).classList.add('activa');
}

function cerrarModal(idModal) {
    document.getElementById(idModal).classList.remove('activa');
}
