const resumeButton = document.querySelector(".resume-button");
const resumeStatus = document.querySelector(".resume-status");

let paused = false;
let pausedAt = 0;
let exits = 0;
let awayMs = 0;

function isRunning() {
    return ["pairs", "too-small", "paused"].includes(currentStep);
}

function canView() {
    return !paused && !document.hidden && Boolean(document.fullscreenElement) && measureScreen().fits;
}

async function enterFullscreen() {
    if (document.fullscreenElement) return true;
    try {
        await document.documentElement.requestFullscreen({ navigationUI: "hide" });
        return true;
    } catch (error) {
        console.warn("Could not open full screen.", error);
        return false;
    }
}

function pauseTest() {
    if (paused || !isRunning()) return;
    paused = true;
    viewInterrupted = true;
    pausedAt = performance.now();
    exits++;
    layoutPair();
}

async function resumeTest() {
    resumeStatus.textContent = "";
    if (!await enterFullscreen()) {
        resumeStatus.textContent = "Full screen didn't open. Try the button again.";
        return;
    }
    if (!paused) return;
    const away = performance.now() - pausedAt;
    awayMs += away;
    pairShownAt += away;
    paused = false;
    layoutPair();
}

function blockWhileRunning(event) {
    if (isRunning()) event.preventDefault();
}

resumeButton.addEventListener("click", resumeTest);

document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) pauseTest();
});

document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseTest();
});

window.addEventListener("blur", () => {
    // Opening full screen can take the focus away for a moment.
    setTimeout(() => {
        if (!document.hasFocus()) pauseTest();
    }, 100);
});

window.addEventListener("beforeprint", pauseTest);

window.addEventListener("keydown", (event) => {
    // Mac and Windows screenshot shortcuts both start with these two keys, so the images go before the shot.
    if (event.metaKey && event.shiftKey) pauseTest();
    const isCopyShortcut = (event.metaKey || event.ctrlKey) && ["c", "p", "s"].includes(event.key.toLowerCase());
    if (isCopyShortcut) blockWhileRunning(event);
});

window.addEventListener("keyup", (event) => {
    if (event.key === "PrintScreen") pauseTest();
});

["contextmenu", "copy", "dragstart"].forEach((eventName) => {
    document.addEventListener(eventName, blockWhileRunning);
});
