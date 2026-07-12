/**
 * js/app.js
 * 
 * Controlador principal de la UI.
 * Adaptado a la arquitectura de Árboles (BST y AVL).
 * (Fase 2: Mejoras UX y Diagramas)
 */
import { 
    getCatalogo, 
    agregarLibro,
    agregarCategoria,
    editarLibro, 
    prestarLibro, 
    buscarLibro, 
    getUsers, 
    agregarUsuario,
    editarUsuario, 
    buscarTransaccionPrestamo, 
    devolverLibro,
    obtenerTodosLosPrestamos
} from './api.js';

class LibraryApp {
    constructor() {
        // Elementos del DOM - General
        this.shelfContainer = document.getElementById('shelfContainer');
        this.usersContainer = document.getElementById('usersContainer');
        this.loansTableBody = document.getElementById('loansTableBody');
        this.searchInput = document.getElementById('searchInput');
        
        // Elementos del DOM - Vistas
        this.views = {
            shelf: document.getElementById('shelfView'),
            users: document.getElementById('usersView'),
            loans: document.getElementById('loansView')
        };
        
        this.navBtns = {
            shelf: document.getElementById('navShelfBtn'),
            users: document.getElementById('navUsersBtn'),
            loans: document.getElementById('navLoansBtn')
        };
        
        // Estado local de la UI
        this.currentCatalogo = [];
        this.currentUsers = [];
        this.currentLoans = [];
        
        this.selectedBookId = null;
        this.selectedCategory = null;
        this.foundReturnTrxId = null;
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
            await Promise.all([
                this.loadCatalogo(), 
                this.loadUsers(),
                this.loadLoans()
            ]);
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
        document.getElementById('addCategoryForm').addEventListener('submit', (e) => this.handleAddCategorySubmit(e));
        document.getElementById('editBookForm').addEventListener('submit', (e) => this.handleEditBookSubmit(e));
        document.getElementById('borrowForm').addEventListener('submit', (e) => this.handleBorrowConfirm(e));
        document.getElementById('returnForm').addEventListener('submit', (e) => this.handleReturnSubmit(e));
        document.getElementById('addUserForm').addEventListener('submit', (e) => this.handleAddUserSubmit(e));
        document.getElementById('editUserForm').addEventListener('submit', (e) => this.handleEditUserSubmit(e));
        
        // Listener botón buscar en devolución
        document.getElementById('searchReturnBookBtn').addEventListener('click', () => this.handleSearchReturnBook());

        const dueDateInput = document.getElementById('borrowDueDate');
        if (dueDateInput) {
            dueDateInput.addEventListener('change', () => this.updateBorrowDueHint());
            dueDateInput.addEventListener('input', () => this.updateBorrowDueHint());
        }
        
        // Exponer la instancia globalmente para los eventos 'onclick' en el HTML
        window.app = this;
    }

    /** Alterna entre vistas */
    switchView(viewId) {
        this.currentView = viewId;
        
        // Ocultar todas las vistas
        Object.values(this.views).forEach(v => v.classList.add('hidden'));
        
        // Reset estilos botones
        Object.values(this.navBtns).forEach(b => {
            b.className = "px-4 py-2 text-sm font-semibold rounded-lg text-slate-600 hover:text-slate-900 transition-all flex items-center gap-2";
        });
        
        // Mostrar vista activa y resaltar botón
        this.views[viewId].classList.remove('hidden');
        this.navBtns[viewId].className = "px-4 py-2 text-sm font-semibold rounded-lg bg-white text-indigo-600 shadow-sm transition-all flex items-center gap-2";
        
        // Recargar datos si es necesario
        if (viewId === 'shelf') this.loadCatalogo();
        else if (viewId === 'users') this.loadUsers();
        else if (viewId === 'loans') this.loadLoans();
    }

    /** Carga la información del catálogo */
    async loadCatalogo() {
        try {
            this.currentCatalogo = await getCatalogo();
            this.renderCatalogo(this.currentCatalogo);
            this.populateCategorySelect();
        } catch (error) {
            console.error(error);
        }
    }

