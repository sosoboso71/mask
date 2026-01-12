 // ------------------------------
// CONFIG
// ------------------------------
let timer = 100;
let health = 100;
let usedWords = new Set();
let currentLetters = "";
let dictionary = new Set();

let dailyScores = {};
let globalScores = {};

let lastDay = new Date().getDate();

const monsterArea = document.getElementById("monsterArea");
const monsterSpeech = document.getElementById("monsterSpeech");
const healthBarFill = document.getElementById("healthBarFill");

// GIF-ul monstrului
monsterArea.style.backgroundImage =
"url('https://media0.giphy.com/media/v1.Y2lkPTc5MGI3NjExcjUxZTNzMXc4Y2s5Nm1vZGhmeDZlbzd2cDNrazF5ZDhzc3o2YTFlOSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9cw/wnUB9QYPuTMnoS58rP/giphy.gif')";

// ------------------------------
// REPLICI
// ------------------------------
const linesDamage = [
    "{user}, ai dat tare! +10p",
    "Aoleu, {user}, asta chiar a durut! +10p",
    "Bravo, {user}! Mi-ai zguduit ego-ul! +10p",
    "{user}, nu te joci deloc! +10p",
    "Of, {user}, iar îmi scazi viața! +10p"
];

const linesPower = [
    "{user}, ai încurcat literele! -10p",
    "Hehe, {user}, îmi dai energie gratis! -10p",
    "Mă simt mai puternic, mulțumesc, {user}! -10p",
    "{user}, nu era chiar așa… -10p",
    "Ups, {user}, ai greșit și eu câștig! -10p"
];

const linesVictory = [
    "Timpul a expirat! Am câștigat runda!",
    "V-am ținut până la final! Eu câștig!",
    "Gata, runda asta a fost a mea!"
];

const linesDefeat = [
    "NUUU… m-ați doborât! Runda voastră!",
    "Of… recunosc, ați fost mai buni!",
    "Mă duc să-mi refac viața… ne vedem în runda următoare!"
];

// ------------------------------
// UTILITARE
// ------------------------------
function log(msg) {
    const logBox = document.getElementById("log");
    logBox.innerHTML += msg + "<br>";
    logBox.scrollTop = logBox.scrollHeight;
}

let speakTimeout = null;
function speak(text) {
    if (!text) return;
    monsterSpeech.innerText = text;
    monsterSpeech.style.opacity = 1;
    if (speakTimeout) clearTimeout(speakTimeout);
    speakTimeout = setTimeout(() => {
        monsterSpeech.style.opacity = 0;
    }, 3000);
}

function formatLine(template, user) {
    return template.replace("{user}", user);
}

// ------------------------------
// DICȚIONAR
// ------------------------------
fetch("https://raw.githubusercontent.com/kamilmielnik/romanian-dictionary/master/loc5.txt")
    .then(r => r.text())
    .then(text => {
        text.split("\n").forEach(w => {
            const word = w.trim().toLowerCase();
            if (word.length >= 3) dictionary.add(word);
        });
        log("Dicționar încărcat. Cuvinte: " + dictionary.size);
        generateLetters();
    });

// ------------------------------
// LITERE DIN CUVINTE REALE + POP
// ------------------------------
function generateLetters() {
    if (dictionary.size === 0) {
        currentLetters = "--";
        document.getElementById("letters").innerText = currentLetters;
        return;
    }

    const words = Array.from(dictionary);
    const word = words[Math.floor(Math.random() * words.length)];

    currentLetters = word.substring(0, 2).toUpperCase();

    const lettersBox = document.getElementById("letters");
    lettersBox.innerText = currentLetters;

    // ANIMAȚIE POP
    lettersBox.classList.remove("letters-pop");
    void lettersBox.offsetWidth;
    lettersBox.classList.add("letters-pop");
}

// ------------------------------
// TIMER + RESET ZILNIC + FIX RUNDA NOUĂ
// ------------------------------
setInterval(() => {
    const now = new Date();
    const day = now.getDate();
    if (day !== lastDay) {
        dailyScores = {};
        lastDay = day;
        log("Reset scor zilnic.");
    }

    if (timer > 0) {
        timer -= 1;
        document.getElementById("timer").innerText = "Timp: " + timer;

        if (timer === 0) {
            monsterArea.classList.add("monster-victory");
            speak(linesVictory[Math.floor(Math.random()*linesVictory.length)]);

            // FIX: începe runda nouă după 2 secunde
            setTimeout(() => {
                resetRound();
            }, 2000);
        }
    }
}, 1000);

// ------------------------------
// SCOR
// ------------------------------
function addScore(user, delta) {
    if (!user) return;
    if (!dailyScores[user]) dailyScores[user] = 0;
    if (!globalScores[user]) globalScores[user] = 0;
    dailyScores[user] += delta;
    globalScores[user] += delta;
}

function getSortedScores(obj) {
    return Object.entries(obj)
        .sort((a,b) => b[1] - a[1])
        .filter(([_, score]) => score !== 0);
}

function showTopDaily() {
    const sorted = getSortedScores(dailyScores);
    if (sorted.length === 0) {
        speak("TOP ZILNIC: nimeni nu are puncte încă.");
        return;
    }
    let text = "TOP ZILNIC:\n";
    sorted.slice(0, 10).forEach(([user, score], idx) => {
        text += `${idx+1}. ${user} – ${score}p\n`;
    });
    speak(text);
}

