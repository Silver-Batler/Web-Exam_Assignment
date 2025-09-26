document.addEventListener('DOMContentLoaded', () => {
    const cartGrid = document.getElementById('cart-items-grid');
    const emptyCartMessage = document.getElementById('empty-cart-message');
    const orderFormSection = document.querySelector('.order-form-section');
    const orderForm = document.getElementById('order-form');
    const totalPriceEl = document.getElementById('total-price');

    //ВАЛИДАЦИЯ
    const nameField = document.getElementById('name');
    const emailField = document.getElementById('email');
    const phoneField = document.getElementById('phone');
    const addressField = document.getElementById('address');
    const dateField = document.getElementById('delivery-date');
    const timeField = document.getElementById('delivery-time');
    const fieldsToValidate = [nameField, emailField, phoneField, addressField, dateField, timeField];

    function setMinDeliveryDate() {
        const today = new Date();
        today.setDate(today.getDate() + 1); // Доставка возможна не раньше, чем завтра
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        dateField.min = `${yyyy}-${mm}-${dd}`;
    }

    function showError(field, message) {
        const formGroup = field.closest('.form-group');
        const errorEl = formGroup.querySelector('.error-message');
        formGroup.classList.add('invalid');
        errorEl.textContent = message;
    }

    function clearError(field) {
        const formGroup = field.closest('.form-group');
        const errorEl = formGroup.querySelector('.error-message');
        formGroup.classList.remove('invalid');
        errorEl.textContent = '';
    }

    function validateField(field) {
        clearError(field);
        const value = field.value.trim();
        let isValid = true;
        let errorMessage = '';

        if (field.required && !value) {
            isValid = false;
            errorMessage = 'Это поле обязательно для заполнения';
        }
        else if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            isValid = false;
            errorMessage = 'Введите корректный email-адрес';
        }
        else if (field.pattern && !new RegExp(field.pattern).test(value)) {
            isValid = false;
            errorMessage = 'Неверный формат номера телефона';
        }
        else if (field.minlength && value.length < field.minlength) {
            isValid = false;
            errorMessage = `Минимальная длина: ${field.minlength} символов`;
        }
        else if (field.type === 'date' && new Date(value) < new Date(dateField.min)) {
             isValid = false;
             errorMessage = 'Дата не может быть в прошлом или сегодня';
        }

        if (!isValid) {
            showError(field, errorMessage);
        }
        return isValid;
    }

    function validateForm() {
        let isFormValid = true;
        fieldsToValidate.forEach(field => {
            if (!validateField(field)) {
                isFormValid = false;
            }
        });
        return isFormValid;
    }

    fieldsToValidate.forEach(field => {
        field.addEventListener('input', () => validateField(field));
    });
    // --- КОНЕЦ БЛОКА ВАЛИДАЦИИ ---

    let cartItems = [];

    async function loadCartItems() {
        const cartIds = JSON.parse(localStorage.getItem('cart')) || [];

        if (cartIds.length === 0) {
            emptyCartMessage.classList.remove('hidden');
            orderFormSection.classList.add('hidden');
            cartGrid.innerHTML = '';
            return;
        }

        try {
            const promises = cartIds.map(id => apiRequest(Endpoints.PRODUCT_BY_ID(id)));
            cartItems = await Promise.all(promises);
            renderCartItems();
            calculateTotal();
        } catch (error) {
            showNotification('Ошибка загрузки корзины', 'error');
        }
    }

    function renderCartItems() {
        cartGrid.innerHTML = '';
        if (!cartItems || cartItems.length === 0) {
            emptyCartMessage.classList.remove('hidden');
            orderFormSection.classList.add('hidden');
            return;
        }
        emptyCartMessage.classList.add('hidden');
        orderFormSection.classList.remove('hidden');

        cartItems.forEach(item => {
             const card = document.createElement('div');
             card.className = 'product-card';
             const hasDiscount = item.discount_price !== null && item.discount_price < item.actual_price;
             const finalPrice = hasDiscount ? item.discount_price : item.actual_price;

             card.innerHTML = `
                <div class="product-image">
                     <img src="${item.image_url}" alt="${item.name}" style="max-width:100%; height:100%;">
                </div>
                <h4>${item.name}</h4>
                <div class="product-price">${finalPrice} ₽</div>
                <button class="remove-from-cart-button" data-id="${item.id}">Удалить</button>
             `;
             cartGrid.appendChild(card);
        });
    }

    function handleRemoveFromCart(event) {
        if (!event.target.classList.contains('remove-from-cart-button')) return;

        const productId = event.target.dataset.id;
        let cartIds = JSON.parse(localStorage.getItem('cart')) || [];
        cartIds = cartIds.filter(id => id !== productId);
        localStorage.setItem('cart', JSON.stringify(cartIds));

        cartItems = cartItems.filter(item => item.id.toString() !== productId);
        renderCartItems();
        calculateTotal();
        showNotification('Товар удален из корзины', 'info');
    }

    function calculateTotal() {
        if (cartItems.length === 0) {
             totalPriceEl.textContent = 0;
             orderFormSection.classList.add('hidden');
             emptyCartMessage.classList.remove('hidden');
             return;
        }
        let itemsTotal = cartItems.reduce((sum, item) => {
            const price = item.discount_price !== null && item.discount_price < item.actual_price
                ? item.discount_price
                : item.actual_price;
            return sum + price;
        }, 0);

        totalPriceEl.textContent = itemsTotal.toFixed(2);
    }

    async function handleOrderSubmit(event) {
        event.preventDefault();

        const isFormValid = validateForm();
        if (!isFormValid) {
            showNotification('Пожалуйста, исправьте ошибки в форме', 'error');
            return;
        }
        
        const [year, month, day] = dateField.value.split('-');
        const formattedDate = `${day}.${month}.${year}`;

        const formData = {
            full_name: nameField.value.trim(),
            email: emailField.value.trim(),
            subscribe: document.getElementById('subscribe').checked,
            phone: phoneField.value.trim(),
            delivery_address: addressField.value.trim(),
            delivery_date: formattedDate,
            delivery_interval: timeField.value,
            comment: document.getElementById('comment').value.trim(),
            good_ids: cartItems.map(item => item.id)
        };

        try {
            const submitButton = orderForm.querySelector('.submit-button');
            submitButton.disabled = true;
            submitButton.textContent = 'Оформление...';

            await apiRequest(Endpoints.ORDERS, 'POST', formData);
            showNotification('Заказ успешно оформлен!', 'success');
            localStorage.removeItem('cart');
            setTimeout(() => window.location.href = 'index.html', 2000);
        } catch (error) {
            showNotification(`Ошибка оформления заказа: ${error.message}`, 'error');
            const submitButton = orderForm.querySelector('.submit-button');
            submitButton.disabled = false;
            submitButton.textContent = 'Оформить';
        }
    }

    orderForm.addEventListener('submit', handleOrderSubmit);
    cartGrid.addEventListener('click', handleRemoveFromCart);

    setMinDeliveryDate();
    loadCartItems();
});