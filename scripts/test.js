const BLANK_MS = 500;

const consentForm = document.querySelector(".consent-form");
const screenNext = document.querySelector(".screen-next");
const practicePair = document.querySelector(".practice-pair");
const practiceFeedback = document.querySelector(".practice-feedback");
const startButton = document.querySelector(".start-button");
const startStatus = document.querySelector(".start-status");
const leftImage = document.querySelector(".pair-left");
const rightImage = document.querySelector(".pair-right");
const pairBar = document.querySelector(".pair-bar");
const pairProgress = document.querySelector(".pair-progress");
const pairButtons = document.querySelectorAll(".pair-bar .answer-button");
const questionsForm = document.querySelector(".questions-form");
const finishTitle = document.querySelector(".finish-title");
const finishText = document.querySelector(".finish-text");
const retryButton = document.querySelector(".retry-button");
const downloadButton = document.querySelector(".download-button");
const debrief = document.querySelector(".debrief");

const STEP_ORDER = ["consent", "screen", "practice", "pairs", "questions", "finish"];

function updateStepper(name) {
    const current = STEP_ORDER.indexOf(name);
    document.querySelectorAll("[data-indicator]").forEach(item => {
        const index = STEP_ORDER.indexOf(item.dataset.indicator);
        item.classList.toggle("is-active", item.dataset.indicator === name);
        item.classList.toggle("is-done", index > -1 && index < current);
    });
}

const session = "s" + Array.from(crypto.getRandomValues(new Uint8Array(8)), byte => byte.toString(16).padStart(2, "0")).join("");
const loadedImages = {};
const rows = [];
let currentStep = "consent";
let image = null;
let trials = [];
let shownAt = 0;
let accepting = false;
let saved = false;

function showStep(name) {
    currentStep = name;
    for (const step of document.querySelectorAll(".step")) step.hidden = step.dataset.step !== name;
    document.body.classList.toggle("is-testing", name === "pairs" || name === "too-small");
    updateStepper(name);
}

function goToStep(name) {
    showStep(name);
    const testSection = document.getElementById("test");
    if (testSection && name !== "pairs" && name !== "too-small") {
        testSection.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
        window.scrollTo(0, 0);
    }
    const heading = document.querySelector(`[data-step="${name}"] .step-title, [data-step="${name}"] h1, [data-step="${name}"] h2`);
    if (heading) heading.focus();
}

function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
}

function makeTrials() {
    const list = [];
    for (const payload of PAYLOADS) {
        for (let i = 0; i < TRIALS; i++) list.push({ payload, side: i < TRIALS / 2 ? "left" : "right" });
    }
    return shuffle(list);
}

async function fetchCounts() {
    if (!SUBMIT_URL) return {};
    try {
        const reply = await fetch(SUBMIT_URL, { signal: AbortSignal.timeout(10000) });
        return await reply.json();
    } catch (error) {
        console.warn("Couldn't get the image counts, so the image is picked at random.", error);
        return {};
    }
}

async function pickImage() {
    const requested = new URLSearchParams(window.location.search).get("image");
    if (IMAGES.includes(requested)) return requested;

    const counts = await fetchCounts();
    const fewest = Math.min(...IMAGES.map(name => counts[name] || 0));
    return shuffle(IMAGES.filter(name => (counts[name] || 0) === fewest))[0];
}

async function loadImage(payload) {
    const file = new Image();
    file.src = `edited/${image}_${String(payload).padStart(3, "0")}_edited.png`;
    await file.decode();
    if (file.naturalWidth !== WIDTH || file.naturalHeight !== HEIGHT) throw new Error(`${file.src} is not ${WIDTH}x${HEIGHT}`);
    loadedImages[payload] = file;
}

function placeElement(element, left, top, ratio) {
    const snap = value => Number.isInteger(ratio) ? Math.floor(value / ratio) * ratio : value;
    element.style.left = `${snap(left) / ratio}px`;
    element.style.top = `${snap(top) / ratio}px`;
    element.style.width = `${WIDTH / ratio}px`;
    element.style.height = `${HEIGHT / ratio}px`;
}

function layoutPair() {
    if (currentStep !== "pairs" && currentStep !== "too-small") return;

    const screen = measureScreen();
    showStep(screen.fits ? "pairs" : "too-small");
    if (!screen.fits) return;

    const left = Math.floor((screen.width - screen.neededWidth) / 2);
    const top = Math.floor((screen.height - screen.neededHeight) / 2);
    placeElement(leftImage, left, top, screen.ratio);
    placeElement(rightImage, left + WIDTH + GAP, top, screen.ratio);
    pairBar.style.top = `${(top + HEIGHT) / screen.ratio}px`;
}

function setPairVisible(visible) {
    leftImage.classList.toggle("is-blank", !visible);
    rightImage.classList.toggle("is-blank", !visible);
    for (const button of pairButtons) button.disabled = !visible;
    accepting = visible;
}

