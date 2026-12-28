const ORIGINAL_MS = 1000;
const BLANK_MS = 500;
const STEP_ORDER = ["consent", "screen", "practice", "pairs", "questions", "finish"];

const consentForm = document.querySelector(".consent-form");
const screenNextButton = document.querySelector(".screen-next");
const practicePair = document.querySelector(".practice-pair");
const practiceFeedback = document.querySelector(".practice-feedback");
const startButton = document.querySelector(".start-button");
const startStatus = document.querySelector(".start-status");
const originalImage = document.querySelector(".original-image");
const originalCaption = document.querySelector(".original-caption");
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

const sessionId = "s" + Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => byte.toString(16).padStart(2, "0")).join("");
const loadedImages = {};
const answers = [];

let currentStep = "consent";
let chosenImage = null;
let trials = [];
let shownAt = 0;
let acceptingAnswer = false;
let answersSaved = false;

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
    document.body.classList.toggle("is-testing", stepName === "pairs" || stepName === "too-small");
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

function makeTrials() {
    const trialList = [];
    for (const payload of PAYLOADS) {
        for (let trialNumber = 0; trialNumber < TRIALS; trialNumber++) {
            const editedSide = trialNumber < TRIALS / 2 ? "left" : "right";
            trialList.push({ payload, side: editedSide });
        }
    }
    return shuffle(trialList);
}

async function fetchImageCounts() {
    if (!SUBMIT_URL) return {};
    try {
        const reply = await fetch(SUBMIT_URL, { signal: AbortSignal.timeout(10000) });
        if (!reply.ok) throw new Error("Image count request failed with status " + reply.status);
        return await reply.json();
    } catch (error) {
        startStatus.textContent = "Could not check image counts, so the image will be picked at random.";
        return {};
    }
}

async function pickImage() {
    const requestedImage = new URLSearchParams(window.location.search).get("image");
    if (IMAGES.includes(requestedImage)) return requestedImage;
    const counts = await fetchImageCounts();
    const fewest = Math.min(...IMAGES.map((name) => counts[name] || 0));
    const leastUsed = IMAGES.filter((name) => (counts[name] || 0) === fewest);
    return shuffle(leastUsed)[0];
}

async function loadEditedImage(payload) {
    const file = new Image();
    file.src = "edited/" + chosenImage + "_" + String(payload).padStart(3, "0") + "_edited.png";
    await file.decode();
    if (file.naturalWidth !== WIDTH || file.naturalHeight !== HEIGHT) {
        throw new Error(file.src + " is not " + WIDTH + "x" + HEIGHT);
    }
    loadedImages[payload] = file;
}

function placeImage(imageElement, left, top, ratio) {
    const snap = (value) => Number.isInteger(ratio) ? Math.floor(value / ratio) * ratio : value;
    imageElement.style.left = snap(left) / ratio + "px";
    imageElement.style.top = snap(top) / ratio + "px";
    imageElement.style.width = WIDTH / ratio + "px";
    imageElement.style.height = HEIGHT / ratio + "px";
}

function layoutPair() {
    if (currentStep !== "pairs" && currentStep !== "too-small") return;
    const screen = measureScreen();
    showStep(screen.fits ? "pairs" : "too-small");
    if (!screen.fits) return;
    const left = Math.floor((screen.width - screen.neededWidth) / 2);
    const top = Math.floor((screen.height - screen.neededHeight) / 2);
    placeImage(originalImage, Math.floor((screen.width - WIDTH) / 2), top, screen.ratio);
    placeImage(leftImage, left, top, screen.ratio);
    placeImage(rightImage, left + WIDTH + GAP, top, screen.ratio);
    pairBar.style.top = (top + HEIGHT) / screen.ratio + "px";
    originalCaption.style.top = pairBar.style.top;
}

function setPairVisible(visible) {
    leftImage.classList.toggle("is-blank", !visible);
    rightImage.classList.toggle("is-blank", !visible);
    pairButtons.forEach((button) => {
        button.disabled = !visible;
    });
    acceptingAnswer = visible;
}

function waitForMs(duration) {
    return new Promise((resolve) => setTimeout(resolve, duration));
}

async function waitUntilPhotosFit() {
    while (!measureScreen().fits) {
        await new Promise((resolve) => window.addEventListener("resize", resolve, { once: true }));
    }
}

function setOriginalVisible(visible) {
    originalImage.hidden = !visible;
    originalCaption.hidden = !visible;
    pairBar.hidden = visible;
}

async function showOriginal() {
    setPairVisible(false);
    originalImage.src = loadedImages[0].src;
    await originalImage.decode();
    await waitUntilPhotosFit();
    setOriginalVisible(true);
    await waitForMs(ORIGINAL_MS);
    setOriginalVisible(false);
}

async function showNextPair() {
    setPairVisible(false);
    if (answers.length === trials.length) {
        goToStep("questions");
        return;
    }
    const trial = trials[answers.length];
    pairProgress.textContent = (answers.length + 1) + " of " + trials.length;
    leftImage.src = loadedImages[trial.side === "left" ? trial.payload : 0].src;
    rightImage.src = loadedImages[trial.side === "right" ? trial.payload : 0].src;
    await Promise.all([
        leftImage.decode(),
        rightImage.decode(),
        waitForMs(BLANK_MS),
    ]);
    setPairVisible(true);
    shownAt = performance.now();
}

function answerPair(choice) {
    if (!acceptingAnswer || currentStep !== "pairs") return;
    const trial = trials[answers.length];
    answers.push({
        session: sessionId,
        image: chosenImage,
        trial: answers.length + 1,
        payload: trial.payload,
        edited_side: trial.side,
        choice,
        correct: choice === trial.side ? 1 : 0,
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

async function startTest() {
    startButton.disabled = true;
    startButton.textContent = "Loading the images...";
    startStatus.textContent = "";
    try {
        chosenImage = chosenImage || await pickImage();
        await Promise.all(PAYLOADS.map(loadEditedImage));
    } catch (error) {
        startStatus.textContent = "The images didn't load. Check your connection, then press Start the test again.";
        startButton.textContent = "Start the test";
        startButton.disabled = false;
        return;
    }
    startButton.textContent = "Start the test";
    trials = makeTrials();
    showStep("pairs");
    layoutPair();
    await showOriginal();
    showNextPair();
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
    link.download = chosenImage + "_" + sessionId + ".csv";
    link.click();
    answersSaved = true;
}

consentForm.addEventListener("submit", (event) => {
    event.preventDefault();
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
