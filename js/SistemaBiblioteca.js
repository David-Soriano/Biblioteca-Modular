import { ArbolCategorias } from './estructuras/ArbolCategorias.js';
import { ArbolAVL } from './estructuras/ArbolAVL.js';

export class SistemaBiblioteca {
    constructor() {
        this.categoriasBST = new ArbolCategorias();
        this.usuariosAVL = new ArbolAVL();
        this.prestamosAVL = new ArbolAVL();
        this.prestamoIdCounter = 1;
    }

    registrarCategoria(nombreCategoria) {
        return this.categoriasBST.registrarCategoria(nombreCategoria);
    }

    // Registrar Categoría y Registrar Libro
    registrarLibro(nombreCategoria, libroData) {
        // Buscar la categoría en el BST. Si no existe, crear el nodo en el BST.
        const nodoCategoria = this.categoriasBST.insertarCategoria(nombreCategoria);

        // Ir al árbol AVL de esa categoría e insertar el libro
        const libroId = libroData.id;

        const nodoLibroExistente = nodoCategoria.arbolLibros.buscar(libroId);

        if (nodoLibroExistente) {
            // Si ya existe, sumar al stock
            if (nodoLibroExistente.datos.stock !== undefined) {
                nodoLibroExistente.datos.stock += 1;
            } else {
                nodoLibroExistente.datos.stock = 2; // Si no tenía, ahora son 2
            }
            return { success: true, libro: nodoLibroExistente.datos, message: "Stock actualizado" };
        } else {
            // Insertar aplicando las reglas de balanceo AVL
            // Aseguramos que el libro tenga un stock inicial si no se especificó
            if (libroData.stock === undefined) {
                libroData.stock = 1;
            }
            // Agregamos la categoría al libro para facilitar las búsquedas globales
            libroData.categoria = nodoCategoria.nombreCategoria;
            nodoCategoria.arbolLibros.insertar(libroId, libroData);
            return { success: true, libro: libroData, message: "Libro registrado exitosamente" };
        }
    }

    // Registrar Usuario
    registrarUsuario(usuarioData) {
        const usuarioId = usuarioData.id;
        const numeroDocumento = usuarioData.numeroDocumento?.trim();

        // Buscar si ya existe por ID o por número de documento
        if (this.usuariosAVL.buscar(usuarioId)) {
            throw new Error(`Usuario con ID ${usuarioId} ya registrado.`);
        }

        const usuarioDuplicado = this.usuariosAVL.inorder().some(usuario =>
            usuario.numeroDocumento?.trim().toLowerCase() === numeroDocumento?.toLowerCase()
        );

        if (usuarioDuplicado) {
            throw new Error(`Ya existe un usuario con el número de documento ${numeroDocumento}.`);
        }

        // Insertar el nodo en el AVL de Usuarios
        if (!usuarioData.librosPrestados) {
            usuarioData.librosPrestados = [];
        }
        this.usuariosAVL.insertar(usuarioId, usuarioData);
        return { success: true, usuario: usuarioData };
    }

    // Realizar Préstamo (Unión Lógica)
    realizarPrestamo(usuarioId, nombreCategoria, libroId, fechaLimiteInput = null) {
        // Buscar al Usuario en el AVL de Usuarios (O(log n))
        const nodoUsuario = this.usuariosAVL.buscar(usuarioId);
        if (!nodoUsuario) {
            throw new Error(`Usuario con ID ${usuarioId} no existe.`);
        }

        // Buscar el Libro en el BST de Categorías y luego en su AVL de Libros (O(log n))
        const nodoCategoria = this.categoriasBST.buscarCategoria(nombreCategoria);
        if (!nodoCategoria) {
            throw new Error(`Categoría '${nombreCategoria}' no existe.`);
        }

        const nodoLibro = nodoCategoria.arbolLibros.buscar(libroId);
        if (!nodoLibro) {
            throw new Error(`Libro con ID ${libroId} no existe en la categoría ${nombreCategoria}.`);
        }

        if (nodoLibro.datos.stock <= 0) {
            throw new Error(`El libro ${libroId} no tiene stock disponible.`);
        }

        // Si ambos existen, decrementar en 1 el stock del libro.
        nodoLibro.datos.stock -= 1;

        // Crear un nuevo nodo en el AVL de Préstamos que apunte a las direcciones de memoria
        const transaccionId = `TRX-${this.prestamoIdCounter++}`;
        const fechaPrestamo = new Date().toISOString();

        const limite = fechaLimiteInput
            ? this.parsearFechaInput(fechaLimiteInput)
            : new Date();

        if (!fechaLimiteInput) {
            limite.setDate(limite.getDate() + 14);
        }

        if (limite < this.inicioDia(new Date())) {
            throw new Error('La fecha límite no puede ser anterior a hoy.');
        }

        const fechaLimite = limite.toISOString();

        const transaccionData = {
            idPrestamo: transaccionId,
            refUsuario: nodoUsuario.datos, // Referencia directa
            refLibro: nodoLibro.datos,     // Referencia directa
            fechaPrestamo: fechaPrestamo,
            fechaLimite: fechaLimite
        };

        this.prestamosAVL.insertar(transaccionId, transaccionData);

        // Agregamos el id del libro al arreglo de libros prestados del usuario (solo como helper para la vista)
        if (!nodoUsuario.datos.librosPrestados.includes(libroId)) {
            nodoUsuario.datos.librosPrestados.push({
                transaccionId: transaccionId,
                libroId: libroId,
                titulo: nodoLibro.datos.title
            });
        }

        return { success: true, transaccionId: transaccionId, transaccion: transaccionData };
    }

