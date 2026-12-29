const STEP_ORDER = ["consent", "screen", "practice", "pairs", "questions", "finish"];

const consentForm = document.querySelector(".consent-form");
const screenNextButton = document.querySelector(".screen-next");
const practicePair = document.querySelector(".practice-pair");
const practiceFeedback = document.querySelector(".practice-feedback");
const startButton = document.querySelector(".start-button");
const startStatus = document.querySelector(".start-status");
const originalImage = document.querySelector(".original-image");
const leftImage = document.querySelector(".pair-left");
const rightImage = document.querySelector(".pair-right");
const pairBar = document.querySelector(".pair-bar");
const pairQuestion = document.querySelector(".pair-prompt");
const pairProgress = document.querySelector(".pair-progress");
const pairButtons = document.querySelectorAll(".pair-bar .answer-button");
const questionsForm = document.querySelector(".questions-form");
const finishTitle = document.querySelector(".finish-title");
const finishText = document.querySelector(".finish-text");
const retryButton = document.querySelector(".retry-button");
const downloadButton = document.querySelector(".download-button");
const debrief = document.querySelector(".debrief");

const ORDER_ATTEMPTS = 20000;

const sessionId = "s" + Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => byte.toString(16).padStart(2, "0")).join("");
const loadedImages = {};
const answers = [];

let currentStep = "consent";
let trials = [];
let pairShownAt = 0;
let originalMs = 0;
let originalViews = 0;
let viewInterrupted = false;
let acceptingAnswer = false;
let answersSaved = false;
let waitingToStart = false;
let preparing = null;

function updateStepper(stepName) {
    const currentIndex = STEP_ORDER.indexOf(stepName);
    document.querySelectorAll("[data-indicator]").forEach((indicator) => {
        const indicatorIndex = STEP_ORDER.indexOf(indicator.dataset.indicator);
        indicator.classList.toggle("is-active", indicator.dataset.indicator === stepName);
        indicator.classList.toggle("is-done", indicatorIndex < currentIndex);
    });
}

function showStep(stepName) {
    currentStep = stepName;
    document.querySelectorAll(".step").forEach((step) => {
        step.hidden = step.dataset.step !== stepName;
    });
    document.body.classList.toggle("is-testing", isRunning());
    updateStepper(stepName);
}

function goToStep(stepName) {
    showStep(stepName);
    // The page never scrolls; just reset each panel and move focus.
    document.querySelectorAll(".reading").forEach((panel) => {
        panel.scrollTop = 0;
    });
    const heading = document.querySelector('[data-step="' + stepName + '"] .step-title');
    if (heading) heading.focus({ preventScroll: true });
}

