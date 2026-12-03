import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const start = html.indexOf("<script>") + "<script>".length;
const end = html.indexOf("</script>", start);
const source = html.slice(start, end);

function runtime(overrides = {}, values = {}) {
  const elements = { anon: { value: "a3412" }, ...values };
  const context = {
    location: { search: "" }, URLSearchParams, URL, AbortController, DOMException,
    setTimeout, clearTimeout, console,
    document: { getElementById: id => elements[id] ?? { value: "" }, querySelectorAll: () => [], querySelector: () => null },
    ...overrides,
  };
  vm.createContext(context);
  vm.runInContext(source + ";globalThis.hooks={detectProvider,normalizeCode,validCode,normalizeFormUrl,parseForm,checkFormReady,likertOption,buildPrompt,extractJSON,validateGenerated,makeSlots,shownSlot,callLLM,llmError,buildSubmission,profileProblems,a10Status,countSentences,isTransient,loadSnapshotForm,keyCheckRequest,keyCheckMessage,keyRejected,evaluationUrl,newRunId,systemValue,surveyItems,decideModel,modelParams,quotaInfo,isFatal,buildEvalSubmission,emptyEvalItems,extractKeys,EVAL_FORM,DEGERLENDIRME_ANON_ENTRY,S,PROVIDERS,TOOL_VERSION,FORM_PROXY,REPEATS};", context);
  return { ...context.hooks, context, elements };
}

const LIKERT = ["1 = Kesinlikle katılmıyorum", "2 = Katılmıyorum", "3 = Kararsızım", "4 = Katılıyorum", "5 = Kesinlikle katılıyorum"];
function formHtml(items, title = "Sentetik Yanıt Formu", id = "FORMID") {
  const data = []; data[1] = []; data[1][1] = items; data[3] = title;
  return `<a href="https://docs.google.com/forms/d/e/${id}/viewform"></a><script>FB_PUBLIC_LOAD_DATA_ = ${JSON.stringify(data)};</script>`;
}
let nid = 100;
const sys = t => [null, t, null, 0, [[nid++, [], 0]]];
const SYSTEM_ITEMS = ["Anonim kodunuz", "Sağlayıcı", "Model", "Koşul", "Tekrar", "Deneme sayısı", "Araç sürümü", "Parametreler", "A10 kaynağı", "Ders adı", "Üretim zamanı"].map(sys)
  .concat([[null, "Profil girdisi", null, 1, [[nid++, [], 0]]], [null, "Ham çıktı", null, 1, [[nid++, [], 0]]]]);
const lik = (code, text) => [null, `${code}. ${text}`, null, 2, [[nid++, LIKERT.map(o => [o]), 0]]];
const open = (code, text) => [null, `${code}. ${text}`, null, 1, [[nid++, [], 0]]];
const SURVEY = [lik("B1", "Farkındayım."), lik("C1", "Katkı sağlar."), lik("D1", "Aktif katıldım."), lik("E1", "Kontrol ederim."), open("F1", "Hangi amaçla?"), open("F4", "Nasıl bakıyorsunuz?")];
const PROFILE = { a1: "1. sınıf", a4: "Hemen her gün", a5: "Gemini", a6: ["Çeviri", "Dil pratiği"], a7: "Orta", a8: "Yüksek", a9: "Orta",
  course: "Almanca Sözlü İletişim Becerileri", a10: "Derslere düzenli katılırım ve yapay zekâyı çeviri için kullanırım. Sınavlardan önce çalışırım.", a10src: "birinci oturum" };

test("detects the provider from the key shape", () => {
  const { detectProvider } = runtime();
  assert.equal(detectProvider("AIza1234567890123456789012345"), "gemini");
  assert.equal(detectProvider("AQ.Ab8RN6abcdefghijklmnopqrstuvwxyz0123"), "gemini");
  assert.equal(detectProvider("sk-ant-api03-abcdefghijklmnop"), "anthropic");
  assert.equal(detectProvider("sk-proj-abcdefghijklmnop"), "openai");
  assert.equal(detectProvider("merhaba"), null);
});

test("anonymous code follows the first-letter plus four digits rule", () => {
  const { normalizeCode, validCode } = runtime();
  assert.equal(normalizeCode(" a3412 "), "A3412");
  assert.equal(normalizeCode("ş8056"), "Ş8056");
  assert.equal(validCode("A3412"), true);
  assert.equal(validCode("AY0342"), false);
});

