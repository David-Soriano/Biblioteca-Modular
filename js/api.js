/**
 * js/api.js
 * 
 * Capa de Servicios (Mock API)
 * Simula el backend para un sistema basado en un Arreglo de tamaño Fijo (O(1)).
 */

const TOTAL_SLOTS = 100;
// Representación del estante: arreglo de tamaño fijo
let shelf = new Array(TOTAL_SLOTS).fill(null);

// Datos iniciales para poblar el estante e ilustrar el diseño.
const dummyData = [
    { id: '101', title: 'Cien Años de Soledad', author: 'Gabriel García Márquez' },
    { id: '102', title: '1984', author: 'George Orwell' },
    { id: '103', title: 'Un Mundo Feliz', author: 'Aldous Huxley' },
    null, // Ranura vacía intencional (Posición 3)
    { id: '105', title: 'Rayuela', author: 'Julio Cortázar' },
    { id: '106', title: 'Ficciones', author: 'Jorge Luis Borges' },
    null, // Ranura vacía intencional (Posición 6)
    { id: '108', title: 'La Metamorfosis', author: 'Franz Kafka' },
    { id: '109', title: 'El Aleph', author: 'Jorge Luis Borges' },
    { id: '110', title: 'Pedro Páramo', author: 'Juan Rulfo' }
];

// Poblar el arreglo simulando estado inicial del backend
dummyData.forEach((book, index) => {
    if(index < TOTAL_SLOTS) shelf[index] = book;
});

// NUEVO: Array simulado para Usuarios (Estructura lineal)
let users = [
    { id: 'USR-101', nombre: 'Ana García', tipoDocumento: 'CC', numeroDocumento: '100223344', librosPrestados: ['104'] },
    { id: 'USR-102', nombre: 'Carlos Mendoza', tipoDocumento: 'CC', numeroDocumento: '100556677', librosPrestados: [] },
    { id: 'USR-103', nombre: 'Elena Rostova', tipoDocumento: 'CE', numeroDocumento: 'E-998877', librosPrestados: [] }
];

// Contador para la auto-generación de IDs
let nextUserId = 104;

// NUEVO: Registro de libros que están prestados (Estructura lineal)
let borrowedBooksRegistry = [
    { id: '104', title: 'Don Quijote de la Mancha', author: 'Miguel de Cervantes' }
];

/** 
 * Obtiene el estado completo del estante.
 * @returns {Promise<Array>} Arreglo de 100 elementos.
 */
export const getShelf = async () => {
    return new Promise(resolve => setTimeout(() => resolve([...shelf]), 150)); 
};

/**
 * Agrega un nuevo libro en una posición específica del arreglo.
 * @param {number} posicion Índice del arreglo.
 * @param {Object} libro Datos del libro.
 */
export const agregarLibro = async (posicion, libro) => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            if (posicion < 0 || posicion >= TOTAL_SLOTS) {
                return reject(new Error("Posición inválida. Debe ser entre 0 y 99."));
            }
            if (shelf[posicion] !== null) {
                return reject(new Error(`El espacio ${posicion} ya está ocupado.`));
            }
            
            shelf[posicion] = libro; 
            resolve({ success: true, libro });
        }, 200);
    });
};

/**
 * Presta un libro retirándolo del estante.
 * @param {number} posicion Índice del arreglo.
 */
export const prestarLibro = async (posicion) => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            if (!shelf[posicion]) {
                return reject(new Error("No hay libro en esta posición para prestar."));
            }
            
            const book = shelf[posicion];
            shelf[posicion] = null; // Libera la ranura 
            resolve({ success: true, book });
        }, 200);
    });
};

/**
 * Búsqueda de libros en el estante.
 * @param {string} criterio Texto a buscar.
 * @returns {Promise<Array<number>>} Índices donde hay coincidencias.
 */
export const buscarLibro = async (criterio) => {
    return new Promise(resolve => {
        setTimeout(() => {
            const query = criterio.toLowerCase().trim();
            const resultados = shelf.map((libro, index) => {
                if (libro && (
                    libro.title.toLowerCase().includes(query) || 
                    libro.author.toLowerCase().includes(query) || 
                    libro.id.toLowerCase().includes(query)
                )) {
                    return index; 
                }
                return null;
            }).filter(index => index !== null);
            
            resolve(resultados);
        }, 100);
    });
};

