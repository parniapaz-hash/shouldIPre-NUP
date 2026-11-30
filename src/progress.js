export const PROGRESS_KEY = "should-i-prenup:progress:v1";

export function browserStorage() {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function loadProgress(storage, defaults, options) {
  const fallback = { answers: defaults, language: "en", stepIndex: 0 };
  try {
    const raw = storage?.getItem(PROGRESS_KEY);
    if (!raw || raw.length > 1_000_000) return fallback;
    const saved = JSON.parse(raw);
    if (saved?.version !== 1 || !saved.answers || typeof saved.answers !== "object" || Array.isArray(saved.answers)) return fallback;
    // Only restore known fields and shapes. Old or edited browser data must not
    // introduce invalid state codes, asset labels, or objects into text fields.
    const answers = { ...defaults };
    for (const [key, defaultValue] of Object.entries(defaults)) {
      const value = saved.answers[key];
      if (Array.isArray(defaultValue)) {
        if (Array.isArray(value)) answers[key] = [...new Set(value.filter((item) => options.lists[key]?.includes(item)))];
      } else if (defaultValue && typeof defaultValue === "object") {
        if (value && typeof value === "object" && !Array.isArray(value)) {
          const allowed = options.valueKeys[key] ?? [];
          answers[key] = Object.fromEntries(Object.entries(value).filter(([name, amount]) =>
            allowed.includes(name) && (typeof amount === "string" || typeof amount === "number") &&
            String(amount).length <= 30 && (amount === "" || (Number.isFinite(Number(amount)) && Number(amount) >= 0))
          ));
        }
      } else if (typeof value === "string" && value.length <= 10_000) {
        answers[key] = value;
      }
    }
    if (!["prenup", "postnup"].includes(answers.mode)) answers.mode = defaults.mode;
    if (!options.states.includes(answers.state)) answers.state = defaults.state;
    return {
      answers,
      language: options.languages.includes(saved.language) ? saved.language : "en",
      stepIndex: Number.isInteger(saved.stepIndex) && saved.stepIndex >= 0 && saved.stepIndex < options.stepCount ? saved.stepIndex : 0
    };
  } catch {
    return fallback;
  }
}

export function hasProgress(answers, defaults, stepIndex) {
  return stepIndex !== 0 || JSON.stringify(answers) !== JSON.stringify(defaults);
}

export function persistProgress(storage, progress, defaults) {
  const empty = !hasProgress(progress.answers, defaults, progress.stepIndex);
  if (!storage) return "unavailable";
  try {
    if (empty) {
      storage.removeItem(PROGRESS_KEY);
      return "empty";
    }
    storage.setItem(PROGRESS_KEY, JSON.stringify({ version: 1, ...progress }));
    return "saved";
  } catch {
    return empty ? "clearError" : "unavailable";
  }
}
