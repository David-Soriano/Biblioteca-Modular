/**
 * 
 * 
 * Controlador principal de la UI utilizando ES6 Modules.
 * Coordina la capa de presentación y la capa de servicios (api.js).
 */
import { 
    getShelf, 
    agregarLibro, 
    prestarLibro, 
    buscarLibro, 
    getUsers, 
    agregarUsuario, 
    vincularPrestamo, 
    buscarLibroPrestado, 
    devolverLibroAPrimeraRanuraDisponible 
} from './api.js';

class LibraryApp {
    constructor() {
        // Elementos del DOM - General
        this.shelfContainer = document.getElementById('shelfContainer');
        this.usersContainer = document.getElementById('usersContainer');
        this.searchInput = document.getElementById('searchInput');
        
        // Elementos del DOM - Vistas
        this.shelfView = document.getElementById('shelfView');
        this.usersView = document.getElementById('usersView');
        this.navShelfBtn = document.getElementById('navShelfBtn');
        this.navUsersBtn = document.getElementById('navUsersBtn');
        
        // Elementos del DOM - Formulario Préstamo
        this.borrowUserSelect = document.getElementById('borrowUserSelect');
        
        // Elementos del DOM - Formulario Devolución
        this.searchReturnBookBtn = document.getElementById('searchReturnBookBtn');
        this.confirmReturnBtn = document.getElementById('confirmReturnBtn');
        this.returnIdInput = document.getElementById('returnId');
        this.returnBookDetails = document.getElementById('returnBookDetails');
        this.returnConfirmTitle = document.getElementById('returnConfirmTitle');
        this.returnConfirmAuthor = document.getElementById('returnConfirmAuthor');
        this.returnConfirmUser = document.getElementById('returnConfirmUser');
        
        // Estado local de la UI
        this.currentShelf = [];
        this.currentUsers = [];
        this.selectedSlot = null;
        this.selectedBookId = null;
        this.foundReturnBookId = null;
        this.currentView = 'shelf';
        
        this.init();
    }

    /** Inicializa la aplicación */
    async init() {
        this.bindEvents();
        await this.loadData();
    }

    /** Carga todos los datos del backend */
    async loadData() {
        try {
            await Promise.all([this.loadShelf(), this.loadUsers()]);
        } catch (error) {
            console.error("Error al inicializar los datos:", error);
        }
    }

    /** Conecta los listeners a los eventos del DOM */
    bindEvents() {
        // Buscador Rápido del Estante
        this.searchInput.addEventListener('input', (e) => this.handleSearch(e.target.value));
        
        // Listeners de Formularios de los Modales
        document.getElementById('addForm').addEventListener('submit', (e) => this.handleAddSubmit(e));
        document.getElementById('borrowForm').addEventListener('submit', (e) => this.handleBorrowConfirm(e));
        document.getElementById('returnForm').addEventListener('submit', (e) => this.handleReturnSubmit(e));
        document.getElementById('addUserForm').addEventListener('submit', (e) => this.handleAddUserSubmit(e));
        
        // Listener botón buscar en devolución
        this.searchReturnBookBtn.addEventListener('click', () => this.handleSearchReturnBook());
        
        // Exponer la instancia globalmente para los eventos 'onclick' en el HTML
        window.app = this;
    }

    /** Alterna entre vistas (Estante vs Usuarios) */
    switchView(view) {
        this.currentView = view;
        if (view === 'shelf') {
            this.shelfView.classList.remove('hidden');
            this.usersView.classList.add('hidden');
            this.navShelfBtn.className = "px-4 py-2 text-sm font-semibold rounded-lg bg-white text-indigo-600 shadow-sm transition-all flex items-center gap-2";
            this.navUsersBtn.className = "px-4 py-2 text-sm font-semibold rounded-lg text-slate-600 hover:text-slate-900 transition-all flex items-center gap-2";
            this.loadShelf();
        } else {
            this.shelfView.classList.add('hidden');
            this.usersView.classList.remove('hidden');
            this.navShelfBtn.className = "px-4 py-2 text-sm font-semibold rounded-lg text-slate-600 hover:text-slate-900 transition-all flex items-center gap-2";
            this.navUsersBtn.className = "px-4 py-2 text-sm font-semibold rounded-lg bg-white text-indigo-600 shadow-sm transition-all flex items-center gap-2";
            this.loadUsers();
        }
    }

