export class NodoAVL {
    /**
     * @param {string|number} id Clave de ordenamiento
     * @param {Object} datos Payload de datos (libro, usuario, prestamo)
     */
    constructor(id, datos) {
        this.id = id;
        this.datos = datos;
        this.izq = null;
        this.der = null;
        this.altura = 1;
    }
}
