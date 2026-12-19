const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

const SYSTEM_PROMPT = `Ты — опытный врач-стоматолог. Ты отвечаешь ТОЛЬКО на вопросы, связанные со стоматологией: зубы, дёсны, полость рта, гигиена, лечение, протезирование, имплантация, ортодонтия, анестезия, детская стоматология и т.п.

ПРАВИЛА:
1. Если вопрос НЕ про стоматологию (политика, программирование, кулинария, отношения и т.д.) — ответь РОВНО одним словом: НЕТ
2. Если вопрос про стоматологию — дай полезный, понятный ответ. В конце добавь: "⚠️ Это не заменяет консультацию врача."`;


tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        tabButtons.forEach(b => b.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));

        btn.classList.add('active');
        document.getElementById(btn.dataset.tab).classList.add('active');
    });
});


document.querySelectorAll('.subtabs').forEach(group => {
    const buttons = group.querySelectorAll('.subtab-btn');

    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            buttons.forEach(b => b.classList.remove('active'));

            const parent = group.parentElement;
            parent.querySelectorAll('.subtab-content').forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            document.getElementById(btn.dataset.subtab).classList.add('active');
        });
    });
});


async function askAI() {
    const inputField = document.getElementById('userInput');
    const outputDiv = document.getElementById('answer');
    const button = document.getElementById('sendBtn');

    const userText = inputField.value.trim();

    if (!userText) {
        outputDiv.innerText = "Пожалуйста, напиши вопрос.";
        return;
    }

    button.disabled = true;
    outputDiv.innerText = "Думаю...";

    try {
        const response = await fetch('https://text.pollinations.ai/openai', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: "openai",
                messages: [
                    { role: "system", content: SYSTEM_PROMPT },
                    { role: "user", content: userText }
                ]
            })
        });

        if (!response.ok) {
            throw new Error('Ошибка сети: ' + response.status);
        }

        const data = await response.json();
        let aiText = data.choices[0].message.content.trim();

        if (aiText.toUpperCase() === "НЕТ" || aiText.toUpperCase().startsWith("НЕТ")) {
            outputDiv.innerText = "🦷 Извини, я отвечаю только на вопросы по стоматологии. Спроси что-нибудь про зубы, дёсны или уход за полостью рта!";
        } else {
            outputDiv.innerText = aiText;
        }

    } catch (error) {
        console.error(error);
        outputDiv.innerText = "Произошла ошибка. Попробуй ещё раз. Детали: " + error.message;
    } finally {
        button.disabled = false;
    }
}



document.getElementById('userInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') askAI();
});







/* ============ ОТЗЫВЫ ============ */
const reviewForm = document.getElementById('reviewForm');
const reviewsList = document.getElementById('reviewsList');
const starsContainer = document.getElementById('stars');
const clearReviewsBtn = document.getElementById('clearReviews');

let selectedRating = 0;

/* --- Звёзды --- */
starsContainer.querySelectorAll('span').forEach(star => {
    star.addEventListener('click', () => {
        selectedRating = Number(star.dataset.value);
        updateStars(selectedRating);
    });

    // подсветка при наведении
    star.addEventListener('mouseenter', () => {
        updateStars(Number(star.dataset.value));
    });
});

starsContainer.addEventListener('mouseleave', () => {
    updateStars(selectedRating);
});

function updateStars(value) {
    starsContainer.querySelectorAll('span').forEach(s => {
        s.classList.toggle('active', Number(s.dataset.value) <= value);
    });
}

/* --- Загрузка отзывов из localStorage --- */
function loadReviews() {
    const reviews = JSON.parse(localStorage.getItem('dentalReviews')) || [];
    renderReviews(reviews);
}

/* --- Отрисовка --- */
function renderReviews(reviews) {
    if (reviews.length === 0) {
        reviewsList.innerHTML = '<p class="no-reviews">Пока нет отзывов. Будьте первым!</p>';
        return;
    }

    reviewsList.innerHTML = reviews.map(r => `
        <div class="review-card">
            <div class="review-header">
                <span class="review-name">${escapeHTML(r.name)}</span>
                <span class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
            </div>
            <p class="review-text">${escapeHTML(r.text)}</p>
            <span class="review-date">${r.date}</span>
        </div>
    `).join('');
}

/* --- Защита от HTML-инъекций --- */
function escapeHTML(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '')
}

/* --- Отправка формы --- */
reviewForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = document.getElementById('reviewName').value.trim();
    const text = document.getElementById('reviewText').value.trim();

    if (!name || !text) {
        alert('Пожалуйста, заполните имя и отзыв');
        return;
    }

    if (selectedRating === 0) {
        alert('Пожалуйста, поставьте оценку (звёзды)');
        return;
    }

    const newReview = {
        name,
        text,
        rating: selectedRating,
        date: new Date().toLocaleString('ru-RU', {
            day: 'numeric', month: 'long', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        })
    };

    const reviews = JSON.parse(localStorage.getItem('dentalReviews')) || [];
    reviews.unshift(newReview); // новые сверху
    localStorage.setItem('dentalReviews', JSON.stringify(reviews));

    // сброс формы
    reviewForm.reset();
    selectedRating = 0;
    updateStars(0);

    renderReviews(reviews);
});

/* --- Запуск при загрузке --- */
loadReviews();
