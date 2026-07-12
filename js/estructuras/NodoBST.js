import { ArbolAVL } from './ArbolAVL.js';

export class NodoBST {
    constructor(nombreCategoria) {
        this.nombreCategoria = nombreCategoria;
        this.izq = null;
        this.der = null;
        // Cada categoría tiene su propio árbol AVL para los libros
        this.arbolLibros = new ArbolAVL();
    }
}
