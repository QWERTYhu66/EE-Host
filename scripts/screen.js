const WIDTH = 768;
const HEIGHT = 512;
const GAP = 32;
const BAR_HEIGHT = 90;

function measureScreen() {
    const ratio = window.devicePixelRatio;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    const barHeight = Math.round(BAR_HEIGHT * ratio);
    const neededWidth = 2 * WIDTH + GAP;
    const neededHeight = HEIGHT + barHeight;
    const fits = width >= neededWidth && height >= neededHeight;
    return { ratio, width, height, barHeight, neededWidth, neededHeight, fits };
}

function setBox(element, x, y, width, height) {
    element.setAttribute("x", x);
    element.setAttribute("y", y);
    element.setAttribute("width", width);
    element.setAttribute("height", height);
}

function describeFit(screen) {
    if (screen.fits) return "Both photos fit in this window.";
    if (window.matchMedia("(pointer: coarse)").matches) {
        return "The photos don't fit side by side. Turn your device sideways, or use a laptop or desktop.";
    }
    return "The photos don't fit side by side. Make this window bigger or full screen, or use a larger screen.";
}

function drawScreenMap(map) {
    const screen = measureScreen();
    const drawing = map.querySelector(".screen-map-drawing");
    const status = map.querySelector(".screen-map-status");
    const totalWidth = Math.max(screen.width, screen.neededWidth);
    const totalHeight = Math.max(screen.height, screen.neededHeight);
    const line = totalWidth / 200;
    const left = (totalWidth - screen.neededWidth) / 2;
    const top = (totalHeight - screen.neededHeight) / 2;
    const windowLeft = (totalWidth - screen.width) / 2;
    const windowTop = (totalHeight - screen.height) / 2;

    drawing.setAttribute("viewBox", -line + " " + -line + " " + (totalWidth + 2 * line) + " " + (totalHeight + 2 * line));
    drawing.style.strokeWidth = line;
    setBox(map.querySelector(".screen-map-window"), windowLeft, windowTop, screen.width, screen.height);
    setBox(map.querySelector(".screen-map-left"), left, top, WIDTH, HEIGHT);
    setBox(map.querySelector(".screen-map-right"), left + WIDTH + GAP, top, WIDTH, HEIGHT);

    const message = describeFit(screen);
    if (status.textContent !== message) status.textContent = message;
    map.classList.toggle("is-too-small", !screen.fits);
}

function drawScreenMaps() {
    document.querySelectorAll(".screen-map").forEach(drawScreenMap);
}

window.addEventListener("resize", drawScreenMaps);
drawScreenMaps();