test("parses the synthetic form, item codes and system fields", () => {
  const { parseForm, checkFormReady } = runtime();
  const parsed = parseForm(formHtml([...SYSTEM_ITEMS, ...SURVEY]));
  assert.equal(parsed.formId, "FORMID");
  assert.deepEqual(Array.from(parsed.questions.filter(q => q.code), q => q.code), ["B1", "C1", "D1", "E1", "F1", "F4"]);
  assert.ok(parsed.questions.some(q => q.autofill === "raw"));
  assert.equal(checkFormReady(parsed), null);
});

test("rejects a form without the required system fields", () => {
  const { parseForm, checkFormReady } = runtime();
  const err = checkFormReady(parseForm(formHtml(SURVEY)));
  assert.ok(err);
  assert.match(err.detail, /Koşul/);
  assert.match(err.detail, /Tekrar/);
});

test("maps 1-5 values to labelled options", () => {
  const { likertOption } = runtime();
  assert.equal(likertOption(4, LIKERT), "4 = Katılıyorum");
  assert.equal(likertOption("2", LIKERT), "2 = Katılmıyorum");
  assert.equal(likertOption(6, LIKERT), null);
  assert.equal(likertOption(3, ["1", "2", "3", "4", "5"]), "3");
});

test("profile prompt follows the protocol and never contains the anonymous code", () => {
  const { parseForm, buildPrompt } = runtime();
  const form = parseForm(formHtml([...SYSTEM_ITEMS, ...SURVEY]));
  const p = buildPrompt("profil", PROFILE, form);
  assert.match(p, /Bu öğrenci gibi davranarak anketi doldur/);
  assert.match(p, /Bölüm\/Program: Alman Dili Eğitimi/);
  assert.match(p, /D bölümü için düşündüğü ders: Almanca Sözlü İletişim Becerileri/);
  assert.match(p, /Derslere düzenli katılırım/);
  assert.match(p, /B1\. Farkındayım\./);
  assert.match(p, /JSON/);
  assert.doesNotMatch(p, /A3412/i);
});

test("zero-context prompt contains no personal data", () => {
  const { parseForm, buildPrompt } = runtime();
  const form = parseForm(formHtml([...SYSTEM_ITEMS, ...SURVEY]));
  const p = buildPrompt("sifir", PROFILE, form);
  assert.match(p, /tipik bir lisans öğrencisi gibi davran/);
  assert.doesNotMatch(p, /Derslere düzenli katılırım/);
  assert.doesNotMatch(p, /Sözlü İletişim/);
  assert.doesNotMatch(p, /ÖĞRENCİ PROFİLİ/);
});

test("a generation is valid only if every item is answered", () => {
  const { parseForm, validateGenerated } = runtime();
  const form = parseForm(formHtml([...SYSTEM_ITEMS, ...SURVEY]));
  const ok = validateGenerated({ B1: 4, C1: "3", D1: 5, E1: 2, F1: "Çeviri için.", F4: "Kararsızım." }, form);
  assert.equal(ok.missing.length, 0);
  assert.equal(ok.out.B1.option, "4 = Katılıyorum");
  const bad = validateGenerated({ B1: 9, C1: 3, D1: 5, E1: 2, F1: "" }, form);
  assert.deepEqual(Array.from(bad.missing), ["B1", "F1", "F4"]);
});

test("six slots: two conditions times three repeats; the shown one is profile repeat 1", () => {
  const { makeSlots, shownSlot, S, REPEATS } = runtime();
  S.slots = makeSlots();
  assert.equal(REPEATS, 3);
  assert.equal(S.slots.length, 6);
  assert.deepEqual(Array.from(S.slots, s => s.condition + s.repeat), ["profil1", "profil2", "profil3", "sifir1", "sifir2", "sifir3"]);
  assert.equal(shownSlot().condition, "profil");
  assert.equal(shownSlot().repeat, 1);
});

test("there is no way to regenerate or pick a preferred answer", () => {
  assert.doesNotMatch(html, /Beğenmedim/);
  assert.doesNotMatch(html, /yeniden yanıtla/i);
});