/**
 * Obtiene la lista de usuarios.
 * @returns {Promise<Array>} Lista de usuarios.
 */
export const getUsers = async () => {
    return new Promise(resolve => setTimeout(() => resolve([...users]), 150));
};

/**
 * Agrega un nuevo usuario al sistema con ID autogenerado.
 * @param {Object} usuario Datos del usuario { nombre, tipoDocumento, numeroDocumento }.
 */
export const agregarUsuario = async (usuario) => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            if (!usuario.nombre || !usuario.tipoDocumento || !usuario.numeroDocumento) {
                return reject(new Error("Nombre, Tipo de Documento y Número de Documento son obligatorios."));
            }
            const newId = `USR-${nextUserId++}`;
            const nuevoUsuario = {
                id: newId,
                nombre: usuario.nombre,
                tipoDocumento: usuario.tipoDocumento,
                numeroDocumento: usuario.numeroDocumento,
                librosPrestados: []
            };
            users.push(nuevoUsuario);
            resolve({ success: true, usuario: nuevoUsuario });
        }, 200);
    });
};

/**
 * Vincula un préstamo de libro a un usuario en el backend.
 * @param {string} libro_id ID del libro a prestar.
 * @param {string} usuario_id ID del usuario.
 */
export const vincularPrestamo = async (libro_id, usuario_id) => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const posicion = shelf.findIndex(b => b && b.id === libro_id);
            if (posicion === -1) {
                return reject(new Error("El libro no se encuentra disponible en el estante."));
            }
            
            const user = users.find(u => u.id === usuario_id);
            if (!user) {
                return reject(new Error("Usuario no encontrado."));
            }
            
            const book = shelf[posicion];
            shelf[posicion] = null; // Liberar espacio en el estante
            
            // Registrar en libros prestados globales si no está
            if (!borrowedBooksRegistry.some(b => b.id === libro_id)) {
                borrowedBooksRegistry.push(book);
            }
            
            // Asignar al usuario
            if (!user.librosPrestados.includes(libro_id)) {
                user.librosPrestados.push(libro_id);
            }
            
            resolve({ success: true, book, user });
        }, 200);
    });
};

/**
 * Busca un libro prestado en el registro global para conocer sus detalles.
 * @param {string} libro_id ID del libro.
 */
export const buscarLibroPrestado = async (libro_id) => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const book = borrowedBooksRegistry.find(b => b.id === libro_id);
            if (!book) {
                return reject(new Error("El libro no está registrado como prestado en el sistema."));
            }
            const user = users.find(u => u.librosPrestados.includes(libro_id));
            resolve({ book, user });
        }, 150);
    });
};

/**
 * Devuelve un libro prestado asignándolo automáticamente a la primera ranura disponible.
 * @param {string} libro_id ID del libro a devolver.
 */
export const devolverLibroAPrimeraRanuraDisponible = async (libro_id) => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const registryIndex = borrowedBooksRegistry.findIndex(b => b.id === libro_id);
            if (registryIndex === -1) {
                return reject(new Error("Este libro no está registrado como prestado en el sistema."));
            }
            const book = borrowedBooksRegistry[registryIndex];
            
            const firstAvailableSlot = shelf.findIndex(slot => slot === null);
            if (firstAvailableSlot === -1) {
                return reject(new Error("No hay espacios disponibles en el estante."));
            }
            
            // Desvincular del usuario
            const user = users.find(u => u.librosPrestados.includes(libro_id));
            if (user) {
                user.librosPrestados = user.librosPrestados.filter(id => id !== libro_id);
            }
            
            // Insertar en la primera ranura disponible
            shelf[firstAvailableSlot] = book;
            
            // Eliminar del registro de prestados
            borrowedBooksRegistry.splice(registryIndex, 1);
            
            resolve({ success: true, posicion: firstAvailableSlot, book });
        }, 200);
    });
};
