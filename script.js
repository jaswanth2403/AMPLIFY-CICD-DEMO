// Deployment info
document.getElementById("loaded-at").textContent = new Date().toLocaleString();
document.getElementById("host").textContent = window.location.host || "local file";

// Click counter
let count = 0;
const countEl = document.getElementById("count");
document.getElementById("click-btn").addEventListener("click", () => {
  count++;
  countEl.textContent = count;
});

// Theme toggle (remembered across reloads)
const themeBtn = document.getElementById("theme-btn");
try {
  if (localStorage.getItem("theme") === "dark") document.body.classList.add("dark");
} catch (e) {}
themeBtn.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  try {
    localStorage.setItem("theme", document.body.classList.contains("dark") ? "dark" : "light");
  } catch (e) {}
});

// To-do list
const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const list = document.getElementById("todo-list");

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  const li = document.createElement("li");
  const span = document.createElement("span");
  span.textContent = text;
  span.addEventListener("click", () => li.classList.toggle("done"));

  const remove = document.createElement("button");
  remove.textContent = "✕";
  remove.className = "remove";
  remove.addEventListener("click", () => li.remove());

  li.append(span, remove);
  list.appendChild(li);
  input.value = "";
});

console.log("Amplify deploy test site loaded ✅");