    parsearFechaInput(fechaLimiteInput) {
        if (typeof fechaLimiteInput !== 'string' || !fechaLimiteInput) {
            throw new Error('La fecha límite es obligatoria.');
        }

        const [year, month, day] = fechaLimiteInput.split('-').map(Number);
        const fecha = new Date(year, month - 1, day);

        if (Number.isNaN(fecha.getTime())) {
            throw new Error('La fecha límite no es válida.');
        }

        return fecha;
    }

    inicioDia(fecha) {
        const copia = new Date(fecha);
        copia.setHours(0, 0, 0, 0);
        return copia;
    }

    // Devolución de Libro
    devolverLibro(transaccionId) {
        // Buscar la transacción en el AVL de Préstamos
        const nodoTransaccion = this.prestamosAVL.buscar(transaccionId);
        if (!nodoTransaccion) {
            throw new Error(`Transacción ${transaccionId} no encontrada.`);
        }

        const transaccionData = nodoTransaccion.datos;
        const refLibro = transaccionData.refLibro;
        const refUsuario = transaccionData.refUsuario;

        // Utilizar el puntero del libro almacenado en el préstamo para incrementar su stock
        refLibro.stock += 1;

        // Remover del historial del usuario (helper vista)
        refUsuario.librosPrestados = refUsuario.librosPrestados.filter(
            prestamo => prestamo.transaccionId !== transaccionId
        );

        // Eliminar el nodo del AVL de Préstamos reestructurando el árbol
        this.prestamosAVL.eliminar(transaccionId);

        return { success: true, message: `Devolución exitosa del libro: ${refLibro.title}` };
    }

    // Funciones utilitarias para la UI
    obtenerTodoElCatalogo() {
        return this.categoriasBST.obtenerTodo();
    }

    obtenerTodosLosUsuarios() {
        return this.usuariosAVL.inorder();
    }

    // --- NUEVOS MÉTODOS UX (Fase 2) ---
    obtenerTodosLosPrestamos() {
        return this.prestamosAVL.inorder();
    }

    editarLibro(categoriaOriginal, idOriginal, nuevosDatos) {
        const nodoCategoria = this.categoriasBST.buscarCategoria(categoriaOriginal);
        if (!nodoCategoria) throw new Error("Categoría original no encontrada");

        const nodoLibro = nodoCategoria.arbolLibros.buscar(idOriginal);
        if (!nodoLibro) throw new Error("Libro no encontrado");

        // Si cambia la categoría o el ID (clave de ordenamiento)
        if (categoriaOriginal !== nuevosDatos.categoria || idOriginal !== nuevosDatos.id) {
            const stockActual = nodoLibro.datos.stock;
            // Eliminar del AVL actual
            nodoCategoria.arbolLibros.eliminar(idOriginal);

            // Reinsertar en la nueva categoría/ID (preservando stock)
            nuevosDatos.stock = stockActual;
            this.registrarLibro(nuevosDatos.categoria, nuevosDatos);
        } else {
            // Actualización in-place
            nodoLibro.datos.title = nuevosDatos.title;
            nodoLibro.datos.author = nuevosDatos.author;
        }
        return { success: true };
    }

    editarUsuario(idOriginal, nuevosDatos) {
        const nodoUsuario = this.usuariosAVL.buscar(idOriginal);
        if (!nodoUsuario) throw new Error("Usuario no encontrado");

        if (idOriginal !== nuevosDatos.id) {
            // Control de duplicados en el nuevo ID
            if (this.usuariosAVL.buscar(nuevosDatos.id)) {
                throw new Error(`Ya existe un usuario con ID ${nuevosDatos.id}`);
            }
            // Eliminar del AVL
            this.usuariosAVL.eliminar(idOriginal);

            // Reinsertar preservando la misma referencia en memoria de los datos
            nodoUsuario.datos.id = nuevosDatos.id;
            nodoUsuario.datos.nombre = nuevosDatos.nombre;
            nodoUsuario.datos.tipoDocumento = nuevosDatos.tipoDocumento;
            nodoUsuario.datos.numeroDocumento = nuevosDatos.numeroDocumento;

            this.usuariosAVL.insertar(nuevosDatos.id, nodoUsuario.datos);
        } else {
            // Actualización in-place
            nodoUsuario.datos.nombre = nuevosDatos.nombre;
            nodoUsuario.datos.tipoDocumento = nuevosDatos.tipoDocumento;
            nodoUsuario.datos.numeroDocumento = nuevosDatos.numeroDocumento;
        }
        return { success: true };
    }

    // Método helper si el usuario no sabe la categoría del libro
    buscarLibroGlobal(criterio) {
        const categorias = this.obtenerTodoElCatalogo();
        const resultados = [];
        const query = criterio.toLowerCase().trim();

        categorias.forEach(cat => {
            if (cat.nombreCategoria.toLowerCase().includes(query)) {
                // Si coincide la categoría, metemos todos sus libros
                resultados.push(...cat.libros);
            } else {
                cat.libros.forEach(libro => {
                    if (libro.title.toLowerCase().includes(query) ||
                        libro.author.toLowerCase().includes(query) ||
                        libro.id.toLowerCase().includes(query)) {
                        resultados.push(libro);
                    }
                });
            }
        });
        // Filtrar duplicados en caso de que coincida la categoría y el libro (opcional, pero útil)
        return [...new Set(resultados)];
    }
}
