document.addEventListener('DOMContentLoaded', () => {
    const ordersTbody = document.getElementById('orders-tbody');
    const deleteModal = document.getElementById('delete-order-modal');
    const confirmDeleteBtn = document.getElementById('confirm-delete-button');
    const cancelDeleteBtn = document.getElementById('cancel-delete-button');
    let currentOrders = [];
    let orderIdToDelete = null;

    async function loadOrders() {
        try {
            // API возвращает массив заказов напрямую
            const data = await apiRequest(Endpoints.ORDERS);
            currentOrders = data;
            renderOrders();
        } catch (error) {
            showNotification('Ошибка загрузки заказов', 'error');
        }
    }

    function renderOrders() {
        ordersTbody.innerHTML = '';
        if (!currentOrders || currentOrders.length === 0) {
            ordersTbody.innerHTML = '<tr><td colspan="6">У вас пока нет заказов.</td></tr>';
            return;
        }
        currentOrders.forEach(order => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${order.id}</td>
                <td>${new Date(order.created_at).toLocaleString()}</td>
                <td>Количество товаров: ${order.good_ids.length}</td>
                <td>${new Date(order.delivery_date).toLocaleDateString()}</td>
                <td>${order.delivery_interval}</td>
                <td class="action-buttons">
                    <button data-action="view" data-id="${order.id}" title="Просмотр">👁️</button>
                    <button data-action="edit" data-id="${order.id}" title="Редактировать">✏️</button>
                    <button data-action="delete" data-id="${order.id}" title="Удалить">🗑️</button>
                </td>
            `;
            ordersTbody.appendChild(row);
        });
    }

    async function deleteOrder(id) {
        try {
            await apiRequest(Endpoints.ORDER_BY_ID(id), 'DELETE');
            showNotification('Заказ успешно удален', 'success');
            loadOrders(); // Обновляем список
        } catch (error) {
            showNotification(`Ошибка удаления: ${error.message}`, 'error');
        } finally {
            closeModal('delete-order-modal');
            orderIdToDelete = null;
        }
    }

    function handleTableClick(event) {
        const button = event.target.closest('button');
        if (!button) return;

        const action = button.dataset.action;
        const orderId = button.dataset.id;

        if (action === 'view') {
            alert(`Просмотр заказа №${orderId} (логика не реализована)`);
            openModal('view-order-modal');
        } else if (action === 'edit') {
             alert(`Редактирование заказа №${orderId} (логика не реализована)`);
            openModal('edit-order-modal');
        } else if (action === 'delete') {
            orderIdToDelete = orderId;
            openModal('delete-order-modal');
        }
    }

    // --- ОБРАБОТЧИКИ ---
    ordersTbody.addEventListener('click', handleTableClick);
    
    confirmDeleteBtn.addEventListener('click', () => {
        if (orderIdToDelete) {
            deleteOrder(orderIdToDelete);
        }
    });

    cancelDeleteBtn.addEventListener('click', () => {
        closeModal('delete-order-modal');
    });

    document.querySelectorAll('.modal .close-button, .modal .ok-button').forEach(btn => {
        btn.addEventListener('click', () => {
            const modal = btn.closest('.modal');
            if (modal) {
                closeModal(modal.id);
            }
        });
    });

    // --- ИНИЦИАЛИЗАЦИЯ ---
    loadOrders();
});