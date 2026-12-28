const IMAGES = ["kodim02", "kodim23", "kodim15", "kodim06", "kodim01", "kodim05"];
const PAYLOADS = [0, 5, 20, 40, 60, 80, 100];
const TRIALS = 10;
const SUBMIT_URL = "";
const CONTACT = "aaron.hsuehb2028@stu.tes.tp.edu.tw";

const pairCount = PAYLOADS.length * TRIALS;
document.querySelectorAll(".pair-count").forEach((element) => {
    element.textContent = pairCount;
});

document.querySelectorAll(".contact-link").forEach((link) => {
    link.textContent = CONTACT;
    link.href = "mailto:" + CONTACT;
});