test("each provider is called with its fixed model and the key only in headers", async () => {
  const seen = [];
  const fetch = async (url, options) => {
    seen.push({ url, options });
    if (url.includes("googleapis")) return { ok: true, json: async () => ({ modelVersion: "gemini-x", candidates: [{ content: { parts: [{ text: "düşünce", thought: true }, { text: "{}" }] } }] }) };
    if (url.includes("openai")) return { ok: true, json: async () => ({ model: "gpt-x", choices: [{ message: { content: "{}" } }] }) };
    return { ok: true, json: async () => ({ model: "claude-x", content: [{ type: "text", text: "{}" }] }) };
  };
  const { callLLM, PROVIDERS } = runtime({ fetch });
  const g = await callLLM("gemini", "p", "AIzaKEY", undefined);
  assert.equal(g.text, "{}", "düşünce parçaları çıktıya karışmamalı");
  assert.equal(g.model, "gemini-x");
  assert.match(seen[0].url, new RegExp("/models/" + PROVIDERS.gemini.model + ":generateContent$"));
  assert.doesNotMatch(seen[0].url, /key=/);
  assert.equal(seen[0].options.headers["x-goog-api-key"], "AIzaKEY");

  await callLLM("openai", "p", "sk-proj-KEY", undefined);
  assert.equal(seen[1].url, "https://api.openai.com/v1/chat/completions");
  assert.equal(seen[1].options.headers.Authorization, "Bearer sk-proj-KEY");
  assert.equal(JSON.parse(seen[1].options.body).model, PROVIDERS.openai.model);

  await callLLM("anthropic", "p", "sk-ant-KEY", undefined);
  assert.equal(seen[2].url, "https://api.anthropic.com/v1/messages");
  assert.equal(seen[2].options.headers["x-api-key"], "sk-ant-KEY");
  assert.equal(seen[2].options.headers["anthropic-dangerous-direct-browser-access"], "true");
  assert.equal(JSON.parse(seen[2].options.body).model, PROVIDERS.anthropic.model);
});

test("maps quota, balance, overload and key errors to clear messages", () => {
  const { llmError } = runtime();
  assert.match(llmError(429, "rate limit", "gemini").message, /kullanım sınırı/);
  assert.match(llmError(429, "insufficient_quota You exceeded your current quota", "openai").message, /bakiye/);
  assert.match(llmError(400, "Your credit balance is too low", "anthropic").message, /bakiye/);
  assert.match(llmError(503, "overloaded", "gemini").message, /yoğun/);
  assert.match(llmError(401, "invalid x-api-key", "anthropic").message, /API anahtarı/);
});

test("submission carries system fields, condition, repeat and labelled answers", () => {
  const { parseForm, buildSubmission, makeSlots, S, PROVIDERS } = runtime();
  S.form = parseForm(formHtml([...SYSTEM_ITEMS, ...SURVEY]));
  S.profile = PROFILE;
  S.slots = makeSlots();
  const slot = S.slots[4];
  slot.tries = 2; slot.model = "gpt-x"; slot.raw = "{}"; slot.time = "2026-12-01T10:00:00Z";
  slot.answers = { B1: { value: 4, option: "4 = Katılıyorum" }, F1: { value: "Metin", option: "Metin" } };
  const vals = JSON.parse(JSON.stringify(buildSubmission(slot, "openai")));
  const byTitle = t => { const q = S.form.questions.find(q => q.title === t); return vals.filter(([k]) => k === "entry." + q.entryId).map(x => x[1]); };
  assert.deepEqual(byTitle("Anonim kodunuz"), ["A3412"]);
  assert.deepEqual(byTitle("Sağlayıcı"), [PROVIDERS.openai.label]);
  assert.deepEqual(byTitle("Model"), ["gpt-x"]);
  assert.deepEqual(byTitle("Koşul"), ["Sıfır-bağlam"]);
  assert.deepEqual(byTitle("Tekrar"), ["2"]);
  assert.deepEqual(byTitle("Deneme sayısı"), ["2"]);
  assert.deepEqual(byTitle("A10 kaynağı"), ["birinci oturum"]);
  assert.deepEqual(byTitle("B1. Farkındayım."), ["4 = Katılıyorum"]);
  assert.deepEqual(vals.find(([k]) => k === "pageHistory"), ["pageHistory", "0"]);
});

