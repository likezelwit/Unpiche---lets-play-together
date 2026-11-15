
const $ = id => document.getElementById(id);

const wordSets = {
  campuran: [
    ["Kucing", "Anjing"],
    ["Pantai", "Kolam renang"],
    ["Pesawat", "Helikopter"],
    ["Kopi", "Teh"],
    ["Bioskop", "Teater"],
    ["Gunung", "Bukit"],
    ["Sepeda", "Motor"],
    ["Pizza", "Burger"],
    ["Sekolah", "Kampus"],
    ["Hujan", "Salju"],
    ["Dokter", "Perawat"],
    ["Bulan", "Matahari"]
  ],
  makanan: [
    ["Nasi goreng", "Mie goreng"],
    ["Rendang", "Gulai"],
    ["Sate", "Bakso"],
    ["Soto", "Sup"],
    ["Martabak", "Terang bulan"],
    ["Es krim", "Gelato"],
    ["Donat", "Roti"],
    ["Sushi", "Kimbap"]
  ],
  hewan: [
    ["Kucing", "Anjing"],
    ["Singa", "Harimau"],
    ["Kupu-kupu", "Lebah"],
    ["Kelinci", "Hamster"],
    ["Paus", "Lumba-lumba"],
    ["Elang", "Burung hantu"]
  ],
  tempat: [
    ["Pantai", "Kolam renang"],
    ["Bandara", "Stasiun"],
    ["Museum", "Galeri"],
    ["Perpustakaan", "Toko buku"],
    ["Gunung", "Bukit"],
    ["Pasar", "Mal"]
  ],
  benda: [
    ["Pensil", "Pulpen"],
    ["Kipas", "AC"],
    ["Laptop", "Komputer"],
    ["Jam tangan", "Gelang"],
    ["Kamera", "Teropong"],
    ["Koper", "Ransel"]
  ],
  hiburan: [
    ["Film", "Serial"],
    ["Sepak bola", "Basket"],
    ["Konser", "Festival"],
    ["Komedi", "Horor"],
    ["Game", "Esports"],
    ["Penyanyi", "Aktor"]
  ]
};

let players = [];
let game = null;
let revealIndex = 0;
let turnIndex = 0;
let votes = {};
let selectedVote = null;
let lastEliminated = null;
let round = 1;
let sound = true;

function show(id) {
  document.querySelectorAll(".screen").forEach(screen => {
    screen.classList.remove("active");
  });

  $("screen-" + id).classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function toast(message) {
  const element = $("toast");
  element.textContent = message;
  element.classList.add("show");

  setTimeout(() => {
    element.classList.remove("show");
  }, 1900);
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function renderPlayers() {
  const box = $("playerList");
  box.innerHTML = "";

  if (!players.length) {
    box.innerHTML = '<p class="empty-note">Belum ada pemain. Tambahkan nama di atas.</p>';
    return;
  }

  players.forEach((player, index) => {
    const element = document.createElement("div");
    element.className = "player-chip";

    element.innerHTML = `
      <span>${escapeHtml(player)}</span>
      <button aria-label="Hapus ${escapeHtml(player)}" data-i="${index}">×</button>
    `;

    box.appendChild(element);
  });

  box.querySelectorAll("button").forEach(button => {
    button.onclick = () => {
      players.splice(Number(button.dataset.i), 1);
      renderPlayers();
    };
  });
}

function addPlayer() {
  const input = $("playerInput");
  const name = input.value.trim();

  if (!name) return;

  if (players.length >= 20) {
    return toast("Maksimal 20 pemain.");
  }

  if (players.some(player => player.toLowerCase() === name.toLowerCase())) {
    return toast("Nama pemain sudah digunakan.");
  }

  players.push(name);
  input.value = "";
  renderPlayers();
}

$("addPlayer").onclick = addPlayer;

$("playerInput").addEventListener("keydown", event => {
  if (event.key === "Enter") addPlayer();
});

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }

  return array;
}

