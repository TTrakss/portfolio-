const installBtn = document.getElementById("installBtn");
const installNote = document.getElementById("installNote");

const GAME_FILES = [
  { href: "downloads/kolding-game/index.html", name: "index.html" },
  { href: "downloads/kolding-game/city-data.js", name: "city-data.js" },
];

if (installBtn) {
  installBtn.addEventListener("click", () => {
    GAME_FILES.forEach((file, i) => {
      setTimeout(() => {
        const a = document.createElement("a");
        a.href = file.href;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }, i * 400);
    });

    if (installNote) {
      installNote.hidden = false;
    }
  });
}