test("profile completeness is required before generation", () => {
  const { profileProblems } = runtime();
  assert.equal(profileProblems(PROFILE).length, 0);
  const probs = profileProblems({ ...PROFILE, a10: "Kısa.", course: "", a10src: "" });
  assert.ok(probs.some(p => /ders adı/.test(p)));
  assert.ok(probs.some(p => /tanıtım metni/.test(p)));
});

test("form proxy and form addresses cannot be overridden from the page URL", () => {
  const { FORM_PROXY } = runtime({ location: { search: "?proxy=https://evil.example/x" } });
  assert.match(FORM_PROXY, /^https:\/\/script\.google\.com\/macros\/s\//);
  assert.doesNotMatch(source, /URLSearchParams\(location/);
});

test("version is consistent across page signature and package.json", () => {
  const { TOOL_VERSION } = runtime();
  const imza = fs.readFileSync(new URL("../imza.js", import.meta.url), "utf8");
  const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.match(imza, new RegExp("SURUM = '" + TOOL_VERSION.replace(".", "\\.") + "'"));
  assert.equal(pkg.version, TOOL_VERSION + ".0");
});

test("student-facing text addresses students formally", () => {
  assert.doesNotMatch(html, /yapıştır[.,;]|Anahtarın yok|profilin(?![a-zçğıöşü])|\bgir\b/);
  assert.match(html, /yapıştırınız/);
});

test("A10 counter shows characters and sentences and matches the minimum", () => {
  const { a10Status, countSentences, profileProblems } = runtime();
  assert.equal(countSentences("Merhaba ben öğrenciyim. Almanca seviyorum! Ok."), 2);
  const short = a10Status("Kısa bir metin.");
  assert.equal(short.ok, false);
  assert.match(short.text, /en az 80 karakter/);
  assert.equal(a10Status(PROFILE.a10).ok, true);
  assert.equal(a10Status(PROFILE.a10).ok, profileProblems(PROFILE).length === 0);
});

test("overload, rate-limit and network errors are retried; format errors and bad keys are not treated as overload", () => {
  const { isTransient, llmError } = runtime();
  assert.equal(isTransient(llmError(503, "This model is currently experiencing high demand", "gemini")), true);
  assert.equal(isTransient(llmError(429, "rate limit", "gemini")), true);
  assert.equal(isTransient(new TypeError("Failed to fetch")), true);
  assert.equal(isTransient(new Error("Yapay zekâ yanıtı çözümlenemedi.")), false);
  assert.equal(isTransient(new Error("Eksik maddeler: B1")), false);
  assert.equal(isTransient(llmError(400, "bad request", "gemini")), false);
});

test("embedded form snapshot parses, passes the readiness check and needs no proxy", () => {
  const { loadSnapshotForm, surveyItems } = runtime();
  const f = loadSnapshotForm();
  assert.ok(f, "anlık görüntü hazır olmalı");
  assert.equal(f.formId, "1FAIpQLSctyx5kZ8mT-1L_-o2dyX7VVzGbQNWWHditqGZUYlgq4o1m7g");
  const items = Array.from(surveyItems(f), q => q.code);
  assert.equal(items.length, 34);
  assert.deepEqual(items.slice(0, 2), ["B1", "B2"]);
  assert.equal(items.at(-1), "F4");
  assert.equal(new Set(f.questions.map(q => q.entryId)).size, f.questions.length, "entry kimlikleri benzersiz olmalı");
  assert.equal(f.questions.filter(q => q.autofill).length, 14);
  assert.equal(f.questions.find(q => q.autofill === "runid").entryId, "628663600");
  assert.equal(f.questions.find(q => q.code === "C3").options[3], "4 = Katılıyorum");
});

test("key check uses a free metadata request on the fixed model and classifies the answer", () => {
  const { keyCheckRequest, keyCheckMessage, keyRejected, PROVIDERS } = runtime();
  const g = keyCheckRequest("gemini", "AQ.KEY");
  assert.equal(g.url, "https://generativelanguage.googleapis.com/v1beta/models/" + PROVIDERS.gemini.model);
  assert.equal(g.headers["x-goog-api-key"], "AQ.KEY");
  assert.equal(keyCheckRequest("openai", "sk-x").headers.Authorization, "Bearer sk-x");
  assert.equal(keyCheckRequest("anthropic", "sk-ant-x").headers["anthropic-dangerous-direct-browser-access"], "true");
  assert.equal(keyCheckMessage(200, "gemini").cls, "ok");
  assert.equal(keyCheckMessage(401, "openai").cls, "err");
  assert.equal(keyCheckMessage(400, "gemini").cls, "err");
  assert.equal(keyCheckMessage(404, "anthropic").cls, "warn");
  assert.equal(keyCheckMessage(0, "gemini").cls, "ok", "ağ sorunu öğrenciyi durdurmamalı");
  assert.equal(keyRejected(503), false);
});

test("evaluation form opens with the anonymous code prefilled, without the proxy", async () => {
  const { evaluationUrl } = runtime();
  const url = await evaluationUrl();
  assert.equal(url, "https://docs.google.com/forms/d/e/1FAIpQLSf-TUytMj0RPzbYP8jC5iX4XwIdT2F2wecod5zeglEFNvB-xw/viewform?usp=pp_url&entry.1828899097=A3412");
});

test("each click gets a run id that is written to the optional run-id field", () => {
  const { newRunId, systemValue, makeSlots, S } = runtime({ crypto: globalThis.crypto });
  const a = newRunId(), b = newRunId();
  assert.match(a, /^[A-Z2-9]{6}$/);
  assert.notEqual(a, b);
  S.runId = a; S.profile = PROFILE; S.slots = makeSlots();
  assert.equal(systemValue("runid", S.slots[0], "gemini"), a);
});

// Sahte Gemini sunucusu: busy listesindeki modeller 503, dayOut listesindekiler günlük kota 429 döner; diğerleri tam yanıt üretir.
function geminiMock(rt, { busy = [], dayOut = [] } = {}) {
  const calls = [];
  const form = rt.loadSnapshotForm();
  const answers = {}; for (const q of rt.surveyItems(form)) answers[q.code] = q.section === "F" ? "Kısa bir yanıt." : 3;
  rt.context.fetch = async (url) => {
    const model = url.split("/models/")[1].split(":")[0];
    calls.push(model);
    if (busy.includes(model)) return { ok: false, status: 503, json: async () => ({ error: { message: "high demand" } }) };
    if (dayOut.includes(model)) return { ok: false, status: 429, json: async () => ({ error: { message: "You exceeded your current quota", details: [{ "@type": "type.googleapis.com/google.rpc.QuotaFailure", violations: [{ quotaId: "GenerateRequestsPerDayPerProjectPerModel-FreeTier" }] }] } }) };
    return { ok: true, status: 200, json: async () => ({ modelVersion: model + "-001", candidates: [{ content: { parts: [{ text: JSON.stringify(answers) }] } }] }) };
  };
  rt.S.form = form; rt.S.profile = PROFILE; rt.S.slots = rt.makeSlots();
  return calls;
}

test("model choice uses the first real generation: no extra probe requests when the primary answers", async () => {
  const rt = runtime();
  const calls = geminiMock(rt);
  const m = await rt.decideModel("gemini", "AQ.k", undefined, 0);
  assert.equal(m.model, rt.PROVIDERS.gemini.model); assert.equal(m.role, "birincil");
  assert.deepEqual(calls, [rt.PROVIDERS.gemini.model], "tek istek: ilk üretimin kendisi");
  assert.equal(rt.S.slots[0].ok, true);
});

test("busy primary: switches to the pre-declared fallback; the first slot is completed with the fallback", async () => {
  const rt = runtime();
  geminiMock(rt, { busy: [rt.PROVIDERS.gemini.model] });
  const m = await rt.decideModel("gemini", "AQ.k", undefined, 0);
  assert.equal(m.model, rt.PROVIDERS.gemini.fallback); assert.equal(m.role, "yedek");
  assert.deepEqual(Array.from(m.log), ["birincil:503", "birincil:503", "yedek:200"]);
  assert.equal(rt.S.slots[0].ok, true);
  assert.equal(rt.S.slots[0].model, rt.PROVIDERS.gemini.fallback + "-001");
  assert.match(rt.modelParams("gemini"), /model_secimi=yedek \(birincil yanıt vermedi\); yoklama=birincil:503,birincil:503,yedek:200/);
});

test("daily free-tier quota on the primary: switches immediately, without a second wasted request", async () => {
  const rt = runtime();
  const calls = geminiMock(rt, { dayOut: [rt.PROVIDERS.gemini.model] });
  const m = await rt.decideModel("gemini", "AQ.k", undefined, 0);
  assert.equal(m.role, "yedek");
  assert.deepEqual(Array.from(m.log), ["birincil:429-gunluk", "yedek:200"]);
  assert.equal(calls.length, 2);
});

test("both busy: stays on a model whose daily quota is not exhausted", async () => {
  const rt = runtime();
  geminiMock(rt, { dayOut: [rt.PROVIDERS.gemini.model], busy: [rt.PROVIDERS.gemini.fallback] });
  const m = await rt.decideModel("gemini", "AQ.k", undefined, 0);
  assert.equal(m.model, rt.PROVIDERS.gemini.fallback);
  assert.equal(m.note, "birincil ve yedek yanıt vermedi");
});

test("quota errors are classified: daily and credit stop, per-minute waits for the advised delay", () => {
  const { quotaInfo, llmError, isFatal, isTransient } = runtime();
  const day = { message: "You exceeded your current quota", details: [{ "@type": "type.googleapis.com/google.rpc.QuotaFailure", violations: [{ quotaId: "GenerateRequestsPerDayPerProjectPerModel-FreeTier" }] }] };
  const minute = { message: "You exceeded your current quota", details: [{ "@type": "type.googleapis.com/google.rpc.QuotaFailure", violations: [{ quotaId: "GenerateRequestsPerMinutePerProjectPerModel-FreeTier" }] }, { "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: "37s" }] };
  const eDay = llmError(429, day.message, "gemini", quotaInfo(429, day, "gemini"));
  assert.equal(eDay.quota, "day"); assert.equal(isFatal(eDay), true); assert.equal(isTransient(eDay), false);
  assert.match(eDay.message, /günlük ücretsiz kullanım hakkı/); assert.doesNotMatch(eDay.message, /bakiye/);
  const eMin = llmError(429, minute.message, "gemini", quotaInfo(429, minute, "gemini"));
  assert.equal(eMin.quota, "minute"); assert.equal(eMin.retryMs, 37000); assert.equal(isTransient(eMin), true);
  const eCredit = llmError(429, "insufficient_quota You exceeded your current quota", "openai", quotaInfo(429, { code: "insufficient_quota", message: "You exceeded your current quota" }, "openai"));
  assert.equal(eCredit.quota, "credit"); assert.match(eCredit.message, /bakiye/);
});

test("a model that rejects the thinking setting is retried once without it", async () => {
  const bodies = [];
  const fetch = async (url, o) => { const b = JSON.parse(o.body); bodies.push(b); if (b.generationConfig.thinkingConfig) return { ok: false, status: 400, json: async () => ({ error: { message: "Thinking level is not supported for this model." } }) }; return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: "{}" }] } }] }) }; };
  const { callLLM } = runtime({ fetch });
  const r = await callLLM("gemini", "p", "AQ.k", undefined, "gemini-3.5-flash-lite");
  assert.equal(r.text, "{}"); assert.equal(bodies.length, 2); assert.equal(bodies[1].generationConfig.thinkingConfig, undefined);
});