function showTopGlobal() {
    const sorted = getSortedScores(globalScores);
    if (sorted.length === 0) {
        speak("TOP GLOBAL: nimeni nu are puncte încă.");
        return;
    }
    let text = "TOP GLOBAL:\n";
    sorted.slice(0, 10).forEach(([user, score], idx) => {
        text += `${idx+1}. ${user} – ${score}p\n`;
    });
    speak(text);
}

function showScoreFor(user) {
    if (!user) return;
    const sorted = getSortedScores(globalScores);
    if (sorted.length === 0 || !globalScores[user]) {
        speak(`${user}: nu ai puncte încă.`);
        return;
    }
    const index = sorted.findIndex(([u]) => u === user);
    const score = globalScores[user] || 0;
    const place = index >= 0 ? index + 1 : "?";
    speak(`${user} – locul ${place} global – ${score}p`);
}

// ------------------------------
// VIAȚĂ / HEALTH + MICȘORARE MONSTRU
// ------------------------------
function updateHealth() {
    if (health < 0) health = 0;
    if (health > 100) health = 100;
    document.getElementById("progress").innerText = "Viață: " + health + "%";
    healthBarFill.style.width = health + "%";

    // monstrul se micșorează în funcție de viață
    const scale = 0.7 + (health / 100) * 0.3;
    monsterArea.style.transform = `scale(${scale})`;

    if (health > 60) {
        healthBarFill.style.background = "linear-gradient(90deg, #00ff66, #aaff00)";
    } else if (health > 30) {
        healthBarFill.style.background = "linear-gradient(90deg, #ffaa00, #ff6600)";
    } else {
        healthBarFill.style.background = "linear-gradient(90deg, #ff0000, #aa0000)";
    }

    if (health === 0) {
        monsterArea.classList.add("monster-defeated");
        speak(linesDefeat[Math.floor(Math.random()*linesDefeat.length)]);
        setTimeout(resetRound, 2000);
    }
}

function resetRound() {
    health = 100;
    timer = 100;
    usedWords.clear();
    document.getElementById("timer").innerText = "Timp: " + timer;
    document.getElementById("progress").innerText = "Viață: 100%";
    healthBarFill.style.width = "100%";
    healthBarFill.style.background = "linear-gradient(90deg, #00ff66, #aaff00)";
    monsterArea.classList.remove("monster-defeated", "monster-victory");
    generateLetters();
    speak("Rundă nouă! Hai să vedem ce puteți!");
}

// ------------------------------
// CUVINTE
// ------------------------------
function processWord(user, word) {
    if (timer <= 0) return;
    if (!word) return;

    word = word.toLowerCase();

    if (!word.startsWith(currentLetters.toLowerCase())) {
        wrongWord(user, "Nu începe cu literele");
        return;
    }

    if (!dictionary.has(word)) {
        wrongWord(user, "Nu e în dicționar");
        return;
    }

    if (usedWords.has(word)) {
        wrongWord(user, "Cuvânt repetat");
        return;
    }

    usedWords.add(word);
    correctWord(user, word);
}

function correctWord(user, word) {
    log(`CORECT (${user}): ${word}`);

    timer -= 5;
    if (timer < 0) timer = 0;

    health -= 10;
    addScore(user, +10);

    monsterArea.classList.add("monster-damage");
    const line = formatLine(
        linesDamage[Math.floor(Math.random()*linesDamage.length)],
        user
    );
    speak(line);

    setTimeout(() => monsterArea.classList.remove("monster-damage"), 400);

    updateHealth();
    generateLetters();
}

function wrongWord(user, reason) {
    log(`GREȘIT (${user}): ${reason}`);

    health += 5;
    addScore(user, -10);

    monsterArea.classList.add("monster-powerup");

    // MONSTRUL CREȘTE LA POWERUP
    monsterArea.classList.add("monster-grow");
    setTimeout(() => monsterArea.classList.remove("monster-grow"), 400);

    const line = formatLine(
        linesPower[Math.floor(Math.random()*linesPower.length)],
        user
    );
    speak(line);

    setTimeout(() => monsterArea.classList.remove("monster-powerup"), 600);

    updateHealth();
}

// ------------------------------
// COMENZI
// ------------------------------
function handleCommand(user, message) {
    const cmd = message.trim().toLowerCase();

    if (cmd === ".top") {
        showTopDaily();
    } else if (cmd === ".global") {
        showTopGlobal();
    } else if (cmd === ".score") {
        showScoreFor(user);
    }
}

// ------------------------------
// WEBSOCKET
// ------------------------------
const socket = new WebSocket("ws://localhost:62024");

socket.onopen = () => log("Conectat la IndoFinity WebSocket!");

socket.onmessage = (event) => {
    let packet;
    try { packet = JSON.parse(event.data); }
    catch { return; }

    if (packet.event === "chat") {
        const message = (packet.data.comment || "").trim();
        const user = packet.data.nickname || "Anonim";

        log(`CHAT (${user}): ${message}`);

        if (message.startsWith(".")) {
            handleCommand(user, message);
        } else if (message.startsWith("#")) {
            const word = message.substring(1).trim();
            processWord(user, word);
        }
    }
};