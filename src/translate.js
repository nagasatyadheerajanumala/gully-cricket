const languages = {
  en: "English",
  hi: "Hindi",
  te: "Telugu",
  ta: "Tamil",
  kn: "Kannada",
  bn: "Bengali",
  mr: "Marathi",
  es: "Spanish",
  fr: "French",
  de: "German",
  ja: "Japanese",
  pt: "Portuguese",
};
const cache = new Map();
export function languagesMenu(refresh) {
  for (const id of ["fromLang", "toLang"]) {
    const el = document.getElementById(id);
    for (const [code, name] of Object.entries(languages))
      el.add(new Option(name, code));
    el.value = localStorage.getItem(id) || el.value;
    el.onchange = () => {
      localStorage.setItem(id, el.value);
      refresh();
    };
  }
}
export function translation(article, text) {
  const sourceLanguage = document.getElementById("fromLang").value;
  const targetLanguage = document.getElementById("toLang").value;
  if (!targetLanguage || sourceLanguage === targetLanguage) return;
  const key = JSON.stringify([sourceLanguage, targetLanguage, text]);
  const button = document.createElement("button"),
    output = document.createElement("p");
  button.className = "ghost";
  button.textContent = "Translate · " + languages[targetLanguage];
  output.lang = targetLanguage;
  output.dir = "auto";
  output.textContent = cache.get(key) || "";
  article.append(button, output);
  button.onclick = async () => {
    if (cache.has(key)) {
      output.hidden = !output.hidden;
      return;
    }
    button.disabled = true;
    output.textContent = "Preparing translation…";
    let translator;
    try {
      translator = await Translator.create({ sourceLanguage, targetLanguage });
      const result = await translator.translate(text);
      if (cache.size >= 100) cache.delete(cache.keys().next().value);
      cache.set(key, result);
      output.textContent = result;
      button.textContent = "Show / hide translation";
    } catch {
      output.textContent =
        "Translation unavailable for this pair or browser. Original shown above.";
    } finally {
      translator?.destroy();
      button.disabled = false;
    }
  };
}