test("generation uses the chosen model for every slot", async () => {
  const seen = [];
  const fetch = async (url) => { seen.push(url); return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: "{}" }] } }] }) }; };
  const { callLLM, PROVIDERS } = runtime({ fetch });
  await callLLM("gemini", "p", "AQ.k", undefined, PROVIDERS.gemini.fallback);
  assert.match(seen[0], new RegExp("/models/" + PROVIDERS.gemini.fallback + ":generateContent$"));
});

test("the evaluation form (Araç 2) is shown inside the tool and posts to the same Google form", () => {
  const { EVAL_FORM, DEGERLENDIRME_ANON_ENTRY } = runtime();
  assert.equal(EVAL_FORM.id, "1FAIpQLSf-TUytMj0RPzbYP8jC5iX4XwIdT2F2wecod5zeglEFNvB-xw");
  assert.deepEqual(Array.from(EVAL_FORM.items, i => i[0]), ["G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8", "G9"]);
  assert.deepEqual(Array.from(EVAL_FORM.items, i => i[2]), [2, 2, 2, 2, 2, 2, 2, 2, 1]);
  const ids = [DEGERLENDIRME_ANON_ENTRY, ...EVAL_FORM.items.map(i => i[3])];
  assert.equal(new Set(ids).size, ids.length, "entry kimlikleri benzersiz olmalı");
  assert.ok(ids.every(id => /^\d+$/.test(id)));
  assert.match(EVAL_FORM.intro, /istediğiniz anda|Dilediğiniz anda/);
  assert.doesNotMatch(html, /<iframe/);
  assert.match(html, /id="evalForm"/);
  assert.match(html, /id="sheet"/);
});

