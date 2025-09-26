const PROXY_URL = 'https://cors-anywhere.herokuapp.com/'


const API_BASE_URL = PROXY_URL + 'https://edu.std-900.ist.mospolytech.ru/exam-2024-1/api';
const API_KEY = '6182b0ce-7ca3-46db-992d-75b14b1a768b';


const Endpoints = {
    PRODUCTS: (params) => `${API_BASE_URL}/goods?${params}`,
    PRODUCT_BY_ID: (id) => `${API_BASE_URL}/goods/${id}`,
    ORDERS: `${API_BASE_URL}/orders`,
    ORDER_BY_ID: (id) => `${API_BASE_URL}/orders/${id}`,
    AUTOCOMPLETE: (query) => `${API_BASE_URL}/autocomplete?query=${query}`
};

// Универсальная функция для выполнения запросов к API
async function apiRequest(url, method = 'GET', body = null) {
    //  Добавляем API ключ к каждому запросу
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
        // Получение полного URL с ключом
        const response = await fetch(urlWithKey.toString(), options);

        if (!response.ok) {
            const errorBody = await response.json().catch(() => ({ message: `HTTP error! status: ${response.status}` }));
            throw new Error(errorBody.error || errorBody.message || 'Unknown API error');
        }

        // Для DELETE и некоторых PUT запросов сервер может не возвращать тело
        if (response.status === 204 || response.headers.get('Content-Length') === '0') {
            return { success: true };
        }

        return await response.json();
    } catch (error) {
        console.error('Ошибка при выполнении запроса к API:', error);
        throw error;
    }
}