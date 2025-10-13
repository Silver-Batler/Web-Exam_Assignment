const PROXY_URL = 'https://cors-anywhere.herokuapp.com/'


const API_BASE_URL = PROXY_URL + 'https://edu.std-900.ist.mospolytech.ru/exam-2024-1/api';
const API_KEY = '6182b0ce-7ca3-46db-992d-75b14b1a768b';

// В простейшем варианте включаем мок-режим на GitHub Pages
const IS_GH_PAGES = typeof window !== 'undefined' && /\.github\.io$/.test(window.location.hostname);

// Реальные эндпоинты для разработки/продакшена вне GH Pages
const REAL_ENDPOINTS = {
    PRODUCTS: (params) => `${API_BASE_URL}/goods?${params}`,
    PRODUCT_BY_ID: (id) => `${API_BASE_URL}/goods/${id}`,
    ORDERS: `${API_BASE_URL}/orders`,
    ORDER_BY_ID: (id) => `${API_BASE_URL}/orders/${id}`,
    AUTOCOMPLETE: (query) => `${API_BASE_URL}/autocomplete?query=${query}`
};

// Мок-эндпоинты для GH Pages (данные из data/goods.json, заказы в localStorage)
const MOCK_ORDERS_URL = 'mock://orders';
const MOCK_ENDPOINTS = {
    PRODUCTS: (params) => `data/goods.json${params ? `?${params}` : ''}`,
    PRODUCT_BY_ID: (id) => `data/goods.json?product_id=${encodeURIComponent(id)}`,
    ORDERS: MOCK_ORDERS_URL,
    ORDER_BY_ID: (id) => `${MOCK_ORDERS_URL}/${encodeURIComponent(id)}`,
    AUTOCOMPLETE: (query) => `data/goods.json?autocomplete=1&query=${encodeURIComponent(query)}`
};

const Endpoints = IS_GH_PAGES ? MOCK_ENDPOINTS : REAL_ENDPOINTS;

// Универсальная функция для выполнения запросов к API (c мок-режимом для GH Pages)
async function apiRequest(url, method = 'GET', body = null) {
    if (IS_GH_PAGES) {
        // --- MOCK BRANCH: работает на GH Pages без обращения к удалённому API ---
        const urlObject = new URL(url, window.location.origin);
        const isGoodsRequest = urlObject.pathname.endsWith('/data/goods.json') || url.startsWith('data/goods.json');
        const isOrdersRequest = url.startsWith(MOCK_ORDERS_URL);

        if (isGoodsRequest) {
            const response = await fetch('data/goods.json', { cache: 'no-store' });
            if (!response.ok) {
                throw new Error(`Не удалось загрузить мок-данные (${response.status})`);
            }
            const allGoods = await response.json();

            const productIdParam = urlObject.searchParams.get('product_id');
            const isAutocomplete = urlObject.searchParams.get('autocomplete') === '1';
            const queryParam = (urlObject.searchParams.get('query') || '').trim().toLowerCase();

            if (productIdParam) {
                const matching = allGoods.find(g => String(g.id) === String(productIdParam));
                if (!matching) {
                    throw new Error('Товар не найден');
                }
                return matching;
            }

            if (isAutocomplete) {
                if (!queryParam) return [];
                const suggestions = allGoods
                    .map(g => g.name)
                    .filter(name => name.toLowerCase().includes(queryParam))
                    .slice(0, 8);
                return suggestions;
            }

            if (!queryParam) return allGoods;
            const filtered = allGoods.filter(g =>
                g.name.toLowerCase().includes(queryParam)
            );
            return filtered;
        }

        if (isOrdersRequest) {
            const getOrders = () => JSON.parse(localStorage.getItem('orders') || '[]');
            const saveOrders = (orders) => localStorage.setItem('orders', JSON.stringify(orders));

            // GET list or single
            if (method === 'GET') {
                const idMatch = url.match(/^mock:\/\/orders\/(\d+)/);
                const existingOrders = getOrders();
                if (idMatch) {
                    const orderId = Number(idMatch[1]);
                    const found = existingOrders.find(o => Number(o.id) === orderId);
                    if (!found) throw new Error('Заказ не найден');
                    return found;
                }
                return existingOrders;
            }

            if (method === 'POST') {
                const existingOrders = getOrders();
                const nextId = Number(localStorage.getItem('ordersNextId') || '1');

                const parseDeliveryDateToISO = (dateLike) => {
                    // Ожидаем DD.MM.YYYY из формы, конвертируем в ISO
                    if (typeof dateLike === 'string' && /\d{2}\.\d{2}\.\d{4}/.test(dateLike)) {
                        const [dd, mm, yyyy] = dateLike.split('.');
                        return new Date(`${yyyy}-${mm}-${dd}T00:00:00Z`).toISOString();
                    }
                    const dateObj = new Date(dateLike);
                    return isNaN(dateObj.getTime()) ? new Date().toISOString() : dateObj.toISOString();
                };

                const createdOrder = {
                    id: nextId,
                    created_at: new Date().toISOString(),
                    good_ids: Array.isArray(body?.good_ids) ? body.good_ids : [],
                    delivery_date: parseDeliveryDateToISO(body?.delivery_date),
                    delivery_interval: body?.delivery_interval || '',
                    // Доп. поля заказа сохраняем для возможного просмотра/редактирования
                    full_name: body?.full_name || '',
                    email: body?.email || '',
                    subscribe: Boolean(body?.subscribe),
                    phone: body?.phone || '',
                    delivery_address: body?.delivery_address || '',
                    comment: body?.comment || ''
                };

                existingOrders.push(createdOrder);
                saveOrders(existingOrders);
                localStorage.setItem('ordersNextId', String(nextId + 1));

                return createdOrder;
            }

            if (method === 'DELETE') {
                const idMatch = url.match(/^mock:\/\/orders\/(\d+)/);
                if (!idMatch) throw new Error('Не указан ID заказа для удаления');
                const orderId = Number(idMatch[1]);
                const existingOrders = getOrders();
                const remaining = existingOrders.filter(o => Number(o.id) !== orderId);
                saveOrders(remaining);
                return { success: true };
            }

            throw new Error(`Неподдерживаемый метод для мок-эндпоинта: ${method}`);
        }

        throw new Error(`Неизвестный мок-URL: ${url}`);
    }

    // --- REAL BRANCH: обычные запросы к удалённому API ---
    const urlWithKey = new URL(url);
    urlWithKey.searchParams.append('api_key', API_KEY);

    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
        },
    };

    if (body) {
        options.body = JSON.stringify(body);
    }

    try {
        const response = await fetch(urlWithKey.toString(), options);

        if (!response.ok) {
            const errorBody = await response.json().catch(() => ({ message: `HTTP error! status: ${response.status}` }));
            throw new Error(errorBody.error || errorBody.message || 'Unknown API error');
        }

        if (response.status === 204 || response.headers.get('Content-Length') === '0') {
            return { success: true };
        }

        return await response.json();
    } catch (error) {
        console.error('Ошибка при выполнении запроса к API:', error);
        throw error;
    }
}