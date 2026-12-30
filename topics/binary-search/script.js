// Code for this topic only: the "Try it" search.
{
  const items = [3, 8, 12, 17, 21, 26, 30, 35, 41, 46, 52, 58, 63, 70, 77];
  const cells = document.getElementById("cells"), say = document.getElementById("say"), step = document.getElementById("step");
  let target = 52, low, high, mid, checks;

  const buttons = items.map(n => el("button", { type: "button", textContent: n, onclick: () => { target = n; reset(); } }));
  cells.append(...buttons);

  function draw() {
    buttons.forEach((b, i) => {
      b.className = [i < low || i > high ? "out" : "", items[i] === target ? "target" : "", i === mid ? "mid" : ""].join(" ");
      b.setAttribute("aria-pressed", items[i] === target);
    });
  }
  function reset() {
    low = 0; high = items.length - 1; mid = -1; checks = 0;
    step.disabled = false;
    say.textContent = `Looking for ${target}.`;
    draw();
  }
  step.addEventListener("click", () => {
    mid = Math.floor((low + high) / 2);
    checks++;
    const value = items[mid];
    if (value === target) {
      say.textContent = `Check ${checks}: found ${target}.`;
      step.disabled = true;
    } else if (value < target) {
      low = mid + 1;
      say.textContent = `Check ${checks}: ${value} is too small, so drop it and everything to its left.`;
    } else {
      high = mid - 1;
      say.textContent = `Check ${checks}: ${value} is too big, so drop it and everything to its right.`;
    }
    draw();
  });
  document.getElementById("reset").addEventListener("click", reset);
  reset();
}
