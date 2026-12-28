const IMAGES = ["kodim02", "kodim23", "kodim15", "kodim06", "kodim01", "kodim05"];
const PAYLOADS = [0, 5, 20, 40, 60, 80, 100];
const TRIALS = 10;
const SUBMIT_URL = "";
const CONTACT = "aaron.hsuehb2028@stu.tes.tp.edu.tw";

for (const element of document.querySelectorAll(".pair-count")) element.textContent = PAYLOADS.length * TRIALS;

for (const link of document.querySelectorAll(".contact-link")) {
    link.textContent = CONTACT;
    link.href = `mailto:${CONTACT}`;
}
