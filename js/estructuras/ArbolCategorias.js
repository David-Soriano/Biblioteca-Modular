import { NodoBST } from './NodoBST.js';

export class ArbolCategorias {
    constructor() {
        this.raiz = null;
    }

    insertarCategoria(nombreCategoria) {
        const nuevoNodo = new NodoBST(nombreCategoria);

        if (this.raiz === null) {
            this.raiz = nuevoNodo;
            return nuevoNodo;
        }

        let actual = this.raiz;
        while (true) {
            // Comparación alfabética ignorando mayúsculas/minúsculas
            const comp = nombreCategoria.localeCompare(actual.nombreCategoria, undefined, { sensitivity: 'base' });
            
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
            } else {
                // Categoría ya existe, retornamos el nodo existente
                return actual;
            }
        }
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