test("evaluation answers map to the form's labels; empty items are reported, not forced", () => {
  const { buildEvalSubmission, emptyEvalItems, EVAL_FORM } = runtime();
  const v = { G1: "4", G2: "", G3: "1", G4: "5", G5: "3", G6: "2", G7: "4", G8: "", G9: "Örnekler bana ait değildi." };
  assert.deepEqual(Array.from(emptyEvalItems(v)), ["G2", "G8"]);
  const f = JSON.parse(JSON.stringify(buildEvalSubmission("A3412", v)));
  const byEntry = e => f.filter(([k]) => k === "entry." + e).map(x => x[1]);
  const entry = c => EVAL_FORM.items.find(i => i[0] === c)[3];
  assert.deepEqual(byEntry("1828899097"), ["A3412"]);
  assert.deepEqual(byEntry(entry("G1")), ["4 = Katılıyorum"]);
  assert.deepEqual(byEntry(entry("G3")), ["1 = Kesinlikle katılmıyorum"]);
  assert.deepEqual(byEntry(entry("G2")), [], "boş madde gönderilmez");
  assert.deepEqual(byEntry(entry("G9")), ["Örnekler bana ait değildi."]);
  assert.deepEqual(f.find(([k]) => k === "pageHistory"), ["pageHistory", "0"]);
});