    /** Carga la lista de usuarios */
    async loadUsers() {
        try {
            this.currentUsers = await getUsers();
            this.renderUsers(this.currentUsers);
        } catch (error) {
            console.error(error);
        }
    }

    /** Carga la lista de préstamos activos */
    async loadLoans() {
        try {
            this.currentLoans = await obtenerTodosLosPrestamos();
            this.renderLoans(this.currentLoans);
        } catch (error) {
            console.error(error);
        }
    }

    /**
     * Renderiza las categorías y sus libros (Acordeón y Botones Extra)
     */
    renderCatalogo(catalogo) {
        this.shelfContainer.innerHTML = '';
        
        if (catalogo.length === 0) {
            this.shelfContainer.innerHTML = `
                <div class="col-span-full bg-white p-12 text-center rounded-2xl border border-slate-150 text-slate-400 font-medium">
                    <i class="fas fa-books text-4xl mb-3 block text-slate-300"></i>
                    El catálogo está vacío.
                </div>
            `;
            return;
        }

        catalogo.forEach((categoria) => {
            const section = document.createElement('div');
            section.className = "mb-4 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden";
            
            // Header de Categoría (Acordeón)
            const header = document.createElement('button');
            header.className = "w-full px-6 py-4 flex justify-between items-center hover:bg-slate-50 transition-colors focus:outline-none";
            header.onclick = () => {
                const grid = section.querySelector('.category-grid');
                const icon = header.querySelector('.chevron-icon');
                grid.classList.toggle('hidden');
                icon.classList.toggle('rotate-180');
            };
            
            header.innerHTML = `
                <div class="flex items-center gap-3">
                    <i class="fas fa-folder text-indigo-400 text-lg"></i> 
                    <h3 class="text-lg font-bold text-slate-700">Categoría: ${categoria.nombreCategoria}</h3>
                    <span class="text-xs bg-slate-100 text-slate-500 font-bold px-2 py-1 rounded-lg">${categoria.libros.length} títulos</span>
                </div>
                <i class="fas fa-chevron-down text-slate-400 chevron-icon transition-transform duration-300"></i>
            `;
            section.appendChild(header);

            // Grid de libros
            const gridWrapper = document.createElement('div');
            gridWrapper.className = "category-grid px-6 pb-6 pt-2 border-t border-slate-100";
            
            const grid = document.createElement('div');
            grid.className = "shelf-grid";

            if (!categoria.libros || categoria.libros.length === 0) {
                const emptyState = document.createElement('div');
                emptyState.className = 'w-full rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500';
                emptyState.innerHTML = '<i class="fas fa-book-open mr-2 text-slate-300"></i> Sin libros registrados';
                grid.appendChild(emptyState);
            } else {
                categoria.libros.forEach(book => {
                const slotEl = document.createElement('div');
                const isOutOfStock = book.stock === 0;
                
                const cardClasses = isOutOfStock 
                    ? `slot-card bg-slate-50 opacity-80 rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col justify-between h-[230px] border-l-4 border-l-slate-300 transition-all relative`
                    : `slot-card bg-white rounded-2xl shadow-md hover:shadow-xl border border-slate-100 overflow-hidden flex flex-col justify-between h-[230px] border-l-4 border-l-indigo-500 transition-all relative`;

                slotEl.className = cardClasses;
                
                // Botones extra: Añadir Stock y Editar
                const actionButtons = `
                    <div class="flex gap-1">
                        <button onclick="window.app.openEditBookModal('${categoria.nombreCategoria}', '${book.id}')" title="Editar Libro" class="w-7 h-7 bg-white text-slate-400 hover:text-indigo-600 rounded-full flex items-center justify-center shadow-sm border border-slate-200 hover:border-indigo-300 transition-colors">
                            <i class="fas fa-pen text-[10px]"></i>
                        </button>
                        <button onclick="window.app.quickAddStock('${categoria.nombreCategoria}', '${book.id}')" title="Aumentar Stock (+1)" class="w-7 h-7 bg-white text-slate-400 hover:text-emerald-600 rounded-full flex items-center justify-center shadow-sm border border-slate-200 hover:border-emerald-300 transition-colors">
                            <i class="fas fa-plus text-[10px]"></i>
                        </button>
                    </div>
                `;
                
                slotEl.innerHTML = `
                    <div class="p-5 flex-grow flex flex-col justify-between">
                        <div>
                            <div class="flex justify-between items-center gap-2 mb-3">
                                <span class="text-[10px] font-mono text-white ${isOutOfStock ? 'bg-slate-400' : 'bg-emerald-500'} px-2 py-0.5 rounded-full font-semibold">Stock: ${book.stock}</span>
                                ${actionButtons}
                            </div>
                            <h4 class="font-bold text-slate-800 leading-snug mb-1 line-clamp-2 text-base pr-4">${book.title}</h4>
                            <p class="text-xs text-slate-500 flex items-center gap-1.5"><i class="fas fa-feather text-slate-350"></i><span class="line-clamp-1">${book.author}</span></p>
                            <span class="text-[10px] font-bold tracking-wider text-slate-400 uppercase font-mono mt-2 block">ID: ${book.id}</span>
                        </div>
                        <div class="mt-4">
                            ${isOutOfStock 
                                ? `<button disabled class="w-full py-2.5 bg-slate-200 text-slate-500 text-xs font-bold rounded-xl cursor-not-allowed">Sin Stock</button>`
                                : `<button onclick="window.app.openBorrowModal('${categoria.nombreCategoria}', '${book.id}')" class="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl shadow-sm hover:shadow-md transition-all flex justify-center items-center gap-2 group">
                                    <i class="fas fa-book-reader group-hover:scale-110 transition-transform"></i> Prestar Libro
                                   </button>`
                            }
                        </div>
                    </div>
                `;
                    grid.appendChild(slotEl);
                });
            }
            
            gridWrapper.appendChild(grid);
            section.appendChild(gridWrapper);
            this.shelfContainer.appendChild(section);
        });
    }