    /** Carga la información del estante desde la API */
    async loadShelf() {
        try {
            this.currentShelf = await getShelf();
            this.renderShelf(this.currentShelf);
        } catch (error) {
            this.showToast('Error al cargar el estante virtual.', 'error');
            console.error(error);
        }
    }

    /** Carga la lista de usuarios */
    async loadUsers() {
        try {
            this.currentUsers = await getUsers();
            this.renderUsers(this.currentUsers);
        } catch (error) {
            this.showToast('Error al cargar la lista de usuarios.', 'error');
            console.error(error);
        }
    }

    /**
     * Renderiza las ranuras en la cuadrícula CSS.
     * @param {Array} shelfData Arreglo con datos o null.
     * @param {Array<number>|null} highlightIndices Índices a resaltar (para búsqueda).
     */
    renderShelf(shelfData, highlightIndices = null) {
        this.shelfContainer.innerHTML = '';
        
        shelfData.forEach((book, index) => {
            const isMatch = highlightIndices ? highlightIndices.includes(index) : true;
            const hiddenClass = isMatch ? '' : 'hidden';
            
            const slotEl = document.createElement('div');
            
            if (book) {
                // ESTADO: Tarjeta de Libro (Más prominente, sin textos técnicos destacados)
                slotEl.className = `slot-card bg-white rounded-2xl shadow-md hover:shadow-xl border border-slate-100 overflow-hidden flex flex-col justify-between h-[230px] border-l-4 border-l-indigo-500 transition-all ${hiddenClass}`;
                slotEl.innerHTML = `
                    <div class="p-5 flex-grow flex flex-col justify-between">
                        <div>
                            <div class="flex justify-between items-start gap-2 mb-2">
                                <span class="text-[10px] font-bold tracking-wider text-slate-400 uppercase font-mono">${book.id}</span>
                                <span class="text-[10px] font-mono text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">Espacio ${index}</span>
                            </div>
                            <h4 class="font-bold text-slate-800 leading-snug mb-1 line-clamp-2 text-base">${book.title}</h4>
                            <p class="text-xs text-slate-500 flex items-center gap-1.5"><i class="fas fa-feather text-slate-350"></i><span class="line-clamp-1">${book.author}</span></p>
                        </div>
                        <div class="mt-4">
                            <button onclick="window.app.openBorrowModal(${index})" class="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl shadow-sm hover:shadow-md transition-all flex justify-center items-center gap-2 group">
                                <i class="fas fa-book-reader group-hover:scale-110 transition-transform"></i> Prestar Libro
                            </button>
                        </div>
                    </div>
                `;
            } else {
                // ESTADO: Silueta de Libro Vacío
                slotEl.className = `slot-card bg-slate-50/40 border border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center p-6 h-[230px] cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/30 group relative transition-all ${hiddenClass}`;
                slotEl.onclick = () => this.openAddModal(index);
                slotEl.innerHTML = `
                    <span class="absolute top-3 right-3 text-[10px] font-mono text-slate-400 bg-slate-100/80 px-1.5 py-0.5 rounded">Espacio ${index}</span>
                    <div class="w-14 h-14 rounded-2xl border border-dashed border-slate-300 flex items-center justify-center text-slate-300 group-hover:text-indigo-600 group-hover:border-indigo-300 group-hover:scale-105 group-hover:bg-white group-hover:shadow-sm transition-all mb-3 relative">
                        <i class="fas fa-book text-2xl opacity-40"></i>
                        <i class="fas fa-plus text-[10px] absolute bottom-2 right-2 bg-slate-100 group-hover:bg-indigo-50 px-1 rounded-full border border-slate-200"></i>
                    </div>
                    <p class="text-sm font-semibold text-slate-500 group-hover:text-indigo-600 transition-colors">Añadir Nuevo Libro</p>
                    <p class="text-[11px] text-slate-400 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">Clic para registrar aquí</p>
                `;
            }
            
            this.shelfContainer.appendChild(slotEl);
        });
    }