function startGame() {
  const count = players.length;
  const undercoverCount = Number($("undercoverCount").value);
  const whiteCount = Number($("whiteCount").value);

  if (count < 3) {
    return toast("Tambahkan minimal 3 pemain.");
  }

  if (undercoverCount + whiteCount >= count) {
    return toast("Jumlah role rahasia harus lebih sedikit dari pemain.");
  }

  const pairs = wordSets[$("category").value];
  const pair = pairs[Math.floor(Math.random() * pairs.length)];

  const roles = Array(count).fill("CIVILIAN");

  for (let i = 0; i < undercoverCount; i++) {
    roles[i] = "UNDERCOVER";
  }

  for (let i = undercoverCount; i < undercoverCount + whiteCount; i++) {
    roles[i] = "MR. WHITE";
  }

  shuffle(roles);

  game = {
    players: players.map((name, index) => ({
      name,
      role: roles[index],
      alive: true,
      word:
        roles[index] === "CIVILIAN"
          ? pair[0]
          : roles[index] === "UNDERCOVER"
            ? pair[1]
            : null
    })),

    civilianWord: pair[0],
    undercoverWord: pair[1],
    undercoverCount,
    whiteCount
  };

  revealIndex = 0;
  round = 1;

  beginReveal();
}

$("startGame").onclick = startGame;

function beginReveal() {
  const alivePlayers = game.players.filter(player => player.alive);

  if (revealIndex >= alivePlayers.length) {
    beginRound();
    return;
  }

  const player = alivePlayers[revealIndex];

  $("revealName").textContent = player.name;
  $("secretRole").textContent = player.role;

  $("secretRole").className =
    "secret-role " +
    (
      player.role === "UNDERCOVER"
        ? "undercover"
        : player.role === "MR. WHITE"
          ? "white"
          : ""
    );

  $("secretWord").textContent = player.word || "Kamu tidak mendapat kata.";

  $("secretHint").textContent =
    player.role === "MR. WHITE"
      ? "Kamu harus menebak kata Civilian saat tereliminasi."
      : "Ingat kata ini baik-baik.";

  $("secretCard").classList.remove("revealed");

  $("nextReveal").disabled = true;
  $("revealButton").disabled = false;
  $("revealButton").textContent = "Tahan untuk melihat rahasia";

  $("revealProgress").style.width =
    (revealIndex / alivePlayers.length * 100) + "%";

  show("reveal");
}

$("revealButton").addEventListener("pointerdown", () => {
  if ($("revealButton").disabled) return;

  $("secretCard").classList.add("revealed");
  $("revealButton").textContent = "Rahasia terlihat";
  $("nextReveal").disabled = false;
});

$("nextReveal").onclick = () => {
  revealIndex++;
  beginReveal();
};

function beginRound() {
  turnIndex = 0;
  renderRound();
  show("round");
}

function renderRound() {
  const alivePlayers = game.players.filter(player => player.alive);

  if (turnIndex >= alivePlayers.length) {
    $("turnName").textContent = "Semua pemain selesai";
    $("turnAvatar").textContent = "✓";
    $("nextTurn").disabled = true;
  } else {
    const player = alivePlayers[turnIndex];

    $("turnName").textContent = player.name;
    $("turnAvatar").textContent = player.name[0].toUpperCase();
    $("nextTurn").disabled = false;
  }

  $("roundTitle").textContent = "Ronde " + round;
  $("aliveCount").textContent = alivePlayers.length;

  $("turnList").innerHTML = alivePlayers.map((player, index) => `
    <span class="turn-player ${
      index < turnIndex
        ? "done"
        : index === turnIndex
          ? "current"
          : ""
    }">
      ${index < turnIndex ? "✓ " : ""}
      ${escapeHtml(player.name)}
    </span>
  `).join("");
}

$("nextTurn").onclick = () => {
  turnIndex++;
  renderRound();
};

$("goVote").onclick = beginVoting;

