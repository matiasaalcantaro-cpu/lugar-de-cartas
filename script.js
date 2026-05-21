const storageKey = 'archivosEscritos';
const titleInput = document.getElementById('documentTitle');
const contentInput = document.getElementById('documentContent');
const saveButton = document.getElementById('saveButton');
const clearButton = document.getElementById('clearButton');
const clearStorageButton = document.getElementById('clearStorageButton');
const entriesList = document.getElementById('entriesList');
const savedCount = document.getElementById('savedCount');
const searchInput = document.getElementById('searchInput');
const sortButton = document.getElementById('sortButton');

let ordenarMasRecientes = true;

const db = {
  leer: () => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || '[]');
    } catch (error) {
      console.error('Error leyendo la base de datos:', error);
      return [];
    }
  },

  guardar: (archivos) => {
    localStorage.setItem(storageKey, JSON.stringify(archivos));
  },

  agregar: (archivo) => {
    const archivos = db.leer();
    archivos.push(archivo);
    db.guardar(archivos);
  },

  eliminar: (id) => {
    const archivos = db.leer().filter((archivo) => archivo.id !== id);
    db.guardar(archivos);
    return archivos;
  },

  vaciar: () => {
    localStorage.removeItem(storageKey);
  }
};

function formatearFecha(fecha) {
  return new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(fecha));
}

function mostrarMensaje(texto, tipo = 'success') {
  const mensaje = document.createElement('div');
  mensaje.textContent = texto;
  mensaje.className = `toast toast--${tipo}`;
  document.body.appendChild(mensaje);

  requestAnimationFrame(() => {
    mensaje.classList.add('toast--visible');
  });

  setTimeout(() => {
    mensaje.classList.remove('toast--visible');
    mensaje.addEventListener('transitionend', () => mensaje.remove(), { once: true });
  }, 2400);
}

function actualizarSortButton() {
  sortButton.textContent = ordenarMasRecientes ? 'Ordenar: más recientes' : 'Ordenar: más antiguos';
}

function crearEntradaHTML(archivo) {
  const item = document.createElement('div');
  item.className = 'entry';
  item.innerHTML = `
    <div class="entry-header">
      <button type="button" class="entry-toggle" data-id="${archivo.id}">
        <span class="entry-title-text">${archivo.titulo}</span>
        <span class="entry-arrow">+</span>
      </button>
      <div class="entry-actions">
        <button type="button" class="btn btn-secondary entry-delete" data-id="${archivo.id}">Eliminar</button>
      </div>
    </div>
    <div class="entry-content" hidden>
      <div class="meta">
        <span>${formatearFecha(archivo.fecha)}</span>
        <span>${archivo.contenido.length} caracteres</span>
      </div>
      <p>${archivo.contenido}</p>
      <button type="button" class="btn btn-secondary entry-close">Cerrar</button>
    </div>
  `;
  return item;
}

function aplicarFiltroYOrden(archivos) {
  const termino = searchInput.value.trim().toLowerCase();
  const filtrados = archivos.filter((archivo) => {
    return archivo.titulo.toLowerCase().includes(termino) || archivo.contenido.toLowerCase().includes(termino);
  });

  return filtrados.sort((a, b) => {
    return ordenarMasRecientes
      ? new Date(b.fecha) - new Date(a.fecha)
      : new Date(a.fecha) - new Date(b.fecha);
  });
}

function mostrarArchivos() {
  const archivosTotales = db.leer();
  const archivos = aplicarFiltroYOrden(archivosTotales);
  entriesList.innerHTML = '';
  savedCount.textContent = `Recuerdos guardados: ${archivos.length} / ${archivosTotales.length}`;

  if (archivos.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = archivosTotales.length === 0
      ? 'No hay recuerdos guardados todavía. Escribe una dedicatoria para Abril y guarda tu primer tesoro.'
      : 'No se encontraron coincidencias. Prueba con otra palabra o título.';
    entriesList.appendChild(empty);
    return;
  }

  archivos.forEach((archivo) => {
    const item = crearEntradaHTML(archivo);
    entriesList.appendChild(item);
  });
}

function limpiarFormulario() {
  titleInput.value = '';
  contentInput.value = '';
  titleInput.focus();
}

function guardarArchivo() {
  const titulo = titleInput.value.trim() || 'Carta para Abril';
  const contenido = contentInput.value.trim();

  if (!contenido) {
    mostrarMensaje('Agrega una dedicatoria antes de guardar.', 'error');
    contentInput.focus();
    return;
  }

  const archivo = {
    id: `archivo-${Date.now()}`,
    titulo,
    contenido,
    fecha: new Date().toISOString()
  };

  db.agregar(archivo);
  mostrarArchivos();
  limpiarFormulario();
  mostrarMensaje('Tu recuerdo quedó guardado en la biblioteca de Abril.', 'success');
}

function manejarClickEntrada(event) {
  const deleteButton = event.target.closest('.entry-delete');
  if (deleteButton) {
    const id = deleteButton.dataset.id;
    const archivos = db.eliminar(id);
    mostrarArchivos();
    mostrarMensaje(`Se eliminó un recuerdo. Quedan ${archivos.length}.`, 'warning');
    return;
  }

  const toggleButton = event.target.closest('.entry-toggle');
  if (toggleButton) {
    const entry = toggleButton.closest('.entry');
    const content = entry.querySelector('.entry-content');
    const arrow = toggleButton.querySelector('.entry-arrow');

    document.querySelectorAll('.entry').forEach((otherEntry) => {
      const otherContent = otherEntry.querySelector('.entry-content');
      const otherArrow = otherEntry.querySelector('.entry-arrow');
      if (otherEntry !== entry && otherContent && otherArrow) {
        otherContent.hidden = true;
        otherArrow.textContent = '+';
        otherEntry.classList.remove('open');
      }
    });

    const isOpen = !content.hidden;
    if (isOpen) {
      content.hidden = true;
      arrow.textContent = '+';
      entry.classList.remove('open');
      entriesList.classList.remove('single-open');
    } else {
      content.hidden = false;
      arrow.textContent = '−';
      entry.classList.add('open');
      entriesList.classList.add('single-open');
    }
    return;
  }

  const closeButton = event.target.closest('.entry-close');
  if (closeButton) {
    const entry = closeButton.closest('.entry');
    const content = entry.querySelector('.entry-content');
    content.hidden = true;
    entry.classList.remove('open');
    entriesList.classList.remove('single-open');
    const arrow = entry.querySelector('.entry-arrow');
    if (arrow) arrow.textContent = '+';
    return;
  }
}

function confirmarVaciar() {
  if (!confirm('¿Seguro que quieres eliminar todos los recuerdos de la biblioteca?')) return;
  db.vaciar();
  mostrarArchivos();
  mostrarMensaje('La biblioteca de Abril quedó limpia.', 'warning');
}

saveButton.addEventListener('click', guardarArchivo);
clearButton.addEventListener('click', limpiarFormulario);
clearStorageButton.addEventListener('click', confirmarVaciar);
searchInput.addEventListener('input', mostrarArchivos);
sortButton.addEventListener('click', () => {
  ordenarMasRecientes = !ordenarMasRecientes;
  actualizarSortButton();
  mostrarArchivos();
});
entriesList.addEventListener('click', manejarClickEntrada);

actualizarSortButton();
mostrarArchivos();
