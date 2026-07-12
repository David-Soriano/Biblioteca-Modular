/**
 * js/api.js
 * 
 * Capa de Servicios
 * Se conecta con la nueva arquitectura basada en Árboles (BST y AVL).
 */
import { SistemaBiblioteca } from './SistemaBiblioteca.js';

// Instancia única del backend simulado
const backend = new SistemaBiblioteca();

// Datos iniciales para poblar la estructura e ilustrar el diseño.
const dummyData = [
    { id: '101', title: 'Cien Años de Soledad', author: 'Gabriel García Márquez', categoria: 'Novela' },
    { id: '102', title: '1984', author: 'George Orwell', categoria: 'Ciencia Ficción' },
    { id: '103', title: 'Un Mundo Feliz', author: 'Aldous Huxley', categoria: 'Ciencia Ficción' },
    { id: '105', title: 'Rayuela', author: 'Julio Cortázar', categoria: 'Novela' },
    { id: '106', title: 'Ficciones', author: 'Jorge Luis Borges', categoria: 'Cuentos' },
    { id: '108', title: 'La Metamorfosis', author: 'Franz Kafka', categoria: 'Novela' },
    { id: '109', title: 'El Aleph', author: 'Jorge Luis Borges', categoria: 'Cuentos' },
    { id: '110', title: 'Pedro Páramo', author: 'Juan Rulfo', categoria: 'Novela' }
];

// Poblar los árboles con libros (O(log n))
dummyData.forEach((book) => {
    backend.registrarLibro(book.categoria, {
        id: book.id,
        title: book.title,
        author: book.author,
        stock: 1
    });
});

// Poblar Usuarios (AVL puro)
backend.registrarUsuario({ id: 'USR-101', nombre: 'Ana García', tipoDocumento: 'CC', numeroDocumento: '100223344' });
backend.registrarUsuario({ id: 'USR-102', nombre: 'Carlos Mendoza', tipoDocumento: 'CC', numeroDocumento: '100556677' });
backend.registrarUsuario({ id: 'USR-103', nombre: 'Elena Rostova', tipoDocumento: 'CE', numeroDocumento: 'E-998877' });

// Préstamo inicial
backend.realizarPrestamo('USR-101', 'Novela', '101');


/** 
 * Obtiene el catálogo completo jerarquizado (Categorías -> Libros).
 * @returns {Promise<Array>}
 */
export const getCatalogo = async () => {
    return new Promise(resolve => setTimeout(() => resolve(backend.obtenerTodoElCatalogo()), 100));
};

/**
 * Agrega un nuevo libro a una categoría (O(log n)).
 * @param {string} categoria Nombre de la categoría.
 * @param {Object} libro Datos del libro.
 */
export const agregarLibro = async (categoria, libro) => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            try {
                const result = backend.registrarLibro(categoria, libro);
                resolve(result);
            } catch (err) {
                reject(err);
            }
        }, 150);
    });
};

/**
 * Agrega una nueva categoría al BST.
 * @param {string} nombreCategoria Nombre de la categoría.
 */
export const agregarCategoria = async (nombreCategoria) => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            try {
                const result = backend.registrarCategoria(nombreCategoria);
                resolve({ success: true, message: `Categoría "${nombreCategoria}" agregada exitosamente.`, categoria: result });
            } catch (err) {
                reject(err);
            }
        }, 150);
    });
};

/**
 * Realiza un préstamo vinculando Usuario y Libro mediante punteros en un AVL de Transacciones.
 */
export const prestarLibro = async (usuarioId, categoria, libroId, fechaLimite = null) => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            try {
                const result = backend.realizarPrestamo(usuarioId, categoria, libroId, fechaLimite);
                resolve(result);
            } catch (err) {
                reject(err);
            }
        }, 150);
    });
};

/**
 * Búsqueda global de libros en el catálogo.
 * @param {string} criterio Texto a buscar.
 * @returns {Promise<Array>} Lista de libros que coinciden.
 */
export const buscarLibro = async (criterio) => {
    return new Promise(resolve => {
        setTimeout(() => {
            resolve(backend.buscarLibroGlobal(criterio));
        }, 100);
    });
};

/**
 * Obtiene la lista de usuarios.
 * @returns {Promise<Array>}
 */
export const getUsers = async () => {
    return new Promise(resolve => setTimeout(() => resolve(backend.obtenerTodosLosUsuarios()), 100));
};

/**
 * Agrega un nuevo usuario al sistema con AVL de control.
 */
export const agregarUsuario = async (usuario) => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            try {
                if (!usuario.nombre || !usuario.tipoDocumento || !usuario.numeroDocumento) {
                    return reject(new Error("Nombre, Tipo de Documento y Número de Documento son obligatorios."));
                }
                const newId = `USR-${Math.floor(Math.random() * 10000) + 200}`;
                usuario.id = newId;
                const result = backend.registrarUsuario(usuario);
                resolve(result);
            } catch (err) {
                reject(err);
            }
        }, 150);
    });
};

/**
 * Busca una transacción por ID para mostrar detalles antes de devolver.
 * @param {string} transaccionId ID de la transacción (TRX-...)
 */
export const buscarTransaccionPrestamo = async (transaccionId) => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const nodo = backend.prestamosAVL.buscar(transaccionId);
            if (!nodo) {
                return reject(new Error("Transacción no encontrada en el AVL de préstamos."));
            }
            resolve(nodo.datos);
        }, 150);
    });
};

/**
 * Devuelve un libro utilizando el ID de la transacción.
 * Elimina la transacción del AVL y aumenta el stock.
 */
export const devolverLibro = async (transaccionId) => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            try {
                const result = backend.devolverLibro(transaccionId);
                resolve(result);
            } catch (err) {
                reject(err);
            }
        }, 150);
    });
};

/**
 * Obtiene todos los préstamos activos.
 */
export const obtenerTodosLosPrestamos = async () => {
    return new Promise(resolve => setTimeout(() => resolve(backend.obtenerTodosLosPrestamos()), 100));
};

/**
 * Edita los datos de un libro (Mantiene balanceo si cambia ID o Categoría)
 */
export const editarLibro = async (categoriaOriginal, idOriginal, nuevosDatos) => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            try {
                const result = backend.editarLibro(categoriaOriginal, idOriginal, nuevosDatos);
                resolve(result);
            } catch (err) {
                reject(err);
            }
        }, 150);
    });
};

/**
 * Edita los datos de un usuario (Mantiene balanceo si cambia ID)
 */
export const editarUsuario = async (idOriginal, nuevosDatos) => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            try {
                const result = backend.editarUsuario(idOriginal, nuevosDatos);
                resolve(result);
            } catch (err) {
                reject(err);
            }
        }, 150);
    });
};

/**
 * Obtiene la estructura interna de los árboles para visualización.
 */
export const obtenerEstructuraArboles = async () => {
    return new Promise(resolve => setTimeout(() => resolve(backend.obtenerEstructuraArboles()), 100));
};