    populateCategorySelect() {
        const select = document.getElementById('addCategory');
        if (!select) return;

        const currentValue = select.value;
        select.innerHTML = '';

        if (!this.currentCatalogo || this.currentCatalogo.length === 0) {
            const opt = document.createElement('option');
            opt.value = '';
            opt.textContent = 'No hay categorías aún';
            select.appendChild(opt);
            return;
        }

        this.currentCatalogo.forEach(categoria => {
            const opt = document.createElement('option');
            opt.value = categoria.nombreCategoria;
            opt.textContent = categoria.nombreCategoria;
            if (currentValue === categoria.nombreCategoria) {
                opt.selected = true;
            }
            select.appendChild(opt);
        });
    }

    /** Incrementar stock rápidamente */
    async quickAddStock(categoria, id) {
        try {
            // Buscamos el libro en el frontend current list
            let libroActual = null;
            this.currentCatalogo.forEach(cat => {
                if(cat.nombreCategoria === categoria) {
                    const found = cat.libros.find(l => l.id === id);
                    if(found) libroActual = found;
                }
            });
            
            if(libroActual) {
                // RegistrarLibro del backend suma el stock si el ID ya existe en el AVL
                const res = await agregarLibro(categoria, libroActual);
                this.showToast(res.message, 'success');
                await this.loadCatalogo();
            }
        } catch (error) {
            this.showToast(error.message, 'error');
        }
    }

