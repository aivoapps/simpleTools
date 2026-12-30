// Aivo application locale • generated from the shared Studio factory
(function installApplicationLocale(createEngine, config, translations) {
    "use strict";
    const root = document.documentElement;
    if (root.dataset.aivoLocale !== "application") throw Error("Expected data-aivo-locale=application");
    const engine = createEngine({
        application:true,
        readDictionary: tag => translations[tag.toLowerCase()]
    });
    const key = "aivo.locale.v1." + config.id;
    const rows = config.languages;
    const match = tag => rows.find(row => row.tag.toLowerCase() === tag?.toLowerCase());
    const initial = match(config.defaultLanguage);
    const mobile = window.aivoMobileChannel && window.AivoMobile?.localisation;
    const canChoose = !mobile && config.selector && rows.length > 1;
    const controls = [...document.querySelectorAll("select[data-aivo-language]")];
    const readSaved = () => {
        try { return match(localStorage.getItem(key)); } catch { return undefined; }
    };
    let revision = 0, updating = false;
    let resolveReady;
    const ready = new Promise(resolve => { resolveReady = resolve; });
    async function apply(value) {
        const {tag,direction} = value;
        const current = engine.current();
        if (current?.locale === tag && current.direction === direction && !updating) return;
        updating = true;
        const token = ++revision;
        await engine.apply({locale:tag, tag, direction, displayName:match(tag)?.name || tag});
        if (token !== revision) return;
        updating = false;
        for (const picker of controls) picker.value = tag;
        resolveReady(engine.current());
    }
    function select(tag) {
        const row = match(tag);
        if (!canChoose || !row) return;
        try { localStorage.setItem(key,row.tag); } catch { /* Session-only selection. */ }
        void apply(row);
    }
    const api = Object.freeze({current:engine.current, onChange:engine.onChange, text:engine.text, ready});
    const namespace = window.Aivo ??= {};
    Object.defineProperty(namespace, "locale", {value:api, enumerable:true});
    for (const picker of controls) {
        picker.hidden = !canChoose;
        if (canChoose) engine.bindPicker(picker, {
            locale:initial.tag,
            languages:rows.map(row => ({locale:row.tag,displayName:row.name || row.tag}))
        }, select);
    }
    if (mobile) {
        // The host may select a language the plugin does not translate. Keep its tag and direction.
        let received = false;
        mobile.onChange(value => { received = true; void apply(value); });
        mobile.current().then(value => {
            if (!received) void apply(value.tag === "und" && !match("und") ? initial : value);
        }, () => { if (!received) void apply(initial); });
    } else {
        void apply((canChoose && readSaved()) || initial);
        if (canChoose) window.addEventListener("storage", event => {
            if (event.key === key) void apply(match(event.newValue) || initial);
        });
    }
})(function createAivoLocalisation({readDictionary, application = false, defaultFontOrigin} = {}) {
    let current, messages = {}, fallback = {}, generation = 0, observer, templates = [];
    const textSources = new WeakMap(), attributes = new WeakMap(), callbacks = new Set(), installedFonts = new Map();
    const chromeAttributes = ["title", "aria-label", "placeholder", "alt"];
    const content = "script,style,code,pre,textarea,[contenteditable],[data-l10n-content]";
    const control = /\{([A-Za-z0-9_]+)\}/g;
    const lookup = key => Object.hasOwn(messages, key) ? messages[key] : Object.hasOwn(fallback, key) ? fallback[key] : key;
    function text(key, values = {}) {
        return lookup(key).replace(control, (original, name) => Object.hasOwn(values, name) ? "\u2068" + String(values[name]) + "\u2069" : original);
    }
    function matchChrome(key) {
        const exact = lookup(key);
        if (exact !== key || key.length > 2000) return exact;
        for (const template of templates) {
            const match = template.pattern.exec(key);
            if (match) return text(template.key, Object.fromEntries(template.names.map((name, i) => [name, match[i + 1]])));
        }
        return key;
    }
    function chromeTemplates() {
        const escape = value => value.replace(/[.*+?^$\{\}()|[\]\\]/g,"\\$&");
        return Object.keys(messages).filter(key => messages[key] !== key && key.includes("{") && key.length < 400).map(key => {
            const names = [], parts = [];
            let index = 0;
            for (const item of key.matchAll(control)) {
                names.push(item[1]);
                parts.push(escape(key.slice(index,item.index)), "(.+?)");
                index = item.index + item[0].length;
            }
            parts.push(escape(key.slice(index)));
            if (!names.length || names.length > 6 || /^\{[^}]+\}.*\{[^}]+\}$/.test(key)) return null;
            return {key,names,pattern:new RegExp("^" + parts.join("") + "$")};
        }).filter(Boolean);
    }
    function translateNode(node) {
        const element = node.parentElement;
        if (!element || element.closest(content) || element.closest("[data-l10n]")) return;
        const previous = textSources.get(node);
        const original = previous && previous.result === node.data ? previous.original : node.data;
        const key = original.trim().replace(/\s+/g, " ");
        if (!key) return;
        const translation = matchChrome(key);
        const result = translation === key ? original : original.replace(/\S(?:[\s\S]*\S)?/, () => translation);
        textSources.set(node, {original, result});
        if (node.data !== result) node.data = result;
    }
    function translateAttributes(element) {
        if (element.matches("script,style,code,pre") || element.parentElement?.closest("[data-l10n-content]")) return;
        const current = attributes.get(element) ?? {};
        for (const name of chromeAttributes) {
            const value = element.getAttribute(name);
            if (value === null && !element.hasAttribute("data-l10n-" + name)) continue;
            const previous = current[name];
            const original = previous?.result === value ? previous.original : value ?? "";
            const explicit = element.getAttribute("data-l10n-" + name);
            const result = explicit ? text(explicit) : document.documentElement.hasAttribute("data-l10n-chrome") ? matchChrome(original) : original;
            current[name] = {original, result};
            if (value !== result) element.setAttribute(name, result);
        }
        attributes.set(element, current);
    }
    function render(root) {
        const elements = [root, ...root.querySelectorAll("[data-l10n],[data-l10n-title],[data-l10n-aria-label],[data-l10n-placeholder],[data-l10n-alt]")];
        for (const element of elements) {
            const key = element.dataset.l10n;
            if (key && !element.closest(content)) {
                const result = text(key);
                if (element.textContent !== result) element.textContent = result;
            }
            translateAttributes(element);
        }
        if (!document.documentElement.hasAttribute("data-l10n-chrome")) return;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
        for (let node = walker.currentNode; node; node = walker.nextNode()) {
            if (node.nodeType === Node.TEXT_NODE) translateNode(node);
            else translateAttributes(node);
        }
    }
    async function dictionary(locale) {
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(locale)) return {};
        try {
            if (readDictionary) return readDictionary(locale) ?? {};
            const response = await fetch(new URL("locales/" + locale + ".json", location.origin + "/"), { cache: "no-cache" });
            if (!response.ok) return {};
            const value = await response.json();
            return value && typeof value === "object" && !Array.isArray(value) ?
                Object.fromEntries(Object.entries(value).filter(([, message]) => typeof message === "string")) : {};
        } catch { return {}; }
    }
    function keyFields(value) { return [...value.matchAll(control)].map(match => match[1]).sort().join("|"); }
    async function pluginMessages(locale) {
        const english = await dictionary("en");
        const locales = [];
        for (let id = locale; id && id.toLowerCase() !== "en";) {
            locales.unshift(id);
            const point = id.lastIndexOf("-");
            id = point < 0 ? "" : id.slice(0, point);
        }
        // Filter each layer before merging so an invalid regional value cannot mask its parent.
        const selected = Object.create(null);
        for (const layer of await Promise.all(locales.map(dictionary))) {
            for (const [key,value] of Object.entries(layer)) {
                if (typeof value === "string" && value.trim() &&
                    keyFields(Object.hasOwn(english,key) ? english[key] : key) === keyFields(value))
                    selected[key] = value;
            }
        }
        return [english, selected];
    }
    async function apply(profile, { plugin = false, fontOrigin = defaultFontOrigin } = {}) {
        if (!profile || !["ltr","rtl"].includes(profile.direction) || typeof profile.locale !== "string") return;
        const next = ++generation;
        const root = document.documentElement;
        if (!root) {
            document.addEventListener("DOMContentLoaded", () => apply(profile, {plugin, fontOrigin}), {once:true});
            return;
        }
        const inherit = application || !plugin || root.getAttribute("data-aivo-locale") === "inherit";
        const bundled = (application || plugin) && inherit ? pluginMessages(profile.locale) : Promise.resolve([{}, profile.messages ?? {}]);
        const fonts = [];
        if (inherit && typeof FontFace === "function") {
            for (const item of profile.fonts ?? []) {
                if (typeof item.url !== "string" || !item.url.startsWith(fontOrigin + "/")) continue;
                if (!installedFonts.has(item.url)) {
                    const font = new FontFace(item.family, "url(" + JSON.stringify(item.url) + ")", { weight: String(item.weight) });
                    document.fonts.add(font);
                    installedFonts.set(item.url, font.load().catch(() => {}));
                }
                fonts.push(installedFonts.get(item.url));
            }
        }
        const [baseline, selected] = await bundled;
        if (fonts.length) await Promise.race([Promise.all(fonts), new Promise(resolve => setTimeout(resolve, 1500))]);
        if (next !== generation) return;
        fallback = baseline;
        messages = selected;
        templates = chromeTemplates();
        const safe = { ...profile };
        delete safe.messages;
        delete safe.languages;
        safe.fallbackFonts = Object.freeze([...(profile.fallbackFonts ?? [])]);
        safe.fonts = Object.freeze((profile.fonts ?? []).map(font => Object.freeze({...font})));
        current = Object.freeze(safe);
        if (inherit) {
            root.lang = profile.locale;
            root.dir = profile.direction;
            if (profile.fontFamily) {
                const quoted = name => /^(sans-serif|serif|monospace|system-ui)$/.test(name) ? name : JSON.stringify(name);
                const family = [profile.fontFamily, ...(profile.fallbackFonts ?? [])].map(quoted).join(", ");
                root.style.setProperty("--aivo-font", family);
                root.style.setProperty("--aivo-font-size", profile.fontSize + "px");
                root.style.setProperty("--aivo-line", String(profile.lineHeight));
                root.style.fontFamily = family;
                root.style.fontSize = profile.fontSize + "px";
                root.style.lineHeight = String(profile.lineHeight);
            }
            render(root);
            if (!observer) {
                observer = new MutationObserver(records => {
                    for (const record of records) {
                        if (record.type === "characterData") {
                            if (root.hasAttribute("data-l10n-chrome")) translateNode(record.target);
                        } else if (record.type === "attributes") {
                            translateAttributes(record.target);
                        } else {
                            for (const node of record.addedNodes) {
                                if (node.nodeType === Node.ELEMENT_NODE) render(node);
                                else if (node.nodeType === Node.TEXT_NODE && root.hasAttribute("data-l10n-chrome")) translateNode(node);
                            }
                        }
                    }
                });
                observer.observe(root, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:chromeAttributes});
            }
        }
        for (const callback of callbacks) {
            try { callback(current); } catch (error) { console.error(error); }
        }
        document.dispatchEvent(new CustomEvent(application ? "aivo-application-languagechange" : "aivo-languagechange",
            {detail:current}));
    }
    function bindPicker(select, profile, change) {
        const previous = select.onchange;
        select.replaceChildren(...(profile.languages ?? []).map(language => {
            const option = new Option(language.displayName, language.locale);
            option.setAttribute("data-l10n-content", "");
            option.lang = language.locale;
            option.dir = "auto";
            return option;
        }));
        select.value = profile.locale;
        if (!previous) select.onchange = () => change(select.value);
    }
    return {
        apply, text, bindPicker,
        current: () => current,
        onChange(callback) {
            if (typeof callback !== "function") throw new TypeError("Language listener must be a function.");
            callbacks.add(callback);
            if (current) callback(current);
            return () => callbacks.delete(callback);
        }
    };
},{"id":"org.example.basecamp.shell","defaultLanguage":"en","selector":true,"languages":[{"tag":"en","direction":"ltr","name":"English"},{"tag":"ar","direction":"rtl","name":"العربية"}]},JSON.parse("{\"ar\":{\"title\":\"دفتر الرحلات\",\"home\":\"الدليل\",\"kit\":\"قائمة الأمتعة\",\"log\":\"سجل المشي\",\"homeHint\":\"خطط للمسار وجهز أمتعتك وسجل رحلتك.\",\"kitHint\":\"خذ الماء والخريطة ومعطف المطر. ماذا ستأخذ أيضاً؟\",\"logHint\":\"سجل المسافة ومحطتك المفضلة.\",\"note\":\"ملاحظة محلية\",\"unavailable\":\"افتح التطبيق المجمّع في AivoAPK.\",\"name.solo\":\"رحلتي الفردية\",\"name.home\":\"دليل الرحلات\",\"name.kit\":\"معدات الرحلات\",\"name.log\":\"سجل الرحلات\",\"trip\":\"اسم الرحلة\",\"plan\":\"التخطيط\",\"journal\":\"اليوميات\",\"solo\":\"ملاحظات\",\"back\":\"رجوع\",\"start\":\"لا توجد صفحة سابقة في هذه المنطقة.\",\"send\":\"فتح الملاحظات في اليوميات\",\"soloHint\":\"سجل مشاهداتك وذكرياتك.\",\"nextKit\":\"عرض قائمة الأمتعة\",\"nextLog\":\"عرض سجل المشي\",\"nextHome\":\"عرض الدليل\",\"nextSolo\":\"عرض الملاحظات\",\"plugin.name\":\"Basecamp Shell\",\"menu\":\"القائمة\",\"navigation\":\"التنقل في الرحلة\",\"close\":\"إغلاق\"},\"en\":{\"title\":\"Trail journal\",\"home\":\"Guide\",\"kit\":\"Packing list\",\"log\":\"Walk log\",\"homeHint\":\"Plan a route, check your gear and record the walk.\",\"kitHint\":\"Pack water, a map and a rain layer. What else will you bring?\",\"logHint\":\"Record your distance and a favourite stop.\",\"note\":\"Local note\",\"unavailable\":\"Open the grouped Custom release in AivoAPK.\",\"name.solo\":\"Trail Solo\",\"name.home\":\"Trail Guide\",\"name.kit\":\"Trail Kit\",\"name.log\":\"Trail Log\",\"trip\":\"Trip name\",\"plan\":\"Plan\",\"journal\":\"Journal\",\"solo\":\"Field notes\",\"back\":\"Back\",\"start\":\"No earlier page in this region.\",\"send\":\"Open field notes in Journal\",\"soloHint\":\"Record a sighting or sketch out a memory.\",\"nextKit\":\"View packing list\",\"nextLog\":\"View walk log\",\"nextHome\":\"View guide\",\"nextSolo\":\"View field notes\",\"plugin.name\":\"Basecamp Shell\",\"menu\":\"Menu\",\"navigation\":\"Trail navigation\",\"close\":\"Close\"}}"));
