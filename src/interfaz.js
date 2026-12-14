export const $ = (id) => document.getElementById(id),
  panel = $("panel"),
  nav = document.querySelector("nav");
export function show(title, copy, label, action) {
  panel.replaceChildren();
  for (const [tag, value] of [
    ["h2", title],
    ["p", copy],
    ["button", label],
  ]) {
    if (!value) continue;
    const el = document.createElement(tag);
    el.textContent = value;
    panel.append(el);
    if (tag === "button") el.onclick = action;
  }
}
