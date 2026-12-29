const infoDialog = document.getElementById("infoDialog");
const homeView = document.querySelector('[data-view="home"]');
const testView = document.querySelector('[data-view="test"]');
const homeNavButton = document.querySelector('[data-nav="home"]');

let infoOpener = null;

function showView(viewToShow) {
    homeView.hidden = viewToShow !== homeView;
    testView.hidden = viewToShow !== testView;
    homeNavButton.classList.toggle("is-active", viewToShow === homeView);
    // The fit diagram is drawn to scale, so redraw it after the swap.
    requestAnimationFrame(() => {
        drawScreenMaps();
        layoutPair();
    });
}

function showHome() {
    showView(homeView);
    history.replaceState(null, "", "#top");
}

function showTest() {
    showView(testView);
    history.replaceState(null, "", "#test");
    const heading = document.querySelector('[data-step="consent"] .step-title');
    if (heading) heading.focus({ preventScroll: true });
}

function openStudyInfo(opener) {
    infoOpener = opener || document.activeElement;
    if (typeof infoDialog.showModal !== "function") {
        infoDialog.setAttribute("open", "");
    } else if (!infoDialog.open) {
        infoDialog.showModal();
    }
    infoDialog.querySelector(".dialog-body").scrollTop = 0;
    infoDialog.querySelector(".dialog-close").focus();
}

function closeStudyInfo() {
    if (infoDialog.open) infoDialog.close();
    else infoDialog.removeAttribute("open");
    if (infoOpener) infoOpener.focus();
}

function closeInfoIfClickedOutside(event) {
    const rect = infoDialog.getBoundingClientRect();
    const clickedInside =
        event.clientX >= rect.left && event.clientX <= rect.right &&
        event.clientY >= rect.top && event.clientY <= rect.bottom;
    if (!clickedInside) closeStudyInfo();
}

document.querySelectorAll(".js-show-home").forEach((control) => {
    control.addEventListener("click", (event) => {
        event.preventDefault();
        showHome();
    });
});

document.querySelectorAll(".js-show-test").forEach((control) => {
    control.addEventListener("click", (event) => {
        event.preventDefault();
        showTest();
    });
});

document.querySelectorAll(".js-open-info").forEach((control) => {
    control.addEventListener("click", () => openStudyInfo(control));
});

infoDialog.querySelectorAll(".js-close-info").forEach((control) => {
    control.addEventListener("click", closeStudyInfo);
});

infoDialog.querySelector(".js-take-test").addEventListener("click", () => {
    closeStudyInfo();
    showTest();
});

infoDialog.addEventListener("click", closeInfoIfClickedOutside);

infoDialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeStudyInfo();
});

function makeLink(text, url) {
    const link = document.createElement("a");
    link.textContent = text;
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener";
    return link;
}

function showCredits() {
    const items = CREDITS.map((credit) => {
        const item = document.createElement("li");
        const licenseName = credit.license.includes("pexels") ? "Pexels licence" : "CC BY 2.0";
        item.append(makeLink(credit.title, credit.page), " by " + credit.author + ", ", makeLink(licenseName, credit.license));
        return item;
    });
    document.querySelector(".credit-list").replaceChildren(...items);
}

showCredits();

// Old links: #test opens the test view, #information opens the card.
if (window.location.hash === "#test") showTest();
else showView(homeView);

if (window.location.hash === "#information") openStudyInfo(null);

window.addEventListener("hashchange", () => {
    if (window.location.hash === "#test") showTest();
    if (window.location.hash === "#top") showHome();
});