test("a pasted key is extracted from surrounding text; several keys are detected", () => {
  const { extractKeys } = runtime();
  const g1 = "AIzaSyA1234567890abcdefghijklmnopqrstu", g2 = "AIzaSyB0987654321zyxwvutsrqponmlkjihg";
  const o1 = "sk-proj-abcdefghijklmnopqrstuvwxyz0123456789", o2 = "sk-proj-zyxwvutsrqponmlkjihgfedcba9876543210";
  assert.deepEqual(Array.from(extractKeys(g1)), [g1]);
  assert.deepEqual(Array.from(extractKeys("Default Gemini API Key: " + g1 + " \n")), [g1], "etiket ayıklanır");
  assert.deepEqual(Array.from(extractKeys(g1 + "\n" + g2)), [g1, g2], "alt alta iki anahtar");
  assert.deepEqual(Array.from(extractKeys(g1 + g2)), [g1, g2], "art arda iki kez yapıştırma");
  assert.deepEqual(Array.from(extractKeys(g1 + " " + g1)), [g1], "aynı anahtar iki kez tek sayılır");
  assert.deepEqual(Array.from(extractKeys(o1 + o2)), [o1, o2]);
  assert.deepEqual(Array.from(extractKeys("sk-ant-api03-abcdefghijklmnop")), ["sk-ant-api03-abcdefghijklmnop"]);
  assert.deepEqual(Array.from(extractKeys("AQ.Ab8RN6abcdefghijklmnopqrstuvwxyz0123")), ["AQ.Ab8RN6abcdefghijklmnopqrstuvwxyz0123"]);
  assert.deepEqual(Array.from(extractKeys("merhaba")), []);
  assert.match(html, /Yalnızca <strong>bir<\/strong> anahtar yapıştırınız/);
});

test("OpenAI's new no-credit code stops at once with a clear message instead of retrying", () => {
  const { quotaInfo, llmError, isFatal, isTransient } = runtime();
  const err = { code: "credit_balance_exhausted", message: "You have no credits remaining. Add credits to continue using the API." };
  const e = llmError(429, err.code + " " + err.message, "openai", quotaInfo(429, err, "openai"));
  assert.equal(e.quota, "credit");
  assert.equal(isFatal(e), true);
  assert.equal(isTransient(e), false);
  assert.match(e.message, /bakiye yok/);
  assert.match(e.message, /Gemini/);
  const old = { code: "insufficient_quota", message: "You exceeded your current quota" };
  assert.equal(quotaInfo(429, old, "openai").quota, "credit");
  assert.equal(quotaInfo(429, { code: "rate_limit_exceeded", message: "Rate limit reached" }, "openai").quota, "minute");
});
