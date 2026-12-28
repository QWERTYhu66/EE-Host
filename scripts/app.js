(function () {
    var dialog = document.getElementById("infoDialog");
    if (!dialog) return;

    var lastOpener = null;

    function openInfo(opener) {
        lastOpener = opener || document.activeElement;
        if (typeof dialog.showModal === "function") {
            if (!dialog.open) dialog.showModal();
        } else {
            dialog.setAttribute("open", "");
        }
        var body = dialog.querySelector(".dialog-body");
        if (body) body.scrollTop = 0;
        var closeBtn = dialog.querySelector(".dialog-close");
        if (closeBtn) closeBtn.focus();
    }

    function closeInfo() {
        if (dialog.open) dialog.close();
        else dialog.removeAttribute("open");
        if (lastOpener && typeof lastOpener.focus === "function") lastOpener.focus();
    }

    document.querySelectorAll(".js-open-info").forEach(function (btn) {
        btn.addEventListener("click", function () { openInfo(btn); });
    });

    dialog.querySelectorAll(".js-close-info").forEach(function (btn) {
        btn.addEventListener("click", closeInfo);
    });

    var takeBtn = dialog.querySelector(".js-take-test");
    if (takeBtn) {
        takeBtn.addEventListener("click", function () {
            closeInfo();
            var test = document.getElementById("test");
            if (test) test.scrollIntoView({ behavior: "smooth", block: "start" });
        });
    }

    // Click on the backdrop (outside the card) closes it.
    dialog.addEventListener("click", function (event) {
        var rect = dialog.getBoundingClientRect();
        var inside =
            event.clientX >= rect.left && event.clientX <= rect.right &&
            event.clientY >= rect.top && event.clientY <= rect.bottom;
        if (!inside) closeInfo();
    });

    // Fallback for browsers without native <dialog> Esc handling.
    dialog.addEventListener("keydown", function (event) {
        if (event.key === "Escape") closeInfo();
    });

    // Deep link: #information opens the card straight away.
    if (window.location.hash === "#information" || window.location.hash === "#study-information") {
        openInfo(null);
    }
})();
