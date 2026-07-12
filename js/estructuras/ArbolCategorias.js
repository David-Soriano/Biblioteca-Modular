import { NodoBST } from './NodoBST.js';

export class ArbolCategorias {
    constructor() {
        this.raiz = null;
    }

    buscarCategoria(nombreCategoria) {
        let actual = this.raiz;
        while (actual !== null) {
            const comp = nombreCategoria.localeCompare(actual.nombreCategoria, undefined, { sensitivity: 'base' });
            if (comp === 0) {
                return actual;
            } else if (comp < 0) {
                actual = actual.izq;
            } else {
                actual = actual.der;
            }
        }
        return null;
    }

    insertarCategoria(nombreCategoria) {
        const categoriaNormalizada = nombreCategoria.trim();
        const categoriaExistente = this.buscarCategoria(categoriaNormalizada);
        if (categoriaExistente) {
            return categoriaExistente;
        }

        const nuevoNodo = new NodoBST(categoriaNormalizada);

        if (this.raiz === null) {
            this.raiz = nuevoNodo;
            return nuevoNodo;
        }

        let actual = this.raiz;
        while (true) {
            const comp = categoriaNormalizada.localeCompare(actual.nombreCategoria, undefined, { sensitivity: 'base' });
            
            if (comp < 0) {
                if (actual.izq === null) {
                    actual.izq = nuevoNodo;
                    return nuevoNodo;
                }
                actual = actual.izq;
            } else if (comp > 0) {
                if (actual.der === null) {
                    actual.der = nuevoNodo;
                    return nuevoNodo;
                }
                actual = actual.der;
            }
        }
    }

    registrarCategoria(nombreCategoria) {
        const categoriaNormalizada = nombreCategoria.trim();
        if (!categoriaNormalizada) {
            throw new Error('El nombre de la categoría es obligatorio.');
        }

        const categoriaExistente = this.buscarCategoria(categoriaNormalizada);
        if (categoriaExistente) {
            throw new Error(`La categoría "${categoriaNormalizada}" ya existe.`);
        }

        return this.insertarCategoria(categoriaNormalizada);
    }

    // Obtener todas las categorías y sus libros (Recorrido Inorder para orden alfabético)
    obtenerTodo() {
        const resultado = [];
        const _inorder = (nodo) => {
            if (nodo !== null) {
                _inorder(nodo.izq);
                // Extraemos los libros ordenados del AVL de esta categoría
                const librosCategoria = nodo.arbolLibros.inorder();
                resultado.push({
                    nombreCategoria: nodo.nombreCategoria,
                    libros: librosCategoria
                });
                _inorder(nodo.der);
            }
        };
        _inorder(this.raiz);
        return resultado;
    }
}
