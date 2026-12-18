const DECK_SIZE = 10;

function buildDecks(questions, size = DECK_SIZE) {
    const decks = [];
    for (let i = 0; i < questions.length; i += size) {
        decks.push(questions.slice(i, i + size));
    }
    return decks;
}

async function copyText(text, button) {
    try {
        await navigator.clipboard.writeText(text);
        button.classList.add('copied');
        button.setAttribute('aria-label', 'Copied');
        button.setAttribute('title', 'Copied');
        setTimeout(() => resetCopyButton(button), 1600);
    } catch (err) {
        console.error('Copy failed:', err);
    }
}

function resetCopyButton(button) {
    if (!button) return;
    button.classList.remove('copied');
    button.setAttribute('aria-label', 'Copy question');
    button.setAttribute('title', 'Copy question');
}

async function init() {
    const page = document.body.dataset.page;

    try {
        const response = await fetch('data/questions.json');
        const data = await response.json();
        const topics = data.topics || [];

        if (page === 'home') initHome(data, topics);
        if (page === 'topic') initTopic(topics);
        if (page === 'deck') initDeck(topics);
    } catch (error) {
        console.error('Error loading questions.json:', error);
        const fallbackEl =
            document.getElementById('todayQuestionText') ||
            document.getElementById('deckTopicTitle') ||
            document.getElementById('activeDeckTitle');
        if (fallbackEl) {
            fallbackEl.textContent =
                'Could not load questions.json. Run a local server (python3 -m http.server 8000).';
        }
    }
}

function initHome(data, topics) {
    const todayQuestionText = document.getElementById('todayQuestionText');
    const copyTodayBtn = document.getElementById('copyTodayBtn');
    const topicsList = document.getElementById('topicsList');

    todayQuestionText.textContent = data.todayQuestion || 'No question set for today.';
    copyTodayBtn.addEventListener('click', () => {
        copyText(todayQuestionText.textContent, copyTodayBtn);
    });

    topicsList.innerHTML = '';
    topics.forEach((topic) => {
        const link = document.createElement('a');
        link.className = 'topic-card';
        link.href = `topic.html?id=${encodeURIComponent(topic.id)}`;

        const title = document.createElement('h3');
        title.textContent = topic.title;

        const desc = document.createElement('p');
        desc.textContent = topic.description;

        link.append(title, desc);
        topicsList.appendChild(link);
    });
}

function initTopic(topics) {
    const params = new URLSearchParams(window.location.search);
    const topicId = params.get('id');
    const topic = topics.find((t) => t.id === topicId);

    const deckTopicTitle = document.getElementById('deckTopicTitle');
    const deckTopicDesc = document.getElementById('deckTopicDesc');
    const decksGrid = document.getElementById('decksGrid');

    if (!topic) {
        deckTopicTitle.textContent = 'Topic not found';
        deckTopicDesc.textContent = 'Go back to the main page to pick a topic.';
        return;
    }

    document.title = `${topic.title} - Between Us`;
    deckTopicTitle.textContent = topic.title;
    deckTopicDesc.textContent = topic.description;

    const decks = buildDecks(topic.questions, DECK_SIZE);
    decksGrid.innerHTML = '';

    decks.forEach((_, idx) => {
        const link = document.createElement('a');
        link.className = 'deck-card';
        link.href = `deck.html?id=${encodeURIComponent(topic.id)}&deck=${idx + 1}`;

        const title = document.createElement('h3');
        title.textContent = `Deck ${idx + 1}`;

        link.appendChild(title);
        decksGrid.appendChild(link);
    });
}

function initDeck(topics) {
    const params = new URLSearchParams(window.location.search);
    const topicId = params.get('id');
    const deckNumber = Math.max(1, parseInt(params.get('deck'), 10) || 1);
    const topic = topics.find((t) => t.id === topicId);

    const backToDecksLink = document.getElementById('backToDecksLink');
    const activeDeckTitle = document.getElementById('activeDeckTitle');
    const activeDeckSubtitle = document.getElementById('activeDeckSubtitle');
    const activeQuestionText = document.getElementById('activeQuestionText');
    const copyQuestionBtn = document.getElementById('copyQuestionBtn');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const progressCounter = document.getElementById('progressCounter');

    if (!topic) {
        activeDeckTitle.textContent = 'Deck not found';
        return;
    }

    const decks = buildDecks(topic.questions, DECK_SIZE);
    const deck = decks[deckNumber - 1] || decks[0] || [];
    const validDeckNumber = decks[deckNumber - 1] ? deckNumber : 1;

    document.title = `${topic.title} · Deck ${validDeckNumber} - Between Us`;
    backToDecksLink.href = `topic.html?id=${encodeURIComponent(topic.id)}`;
    activeDeckTitle.textContent = `${topic.title} - Deck ${validDeckNumber}`;
    activeDeckSubtitle.textContent = topic.description;

    let currentIndex = 0;

    function renderQuestion() {
        if (!deck.length) return;
        activeQuestionText.textContent = deck[currentIndex];
        progressCounter.textContent = `${currentIndex + 1} / ${deck.length}`;
        resetCopyButton(copyQuestionBtn);
    }

    function showPrev() {
        if (!deck.length) return;
        currentIndex = (currentIndex - 1 + deck.length) % deck.length;
        renderQuestion();
    }

    function showNext() {
        if (!deck.length) return;
        currentIndex = (currentIndex + 1) % deck.length;
        renderQuestion();
    }

    prevBtn.addEventListener('click', showPrev);
    nextBtn.addEventListener('click', showNext);
    copyQuestionBtn.addEventListener('click', () => {
        copyText(activeQuestionText.textContent, copyQuestionBtn);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') showPrev();
        if (e.key === 'ArrowRight') showNext();
    });

    renderQuestion();
}

init();
