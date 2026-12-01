const THEME_KEY = "theme";
const LIGHT = "light";
const DARK = "dark";

type Theme = typeof LIGHT | typeof DARK;

function getStoredTheme(): Theme | null {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    return stored === LIGHT || stored === DARK ? stored : null;
  } catch {
    return null;
  }
}

function clearStoredTheme(): void {
  try {
    localStorage.removeItem(THEME_KEY);
  } catch {
    // Ignore storage errors.
  }
}

function setStoredTheme(value: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, value);
  } catch {
    // Storage may be blocked; keep applying theme in memory for this session.
  }
}

function getSystemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? DARK
    : LIGHT;
}

function getPreferredTheme(): Theme {
  return getStoredTheme() ?? getSystemTheme();
}

// Reuse the value already set by the inline FOUC-prevention script if available.
let themeValue: Theme =
  (window as unknown as { __theme?: { value?: string } }).__theme?.value ===
  DARK
    ? DARK
    : (window as unknown as { __theme?: { value?: string } }).__theme?.value ===
        LIGHT
      ? LIGHT
      : getPreferredTheme();

function reflect(): void {
  const root = document.firstElementChild;
  const isDark = themeValue === DARK;
  const stored = getStoredTheme();

  root?.setAttribute("data-theme", themeValue);
  root?.classList.toggle("dark", isDark);
  (window as unknown as { __theme?: { value: Theme } }).__theme = {
    value: themeValue,
  };

  document
    .querySelector("meta[name='color-scheme']")
    ?.setAttribute("content", stored ?? "light dark");

  const themeBtn = document.querySelector<HTMLButtonElement>("#theme-btn");
  if (themeBtn) {
    const label = isDark
      ? (themeBtn.dataset.labelLight ?? "Switch to light theme")
      : (themeBtn.dataset.labelDark ?? "Switch to dark theme");
    themeBtn.setAttribute("aria-label", label);
    themeBtn.setAttribute("title", label);
  }

  // Fill <meta name="theme-color"> with the computed background colour so
  // Android's browser chrome matches the page background.
  const bg = window.getComputedStyle(document.body).backgroundColor;
  document
    .querySelector("meta[name='theme-color']")
    ?.setAttribute("content", bg);
}

function persist(): void {
  if (themeValue === getSystemTheme()) {
    clearStoredTheme();
  } else {
    setStoredTheme(themeValue);
  }
  reflect();
}

function setup(): void {
  reflect();
  const themeBtn = document.querySelector<HTMLButtonElement>("#theme-btn");
  if (!themeBtn || themeBtn.dataset.themeBound === "true") return;
  themeBtn.dataset.themeBound = "true";
  themeBtn.addEventListener("click", () => {
    themeValue = themeValue === LIGHT ? DARK : LIGHT;
    persist();
  });
}

setup();

// Re-run after View Transitions navigation.
document.addEventListener("astro:after-swap", setup);

// Carry the theme-color value across View Transitions to prevent the
// Android navigation bar from flashing during page transitions.
document.addEventListener("astro:before-swap", event => {
  const color = document
    .querySelector("meta[name='theme-color']")
    ?.getAttribute("content");
  if (color) {
    (event as { newDocument: Document }).newDocument
      .querySelector("meta[name='theme-color']")
      ?.setAttribute("content", color);
  }
});

// Follow OS-level dark/light preference changes unless the user explicitly
// chose a theme via the toggle button. Never write localStorage here.
window
  .matchMedia("(prefers-color-scheme: dark)")
  .addEventListener("change", ({ matches }) => {
    if (getStoredTheme()) return;
    themeValue = matches ? DARK : LIGHT;
    reflect();
  });

// Stay in sync when the theme override changes in another tab.
window.addEventListener("storage", event => {
  if (event.key !== THEME_KEY) return;
  themeValue = getPreferredTheme();
  reflect();
});
