document.addEventListener('DOMContentLoaded', () => {
    const productGrid = document.getElementById('product-grid');
    const sortSelect = document.getElementById('sort-select');
    const loadMoreButton = document.getElementById('load-more-button');
    const searchInput = document.querySelector('.search-input');
    const searchButton = document.querySelector('.search-button');
    const autocompleteList = document.getElementById('autocomplete-list');

    let currentQuery = '';
    let loadedProducts = []; // Хранилище для загруженных товаров

    // --- ФУНКЦИИ ---

    async function loadProducts() {
        const params = new URLSearchParams();
        if (currentQuery) {
            params.append('query', currentQuery);
        }
        loadMoreButton.style.display = 'none';

        try {
            loadedProducts = await apiRequest(Endpoints.PRODUCTS(params.toString()));
            sortAndRenderProducts(); // Сначала сортируем, потом отображаем
        } catch (error) {
            showNotification('Ошибка загрузки товаров', 'error');
            productGrid.innerHTML = '<p>Не удалось загрузить товары.</p>';
        }
    }

    // Вспомогательная функция для получения конечной цены (с учетом скидки)
    function getFinalPrice(product) {
        return product.discount_price !== null && product.discount_price < product.actual_price
            ? product.discount_price
            : product.actual_price;
    }

    // НОВАЯ ФУНКЦИЯ: Сортирует и отображает товары
    function sortAndRenderProducts() {
        const sortBy = sortSelect.value;
        // Создаем копию массива, чтобы не изменять исходный порядок в loadedProducts
        const sortedProducts = [...loadedProducts];

        sortedProducts.sort((a, b) => {
            const priceA = getFinalPrice(a);
            const priceB = getFinalPrice(b);

            switch (sortBy) {
                case 'rating_desc':
                    return b.rating - a.rating;
                case 'rating_asc':
                    return a.rating - b.rating;
                case 'price_desc':
                    return priceB - priceA;
                case 'price_asc':
                    return priceA - priceB;
                default:
                    return 0;
            }
        });

        renderProducts(sortedProducts);
    }


    function renderProducts(products) {
        productGrid.innerHTML = '';
        if (products.length === 0) {
            productGrid.innerHTML = '<p>Нет товаров, соответствующих вашему запросу</p>';
            return;
        }

        products.forEach(product => {
            const card = document.createElement('div');
            card.className = 'product-card';

            const hasDiscount = product.discount_price !== null && product.discount_price < product.actual_price;
            const finalPrice = hasDiscount ? product.discount_price : product.actual_price;
            let discountPercent = 0;
            if (hasDiscount) {
                discountPercent = Math.round(((product.actual_price - product.discount_price) / product.actual_price) * 100);
            }

            card.innerHTML = `
                <div class="product-image">
                    <img src="${product.image_url}" alt="${product.name}" style="max-width:100%; height:100%;">
                </div>
                <h4>${product.name}</h4>
                <div class="product-rating">${renderStars(product.rating)}</div>
                <div class="product-price">
                    ${hasDiscount ? `<span class="old-price">${product.actual_price} ₽</span>` : ''}
                    ${finalPrice} ₽
                    ${hasDiscount ? `<span class="discount">-${discountPercent}%</span>` : ''}
                </div>
                <button class="add-to-cart-button" data-id="${product.id}">Добавить</button>
            `;
            productGrid.appendChild(card);
        });
    }

    function handleAddToCart(event) {
        if (event.target.classList.contains('add-to-cart-button')) {
            const productId = event.target.dataset.id;
            let cart = JSON.parse(localStorage.getItem('cart')) || [];
            if (!cart.includes(productId)) {
                cart.push(productId);
                localStorage.setItem('cart', JSON.stringify(cart));
                showNotification('Товар добавлен в корзину', 'success');
            } else {
                showNotification('Товар уже в корзине', 'info');
            }
        }
    }
    
    // --- ЛОГИКА АВТОДОПОЛНЕНИЯ И ПОИСКА ---

    function renderAutocomplete(items) {
        autocompleteList.innerHTML = '';
        if (items.length === 0) {
            autocompleteList.classList.remove('active');
            return;
        }
        items.forEach(item => {
            const div = document.createElement('div');
            div.textContent = item;
            div.addEventListener('click', () => {
                const words = searchInput.value.split(' ');
                words[words.length - 1] = item;
                searchInput.value = words.join(' ') + ' ';
                autocompleteList.innerHTML = '';
                autocompleteList.classList.remove('active');
                searchInput.focus();
            });
            autocompleteList.appendChild(div);
        });
        autocompleteList.classList.add('active');
    }

    async function onSearchInput() {
        const query = searchInput.value;
        if (query.length < 2) {
            autocompleteList.classList.remove('active');
            return;
        }
        try {
            const suggestions = await apiRequest(Endpoints.AUTOCOMPLETE(query));
            renderAutocomplete(suggestions);
        } catch (error) {
            console.error('Autocomplete error:', error);
            autocompleteList.classList.remove('active');
        }
    }

    function performSearch() {
        currentQuery = searchInput.value.trim();
        loadProducts(); // Загружаем новые товары по запросу
        autocompleteList.classList.remove('active');
    }
    
    // --- ОБРАБОТЧИКИ СОБЫТИЙ ---
    
    searchInput.addEventListener('input', onSearchInput);
    searchButton.addEventListener('click', performSearch);
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            performSearch();
        }
    });
    
    document.addEventListener('click', (e) => {
        if (e.target !== searchInput) {
             autocompleteList.classList.remove('active');
        }
    });

    // Обработчик сортировки теперь вызывает только перерисовку
    sortSelect.addEventListener('change', () => {
        sortAndRenderProducts();
    });

    productGrid.addEventListener('click', handleAddToCart);

    // --- ИНИЦИАЛИЗАЦИЯ ---
    loadProducts();
});