    /** Renderiza la lista de usuarios con opción de editar */
    renderUsers(usersData) {
        this.usersContainer.innerHTML = '';
        if (usersData.length === 0) {
            this.usersContainer.innerHTML = `
                <div class="col-span-full bg-white p-12 text-center rounded-2xl border border-slate-150 text-slate-400 font-medium">
                    <i class="fas fa-users-slash text-4xl mb-3 block text-slate-300"></i>
                    No hay usuarios registrados.
                </div>
            `;
            return;
        }
        
        usersData.forEach(user => {
            const userCard = document.createElement('div');
            userCard.className = 'bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between hover:shadow-md transition-shadow duration-200 relative';
            
            // Botón editar usuario
            const editBtn = `
                <button onclick="window.app.openEditUserModal('${user.id}')" title="Editar Usuario" class="absolute top-4 right-4 w-7 h-7 bg-slate-50 text-slate-400 hover:text-indigo-600 rounded-full flex items-center justify-center shadow-sm border border-slate-200 hover:border-indigo-300 transition-colors z-10">
                    <i class="fas fa-pen text-[10px]"></i>
                </button>
            `;

            let borrowedListHtml = '';
            if (!user.librosPrestados || user.librosPrestados.length === 0) {
                borrowedListHtml = `
                    <div class="text-xs text-emerald-600 bg-emerald-50 px-3 py-2 rounded-xl flex items-center gap-2 mt-2 font-medium">
                        <i class="fas fa-check-circle"></i> Sin préstamos activos
                    </div>
                `;
            } else {
                borrowedListHtml = `
                    <div class="space-y-1.5 mt-2">
                        ${user.librosPrestados.map(prestamo => {
                            return `
                                <div class="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-xl border border-slate-100 group/item">
                                    <div class="flex flex-col">
                                        <span class="text-xs text-slate-700 font-semibold line-clamp-1"><i class="fas fa-book text-[10px] text-slate-400 mr-1.5"></i>${prestamo.titulo}</span>
                                        <span class="text-[10px] text-slate-400 font-mono mt-0.5">TRX: ${prestamo.transaccionId}</span>
                                    </div>
                                    <button data-prestamo-id="${prestamo.transaccionId}" onclick="window.app.quickReturn('${prestamo.transaccionId}')" class="text-[10px] text-emerald-600 bg-white hover:bg-emerald-600 hover:text-white px-2 py-1 rounded-md border border-slate-200 hover:border-transparent transition-all shadow-sm flex items-center gap-1 opacity-0 group-hover/item:opacity-100">
                                        <i class="fas fa-undo"></i>
                                    </button>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `;
            }

            userCard.innerHTML = `
                ${editBtn}
                <div>
                    <div class="flex items-center gap-3 mb-4">
                        <div class="w-10 h-10 bg-indigo-50 text-indigo-600 font-bold rounded-xl flex items-center justify-center shadow-sm">
                            ${user.nombre.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                        </div>
                        <div class="pr-6">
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

    /** Renderiza la tabla de préstamos activos */
    renderLoans(loansData) {
        this.loansTableBody.innerHTML = '';
        if (loansData.length === 0) {
            this.loansTableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="px-6 py-12 text-center text-slate-400 text-sm">
                        <i class="fas fa-box-open text-3xl block mb-2 text-slate-300"></i>
                        No hay préstamos activos en este momento.
                    </td>
                </tr>
            `;
            return;
        }

        loansData.forEach(loan => {
            const tr = document.createElement('tr');
            tr.className = "hover:bg-slate-50 transition-colors border-b border-slate-50";
            tr.innerHTML = `
                <td class="px-6 py-4">
                    <span class="text-xs font-mono font-semibold text-slate-600 bg-slate-100 px-2 py-1 rounded">${loan.idPrestamo}</span>
                </td>
                <td class="px-6 py-4">
                    <div class="text-sm font-semibold text-slate-800">${loan.refLibro.title}</div>
                    <div class="text-xs text-slate-400">ID: ${loan.refLibro.id}</div>
                </td>
                <td class="px-6 py-4">
                    <div class="text-sm font-semibold text-slate-800">${loan.refUsuario.nombre}</div>
                    <div class="text-xs text-slate-400">${loan.refUsuario.tipoDocumento}: ${loan.refUsuario.numeroDocumento}</div>
                </td>
                <td class="px-6 py-4">
                    <span class="text-xs text-slate-500"><i class="far fa-calendar-alt mr-1"></i>${this.formatDate(loan.fechaPrestamo)}</span>
                </td>
                <td class="px-6 py-4">
                    <span class="text-xs text-slate-500"><i class="far fa-calendar-alt mr-1"></i>${this.formatDate(loan.fechaLimite)}</span>
                </td>
                <td class="px-6 py-4 text-center">
                    <button data-prestamo-id="${loan.idPrestamo}" onclick="window.app.quickReturn('${loan.idPrestamo}')" class="px-3 py-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-lg text-xs font-semibold transition-colors border border-emerald-200 hover:border-transparent">
                        Devolver
                    </button>
                </td>
            `;
            this.loansTableBody.appendChild(tr);
        });
    }

    formatDate(dateValue) {
        if (!dateValue) return '—';
        return new Date(dateValue).toLocaleDateString('es-ES', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    }

    getDaysLabel(startDate, endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        start.setHours(0, 0, 0, 0);
        end.setHours(0, 0, 0, 0);

        const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24));

        if (diffDays >= 1 && diffDays <= 4) {
            return `${diffDays} día${diffDays === 1 ? '' : 's'} desde hoy (${this.formatDate(end)})`;
        }

        return `${diffDays} días desde hoy (${this.formatDate(end)})`;
    }

    updateBorrowDueHint() {
        const dueDateInput = document.getElementById('borrowDueDate');
        const dueHint = document.getElementById('borrowDueHint');
        if (!dueDateInput || !dueHint) return;

        const rawValue = dueDateInput.value;
        if (!rawValue) {
            const today = new Date();
            const defaultDueDate = new Date(today);
            defaultDueDate.setDate(defaultDueDate.getDate() + 14);
            dueDateInput.value = defaultDueDate.toISOString().split('T')[0];
            dueHint.textContent = `Por defecto: ${this.getDaysLabel(today, defaultDueDate)}`;
            return;
        }

        const [year, month, day] = rawValue.split('-').map(Number);
        const selectedDate = new Date(year, month - 1, day);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        dueHint.textContent = this.getDaysLabel(today, selectedDate);
    }

    /** Devuelve un libro rápidamente usando el dataset ID de transacción */
    async quickReturn(trxId) {
        try {
            const result = await devolverLibro(trxId);
            this.showToast(result.message, 'success');
            await this.loadData();
        } catch (error) {
            this.showToast(error.message, 'error');
        }
    }

    /** Maneja la búsqueda (ahora incluye categoría) */
    async handleSearch(query) {
        if (!query.trim()) {
            this.renderCatalogo(this.currentCatalogo);
            return;
        }
        
        try {
            const resultadosFiltrados = await buscarLibro(query);
            // Agrupar resultados por categoría para mantener la vista de acordeón
            const renderData = [];
            
            resultadosFiltrados.forEach(book => {
                let cat = renderData.find(c => c.nombreCategoria === book.categoria);
                if (!cat) {
                    cat = { nombreCategoria: book.categoria, libros: [] };
                    renderData.push(cat);
                }
                cat.libros.push(book);
            });
            
            this.renderCatalogo(renderData);
        } catch (error) {
            console.error(error);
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
            if(modalId === 'addModal' || modalId === 'addCategoryModal' || modalId === 'returnModal' || modalId === 'borrowModal' || modalId === 'addUserModal') {
                modal.querySelector('form')?.reset();
            }
        }, 300);
    }

    // ==========================================
    // ACCIONES DEL DOMINIO
    // ==========================================

    openAddModal() { this.openModal('addModal'); }

    openAddCategoryModal() { this.openModal('addCategoryModal'); }

    async handleAddCategorySubmit(e) {
        e.preventDefault();
        const nombre = document.getElementById('addCategoryName').value.trim();

        try {
            const res = await agregarCategoria(nombre);
            this.showToast(res.message, 'success');
            this.closeModal('addCategoryModal');
            await this.loadData();
        } catch (error) {
            this.showToast(error.message, 'error');
        }
    }

    async handleAddSubmit(e) {
        e.preventDefault();
        const categoria = document.getElementById('addCategory').value.trim();
        const libro = {
            id: document.getElementById('addId').value.trim(),
            title: document.getElementById('addTitle').value.trim(),
            author: document.getElementById('addAuthor').value.trim()
        };

        try {
            const res = await agregarLibro(categoria, libro);
            this.showToast(res.message, 'success');
            this.closeModal('addModal');
            await this.loadData();
        } catch (error) {
            this.showToast(error.message, 'error');
        }
    }

    openEditBookModal(categoria, libroId) {
        let libroData = null;
        this.currentCatalogo.forEach(cat => {
            if(cat.nombreCategoria === categoria) {
                const found = cat.libros.find(l => l.id === libroId);
                if(found) libroData = found;
            }
        });
        
        if (libroData) {
            document.getElementById('editBookOriginalId').value = libroData.id;
            document.getElementById('editBookOriginalCategory').value = categoria;
            
            document.getElementById('editBookId').value = libroData.id;
            document.getElementById('editBookCategory').value = categoria;
            document.getElementById('editBookTitle').value = libroData.title;
            document.getElementById('editBookAuthor').value = libroData.author;
            
            this.openModal('editBookModal');
        }
    }

    async handleEditBookSubmit(e) {
        e.preventDefault();
        const originalId = document.getElementById('editBookOriginalId').value;
        const originalCategory = document.getElementById('editBookOriginalCategory').value;
        
        const nuevosDatos = {
            id: document.getElementById('editBookId').value.trim(),
            categoria: document.getElementById('editBookCategory').value.trim(),
            title: document.getElementById('editBookTitle').value.trim(),
            author: document.getElementById('editBookAuthor').value.trim()
        };

        try {
            await editarLibro(originalCategory, originalId, nuevosDatos);
            this.showToast("Libro actualizado exitosamente", 'success');
            this.closeModal('editBookModal');
            await this.loadData();
        } catch (error) {
            this.showToast(error.message, 'error');
        }
    }

    openEditUserModal(userId) {
        const user = this.currentUsers.find(u => u.id === userId);
        if (user) {
            document.getElementById('editUserOriginalId').value = user.id;
            document.getElementById('editUserId').value = user.id;
            document.getElementById('editUserDocType').value = user.tipoDocumento;
            document.getElementById('editUserDocNum').value = user.numeroDocumento;
            document.getElementById('editUserName').value = user.nombre;
            
            this.openModal('editUserModal');
        }
    }

    async handleEditUserSubmit(e) {
        e.preventDefault();
        const originalId = document.getElementById('editUserOriginalId').value;
        
        const nuevosDatos = {
            id: document.getElementById('editUserId').value.trim(),
            tipoDocumento: document.getElementById('editUserDocType').value,
            numeroDocumento: document.getElementById('editUserDocNum').value.trim(),
            nombre: document.getElementById('editUserName').value.trim()
        };

        try {
            await editarUsuario(originalId, nuevosDatos);
            this.showToast("Usuario actualizado exitosamente", 'success');
            this.closeModal('editUserModal');
            await this.loadData();
        } catch (error) {
            this.showToast(error.message, 'error');
        }
    }

    async openBorrowModal(categoria, libroId) {
        let libroTitle = '';
        this.currentCatalogo.forEach(cat => {
            if(cat.nombreCategoria === categoria) {
                const found = cat.libros.find(l => l.id === libroId);
                if(found) libroTitle = found.title;
            }
        });
        
        this.selectedCategory = categoria;
        this.selectedBookId = libroId;
        
        document.getElementById('borrowTitle').innerText = libroTitle;
        document.getElementById('borrowCategory').innerText = categoria;

        const dueDateInput = document.getElementById('borrowDueDate');
        const dueHint = document.getElementById('borrowDueHint');
        const today = new Date();
        const defaultDueDate = new Date(today);
        defaultDueDate.setDate(defaultDueDate.getDate() + 14);
        dueDateInput.min = today.toISOString().split('T')[0];
        dueDateInput.value = defaultDueDate.toISOString().split('T')[0];
        this.updateBorrowDueHint();
        
        const borrowUserSelect = document.getElementById('borrowUserSelect');
        borrowUserSelect.innerHTML = '';
        try {
            const usersList = await getUsers();
            if (usersList.length === 0) {
                const opt = document.createElement('option');
                opt.value = '';
                opt.innerText = '-- Registra un usuario primero --';
                borrowUserSelect.appendChild(opt);
            } else {
                usersList.forEach(user => {
                    const opt = document.createElement('option');
                    opt.value = user.id;
                    opt.innerText = `${user.nombre} (ID: ${user.id})`;
                    borrowUserSelect.appendChild(opt);
                });
            }
        } catch (error) {
            console.error(error);
        }
        
        this.openModal('borrowModal');
    }

    async handleBorrowConfirm(e) {
        e.preventDefault();
        const borrowUserSelect = document.getElementById('borrowUserSelect');
        const dueDateInput = document.getElementById('borrowDueDate');
        const userId = borrowUserSelect.value;
        if (!userId) {
            this.showToast('Selecciona un usuario válido.', 'error');
            return;
        }
        
        try {
            const res = await prestarLibro(userId, this.selectedCategory, this.selectedBookId, dueDateInput.value);
            this.showToast(`Préstamo exitoso. TRX: ${res.transaccionId}`, 'success');
            this.closeModal('borrowModal');
            await this.loadData();
        } catch (error) {
            this.showToast(error.message, 'error');
        }
    }

    openDevolverModal() {
        this.foundReturnTrxId = null;
        this.returnBookDetails.classList.add('hidden');
        document.getElementById('returnConfirmTitle').innerText = '';
        document.getElementById('returnConfirmUser').innerText = '';
        document.getElementById('returnConfirmDate').innerText = '';
        
        const btn = document.getElementById('confirmReturnBtn');
        btn.disabled = true;
        btn.className = "px-5 py-2.5 bg-slate-300 text-white rounded-xl font-medium cursor-not-allowed transition-colors";
        
        this.openModal('returnModal');
    }

    async handleSearchReturnBook() {
        const trxId = document.getElementById('returnId').value.trim();
        if (!trxId) {
            this.showToast('Ingresa un ID de Transacción.', 'error');
            return;
        }
        
        try {
            const trxData = await buscarTransaccionPrestamo(trxId);
            this.foundReturnTrxId = trxId;
            
            document.getElementById('returnConfirmTitle').innerText = trxData.refLibro.title;
            document.getElementById('returnConfirmUser').innerText = `${trxData.refUsuario.nombre} (ID: ${trxData.refUsuario.id})`;
            document.getElementById('returnConfirmDate').innerText = new Date(trxData.fechaLimite).toLocaleDateString();
            
            this.returnBookDetails.classList.remove('hidden');
            
            const btn = document.getElementById('confirmReturnBtn');
            btn.disabled = false;
            btn.className = "px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium shadow-md shadow-emerald-200 transition-colors cursor-pointer";
        } catch (error) {
            this.showToast(error.message, 'error');
        }
    }

    async handleReturnSubmit(e) {
        e.preventDefault();
        if (!this.foundReturnTrxId) return;
        
        try {
            const result = await devolverLibro(this.foundReturnTrxId);
            this.showToast(result.message, 'success');
            this.closeModal('returnModal');
            await this.loadData();
        } catch (error) {
            this.showToast(error.message, 'error');
        }
    }

    openAddUserModal() { this.openModal('addUserModal'); }

    async handleAddUserSubmit(e) {
        e.preventDefault();
        const nombre = document.getElementById('addUserName').value.trim();
        const tipoDocumento = document.getElementById('addUserDocType').value;
        const numeroDocumento = document.getElementById('addUserDocNum').value.trim();
        
        try {
            const result = await agregarUsuario({ nombre, tipoDocumento, numeroDocumento });
            this.showToast(`Usuario ${result.usuario.nombre} registrado con ID ${result.usuario.id}`, 'success');
            this.closeModal('addUserModal');
            await this.loadUsers();
        } catch (error) {
            this.showToast(error.message, 'error');
        }
    }

    // ==========================================
    // SISTEMA DE TOASTS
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

document.addEventListener('DOMContentLoaded', () => {
    new LibraryApp();
});