async function showNextPair() {
    setPairVisible(false);
    if (rows.length === trials.length) return goToStep("questions");

    const { payload, side } = trials[rows.length];
    pairProgress.textContent = `${rows.length + 1} of ${trials.length}`;
    leftImage.src = loadedImages[side === "left" ? payload : 0].src;
    rightImage.src = loadedImages[side === "right" ? payload : 0].src;
    await Promise.all([leftImage.decode(), rightImage.decode(), new Promise(resolve => setTimeout(resolve, BLANK_MS))]);

    setPairVisible(true);
    shownAt = performance.now();
}

function answerPair(choice) {
    if (!accepting || currentStep !== "pairs") return;

    const { payload, side } = trials[rows.length];
    rows.push({
        session,
        image,
        trial: rows.length + 1,
        payload,
        edited_side: side,
        choice,
        correct: choice === side ? 1 : 0,
        time_ms: Math.round(performance.now() - shownAt),
        dpr: window.devicePixelRatio,
        pinch_zoom: window.visualViewport ? window.visualViewport.scale : "",
        window_w: window.innerWidth,
        window_h: window.innerHeight,
        outer_w: window.outerWidth,
        screen_w: window.screen.width,
        screen_h: window.screen.height,
    });
    showNextPair();
}

function answerPractice(choice) {
    const correct = choice === practicePair.dataset.dotSide;
    practiceFeedback.textContent = correct ? "That's right. You're ready to start." : `Not quite. The dot is on the ${practicePair.dataset.dotSide}. Try again.`;
    practiceFeedback.classList.toggle("is-ok", correct);
    if (correct) startButton.disabled = false;
}

function answer(choice) {
    if (currentStep === "practice") answerPractice(choice);
    if (currentStep === "pairs") answerPair(choice);
}

async function startTest() {
    startButton.disabled = true;
    startStatus.textContent = "Loading the images...";
    try {
        image = image || await pickImage();
        await Promise.all(PAYLOADS.map(loadImage));
    } catch (error) {
        console.error(error);
        startStatus.textContent = "The images didn't load. Check your connection, then press Start the test again.";
        startButton.disabled = false;
        return;
    }

    startStatus.textContent = "";
    trials = makeTrials();
    showStep("pairs");
    layoutPair();
    showNextPair();
}

function showFinish(title, text, { failed = false, sending = false } = {}) {
    finishTitle.textContent = title;
    finishText.textContent = text;
    retryButton.hidden = !failed;
    downloadButton.hidden = sending || (Boolean(SUBMIT_URL) && !failed);
    debrief.hidden = failed || sending;
    goToStep("finish");
}

async function sendAnswers() {
    if (!SUBMIT_URL) return showFinish("Download your answers", "Download the file and give it to the person running the test. Your answers are only on this device until you do.");

    showFinish("Sending your answers", "Keep this page open.", { sending: true });
    try {
        const reply = await fetch(SUBMIT_URL, { method: "POST", body: JSON.stringify(rows), signal: AbortSignal.timeout(30000) });
        if (await reply.text() !== "ok") throw new Error("The answers were not saved");
        saved = true;
        showFinish("Your answers were sent", "Thank you for taking part. You can close this page.");
    } catch (error) {
        console.error(error);
        showFinish("Your answers weren't sent", "Check your connection and try again. If it still fails, download your answers and give the file to the person running the test.", { failed: true });
    }
}

function downloadAnswers() {
    const columns = Object.keys(rows[0]);
    const lines = [columns, ...rows.map(row => columns.map(column => row[column]))].map(line => line.join(","));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([lines.join("\n") + "\n"], { type: "text/csv" }));
    link.download = `${image}_${session}.csv`;
    link.click();
    saved = true;
}

consentForm.addEventListener("submit", event => {
    event.preventDefault();
    goToStep("screen");
});

screenNext.addEventListener("click", () => goToStep("practice"));
startButton.addEventListener("click", startTest);
retryButton.addEventListener("click", sendAnswers);
downloadButton.addEventListener("click", downloadAnswers);

questionsForm.addEventListener("submit", event => {
    event.preventDefault();
    const { device, zoomed } = Object.fromEntries(new FormData(questionsForm));
    for (const row of rows) Object.assign(row, { device, zoomed });
    sendAnswers();
});

for (const button of document.querySelectorAll(".answer-button")) button.addEventListener("click", () => answer(button.dataset.choice));

window.addEventListener("resize", layoutPair);

window.addEventListener("keydown", event => {
    if (event.repeat) return;
    if (event.key === "ArrowLeft") answer("left");
    if (event.key === "ArrowRight") answer("right");
});

window.addEventListener("beforeunload", event => {
    if (rows.length && !saved) event.preventDefault();
});
