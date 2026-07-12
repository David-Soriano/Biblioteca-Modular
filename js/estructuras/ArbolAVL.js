import { NodoAVL } from './NodoAVL.js';

export class ArbolAVL {
    constructor() {
        this.raiz = null;
        this.size = 0; // Para iteraciones simples si es necesario
    }

    // Funciones utilitarias para la altura
    altura(nodo) {
        if (nodo === null) return 0;
        return nodo.altura;
    }

    actualizarAltura(nodo) {
        nodo.altura = 1 + Math.max(this.altura(nodo.izq), this.altura(nodo.der));
    }

    // Factor de Equilibrio
    get_balance(nodo) {
        if (nodo === null) return 0;
        return this.altura(nodo.izq) - this.altura(nodo.der);
    }

    // Rotaciones
    rotacion_derecha(y) {
        /*
               y
              / \
             x   T3
            / \
           T1  T2
           
           Se convierte en:
             x
            / \
           T1  y
              / \
             T2  T3
        */
        const x = y.izq;
        const T2 = x.der;

        // Realizar rotación
        x.der = y;
        y.izq = T2;

        // Actualizar alturas
        this.actualizarAltura(y);
        this.actualizarAltura(x);

        return x; // Nueva raíz
    }

    rotacion_izquierda(x) {
        /*
             x
            / \
           T1  y
              / \
             T2  T3
           
           Se convierte en:
               y
              / \
             x   T3
            / \
           T1  T2
        */
        const y = x.der;
        const T2 = y.izq;

        // Realizar rotación
        y.izq = x;
        x.der = T2;

        // Actualizar alturas
        this.actualizarAltura(x);
        this.actualizarAltura(y);

        return y; // Nueva raíz
    }

    rotacion_doble_izquierda(z) {
        // Rotación derecha-izquierda
        z.der = this.rotacion_derecha(z.der);
        return this.rotacion_izquierda(z);
    }

    rotacion_doble_derecha(z) {
        // Rotación izquierda-derecha
        z.izq = this.rotacion_izquierda(z.izq);
        return this.rotacion_derecha(z);
    }

    // Inserción
    insertar(id, datos) {
        const _insertar = (nodo, id, datos) => {
            // 1. Inserción normal de BST
            if (nodo === null) {
                this.size++;
                return new NodoAVL(id, datos);
            }

            if (id < nodo.id) {
                nodo.izq = _insertar(nodo.izq, id, datos);
            } else if (id > nodo.id) {
                nodo.der = _insertar(nodo.der, id, datos);
            } else {
                // IDs iguales (depende de la lógica del negocio)
                // Por requerimiento: Para libros, sumar stock. Para usuarios, lanzar error.
                // Lo manejaremos permitiendo actualizar los datos o lanzando error desde fuera.
                // Aquí simplemente actualizamos el payload si se llama de nuevo.
                // O mejor devolvemos el nodo existente sin aumentar size
                throw new Error("Duplicado encontrado en AVL");
            }

            // 2. Actualizar altura de este nodo ancestro
            this.actualizarAltura(nodo);

            // 3. Obtener el factor de balance
            const balance = this.get_balance(nodo);

            // 4. Si el nodo se desbalancea, hay 4 casos

            // Caso Izquierda-Izquierda (LL)
            if (balance > 1 && id < nodo.izq.id) {
                return this.rotacion_derecha(nodo);
            }

            // Caso Derecha-Derecha (RR)
            if (balance < -1 && id > nodo.der.id) {
                return this.rotacion_izquierda(nodo);
            }

            // Caso Izquierda-Derecha (LR)
            if (balance > 1 && id > nodo.izq.id) {
                return this.rotacion_doble_derecha(nodo);
            }

            // Caso Derecha-Izquierda (RL)
            if (balance < -1 && id < nodo.der.id) {
                return this.rotacion_doble_izquierda(nodo);
            }

            return nodo; // Retorna el apuntador (sin cambios)
        };

        this.raiz = _insertar(this.raiz, id, datos);
    }

    // Búsqueda
    buscar(id) {
        let actual = this.raiz;
        while (actual !== null) {
            if (id === actual.id) {
                return actual;
            } else if (id < actual.id) {
                actual = actual.izq;
            } else {
                actual = actual.der;
            }
        }
        return null; // No encontrado
    }

    // Obtener nodo con valor mínimo (para eliminar)
    _nodoValorMinimo(nodo) {
        let actual = nodo;
        while (actual.izq !== null) {
            actual = actual.izq;
        }
        return actual;
    }

    // Eliminación
    eliminar(id) {
        const _eliminar = (nodo, id) => {
            if (nodo === null) {
                return nodo;
            }

            // Si el id a ser eliminado es menor que la id de la raíz,
            // entonces se encuentra en el subárbol izquierdo
            if (id < nodo.id) {
                nodo.izq = _eliminar(nodo.izq, id);
            }
            // Si el id a ser eliminado es mayor, está en el derecho
            else if (id > nodo.id) {
                nodo.der = _eliminar(nodo.der, id);
            }
            // Si el id es el mismo que el de la raíz, entonces este es el nodo a eliminar
            else {
                // nodo con un solo hijo o sin hijos
                if ((nodo.izq === null) || (nodo.der === null)) {
                    let temp = nodo.izq ? nodo.izq : nodo.der;

                    // Caso sin hijos
                    if (temp === null) {
                        temp = nodo;
                        nodo = null;
                    } else { // Caso de un hijo
                        nodo = temp; // Copia los contenidos del hijo no vacío
                    }
                    this.size--;
                } else {
                    // nodo con dos hijos: obtiene el sucesor inorder
                    // (el más pequeño en el subárbol derecho)
                    let temp = this._nodoValorMinimo(nodo.der);

                    // Copia el id y los datos del sucesor inorder a este nodo
                    nodo.id = temp.id;
                    nodo.datos = temp.datos;

                    // Elimina el sucesor inorder
                    nodo.der = _eliminar(nodo.der, temp.id);
                }
            }

            // Si el árbol tenía solo un nodo entonces retorna
            if (nodo === null) {
                return nodo;
            }

            // Paso 2: Actualizar la altura del nodo actual
            this.actualizarAltura(nodo);

            // Paso 3: Obtener el factor de balance de este nodo
            const balance = this.get_balance(nodo);

            // Si se desbalancea, hay 4 casos

            // Caso Izquierda Izquierda
            if (balance > 1 && this.get_balance(nodo.izq) >= 0) {
                return this.rotacion_derecha(nodo);
            }

            // Caso Izquierda Derecha
            if (balance > 1 && this.get_balance(nodo.izq) < 0) {
                nodo.izq = this.rotacion_izquierda(nodo.izq);
                return this.rotacion_derecha(nodo);
            }

            // Caso Derecha Derecha
            if (balance < -1 && this.get_balance(nodo.der) <= 0) {
                return this.rotacion_izquierda(nodo);
            }

            // Caso Derecha Izquierda
            if (balance < -1 && this.get_balance(nodo.der) > 0) {
                nodo.der = this.rotacion_derecha(nodo.der);
                return this.rotacion_izquierda(nodo);
            }

            return nodo;
        };

        this.raiz = _eliminar(this.raiz, id);
    }

    // Recorrido Inorder (devuelve arreglo de datos ordenados por ID)
    inorder() {
        const resultado = [];
        const _inorder = (nodo) => {
            if (nodo !== null) {
                _inorder(nodo.izq);
                resultado.push(nodo.datos);
                _inorder(nodo.der);
            }
        };
        _inorder(this.raiz);
        return resultado;
    }
}