function beginVoting() {
  votes = {};
  selectedVote = null;

  const alivePlayers = game.players.filter(player => player.alive);

  $("voteList").innerHTML = alivePlayers.map(player => `
    <button class="vote-option" data-name="${escapeHtml(player.name)}">
      <span class="vote-avatar">
        ${escapeHtml(player.name[0].toUpperCase())}
      </span>

      <span>
        <b>${escapeHtml(player.name)}</b>
        <small>Pilih untuk dieliminasi</small>
      </span>

      <span class="vote-check"></span>
    </button>
  `).join("");

  $("voteList").querySelectorAll("button").forEach(button => {
    button.onclick = () => {
      $("voteList").querySelectorAll("button").forEach(item => {
        item.classList.remove("selected");
      });

      button.classList.add("selected");
      selectedVote = button.dataset.name;

      $("voteStatus").textContent = "Target: " + selectedVote;
      $("resolveVote").disabled = false;
    };
  });

  $("voteStatus").textContent = "Pilih satu pemain yang paling mencurigakan";
  $("resolveVote").disabled = true;

  show("vote");
}

$("resolveVote").onclick = () => {
  if (!selectedVote) return;

  const player = game.players.find(item =>
    item.name === selectedVote && item.alive
  );

  if (!player) return;

  player.alive = false;
  lastEliminated = player;

  $("eliminatedName").textContent = player.name;
  $("eliminatedRole").textContent = player.role;

  $("resultSymbol").textContent =
    player.role === "CIVILIAN" ? "×" : "!";

  $("resultDescription").textContent =
    player.role === "MR. WHITE"
      ? "Mr. White telah ditemukan. Ia mendapat satu kesempatan menebak kata Civilian."
      : player.role === "UNDERCOVER"
        ? "Satu Undercover berhasil ditemukan."
        : "Seorang Civilian tereliminasi.";

  const isWhite = player.role === "MR. WHITE";

  $("whiteGuessBox").classList.toggle("hidden", !isWhite);
  $("continueGame").classList.toggle("hidden", isWhite);
  $("whiteGuessInput").value = "";

  show("result");
};

function normalize(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

$("submitWhiteGuess").onclick = () => {
  const guess = $("whiteGuessInput").value.trim();

  if (!guess) {
    return toast("Masukkan tebakan terlebih dahulu.");
  }

  if (normalize(guess) === normalize(game.civilianWord)) {
    endGame("MR. WHITE", "Mr. White berhasil menebak kata Civilian!");
  } else {
    toast("Tebakan salah. Permainan berlanjut.");

    $("whiteGuessBox").classList.add("hidden");
    $("continueGame").classList.remove("hidden");
  }
};

$("continueGame").onclick = () => {
  const alivePlayers = game.players.filter(player => player.alive);

  const undercover = alivePlayers.filter(
    player => player.role === "UNDERCOVER"
  ).length;

  const white = alivePlayers.filter(
    player => player.role === "MR. WHITE"
  ).length;

  const civilian = alivePlayers.filter(
    player => player.role === "CIVILIAN"
  ).length;

  if (undercover === 0 && white === 0) {
    return endGame(
      "CIVILIAN",
      "Semua pemain penyusup berhasil ditemukan."
    );
  }

  if (undercover + white >= civilian) {
    return endGame(
      "UNDERCOVER",
      "Jumlah penyusup menyamai atau melebihi Civilian yang tersisa."
    );
  }

  round++;
  beginRound();
};

function endGame(winner, description) {
  $("winnerTitle").innerHTML =
    winner === "MR. WHITE"
      ? "MR. WHITE<br><em>MENANG!</em>"
      : winner + "<br><em>MENANG!</em>";

  $("winnerDescription").textContent = description;

  $("finalCivilian").textContent = game.civilianWord;
  $("finalUndercover").textContent = game.undercoverWord;

  $("finalPlayers").innerHTML = game.players.map(player => `
    <div class="final-player">
      <span>
        ${escapeHtml(player.name)}
        ${player.alive ? "" : "· Tereliminasi"}
      </span>
      <span>${player.role}</span>
    </div>
  `).join("");

  show("end");
}

$("restartGame").onclick = startGame;

$("backHome").onclick = () => {
  game = null;
  show("home");
};

$("soundToggle").onclick = () => {
  sound = !sound;

  $("soundToggle").textContent = sound ? "♪" : "×";

  toast(sound ? "Suara aktif" : "Suara nonaktif");
};

renderPlayers();
