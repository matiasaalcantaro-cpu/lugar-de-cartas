const storageKey = 'galeriaAbril';
const imageInput = document.getElementById('imageInput');
const uploadButton = document.getElementById('uploadButton');
const galleryGrid = document.getElementById('galleryGrid');
const galleryCount = document.getElementById('galleryCount');

const db = {
  leer: () => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || '[]');
    } catch (error) {
      console.error('Error leyendo la galería:', error);
      return [];
    }
  },
  guardar: (imagenes) => {
    localStorage.setItem(storageKey, JSON.stringify(imagenes));
  },
  agregar: (imagen) => {
    const fotos = db.leer();
    fotos.unshift(imagen);
    db.guardar(fotos);
  },
  eliminar: (id) => {
    const fotos = db.leer().filter((foto) => foto.id !== id);
    db.guardar(fotos);
    return fotos;
  }
};

function formatearFecha(fecha) {
  return new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(fecha));
}

function mostrarMensaje(texto, tipo = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast toast--${tipo}`;
  toast.textContent = texto;
  document.body.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.add('toast--visible');
  });

  setTimeout(() => {
    toast.classList.remove('toast--visible');
    toast.addEventListener('transitionend', () => toast.remove(), { once: true });
  }, 2200);
}

function crearTarjetaImagen(imagen) {
  const card = document.createElement('div');
  card.className = 'image-card';
  card.innerHTML = `
    <div class="photo-frame">
      <img src="${imagen.src}" alt="Imagen subida" />
    </div>
    <div class="image-card-body">
      <p>${formatearFecha(imagen.fecha)}</p>
      <div class="image-card-actions">
        <button type="button" class="btn btn-secondary image-delete" data-id="${imagen.id}">Eliminar</button>
      </div>
    </div>
  `;
  return card;
}

function cargarGaleria() {
  const fotos = db.leer();
  galleryGrid.innerHTML = '';
  galleryCount.textContent = `Fotos guardadas: ${fotos.length}`;

  if (fotos.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'No hay imágenes guardadas todavía. Usa el botón para subir tus recuerdos.';
    galleryGrid.appendChild(empty);
    return;
  }

  fotos.forEach((foto) => {
    galleryGrid.appendChild(crearTarjetaImagen(foto));
  });
}

function subirImagenes() {
  const archivos = Array.from(imageInput.files);
  if (archivos.length === 0) {
    mostrarMensaje('Selecciona al menos una imagen para subir.', 'error');
    return;
  }

  const lecturas = archivos.map((archivo) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        resolve({
          id: `imagen-${Date.now()}-${Math.random().toString(16).slice(2)}`,
          nombre: archivo.name,
          src: reader.result,
          fecha: new Date().toISOString()
        });
      };
      reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
      reader.readAsDataURL(archivo);
    });
  });

  Promise.all(lecturas)
    .then((imagenes) => {
      imagenes.forEach((imagen) => db.agregar(imagen));
      imageInput.value = '';
      cargarGaleria();
      mostrarMensaje(`Se subieron ${imagenes.length} imagen(es) correctamente.`, 'success');
    })
    .catch(() => {
      mostrarMensaje('No se pudieron subir las imágenes. Intenta de nuevo.', 'error');
    });
}

function eliminarImagen(event) {
  const button = event.target.closest('.image-delete');
  if (!button) return;
  const fotos = db.eliminar(button.dataset.id);
  cargarGaleria();
  mostrarMensaje(`Imagen eliminada. Quedan ${fotos.length}.`, 'warning');
}

uploadButton.addEventListener('click', subirImagenes);
galleryGrid.addEventListener('click', eliminarImagen);

const football = document.getElementById('football');
const ballSize = 70;
let ballState = {
  x: 28,
  y: 28,
  vx: 0,
  vy: 0,
  moving: false,
  paused: false,
  savedVx: 0,
  savedVy: 0
};

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function updateFootballPosition() {
  if (!ballState.moving || ballState.paused) return;

  ballState.x += ballState.vx;
  ballState.y += ballState.vy;

  const maxX = window.innerWidth - ballSize - 8;
  const maxY = window.innerHeight - ballSize - 8;

  if (ballState.x <= 8) {
    ballState.x = 8;
    ballState.vx = Math.abs(ballState.vx) * 0.84;
    ballState.vy += (Math.random() - 0.5) * 0.35;
  } else if (ballState.x >= maxX) {
    ballState.x = maxX;
    ballState.vx = -Math.abs(ballState.vx) * 0.84;
    ballState.vy += (Math.random() - 0.5) * 0.35;
  }

  if (ballState.y <= 8) {
    ballState.y = 8;
    ballState.vy = Math.abs(ballState.vy) * 0.84;
    ballState.vx += (Math.random() - 0.5) * 0.35;
  } else if (ballState.y >= maxY) {
    ballState.y = maxY;
    ballState.vy = -Math.abs(ballState.vy) * 0.84;
    ballState.vx += (Math.random() - 0.5) * 0.35;
  }

  ballState.x = clamp(ballState.x, 8, maxX);
  ballState.y = clamp(ballState.y, 8, maxY);
  football.style.left = `${ballState.x}px`;
  football.style.top = `${ballState.y}px`;

  const speed = Math.sqrt(ballState.vx * ballState.vx + ballState.vy * ballState.vy);
  if (speed < 0.15) {
    ballState.moving = false;
    football.classList.remove('moving');
    return;
  }

  requestAnimationFrame(updateFootballPosition);
}

function startFootballMovement(event) {
  if (ballState.paused) return;

  const rect = football.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const deltaX = event.clientX - centerX;
  const deltaY = event.clientY - centerY;
  const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY) || 1;
  const speed = 1.8;

  ballState.vx = (deltaX / distance) * speed;
  ballState.vy = (deltaY / distance) * speed;
  ballState.moving = true;
  ballState.x = rect.left;
  ballState.y = rect.top;
  football.classList.add('moving');
  requestAnimationFrame(updateFootballPosition);
}

football.addEventListener('click', (event) => {
  event.stopPropagation();
  startFootballMovement(event);
});

football.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  if (!ballState.moving) return;
  ballState.paused = true;
  ballState.savedVx = ballState.vx;
  ballState.savedVy = ballState.vy;
  ballState.vx = 0;
  ballState.vy = 0;
  football.classList.remove('moving');
});

window.addEventListener('pointerup', () => {
  if (!ballState.paused) return;
  ballState.paused = false;
  ballState.vx = ballState.savedVx;
  ballState.vy = ballState.savedVy;
  if (Math.abs(ballState.vx) > 0 || Math.abs(ballState.vy) > 0) {
    ballState.moving = true;
    football.classList.add('moving');
    requestAnimationFrame(updateFootballPosition);
  }
});

window.addEventListener('resize', () => {
  ballState.x = clamp(ballState.x, 8, window.innerWidth - ballSize - 8);
  ballState.y = clamp(ballState.y, 8, window.innerHeight - ballSize - 8);
  football.style.left = `${ballState.x}px`;
  football.style.top = `${ballState.y}px`;
});

football.style.left = `${ballState.x}px`;
football.style.top = `${ballState.y}px`;

cargarGaleria();
