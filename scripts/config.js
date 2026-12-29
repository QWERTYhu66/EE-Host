const BLOCK_SIZE = 63;
const ORIGINAL_MS = 3000;
// 0 keeps both images on screen until the person picks.
const PAIR_MS = 0;
const BLANK_MS = 500;
const SUBMIT_URL = "https://script.google.com/macros/s/AKfycbwugfuEA-AI_iJZGJ1Og7E-gWemkBz7uZUMEmUpAbVtQLJzWfOSjC80RcmmI3jHC5izvw/exec";
const CONTACT = "aaron.hsuehb2028@stu.tes.tp.edu.tw";

const pairCount = PHOTOS.length + PLAIN.length;
document.querySelectorAll(".pair-count").forEach((element) => {
    element.textContent = pairCount;
});

document.querySelectorAll(".original-seconds").forEach((element) => {
    element.textContent = ORIGINAL_MS / 1000;
});

document.querySelectorAll(".contact-link").forEach((link) => {
    link.textContent = CONTACT;
    link.href = "mailto:" + CONTACT;
});
