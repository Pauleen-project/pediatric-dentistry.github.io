const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

const reviewForm = document.getElementById('reviewForm');
const reviewsList = document.getElementById('reviewsList');
const starsContainer = document.getElementById('stars');

let selectedRating = 0;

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


function waitForFirebase() {
    return new Promise((resolve) => {
        if (window.firebaseDB) return resolve(window.firebaseDB);
        const timer = setInterval(() => {
            if (window.firebaseDB) {
                clearInterval(timer);
                resolve(window.firebaseDB);
            }
        }, 50);
    });
}

starsContainer.querySelectorAll('span').forEach(star => {
    star.addEventListener('click', () => {
        selectedRating = Number(star.dataset.value);
        updateStars(selectedRating);
    });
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

function escapeHTML(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function renderReviews(reviews) {
    updateSummary(reviews);

    if (!reviews || reviews.length === 0) {
        reviewsList.innerHTML = '<p class="no-reviews">Пока нет отзывов. Будьте первым!</p>';
        return;
    }

    reviewsList.innerHTML = reviews.map(r => {
        const name = escapeHTML(r.name || 'Аноним');
        const text = escapeHTML(r.text || '');
        const rating = Number(r.rating) || 0;
        const date = escapeHTML(r.date || '');

        return `
        <div class="review-card">
            <div class="review-header">
                <span class="review-name">${name}</span>
                <span class="review-stars">${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}</span>
            </div>
            <p class="review-text">${text}</p>
            <span class="review-date">${date}</span>
        </div>`;
    }).join('');
}

function updateSummary(reviews) {
    const averageEl = document.getElementById('averageRating');
    const starsEl = document.getElementById('averageStars');
    const countEl = document.getElementById('ratingCount');

    const count = reviews.length;

    if (count === 0) {
        averageEl.textContent = '0.0';
        starsEl.innerHTML = '<span class="empty">☆☆☆☆☆</span>';
        countEl.textContent = '0 отзывов';
        return;
    }

    const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    const avg = sum / count;

    averageEl.textContent = avg.toFixed(1);

    const fullStars = Math.round(avg);
    starsEl.innerHTML =
        '<span>' + '★'.repeat(fullStars) + '</span>' +
        '<span class="empty">' + '☆'.repeat(5 - fullStars) + '</span>';

    countEl.textContent = `${count} ${declOfNum(count, ['отзыв', 'отзыва', 'отзывов'])}`;
}

function declOfNum(n, forms) {
    const n10 = n % 10;
    const n100 = n % 100;

    if (n10 === 1 && n100 !== 11) return forms[0];
    if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return forms[1];
    return forms[2];
}

reviewForm.addEventListener('submit', async (e) => {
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

    try {
        const { db, ref, push } = await waitForFirebase();
        const reviewsRef = ref(db, 'reviews');

        await push(reviewsRef, {
            name,
            text,
            rating: selectedRating,
            date: new Date().toLocaleString('ru-RU', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            })
        });

        reviewForm.reset();
        selectedRating = 0;
        updateStars(0);
    } catch (err) {
        console.error('Ошибка отправки отзыва:', err);
        alert('Не удалось отправить отзыв. Проверьте интернет и правила Firebase.');
    }
});

waitForFirebase().then(({ db, ref, onValue }) => {
    const reviewsRef = ref(db, 'reviews');

    onValue(reviewsRef, (snapshot) => {
        const data = snapshot.val();

        if (!data) {
            renderReviews([]);
            return;
        }

        const reviews = Object.values(data);

        reviews.sort((a, b) => {
            const dateA = new Date(a.date).getTime() || 0;
            const dateB = new Date(b.date).getTime() || 0;
            return dateB - dateA;
        });

        renderReviews(reviews);
    });
});