function shuffle(items) {
    for (let index = items.length - 1; index > 0; index--) {
        const swapIndex = Math.floor(Math.random() * (index + 1));
        [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
    }
    return items;
}

function countUses(uses, image) {
    return Object.keys(CORNERS[image]).reduce((total, location) => total + (uses[image + "_" + location] || 0), 0);
}

function drawTrials(kind, uses) {
    const images = shuffle([...GROUPS[kind]]);
    if (PER_PERSON[kind] > images.length) throw new Error("PER_PERSON asks for too many images of kind " + kind);
    const locations = shuffle(Object.keys(CORNERS[images[0]]));
    const locationUses = (location) => images.reduce((total, image) => total + (uses[image + "_" + location] || 0), 0);
    locations.sort((first, second) => locationUses(first) - locationUses(second));
    const drawn = [];
    for (let index = 0; index < PER_PERSON[kind]; index++) {
        const location = locations[index % locations.length];
        const useCount = (image) => uses[image + "_" + location] || 0;
        const unused = images.filter((image) => !drawn.some((trial) => trial.image === image));
        unused.sort((first, second) => useCount(first) - useCount(second) || countUses(uses, first) - countUses(uses, second));
        const image = unused[0];
        const [blockX, blockY] = CORNERS[image][location][BLOCK_SIZE];
        drawn.push({ image, kind, location, blockX, blockY });
    }
    return drawn;
}

function assignSides(allTrials) {
    const sides = shuffle(["left", "right"]);
    const conditions = new Set(allTrials.map((trial) => trial.kind + trial.location));
    let sideIndex = 0;
    for (const condition of conditions) {
        const matching = shuffle(allTrials.filter((trial) => trial.kind + trial.location === condition));
        for (const trial of matching) {
            trial.side = sides[sideIndex % 2];
            sideIndex++;
        }
    }
}

function longestRun(values) {
    let longest = 0;
    let current = 0;
    values.forEach((value, index) => {
        current = value === values[index - 1] ? current + 1 : 1;
        longest = Math.max(longest, current);
    });
    return longest;
}

function isMixed(order) {
    const places = order.filter((trial) => trial.kind !== "plain").map((trial) => trial.location);
    return longestRun(order.map((trial) => trial.kind === "plain")) <= MAX_SAME_KIND
        && longestRun(places) <= MAX_SAME_PLACE
        && longestRun(order.map((trial) => trial.side)) <= MAX_SAME_SIDE;
}

function makeTrials(uses) {
    const allTrials = Object.keys(PER_PERSON).flatMap((kind) => drawTrials(kind, uses));
    assignSides(allTrials);
    for (let attempt = 0; attempt < ORDER_ATTEMPTS; attempt++) {
        if (isMixed(shuffle(allTrials))) return allTrials;
    }
    throw new Error("No order fits the MAX_SAME limits in config.js");
}

async function fetchUses() {
    if (!SUBMIT_URL) return {};
    try {
        const reply = await fetch(SUBMIT_URL, { signal: AbortSignal.timeout(10000) });
        if (!reply.ok) throw new Error("Image count request failed with status " + reply.status);
        return (await reply.json()).uses || {};
    } catch (error) {
        console.warn("Could not check the image counts, so images are picked at random.", error);
        return {};
    }
}

function originalFile(trial) {
    return "pairs/" + trial.image + "_original.png";
}

function editedFile(trial) {
    return "pairs/" + trial.image + "_" + trial.location + "_" + BLOCK_SIZE + ".png";
}

async function loadFile(path) {
    if (loadedImages[path]) return;
    const file = new Image();
    file.src = path;
    await file.decode();
    if (file.naturalWidth !== WIDTH || file.naturalHeight !== HEIGHT) {
        throw new Error(path + " is not " + WIDTH + "x" + HEIGHT);
    }
    loadedImages[path] = file;
    updateLoadingStatus();
}

function updateLoadingStatus() {
    if (!waitingToStart) return;
    const total = trials.length * 2;
    startButton.textContent = "Loading images, " + Object.keys(loadedImages).length + " of " + total;
}

async function prepareTest() {
    if (!trials.length) trials = makeTrials(await fetchUses());
    await Promise.all(trials.flatMap((trial) => [loadFile(originalFile(trial)), loadFile(editedFile(trial))]));
}

function placeImage(imageElement, left, top, ratio) {
    const snap = (value) => Number.isInteger(ratio) ? Math.floor(value / ratio) * ratio : value;
    imageElement.style.left = snap(left) / ratio + "px";
    imageElement.style.top = snap(top) / ratio + "px";
    imageElement.style.width = WIDTH / ratio + "px";
    imageElement.style.height = HEIGHT / ratio + "px";
}

function layoutPair() {
    if (!isRunning()) return;
    if (paused) {
        showStep("paused");
        return;
    }
    const screen = measureScreen();
    showStep(screen.fits ? "pairs" : "too-small");
    if (!screen.fits) {
        viewInterrupted = true;
        return;
    }
    const left = Math.floor((screen.width - screen.neededWidth) / 2);
    const top = Math.floor((screen.height - screen.neededHeight) / 2);
    placeImage(originalImage, Math.floor((screen.width - WIDTH) / 2), top, screen.ratio);
    placeImage(leftImage, left, top, screen.ratio);
    placeImage(rightImage, left + WIDTH + GAP, top, screen.ratio);
    pairBar.style.top = (top + HEIGHT) / screen.ratio + "px";
}

function setVisible(imageElement, visible) {
    imageElement.classList.toggle("is-blank", !visible);
}

function setPairVisible(visible) {
    setVisible(leftImage, visible);
    setVisible(rightImage, visible);
}

function setAnswerable(answerable) {
    pairButtons.forEach((button) => {
        button.disabled = !answerable;
    });
    pairQuestion.textContent = answerable ? "Which one was edited?" : "This is the original.";
    acceptingAnswer = answerable;
}

function waitForMs(duration) {
    return new Promise((resolve) => setTimeout(resolve, duration));
}

async function waitUntilViewable() {
    while (!canView()) await waitForMs(100);
}

async function showOriginal() {
    do {
        await waitForMs(BLANK_MS);
        await waitUntilViewable();
        viewInterrupted = false;
        originalViews++;
        setVisible(originalImage, true);
        const shownAt = performance.now();
        await waitForMs(ORIGINAL_MS);
        setVisible(originalImage, false);
        originalMs = Math.round(performance.now() - shownAt);
    } while (viewInterrupted);
}

async function hidePairAfterLimit(trialIndex) {
    await waitForMs(PAIR_MS);
    if (answers.length === trialIndex) setPairVisible(false);
}

async function showNextPair() {
    setPairVisible(false);
    setAnswerable(false);
    if (answers.length === trials.length) {
        goToStep("questions");
        if (document.fullscreenElement) document.exitFullscreen();
        return;
    }
    originalViews = 0;
    exits = 0;
    awayMs = 0;
    const trial = trials[answers.length];
    pairProgress.textContent = (answers.length + 1) + " of " + trials.length;
    originalImage.src = loadedImages[originalFile(trial)].src;
    leftImage.src = loadedImages[trial.side === "left" ? editedFile(trial) : originalFile(trial)].src;
    rightImage.src = loadedImages[trial.side === "right" ? editedFile(trial) : originalFile(trial)].src;
    await Promise.all([originalImage.decode(), leftImage.decode(), rightImage.decode()]);
    do {
        await showOriginal();
        await waitForMs(BLANK_MS);
    } while (viewInterrupted);
    setPairVisible(true);
    setAnswerable(true);
    pairShownAt = performance.now();
    if (PAIR_MS) hidePairAfterLimit(answers.length);
}

function answerPair(choice) {
    if (!acceptingAnswer || currentStep !== "pairs") return;
    const trial = trials[answers.length];
    answers.push({
        session: sessionId,
        trial: answers.length + 1,
        image: trial.image,
        kind: trial.kind,
        location: trial.location,
        block_size: BLOCK_SIZE,
        block_x: trial.blockX,
        block_y: trial.blockY,
        edited_side: trial.side,
        choice,
        correct: choice === trial.side ? 1 : 0,
        time_ms: Math.round(performance.now() - pairShownAt),
        original_ms: originalMs,
        original_views: originalViews,
        dpr: window.devicePixelRatio,
        pinch_zoom: window.visualViewport ? window.visualViewport.scale : "",
        window_w: window.innerWidth,
        window_h: window.innerHeight,
        outer_w: window.outerWidth,
        screen_w: window.screen.width,
        screen_h: window.screen.height,
        device: "",
        zoomed: "",
        exits,
        away_ms: Math.round(awayMs),
    });
    showNextPair();
}

function answerPractice(choice) {
    const correctSide = practicePair.dataset.dotSide;
    const isCorrect = choice === correctSide;
    practiceFeedback.textContent = isCorrect
        ? "That's right. You're ready to start."
        : "Not quite. The dot is on the " + correctSide + ". Try again.";
    practiceFeedback.classList.toggle("is-ok", isCorrect);
    if (isCorrect) startButton.disabled = false;
}

function answer(choice) {
    if (currentStep === "practice") answerPractice(choice);
    if (currentStep === "pairs") answerPair(choice);
}

function startPreparing() {
    preparing = prepareTest();
    preparing.catch(() => {
        preparing = null;
    });
    return preparing;
}

async function startTest() {
    startStatus.textContent = "";
    if (!await enterFullscreen()) {
        startStatus.textContent = "This browser didn't open full screen, and the test needs it. Try again, or use a laptop or desktop.";
        return;
    }
    startButton.disabled = true;
    waitingToStart = true;
    updateLoadingStatus();
    try {
        await (preparing || startPreparing());
    } catch (error) {
        console.error(error);
        startStatus.textContent = trials.length
            ? "The images didn't load. Check your connection, then press Start the test again."
            : "The test isn't set up correctly. Please email " + CONTACT + ".";
        startButton.disabled = false;
        return;
    } finally {
        waitingToStart = false;
        startButton.textContent = "Start the test";
    }
    showStep("pairs");
    layoutPair();
    showNextPair();
    if (!document.fullscreenElement || !document.hasFocus()) pauseTest();
}

function showFinish(title, text, options) {
    const failed = options && options.failed;
    const sending = options && options.sending;
    finishTitle.textContent = title;
    finishText.textContent = text;
    retryButton.hidden = !failed;
    downloadButton.hidden = sending || (Boolean(SUBMIT_URL) && !failed);
    debrief.hidden = failed || sending;
    goToStep("finish");
}

async function sendAnswers() {
    if (!SUBMIT_URL) {
        showFinish("Download your answers", "Download the file and give it to the person running the test. Your answers are only on this device until you do.");
        return;
    }
    showFinish("Sending your answers", "Keep this page open.", { sending: true });
    try {
        const reply = await fetch(SUBMIT_URL, {
            method: "POST",
            body: JSON.stringify(answers),
            signal: AbortSignal.timeout(30000),
        });
        if (!reply.ok) throw new Error("Save request failed with status " + reply.status);
        if (await reply.text() !== "ok") throw new Error("The answers were not saved");
        answersSaved = true;
        showFinish("Your answers were sent", "Thank you for taking part. You can close this page.");
    } catch (error) {
        showFinish("Your answers weren't sent", "Check your connection and try again. If it still fails, download your answers and give the file to the person running the test.", { failed: true });
    }
}

function downloadAnswers() {
    const columns = Object.keys(answers[0]);
    const rows = answers.map((answerRow) => columns.map((column) => answerRow[column]));
    const csvLines = [columns, ...rows].map((line) => line.join(","));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csvLines.join("\n") + "\n"], { type: "text/csv" }));
    link.download = "answers_" + sessionId + ".csv";
    link.click();
    answersSaved = true;
}

consentForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!preparing) startPreparing();
    goToStep("screen");
});

screenNextButton.addEventListener("click", () => goToStep("practice"));
startButton.addEventListener("click", startTest);
retryButton.addEventListener("click", sendAnswers);
downloadButton.addEventListener("click", downloadAnswers);

questionsForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formAnswers = Object.fromEntries(new FormData(questionsForm));
    answers.forEach((answerRow) => Object.assign(answerRow, formAnswers));
    sendAnswers();
});

document.querySelectorAll(".answer-button").forEach((button) => {
    button.addEventListener("click", () => answer(button.dataset.choice));
});

window.addEventListener("resize", layoutPair);

window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    if (event.key === "ArrowLeft") answer("left");
    if (event.key === "ArrowRight") answer("right");
});

window.addEventListener("beforeunload", (event) => {
    if (answers.length && !answersSaved) event.preventDefault();
});
