
const API_BASE_URL = "https://coin-game-api.onrender.com";

// Current player
let playerName = null;

// Elements
const loginPanel = document.getElementById("loginPanel");
const gamePanel = document.getElementById("gamePanel");

const usernameForm = document.getElementById("usernameForm");
const usernameInput = document.getElementById("usernameInput");

const rollForm = document.getElementById("rollForm");
const callInput = document.getElementById("callInput");
const rollButton = document.getElementById("rollButton");

const playerNameDisplay = document.getElementById("playerName");
const highScoreDisplay = document.getElementById("highScore");

const resultPanel = document.getElementById("resultPanel");
const rolledCount = document.getElementById("rolledCount");
const coinContainer = document.getElementById("coinContainer");

const scorePanel = document.getElementById("scorePanel");
const finalScore = document.getElementById("finalScore");
const roundMessage = document.getElementById("roundMessage");

const statusMessage = document.getElementById("statusMessage");
const leaderboardBody = document.getElementById("leaderboardBody");

const loginStatus = document.getElementById("loginStatus");

// =====================================
// LEADERBOARD
// =====================================

async function loadLeaderboard() {
    try {
        const response = await fetch(
            `${API_BASE_URL}/api/leaderboard`
        );

        if (!response.ok) {
            throw new Error("Could not load leaderboard");
        }

        const players = await response.json();

        leaderboardBody.replaceChildren();

        if (players.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 3;
            cell.textContent = "No players yet!";
            row.appendChild(cell);
            leaderboardBody.appendChild(row);
            return;
        }

        players.forEach((player, index) => {
            const row = document.createElement("tr");

            [index + 1, player.player_name, player.high_score]
                .forEach(value => {
                    const cell = document.createElement("td");
                    cell.textContent = value;
                    row.appendChild(cell);
                });

            leaderboardBody.appendChild(row);
        });

    } catch (error) {
        console.error(error);
        leaderboardBody.innerHTML =
            '<tr><td colspan="3">Could not load leaderboard.</td></tr>';
    }
}


// =====================================
// PLAYER LOGIN
// =====================================

usernameForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = usernameInput.value.trim();

    if (!name || name.length > 20) {
        return;
    }

    statusMessage.textContent = "Loading player...";

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/player/${encodeURIComponent(name)}`
        );

        if (!response.ok) {
            throw new Error("Could not load player");
        }

        const player = await response.json();

        playerName = name;

        playerNameDisplay.textContent = name;
        highScoreDisplay.textContent = player.high_score;

        loginPanel.classList.add("hidden");
        gamePanel.classList.remove("hidden");

        loginStatus.textContent = "";

    } catch (error) {
        console.error(error);
        loginStatus.textContent = "Could not connect to the server.";
    }
});


// =====================================
// PLAY A ROUND
// =====================================

rollForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const call = Number(callInput.value);

    if (!Number.isSafeInteger(call) || call <= 0) {
        statusMessage.textContent =
            "Please enter a positive whole number.";
        return;
    }

    rollButton.disabled = true;
    statusMessage.textContent = "Generating coins...";

    resultPanel.classList.remove("hidden");
    scorePanel.classList.add("hidden");

    coinContainer.replaceChildren();

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/roll`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    playerName,
                    call
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Roll failed");
        }

        const result = data.result;

        await displayCoins(result);

        statusMessage.textContent = "Coins generated!";

        // Wait before fading out the coins
        setTimeout(async () => {
            fadeCoins(result);

            // Show score after the animation
            setTimeout(async () => {
                finalScore.textContent = result.scored;

                if (result.scored > 0) {
                    roundMessage.textContent =
                        `You scored ${result.scored} coins!`;
                } else {
                    roundMessage.textContent =
                        "Better luck next time!";
                }

                scorePanel.classList.remove("hidden");

                statusMessage.textContent = "";

                // Refresh the player's high score
                await refreshPlayerScore();

                // Refresh leaderboard
                await loadLeaderboard();

                rollButton.disabled = false;

            }, 900);

        }, 1200);

    } catch (error) {
        console.error(error);

        statusMessage.textContent = error.message;
        rollButton.disabled = false;
    }
});


// =====================================
// DISPLAY GENERATED COINS
// =====================================


function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function displayCoins(result) {
    rolledCount.textContent = result.rolled;

    // Display the actual rolled coins one by one
    for (let i = 0; i < result.rolled; i++) {
        const coin = document.createElement("span");

        coin.className = "coin";
        coin.textContent = "🦀";

        coinContainer.appendChild(coin);

        await delay(50);
    }

    // Exact match: add bonus coins as additional transparent coins
    for (let i = 0; i < result.bonus; i++) {
        const coin = document.createElement("span");

        coin.className = "coin extra";
        coin.textContent = "🦀";

        coinContainer.appendChild(coin);

        await delay(50);
    }
}



// =====================================
// FADE OUT DISCARDED COINS
// =====================================


function fadeCoins(result) {
    const coins = coinContainer.children;

    let fullCoins;
    let extraCoins;

    if (result.rolled < result.call) {
        // All rolled coins are discarded
        fullCoins = 0;
        extraCoins = 0;

    } else if (result.rolled === result.call) {
        // Exact match: all rolled coins remain fully visible
        // Bonus coins are partially transparent
        fullCoins = result.rolled;
        extraCoins = result.bonus;

    } else {
        // Call remains fully visible
        // Extra scored coins are partially transparent
        fullCoins = result.call;
        extraCoins = result.scored - result.call;
    }

    Array.from(coins).forEach((coin, index) => {
        if (index < fullCoins) {
            return;
        }

        if (index < fullCoins + extraCoins) {
            coin.classList.add("extra");
        } else {
            coin.classList.add("discarded");
        }
    });
}



// =====================================
// REFRESH PLAYER HIGH SCORE
// =====================================

async function refreshPlayerScore() {
    try {
        const response = await fetch(
            `${API_BASE_URL}/api/player/${encodeURIComponent(playerName)}`
        );

        if (!response.ok) {
            throw new Error("Could not refresh score");
        }

        const player = await response.json();

        highScoreDisplay.textContent = player.high_score;

    } catch (error) {
        console.error(error);
    }
}


// =====================================
// INITIALIZATION
// =====================================

loadLeaderboard();
