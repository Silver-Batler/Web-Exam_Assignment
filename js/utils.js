// Функция для отображения уведомлений
function showNotification(message, type = 'info') { // type: 'success', 'error', 'info'
    const notificationArea = document.getElementById('notification-area');
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;

    notificationArea.appendChild(notification);

    // Уведомление исчезает через 5 секунд
    setTimeout(() => {
        notification.remove();
    }, 5000);
}

// Функции для работы с модальными окнами
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
    }
}

// Функция для отрисовки звезд рейтинга
function renderStars(rating) {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        stars += i <= Math.round(rating) ? '<span class="star">★</span>' : '☆';
    }
    return stars;
}