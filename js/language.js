// Shared preference; an explicit URL also works when browser storage is unavailable.
const supported = ['en', 'es'];
const requested = new URLSearchParams(location.search).get('lang');
let saved;
try { saved = localStorage.getItem('garage-language'); } catch {}
export const language = supported.includes(requested) ? requested : supported.includes(saved) ? saved : 'en';
export function startLanguage(translations) {
  document.documentElement.lang = language;
  function translate(value) {
    const trimmed = value.trim();
    if (translations[trimmed]) return value.replace(trimmed, translations[trimmed]);
    const patterns = [
      [/^(\d+) de (\d+) referencias$/, '$1 of $2 references'],
      [/^(\d+) referencias documentadas\. Catálogo parcial; las variantes no equivalen a piezas instaladas\.$/, '$1 documented references. Partial catalogue; variants are not a count of installed parts.'],
      [/^Fuente de catálogo (\d+)$/, 'Catalogue source $1'],
      [/^También figura en /, 'Also listed in '], [/^GUÍA LOCAL · /, 'LOCAL GUIDE · '],
      [/^Imagen de proveedor de /, 'Supplier image of '], [/^Fotos de /, 'Photos of '],
      [/^Agregar foto de /, 'Add a photo of '], [/^Foto del conjunto de referencia: /, 'Reference assembly photo: '],
      [/^Foto de tu auto: /, 'Your car photo: '], [/^Foto de producto: /, 'Product photo: '], [/ · fuente$/, ' · source'], [/ · Foto$/, ' · Photo'],
    ];
    for (const [pattern, replacement] of patterns) if (pattern.test(trimmed)) return value.replace(trimmed, trimmed.replace(pattern, replacement));
    return value;
  }
  const selector = document.createElement('label');
  selector.style.cssText = 'display:inline-flex;align-items:center;gap:8px;margin:8px 12px;font:14px system-ui';
  selector.dataset.languageControl = '';
  const caption = document.createElement('span'); caption.textContent = 'Language / Idioma';
  const select = document.createElement('select'); select.setAttribute('aria-label', 'Language / Idioma');
  for (const [value, text] of [['en', 'English'], ['es', 'Español']]) {
    const option = document.createElement('option'); option.value = value; option.textContent = text; select.append(option);
  }
  select.value = language;
  select.addEventListener('change', () => {
    try { localStorage.setItem('garage-language', select.value); } catch {}
    const url = new URL(location.href); url.searchParams.set('lang', select.value); location.assign(url);
  });
  selector.append(caption, select);
  (document.querySelector('header') || document.body).append(selector);
  if (language === 'es') return;
  const notice = document.createElement('p'); notice.className = 'atlas-small';
  notice.textContent = 'English interface. Technical entries awaiting translation remain in Spanish.';
  notice.style.cssText = 'margin:8px 12px;font:12px/1.4 system-ui'; selector.after(notice);
  function visit(root) {
    if (root.nodeType === Node.TEXT_NODE) {
      if (root.parentElement?.closest('script,style,[data-language-control]')) return;
      const next = translate(root.nodeValue); if (next !== root.nodeValue) root.nodeValue = next;
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE || root.matches('script,style,[data-language-control]')) return;
    for (const attribute of ['aria-label', 'placeholder', 'alt', 'title']) {
      if (!root.hasAttribute(attribute)) continue;
      const value = root.getAttribute(attribute), next = translate(value);
      if (next !== value) root.setAttribute(attribute, next);
    }
    if (root.childNodes.length === 1 && root.firstChild.nodeType === Node.TEXT_NODE) {
      const value = root.textContent;
      const spanish = translate(value) === value && /[áéíóúñ¿¡]|\b(pendiente|pieza|proveedor|cantidad|referencia|montaje)\b/i.test(value);
      root.lang = spanish ? 'es' : 'en';
    }
    for (const node of root.childNodes) visit(node);
  }
  visit(document.body); document.title = translate(document.title);
  const observer = new MutationObserver(changes => {
    for (const change of changes) {
      if (change.type === 'characterData') visit(change.target.parentElement || change.target);
      else if (change.type === 'attributes') visit(change.target);
      else for (const node of change.addedNodes) visit(node);
    }
  });
  observer.observe(document.body, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:['aria-label','placeholder','alt','title']});
}

// Translate authored data without changing identifiers, source URLs or the original records.
export function localize(value) {
  if (Array.isArray(value)) return value.map(localize);
  if (!value || typeof value !== 'object') return value;
  const translated = {...value, ...(value.translations?.[language] || {})};
  return Object.fromEntries(Object.entries(translated).map(([key, item]) => [key, key === 'translations' ? item : localize(item)]));
}