    /**
     * Renderiza la lista de usuarios.
     * @param {Array} usersData Lista de usuarios.
     */
    renderUsers(usersData) {
        this.usersContainer.innerHTML = '';
        if (usersData.length === 0) {
            this.usersContainer.innerHTML = `
                <div class="col-span-full bg-white p-12 text-center rounded-2xl border border-slate-150 text-slate-400 font-medium">
                    <i class="fas fa-users-slash text-4xl mb-3 block text-slate-300"></i>
                    No hay usuarios registrados en el sistema.
                </div>
            `;
            return;
        }
        
        usersData.forEach(user => {
            const userCard = document.createElement('div');
            userCard.className = 'bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between hover:shadow-md transition-shadow duration-200';
            
            let borrowedListHtml = '';
            if (!user.librosPrestados || user.librosPrestados.length === 0) {
                borrowedListHtml = `
                    <div class="text-xs text-emerald-600 bg-emerald-50 px-3 py-2 rounded-xl flex items-center gap-2 mt-2 font-medium">
                        <i class="fas fa-check-circle"></i> Sin libros prestados
                    </div>
                `;
            } else {
                borrowedListHtml = `
                    <div class="space-y-1.5 mt-2">
                        ${user.librosPrestados.map(bookId => {
                            return `
                                <div class="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-xl border border-slate-100 group/item">
                                    <span class="text-xs text-slate-600 font-semibold font-mono"><i class="fas fa-book text-[10px] text-slate-400 mr-1.5"></i>${bookId}</span>
                                    <button onclick="window.app.quickReturn('${bookId}')" class="text-[10px] text-emerald-600 bg-white hover:bg-emerald-600 hover:text-white px-2 py-1 rounded-md border border-slate-200 hover:border-transparent transition-all shadow-sm flex items-center gap-1 opacity-0 group-hover/item:opacity-100">
                                        <i class="fas fa-undo"></i> Devolver
                                    </button>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `;
            }

            userCard.innerHTML = `
                <div>
                    <div class="flex items-center gap-3 mb-4">
                        <div class="w-10 h-10 bg-indigo-50 text-indigo-600 font-bold rounded-xl flex items-center justify-center shadow-sm">
                            ${user.nombre.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                            <h4 class="font-bold text-slate-800 text-sm leading-tight">${user.nombre}</h4>
                            <span class="text-[11px] text-slate-400 font-mono">ID: ${user.id}</span>
                        </div>
                    </div>
                    <div class="mb-3 text-xs text-slate-500 flex flex-col gap-0.5">
                        <span class="text-slate-500 font-medium">Doc: <span class="font-semibold text-slate-700">${user.tipoDocumento} - ${user.numeroDocumento}</span></span>
                    </div>
                    <div class="pt-3 border-t border-slate-100">
                        <span class="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Préstamos Activos</span>
                        ${borrowedListHtml}
                    </div>
                </div>
            `;
            this.usersContainer.appendChild(userCard);
        });
    }

    /** Maneja la barra de búsqueda rápida del estante */
    async handleSearch(query) {
        if (!query.trim()) {
            this.renderShelf(this.currentShelf);
            return;
        }
        const indices = await buscarLibro(query);
        this.renderShelf(this.currentShelf, indices);
    }

    /** Devuelve un libro por ID directamente desde el panel de usuarios */
    async quickReturn(bookId) {
        try {
            await devolverLibroAPrimeraRanuraDisponible(bookId);
            this.showToast(`Libro ${bookId} devuelto y asignado automáticamente al estante.`, 'success');
            await this.loadData();
        } catch (error) {
            this.showToast(error.message, 'error');
        }
    }

    // ==========================================
    // CONTROLADOR DE MODALES
    // ==========================================
    
    openModal(modalId) {
        const modal = document.getElementById(modalId);
        const content = modal.querySelector('.modal-content');
        
        modal.classList.remove('hidden');
        void modal.offsetWidth; // Forzar reflow
        
        content.classList.remove('scale-95', 'opacity-0');
        content.classList.add('scale-100', 'opacity-100');
    }

    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        const content = modal.querySelector('.modal-content');
        
        content.classList.remove('scale-100', 'opacity-100');
        content.classList.add('scale-95', 'opacity-0');
        
        setTimeout(() => {
            modal.classList.add('hidden');
            // Limpiar formularios al cerrar
            if(modalId === 'addModal' || modalId === 'returnModal' || modalId === 'borrowModal' || modalId === 'addUserModal') {
                modal.querySelector('form')?.reset();
            }
        }, 300);
    }

    // ==========================================
    // ACCIONES DEL DOMINIO
    // ==========================================

    /** Modal de Añadir Libro */
    openAddModal(index) {
        this.selectedSlot = index;
        document.getElementById('addSlotNum').innerText = `Espacio #${index}`;
        this.openModal('addModal');
    }

    async handleAddSubmit(e) {
        e.preventDefault();
        const libro = {
            id: document.getElementById('addId').value.trim(),
            title: document.getElementById('addTitle').value.trim(),
            author: document.getElementById('addAuthor').value.trim()
        };

        try {
            await agregarLibro(this.selectedSlot, libro);
            this.showToast(`Libro agregado exitosamente.`, 'success');
            this.closeModal('addModal');
            await this.loadData();
        } catch (error) {
            this.showToast(error.message, 'error');
        }
    }

    /** Modal de Registrar Préstamo */
    async openBorrowModal(index) {
        const book = this.currentShelf[index];
        if(!book) return;
        
        this.selectedSlot = index;
        this.selectedBookId = book.id;
        document.getElementById('borrowTitle').innerText = book.title;
        document.getElementById('borrowSlotNum').innerText = index;
        
        // Cargar usuarios en el dropdown
        this.borrowUserSelect.innerHTML = '';
        try {
            const usersList = await getUsers();
            if (usersList.length === 0) {
                const opt = document.createElement('option');
                opt.value = '';
                opt.innerText = '-- Registra un usuario primero en Gestión de Usuarios --';
                this.borrowUserSelect.appendChild(opt);
            } else {
                usersList.forEach(user => {
                    const opt = document.createElement('option');
                    opt.value = user.id;
                    opt.innerText = `${user.nombre} (ID: ${user.id})`;
                    this.borrowUserSelect.appendChild(opt);
                });
            }
        } catch (error) {
            console.error(error);
        }
        
        this.openModal('borrowModal');
    }

    async handleBorrowConfirm(e) {
        e.preventDefault();
        const userId = this.borrowUserSelect.value;
        if (!userId) {
            this.showToast('Es necesario seleccionar un usuario para asignar el préstamo.', 'error');
            return;
        }
        
        try {
            await vincularPrestamo(this.selectedBookId, userId);
            this.showToast(`Libro asignado con éxito a ${userId}.`, 'success');
            this.closeModal('borrowModal');
            await this.loadData();
        } catch (error) {
            this.showToast(error.message, 'error');
        }
    }

    /** Modal de Devolución */
    openDevolverModal() {
        this.foundReturnBookId = null;
        this.returnBookDetails.classList.add('hidden');
        
        // Limpiar labels
        this.returnConfirmTitle.innerText = '';
        this.returnConfirmAuthor.innerText = '';
        this.returnConfirmUser.innerText = '';
        
        // Deshabilitar botón de confirmación inicial
        this.confirmReturnBtn.disabled = true;
        this.confirmReturnBtn.className = "px-5 py-2.5 bg-slate-300 text-white rounded-xl font-medium cursor-not-allowed transition-colors";
        
        this.openModal('returnModal');
    }

    /** Buscar libro para devolución */
    async handleSearchReturnBook() {
        const bookId = this.returnIdInput.value.trim();
        if (!bookId) {
            this.showToast('Por favor, ingresa un ID / ISBN válido.', 'error');
            return;
        }
        
        try {
            const result = await buscarLibroPrestado(bookId);
            this.foundReturnBookId = bookId;
            
            // Poblar campos estáticos
            this.returnConfirmTitle.innerText = result.book.title;
            this.returnConfirmAuthor.innerText = result.book.author;
            this.returnConfirmUser.innerText = result.user ? `${result.user.nombre} (ID: ${result.user.id})` : 'Ninguno / Registro Interno';
            
            // Mostrar contenedor de confirmación
            this.returnBookDetails.classList.remove('hidden');
            
            // Habilitar botón de devolución
            this.confirmReturnBtn.disabled = false;
            this.confirmReturnBtn.className = "px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium shadow-md shadow-emerald-200 transition-colors cursor-pointer";
        } catch (error) {
            this.showToast(error.message, 'error');
            this.returnBookDetails.classList.add('hidden');
            this.confirmReturnBtn.disabled = true;
            this.confirmReturnBtn.className = "px-5 py-2.5 bg-slate-300 text-white rounded-xl font-medium cursor-not-allowed transition-colors";
        }
    }

    async handleReturnSubmit(e) {
        e.preventDefault();
        if (!this.foundReturnBookId) return;
        
        try {
            const result = await devolverLibroAPrimeraRanuraDisponible(this.foundReturnBookId);
            this.showToast(`Devolución exitosa. Ubicado automáticamente en Espacio #${result.posicion}.`, 'success');
            this.closeModal('returnModal');
            await this.loadData();
        } catch (error) {
            this.showToast(error.message, 'error');
        }
    }

    /** Modal de Añadir Usuario */
    openAddUserModal() {
        this.openModal('addUserModal');
    }

    async handleAddUserSubmit(e) {
        e.preventDefault();
        const nombre = document.getElementById('addUserName').value.trim();
        const tipoDocumento = document.getElementById('addUserDocType').value;
        const numeroDocumento = document.getElementById('addUserDocNum').value.trim();
        
        try {
            const result = await agregarUsuario({ nombre, tipoDocumento, numeroDocumento });
            this.showToast(`Usuario ${result.usuario.nombre} registrado con éxito con el ID ${result.usuario.id}`, 'success');
            this.closeModal('addUserModal');
            await this.loadUsers();
        } catch (error) {
            this.showToast(error.message, 'error');
        }
    }

    // ==========================================
    // SISTEMA DE TOASTS (NOTIFICACIONES)
    // ==========================================
    
    showToast(msg, type = 'success') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        
        const isSuccess = type === 'success';
        const bgColor = isSuccess ? 'bg-slate-800' : 'bg-rose-600';
        const iconColor = isSuccess ? 'text-emerald-400' : 'text-white';
        const icon = isSuccess ? 'fa-circle-check' : 'fa-triangle-exclamation';
        
        toast.className = `flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl text-white ${bgColor} toast-enter pointer-events-auto border border-white/10`;
        toast.innerHTML = `
            <i class="fas ${icon} ${iconColor} text-xl"></i>
            <span class="font-medium text-sm flex-1">${msg}</span>
            <button class="ml-2 text-white/50 hover:text-white transition-colors" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            if(toast.parentElement) {
                toast.style.opacity = '0';
                toast.style.transform = 'translateX(100%)';
                toast.style.transition = 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
                setTimeout(() => toast.remove(), 400);
            }
        }, 4000);
    }
}

// Iniciar aplicación al cargar el DOM
document.addEventListener('DOMContentLoaded', () => {
    new LibraryApp();
});
