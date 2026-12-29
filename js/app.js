import { cars, shown, show as showCar, car, parts, procedures, jobs, menu, checks, safety, toolbox, places, circuits, colors, areas, files, first, pathsFile, sideName } from './car.js';
import { createViewer } from './viewer.js';
import { store, savedIn, connect } from './saved.js';

const $ = id => document.getElementById(id);
if (car.profilePage) {
  const link = document.createElement('a');
  link.id = 'vehicle-profile';
  link.href = shown.at + car.profilePage;
  link.textContent = 'Ficha y fuentes';
  $('sections').append(link);
}
if (car.notice) {
  const notice = document.createElement('aside');
  notice.id = 'vehicle-notice';
  notice.textContent = car.notice;
  document.body.append(notice);
}
const el = (tag, props, ...kids) => { const { on, ...rest } = props || {}; const e = Object.assign(document.createElement(tag), rest); if (on) e.addEventListener('click', on); e.append(...kids.filter(k => k != null && k !== false)); return e; };
// everything saved about one job, or about all of them. The chosen side of the car alone doesn't count as progress
const saved = (job, sides) => store.keys().filter(k => { const m = /^(at|check|done|version|also|side)-([^/@]+)/.exec(k); return m && (!job || m[2] === job) && (sides || m[1] !== 'side'); });
const clearProgress = job => saved(job, true).forEach(k => store.set(k, null));
const arrow = () => { const s = document.createElement('span'); s.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="3"/></svg>`; return s.firstChild; };
let view, screen = () => {}, live = {}, area = 'bay';

// ---- areas of the car, and their model files
const areaOf = id => parts[id].area || files[parts[id].file]?.area || 'bay';
// where a step takes place: its own `area`, else where its part is, unless the job shows that part in its own area
const areaFor = (job, s) => s.area || s.part && !(job.shows || []).includes(s.part) && areaOf(s.part) || job.area || 'bay';
const here = new Set(), got = {}, fileOf = id => parts[id].file || 'base'; // files that are in, and how many bytes of each have come
let turn = 0, waiting = false, tell = () => {}, tellCar = () => {}; // these keep the note about loading up to date: for a job, and for the whole car
const count = k => n => { got[k] = n; tell(); tellCar(); }, inMB = keys => (keys.reduce((a, k) => a + (got[k] || 0), 0) / 1048576).toFixed(1) + ' MB';
const bring = k => view.add(k, count(k)).then(() => { here.add(k); bodyButtons(); });
// run `then` once these files are in: at once if they are, otherwise when they have loaded and the user is still on this screen
function when(keys, name, then) {
  const mine = ++turn, note = $('load'); note.hidden = true; waiting = false; if (!view) return; const miss = keys.filter(k => !here.has(k)); if (!miss.length) return then();
  tell = () => { if (mine === turn) note.textContent = `Loading ${name.toLowerCase()}, ${inMB(miss)}`; }; note.hidden = false; waiting = true; tell();
  Promise.all(miss.map(bring)).then(() => { if (mine !== turn) return; note.hidden = true; waiting = false; then(); })
    .catch(e => { console.error(e); if (mine !== turn) return; tell = () => {}; note.replaceChildren(`The ${name.toLowerCase()} didn’t load. `, el('button', { textContent: 'Try again', on: () => when(keys, name, then) })); });
}
// the model files a job works with; what is in others goes faint when it is in the way
const using = (job, a) => [...(a === 'bay' || (job.area || 'bay') === 'bay' ? ['base'] : []), ...filesOf(job)];
// those, and the files of every part that this screen of the job shows or takes its place from
const needs = (job, a, s = {}) => [...new Set([...using(job, a), ...[job, s].flatMap(o => [o.part, ...['shows', 'with', 'fits', 'removes', 'seeThrough'].flatMap(k => o[k] || []), ...Object.keys(o.was || {})]).filter(id => parts[id]).map(fileOf)])];
// load the whole car while the user looks around: what is seen first comes first. Two more files download while one is built.
// Parts that aren't on the car wait until a job needs them
let busy = false;
async function rest() {
  if (busy) return; busy = true; const free = () => browsing() && !waiting, note = $('load'), all = Object.keys(files);
  const due = () => [...new Set([...first, ...all])].filter(k => !here.has(k) && Object.keys(parts).some(id => fileOf(id) === k && !absent(id))), list = due();
  for (const [i, k] of list.entries()) {
    tellCar = () => { if (free()) { note.hidden = false; note.textContent = `Loading ${files[k].name}, ${inMB([k])}`; } };
    tellCar(); for (const n of list.slice(i + 1, i + 3)) view.fetch(n, count(n)).catch(() => {});
    try { await bring(k); if (browsing() && first.includes(k)) view.refit(!i); } catch (e) { console.error(e); } if (free()) note.hidden = true;
  }
  busy = false; tellCar = () => {}; if (browsing()) view.refit();
  if (due().some(k => !list.includes(k))) return rest(); // a part has been put on the car in the meantime
  if (free() && list.some(k => !here.has(k))) { note.hidden = false; note.replaceChildren('Part of the car didn’t load. ', el('button', { textContent: 'Try again', on: rest })); }
}

// ---- jobs: base procedures plus the extras the user ticked
const extras = id => (store.get('also-' + id) || []);
// a job, or one cause of a job that starts with checks: 'mirrors' or 'mirrors/wornActuator'
const root = id => id.split('/')[0];
function jobOf(id) { const [j, end] = id.split('/'), job = jobs[j]; if (!end) return job; const e = checks[j].ends[end]; return { ...job, also: null, related: null, procedures: [], parts: [], ...e, end: e }; }
// on a job that is done on one side at a time, each side has its own progress
const sideOf = id => jobOf(id).side ? sideFor(undefined, jobOf(id).side) : (jobOf(id).sides ? store.get('side-' + root(id)) || 'driver' : undefined);
// a check, an end or a step can name its own side; 'both' shows both
const sideFor = (own, side) => side === 'both' ? undefined : side || own;
const isDone = j => !!(store.get('done-' + j) || store.get('done-' + j + '@passenger'));
// ---- the user's own car, kept apart from the progress in jobs, so a reset leaves it alone.
// One value per place, 'fit-<place>': { option, since }, so that two browsers never overwrite each other's places. `option` is '' for what the car came with, `since` is there if a job put the part on
const jobInstalls = j => [jobs[j], ...Object.values(checks[j]?.ends || {})].map(x => x?.installs).filter(Boolean);
const fitted = place => store.get('fit-' + place)?.option || '';
const setFitted = (place, option, since, t) => store.set('fit-' + place, { option, ...(since && { since }) }, t);
// once: before this list, a part was on the car if its job was done, in the version the user chose
if (!store.get('moved')) {
  const from = (j, x) => { if (!x?.installs) return; const [place, option] = x.installs.split('/'); if (!store.get('fit-' + place)) setFitted(place, option, store.get('done-' + j), 1); };
  for (const j in jobs) if (isDone(j)) from(j, checks[j] ? checks[j].ends[store.get('version-' + j)] : jobs[j]);
  store.set('moved', true, 1);
}
// finished jobs, newest first: 'log-<time>': { job, side }. A reset leaves them alone too
const finished = () => store.keys().filter(k => k.startsWith('log-')).map(k => ({ k, at: +k.slice(4), ...store.get(k) })).filter(l => jobs[root(l.job || '')]).sort((a, b) => b.at - a.at);
// notes the user wrote on a step, newest first: 'note-<time>': { text, step, part, job, side }. A step is known by its words and its part, so a note shows in every job that has the step
const notes = () => store.keys().filter(k => k.startsWith('note-')).map(k => ({ k, at: +k.slice(5), ...store.get(k) })).filter(n => n.text).sort((a, b) => b.at - a.at);
const noteOn = s => notes().find(n => n.step === s.do && n.part === (s.named || s.part || null) && n.side === (s.side || null));
// a part tried on for a look counts as on the car, but isn't saved: { place, option }, option '' for what the car came with
let trying = null;
function asTried(id, f) { const was = trying, [place, option] = id.split('/'); trying = { place, option }; try { return f(); } finally { trying = was; } }
const optionAt = place => trying?.place === place ? trying.option : fitted(place);
const onCar = id => { const [place, option] = id.split('/'), now = optionAt(place); return option === 'now' ? !now : !!now && (!option || now === option); };
// what on the car an option can't be together with: [[name, why]]
const nameAt = id => { const [k, o] = id.split('/'); return `${places[k].name} (${places[k].options[o] || places[k].now})`; };
const clashing = id => {
  const [place, option] = id.split('/'), me = place + '/' + (option || 'now'), out = [];
  for (const k in places) for (const [o, list] of Object.entries(places[k].clashes || {})) for (const [other, why] of Object.entries(list)) { const own = k + '/' + o, match = own === me ? other : other === me ? own : null; if (match && onCar(match)) out.push([nameAt(match), why]); }
  return out;
};
const clashNotes = id => clashing(id).map(([name, why]) => el('p', { className: 'clash' }, el('b', { textContent: `Doesn’t fit with ${name}. ` }), why));
// the jobs that have other steps, or other parts in them, with this option than with what the car came with
function changedJobs(id) {
  const [place, option] = id.split('/'), was = trying, look = o => { trying = { place, option: o }; return Object.keys(jobs).map(j => JSON.stringify([pointless(j), allProcs(j).flatMap(p => stepsFor(p, j).map(s => [p, s.i, s.part, s.with, s.removes, s.fits]))])); };
  const before = look(''), after = look(option); trying = { place, option }; const lost = Object.keys(jobs).filter(pointless); trying = was;
  const list = Object.keys(jobs).filter((j, i) => before[i] !== after[i] && !jobInstalls(j).some(f => root(f) === place));
  return { changed: list.filter(j => !lost.includes(j)), lost: list.filter(j => lost.includes(j)) };
}
// a job with `ends` and no checks before them is a choice: which version of the part the user has
const choice = j => checks[j] && !checks[j].start;
const procs = list => (list || []).flatMap(p => typeof p === 'string' ? p : onCar(p.ifFitted) ? p.proc || p.file : []);
// ---- where a part gives way to another: its own `until`, a part that `replaces` it, or a mod that `takesOff` it. { part: [place or option] }
const replacing = Object.keys(parts).filter(id => parts[id].replaces), givesWay = {}, taken = {};
const add = (to, id, q) => (to[id] ||= []).push(q);
for (const id in parts) if (parts[id].until) add(givesWay, id, parts[id].until);
for (const id of replacing) if (typeof parts[id].spare === 'string') for (const old of parts[id].replaces) add(givesWay, old, parts[id].spare);
for (const k in places) for (const [o, list] of Object.entries(places[k].takesOff || {})) for (const id of list) { add(givesWay, id, k + '/' + o); add(taken, id, k + '/' + o); }
// a job that fits something starts with the car as it was before
const own = (q, j) => !!j && jobInstalls(j).some(f => root(f) === root(q)), on = (list, j) => !!list && list.some(q => !own(q, j) && onCar(q));
const absent = (id, j) => { const { spare } = parts[id]; return spare === true || !!spare && (own(spare, j) || !onCar(spare)) || on(givesWay[id], j); };
// off the car for good, with nothing in its place
const gone = (id, j) => on(taken[id], j);
// ---- steps name the part the car came with. If another one sits in its place now (`replaces`), they show that one: { old: new }
const swaps = j => Object.fromEntries(replacing.filter(id => !absent(id, j)).flatMap(id => parts[id].replaces.map(old => [old, id])));
function current(o, j) {
  const to = swaps(j), id = k => to[k] || k; if (!Object.keys(to).length && !Object.keys(taken).some(p => gone(p, j))) return o; const out = { ...o };
  if (o.part) { out.part = id(o.part); out.named = o.part; } for (const k of ['with', 'removes', 'fits', 'seeThrough']) if (o[k]) out[k] = o[k].map(id).filter(p => !gone(p, j));
  if (o.pose) out.pose = [o.pose].flat().map(q => ({ ...q, parts: q.parts.map(id) })); return out;
}
// the steps of a procedure for the car as it is: those at a part that is gone for good drop out
const stepsFor = (p, j) => procedures[p].steps.map((s, i) => ({ ...current(s, j), i })).filter(s => !s.part || !gone(s.part, j));
// a job on a part that is gone has nothing left to do
const pointless = j => gone(current(jobs[j], j).part, j);
// the model files of a job, with those of parts that replace one of theirs
const filesOf = job => { const list = procs(job.files); return [...new Set([...list, ...Object.entries(swaps()).filter(([old]) => !parts[old].file || list.includes(parts[old].file)).map(([, id]) => parts[id].file).filter(Boolean)])]; };
const onSide = (ids, side) => (ids || []).filter(p => !side || !parts[p].side || parts[p].side === side).flatMap(p => parts[p].nodes).map(n => side === 'passenger' && view?.hasNode(n + '_r') ? n + '_r' : n);
const key = id => id + (sideOf(id) === 'passenger' ? '@passenger' : '');
const allProcs = id => [...procs(jobs[id].procedures), ...(checks[id] ? [...Object.values(checks[id].steps || {}).map(s => s.run), ...Object.values(checks[id].ends).flatMap(e => procs(e.procedures))] : [])].filter(Boolean);
function plan(id) {
  const [j, end] = id.split('/'), job = current(jobOf(id), j), on = extras(id), st = end && progress(j), did = st && st.at === end ? done(j, st) : []; let list = procs(job.procedures), side = sideOf(id);
  if (did.length) list = list.length ? list.filter(p => !did.includes(p)) : [...did].reverse().map(p => checks[j].undo?.[p]).filter(Boolean); // the checks did part of the fix already
  for (const a of job.also || []) if (on.includes(a.id)) for (const [after, add] of a.insert || []) list.splice(list.indexOf(after) + 1, 0, ...add);
  list = list.filter(p => stepsFor(p, j).length);
  const steps = list.flatMap((p, stage) => stepsFor(p, j).map(s => ({ ...s, side: sideFor(side, s.side), proc: p, stage })));
  return { job, list, steps, before: st && st.at === end ? history(j, st) : [] };
}
const stepsOf = list => list.flatMap(p => procedures[p].steps);
// ---- checks: where the user is ({ path: [[check, answer]], at }), and which work on the way is still undone
const progress = j => checks[j] && store.get('check-' + key(j));
const keep = (j, st) => store.set('check-' + key(j), st);
function done(j, st) {
  const c = checks[j]; let out = []; const work = p => { out = out.filter(q => c.undo?.[q] !== p); if (c.undo?.[p]) out.push(p); };
  for (const [k] of st.path) if (c.steps[k]?.run) work(c.steps[k].run); else for (const p of procs(c.ends[k]?.procedures)) work(p);
  return out;
}
// every step done so far, for what is on the car now
const history = (j, st) => st.path.flatMap(([k]) => { const c = checks[j].steps[k] || checks[j].ends[k], side = sideFor(sideOf(j), c?.side); return (c?.run ? [c.run] : procs(c?.procedures)).flatMap(p => stepsFor(p, j)).map(s => ({ ...s, side: sideFor(side, s.side) })); });
const asked = (j, st) => st.path.filter(([k]) => checks[j].steps[k]?.ask).length;
// nodes that are off the car when step `at` begins
const follow = s => view ? view.follow(s) : s; // to where its part stands now
// parts that sit elsewhere while a mod is on the car, like a seat moved forward for a roll bar: { part: pose }
const atRest = j => Object.fromEntries(Object.keys(places).flatMap(k => Object.entries(places[k].poses || {}).filter(([o]) => onCar(k + '/' + o) && !own(k + '/' + o, j)).flatMap(([, list]) => list.flatMap(q => q.parts.map(id => [id, follow({ part: id, was: q.was, pose: q }).pose])))));
// parts that a step has folded, lowered or opened, and that are still like that when step `at` begins
function held(steps, at, before = []) { const h = {}; for (const s of [...before, ...steps.slice(0, at)]) if (s.pose) for (const q of [follow(s).pose].flat()) for (const id of q.parts) h[id] = q; return h; }
const flagged = Object.keys(parts).filter(id => parts[id].spare || givesWay[id]);
function offCar(steps, at, before, j, show) {
  const off = new Set(flagged.filter(id => id !== show && absent(id, j)).flatMap(id => parts[id].nodes.flatMap(n => [n, n + '_r']))); // both sides, also of files that come in later
  const lay = (ids, side) => onSide(ids, side).forEach(n => off.delete(n)), s = steps[at];
  [...before, ...steps.slice(0, at)].forEach(t => { lay(t.fits, t.side); onSide(t.removes, t.side).forEach(n => off.add(n)); });
  if (show) lay([show]);
  if (s) lay([s.part, ...(s.with || []), ...(s.fits || [])].filter(p => p && (absent(p, j) || s.fits?.includes(p))), s.side);
  return off;
}
const place = id => { const saved = store.get('at-' + key(id)); if (!saved) return -1; const { steps } = plan(id); return steps.findIndex(s => s.proc === saved.proc && s.i === saved.i); };
const union = (list, key) => [...new Set(list.flatMap(p => procedures[p][key] || []))];

// ---- pieces of a sheet
const day = t => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const check = () => el('span', { className: 'check', textContent: 'Check on car' });
// Numbers keep their unit on the same line. `tools` of a step: 'socket14?' is the 14 mm socket, size not confirmed. An empty list means by hand
// a range, a number with its unit and a unit with a hyphen stay on one line
const whole = text => text.replace(/–(?=\d)/g, '–\u2060').replace(/ (?=(ft-lb|in-lb|N·m))/g, '\u00a0').replace(/(ft|in)-lb/g, '$1\u2060-\u2060lb');
const toolNames = tools => tools.length ? tools.map(t => el('span', { className: 'tool' }, whole(toolbox[t.replace('?', '')].name), t.endsWith('?') && ' ', t.endsWith('?') && check())) : ['By hand'];
const specTable = (rows, tools) => el('dl', {}, tools && el('div', {}, el('dt', { textContent: tools.length > 1 ? 'Tools' : 'Tool' }), el('dd', {}, ...toolNames(tools))), ...rows.map(([k, v, c]) => { const dd = el('dd', { textContent: whole(v) }); if (c) dd.append(v ? ' ' : '', check()); return el('div', {}, el('dt', { textContent: k }), dd); }));
const row = (name, note, on, unsure) => el('li', {}, el('button', { className: 'row', on }, el('span', {}, name, unsure && ' ', unsure && check()), el('small', { textContent: note })));
const block = (title, ...kids) => el('div', { className: 'block' }, el('h2', { textContent: title }), ...kids);
// a block that stays folded until it is wanted. What was opened stays open on the next visit
const unfolded = new Set(['tools']);
function fold(key, title, note, ...kids) {
  const box = el('details', { className: 'fold', open: unfolded.has(key) }, el('summary', {}, el('span', { textContent: title }), el('small', { textContent: note })), ...kids);
  box.addEventListener('toggle', () => { if (box.open) unfolded.add(key); else unfolded.delete(key); }); return box;
}
const rows = list => el('ul', { className: 'rows' }, ...list);
// a long list shows its first rows, and the rest on demand
function brief(list, n = 6) {
  if (list.length <= n + 1) return [rows(list)];
  const box = rows(list.slice(0, n)), more = el('button', { className: 'quiet', textContent: `Show all ${list.length}`, on: () => { box.append(...list.slice(n)); more.remove(); } }); return [box, more];
}
const bullets = list => el('ul', { className: 'bullets' }, ...list.map(t => el('li', { textContent: t })));

// off to another screen, first thing: keeps a note that is being written, and takes off what was only tried on, before anything is worked out for the new screen
let draft = null; // { save, text } while a note is being written
function leave() { draft?.save(); draft = null; if (trying) { trying = null; view?.refresh(); } }
addEventListener('pagehide', () => draft?.save());
// the same screen again, with a half-written note as it was
let rewrite = null;
function redraw() { const text = draft?.text(); draft = null; (screen || home)(); if (text != null) rewrite?.(text); }
// `section`: the part of the app this screen belongs to, `far`: how much of the job is behind, from 0 to 1
function frame({ mode, title = '', up, stage = '', count = '', tag = '', section = 'jobs', far = 0 }) {
  shutPart(); $('noteOpen')?.remove();
  document.body.dataset.mode = mode; $('title').textContent = title; $('stage').textContent = stage; $('count').textContent = count; $('sub').hidden = !stage && !count;
  $('up').hidden = !up; if (up) { $('upText').textContent = up[0]; $('up').onclick = up[1]; }
  for (const b of $('sections').children) if (b.dataset.section === section) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  $('side').hidden = mode === 'home'; $('resume').hidden = true; $('far').style.width = far * 100 + '%'; if (mode !== 'find') $('search').value = '';
  $('tag').textContent = tag; $('reset').hidden = true; $('sheet').scrollTop = 0; live = { mode }; if (!browsing()) framed = false;
}
// screens that show the whole car: the start, the lists and what was found
const browsing = () => ['home', 'list', 'find'].includes(live.mode);

// ---- the car, and the sections of the app: jobs, wiring
// how far a job is: { text, id: where to go on } while it is under way, { text } once it is done, or null
function state(id) {
  const st = progress(id), last = store.get('done-' + key(id)), at = place(id);
  if (st) return { id, text: checks[id].ends[st.at] ? checks[id].ends[st.at].name : `Check ${asked(id, st) + 1}` };
  const own = choice(id) ? Object.keys(checks[id].ends).map(e => id + '/' + e).find(e => place(e) >= 0) : at >= 0 && id;
  if (own) return { id: own, text: `Step ${place(own) + 1} of ${plan(own).steps.length}` };
  return last ? { text: 'Done ' + day(last) } : null;
}
const jobRow = id => { const s = state(id); return row(jobs[id].name, pointless(id) ? 'Part is off your car' : s?.text || '', () => openJob(s?.id || id)); };
const underWay = () => Object.keys(jobs).filter(id => state(id)?.id);
const circuitRow = id => row(circuits[id].name, '', () => openCircuit(id));
// back to the whole car, unless it is already on show. `again`: from its starting point in any case, `wiring`: with everything but the wiring see-through
let framed = false;
function wholeCar(again, wiring = false) {
  if (!browsing()) view?.showAll(); // what was hidden for a job comes back after it
  return () => { if (!view) return; $('load').hidden = true; turn++; waiting = false; if (!framed || again) { framed = true; view.enter('car'); view.overview(areas.car.view); bodyButtons(); rest(); } view.wiring(wiring); };
}
function home() {
  leave();
  const show = wholeCar(true); screen = home; frame({ mode: 'home', section: '' }); awake(false);
  const on = underWay().slice(0, 3); $('resume').hidden = !on.length; $('resume').replaceChildren(el('h2', { textContent: 'Under way' }), rows(on.map(jobRow))); show();
}
function openList(section, title, ...kids) { const show = wholeCar(false, section === 'wiring'); frame({ mode: 'list', title, section }); awake(false); $('sheet').replaceChildren(...kids.filter(Boolean)); show(); }
function openJobs() {
  leave();
  screen = openJobs; const on = underWay();
  openList('jobs', 'Jobs', on.length > 0 && block('Under way', rows(on.map(jobRow))), el('div', { className: 'folds' }, ...menu.map(([name, ids]) => fold('jobs ' + name, name, ids.length, rows(ids.map(jobRow))))), resetAll());
}
function openWiring() {
  leave();
  screen = openWiring; const systems = [...new Set(Object.values(circuits).map(c => c.system))];
  openList('wiring', 'Wiring', el('div', { className: 'folds' }, ...systems.map(s => { const ids = Object.keys(circuits).filter(c => circuits[c].system === s); return fold('wiring ' + s, s, ids.length, rows(ids.map(circuitRow))); })));
}
// the cars in the garage. Another one starts the page again; what is saved for each stays
function openCars() {
  leave();
  screen = openCars;
  openList('cars', 'Cars', block('In the garage', rows(cars.map(c => row(c.name, c === shown ? 'On show' : '', () => c === shown ? home() : showCar(c.id))))),
    block('Add your car', el('p', {}, 'Build your car from a 3D scan and add its repair jobs. ', el('a', { href: 'https://github.com/iprotsiuk/garage#readme', target: '_blank', rel: 'noopener', textContent: 'See how on GitHub' }))));
}
// clears every job, after asking once
function resetAll() {
  const line = el('p', { className: 'saved', hidden: !saved().length }), idle = () => line.replaceChildren(el('button', { className: 'quiet', textContent: 'Reset all jobs', on: ask }));
  const ask = () => line.replaceChildren(el('span', { textContent: 'Clear progress in all jobs?' }), el('button', { textContent: 'Clear', on: () => { clearProgress(); openJobs(); } }), el('button', { textContent: 'Keep', on: idle }));
  idle(); return line;
}
// ---- the search field: jobs, parts and circuits. Emptied, it goes back to the screen before it
let behind = null;
function find(text) {
  const words = text.trim().toLowerCase().split(/\s+/).filter(Boolean); if (!words.length) { if (live.mode === 'find') (behind || home)(); return; }
  leave();
  const hit = name => words.every(w => name.toLowerCase().includes(w)), group = (title, ids, make) => ids.length > 0 && block(title, ...brief(ids.map(make), 12));
  if (live.mode !== 'find') behind = screen; screen = () => find(text);
  const out = [group('Jobs', Object.keys(jobs).filter(id => hit(jobs[id].name)), jobRow), group('Parts', Object.keys(parts).filter(id => !parts[id].hidden && !absent(id) && hit(parts[id].name + ' ' + (parts[id].number || ''))), id => row(parts[id].name, parts[id].number || '', () => openPart(id))), group('Wiring', Object.keys(circuits).filter(id => hit(circuits[id].name + ' ' + circuits[id].system)), circuitRow)].filter(Boolean);
  const show = wholeCar(); frame({ mode: 'find', title: out.length ? 'Found' : 'Nothing found', section: '' }); awake(false); $('sheet').replaceChildren(...out); show();
}

// ---- what is on the car: one choice per place. The 3D view changes at once
function onMyCar() {
  // the car changes, the view stays where it is. Only a part that is tried on opens if it can't be seen from here. Taking it off, or trying another one, goes back
  const look = (place, kind) => {
    closePart(kind === 'pick'); if (!view) return; view.refresh(); view.hold(); bodyButtons();
    if (waiting) when([], '', () => {}); // a part tried on before this one is still loading: it no longer opens
    if (!trying) return rest();
    const now = Object.keys(parts).filter(id => !absent(id) && [parts[id].spare, ...(givesWay[id] || [])].some(q => typeof q === 'string' && root(q) === place));
    const show = () => { const id = view.largest(now.filter(k => !parts[k].hidden)); if (id && !view.inSight(id)) openPart(id); }, miss = [...new Set(now.map(fileOf))].filter(k => !here.has(k));
    if (miss.length) when(miss, places[place].name, show); else show();
  };
  const again = () => { const y = $('sheet').scrollTop, next = onMyCar(); box.replaceWith(next); $('sheet').scrollTop = y; return next; };
  const redo = (place, option, kind) => { again().querySelector(`[data-${kind}="${place}/${option}"]`)?.focus({ preventScroll: true }); look(place, kind); };
  const choose = (place, option) => { trying = null; setFitted(place, option); redo(place, option, 'pick'); };
  const tryOn = (place, option) => { trying = trying?.place === place && trying.option === option ? null : { place, option }; redo(place, option, 'try'); };
  const option = (place, option, text) => {
    const id = place + '/' + option, on = fitted(place) === option, tried = trying?.place === place && trying.option === option, jobsToo = option && (on || tried) ? changedJobs(id) : {}, names = list => list.map(j => jobs[j].name).join(', ');
    const pick = el('input', { type: 'radio', name: place, checked: on, onchange: () => choose(place, option) }), b = !on && el('button', { className: 'quiet', textContent: tried ? 'Take it off' : 'Try it on', on: () => tryOn(place, option) });
    pick.dataset.pick = id; if (b) { b.dataset.try = id; b.setAttribute('aria-label', `${b.textContent}: ${places[place].name}, ${text}`); }
    return el('li', {}, el('div', { className: 'option' }, el('label', { className: 'tick' }, pick, el('span', { textContent: text })), b),
      tried && el('p', { textContent: 'Only a look. Select it if it is on your car.' }), jobsToo.changed?.length > 0 && el('p', { textContent: 'Changes these jobs: ' + names(jobsToo.changed) }), jobsToo.lost?.length > 0 && el('p', { textContent: 'No longer needed: ' + names(jobsToo.lost) }), ...(on || tried ? clashNotes(id) : []));
  };
  const jobName = l => { const [j, end] = l.job.split('/'), side = l.side && sideName(l.side); return [jobs[j].name, end && checks[j]?.ends[end]?.name, side].filter(Boolean).join(', '); };
  const dated = l => el('small', { textContent: new Date(l.at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) }), drop = l => { store.set(l.k, null); again(); };
  const entry = (l, text, name) => { const b = el('button', { className: 'quiet', textContent: 'Remove', on: () => drop(l) }); b.setAttribute('aria-label', 'Remove ' + name); return el('li', {}, el('span', {}, ...text, ' ', dated(l)), b); };
  const log = finished(), written = notes(), box = el('div', {}, ...Object.entries(places).map(([k, p]) => block(p.name, el('ul', { className: 'ticks' }, option(k, '', p.now), ...Object.entries(p.options).map(([o, text]) => option(k, o, text))))),
    written.length > 0 && block('Notes', el('ul', { className: 'lines' }, ...written.map(n => entry(n, [n.text, el('small', { textContent: [parts[n.part]?.name, n.side && sideName(n.side), n.step].filter(Boolean).join(', ') })], 'the note')))),
    block('Finished jobs', log.length ? el('ul', { className: 'lines' }, ...log.map(l => entry(l, [jobName(l)], jobName(l)))) : el('p', { textContent: 'None yet' })),
    el('p', { textContent: !car.saveCar ? 'Not saved for now. Reload the page to go back to your car as it is.' : savedIn() === 'account' ? 'Saved in your Claude account.' : 'Saved in this browser only. Sign in to Claude to keep it in your account.' }));
  return box;
}
function openFitted() { screen = openFitted; openList('car', 'My car', onMyCar()); }

// ---- circuits: every stop from one end to the other, with the wires between them in their own colors
const owner = {}; for (const id in parts) if (!parts[id].hidden) for (const n of parts[id].nodes) owner[n] = id;
const partAt = n => n && (owner[n] || owner[n.replace(/_r$/, '')]);
// a stop at a part that isn't on the car now: the part in its place, or no stop at all. A stop with `ifFitted` is there only with that part
const onNow = path => path.map(s => typeof s === 'string' ? { node: s } : s).filter(s => !s.ifFitted || onCar(s.ifFitted)).map(s => { const id = partAt(s.node); if (!id || !absent(id)) return s; const other = swaps()[id]; return other && { ...s, node: parts[other].nodes[0] }; }).filter(Boolean);
const stopsOf = c => c.legs.flatMap(l => onNow(l.path));
const shade = c => { const [a, b] = c.split('/').map(k => colors[k][1]); const s = el('i'); s.style.background = b ? `repeating-linear-gradient(${a} 0 9px, ${b} 9px 14px)` : a; return s; };
const inWords = list => { const t = list.map(c => c.split('/').map(k => colors[k][0]).join('/')).join(', '); return t[0].toUpperCase() + t.slice(1); };
function legOf({ name, branch, path }) {
  const list = []; let last = null;
  for (const s of onNow(path.slice(branch ? 1 : 0))) {
    const { node, name: own, note = '', check: unsure, colors: some } = s, id = partAt(node), p = parts[id]; if (!p && !own || id && id === last) continue; last = id;
    const hues = some || p?.colors, tap = id && (() => { view?.sideOf(node); openPart(id); }), words = [own || p.name, unsure && ' ', unsure && check()], small = el('small', { textContent: hues ? inWords(hues) : note });
    const line = el('span', { className: 'line' + (hues ? ' wire' : '') }, ...(hues || []).map(shade)), text = el('span', {}, ...words, small);
    list.push(el('li', {}, tap ? el('button', { className: 'row', on: tap }, line, text) : el('div', { className: 'row' }, line, text)));
  }
  return [name && el('h2', { textContent: name }), el('ol', { className: 'circuit' }, ...list)];
}
function openCircuit(id) {
  leave();
  const c = circuits[id], nodes = [...new Set(stopsOf(c).map(s => s.node).filter(Boolean))], need = [...new Set([...nodes, ...(c.with || [])].map(n => partAt(n)).filter(Boolean).map(fileOf))];
  if (live.mode === 'job' || live.mode === 'guide') view?.showAll();
  screen = () => openCircuit(id); frame({ mode: 'circuit', title: c.name, up: ['Wiring', openWiring], section: 'wiring' }); awake(false);
  $('sheet').replaceChildren(el('p', { id: 'does', textContent: c.does }), ...c.legs.flatMap(legOf).filter(Boolean));
  when(need, 'wiring', () => { view.enter('car'); view.circuit([...nodes, ...(c.with || [])], c.look); bodyButtons(); });
}

// ---- one part: its details open on the right, over the 3D view. The job or step on the left stays
let open = null;
const withKey = (k, props) => el('button', { ...props, title: `${props.textContent} (${k})` });
// how much of the 3D view the details cover, so that nothing worth seeing ends up behind them
let covered = 0;
function inset() { const v = $('view').getBoundingClientRect(), d = $('detail').getBoundingClientRect(); covered = d.width && d.left >= v.left && d.top < v.bottom && d.left < v.right ? v.right - d.left : 0; view?.inset(covered); $('keys').style.right = $('keyList').style.right = covered + 18 + 'px'; }
function shutPart() { open = null; unpeek(); delete document.body.dataset.part; $('detail').hidden = true; $('detail').replaceChildren(); inset(); }
addEventListener('resize', inset);
// every part joined to this one, and how. Each join is written down once in joins.js and shown on both parts.
const SIDES = { through: ['Runs through', 'Runs through here'], on: ['Mounted on', 'Mounted here'], holds: ['Holds', 'Held by'], around: ['Runs around', 'Belt'] };
const ROWS = ['Runs from and to', 'Runs from', 'Runs to', 'Runs through', 'Mounted on', 'Holds', 'Runs around', 'Mounted here', 'Line mounted here', 'Held by', 'Belt', 'Starts and ends here', 'Starts here', 'Ends here', 'Runs through here'];
function joined(id) {
  const p = parts[id], all = [], line = q => (q.specs || []).some(([k]) => /^Runs /.test(k)), runs = (q, k) => q.from === k ? q.to === k ? 'Runs from and to' : 'Runs from' : q.to === k && 'Runs to';
  for (const k in parts) {
    const q = parts[k]; if (q.hidden || k === id || (browsing() || live.mode === 'circuit') && absent(k)) continue; let how = null; // not on the car now
    if (p.ends?.includes(k) || q.ends?.includes(id)) how = runs(p, k) || { 'Runs from and to': 'Starts and ends here', 'Runs from': 'Starts here', 'Runs to': 'Ends here' }[runs(q, id)] || (p.ends?.includes(k) ? 'Runs to' : 'Ends here');
    else for (const r in SIDES) how ||= p[r]?.includes(k) ? SIDES[r][0] : q[r]?.includes(id) && SIDES[r][1];
    if (how) all.push({ id: k, how, at: ROWS.indexOf(how === 'Mounted here' && line(q) ? 'Line mounted here' : how) + (p.on || p.around || []).indexOf(k) / 100, unsure: (p.specs || []).some(([name, , c]) => name === how && c) });
  }
  return all.sort((a, b) => a.at - b.at);
}
function partSpecs(id, near = joined(id)) {
  const p = parts[id];
  const cell = (k, v, c) => el('div', {}, el('dt', { textContent: k }), el('dd', {}, v, v && c ? ' ' : '', c && check()));
  // ends that are parts of the model are listed under Connected parts instead
  const cells = (p.specs || []).filter(([k]) => !/^Runs /.test(k) || !near.some(n => n.how === k || n.how === 'Runs from and to')).map(([k, v, c]) => cell(k, v, c));
  if (p.replaces) cells.push(cell('Replaces', parts[p.replaces[0]].name));
  if (p.number) cells.unshift(cell('Part number', p.number));
  return cells.length > 0 && el('dl', {}, ...cells);
}
// the jobs that have to do with a part. `own`: those that replace, install or fix it. `other`: those that only touch it on the way
function jobsOf(id) {
  const same = [id, ...(parts[id].replaces || [])], has = list => !!list?.some(k => same.includes(k) || parts[k].replaces?.includes(id)), own = [], other = []; // jobs name the part it replaces
  for (const j in jobs) if (j !== live.job) {
    const job = jobs[j], ends = Object.values(checks[j]?.ends || {}), steps = stepsOf(allProcs(j)), fits = [job, ...ends].filter(e => has(e.parts)), line = (list, note) => list.push(row(job.name, note, () => openJob(j)));
    if (fits.length) line(own, fits.some(e => e.installs) && !fits.some(e => e.parts.some(k => parts[k].replaces?.includes(id))) ? 'Install it' : 'Replace it');
    else if (ends.some(e => same.includes(e.part) && e.procedures?.length)) line(own, checks[j].start ? 'Fix it' : 'Work on it'); // without a start it is a choice of versions
    else if (same.includes(job.part)) line(own, 'Work on it');
    else if (has(job.also?.map(a => a.part))) line(other, 'Can be replaced too');
    else if (steps.some(s => has(s.removes))) line(other, 'Comes off');
    else if ([...steps, ...Object.values(checks[j]?.steps || {})].some(s => same.includes(s.part))) line(other, 'Used in a step');
  }
  return { own, other };
}
// its own jobs, and one line for the others that opens them. A single other job is as short as that line, so it is simply there
function jobBlock({ own, other }) {
  if (!own.length && !other.length) return null;
  const list = rows(other.length === 1 ? [...own, ...other] : own);
  const more = other.length > 1 && el('button', { className: 'quiet', textContent: `Part of ${other.length} ${own.length ? 'other ' : ''}jobs`, on: () => { list.append(...other); more.remove(); other[0].firstChild.focus(); } });
  return block('Jobs', list, more);
}
function openPart(id, point) {
  if (view && !here.has(fileOf(id))) return when([fileOf(id)], areas[areaOf(id)].name, () => openPart(id, point)); // a connected part in another area
  const p = parts[id], sheet = $('detail'), near = joined(id), work = live.mode === 'guide' ? { own: [], other: [] } : jobsOf(id);
  if (!open) open = { tag: $('tag').textContent };
  const runs = browsing() || live.mode === 'circuit' ? Object.keys(circuits).filter(c => stopsOf(circuits[c]).some(s => partAt(s.node) === id)) : [];
  const shut = el('button', { id: 'shut', on: closePart, title: 'Close (Esc)' }); shut.setAttribute('aria-label', 'Close details');
  shut.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="3"/></svg>');
  unpeek(); document.body.dataset.part = id; $('tag').textContent = p.name;
  sheet.replaceChildren(...[el('div', { id: 'part' }, el('h2', { textContent: p.name }), shut), p.does && el('p', { id: 'does', textContent: p.does }), jobBlock(work), partSpecs(id, near),
    el('div', { id: 'peelPart' }, withKey('H', { id: 'hide', textContent: 'Hide', on: hidePart }), withKey('I', { id: 'isolate', textContent: 'Isolate', on: isolatePart }), withKey('F', { id: 'zoom', textContent: 'Zoom', on: zoomPart })),
    near.length > 0 && block('Connected parts', ...brief(near.map(n => { const li = row(parts[n.id].name, n.how, () => openPart(n.id), n.unsure); li.firstChild.dataset.peek = n.id; return li; }))),
    runs.length > 0 && block('Wiring', ...brief(runs.map(circuitRow), 4))].filter(Boolean));
  sheet.hidden = false; sheet.scrollTop = 0; inset(); view?.select(id, point); peel();
}
// ---- a connected part shows itself on the car while its row is under the pointer or has keyboard focus
let peeked = null, peekIn = 0, mouse = null, rolled = false;
const rowAt = e => e.target.closest?.('[data-peek]')?.dataset.peek || null, focused = () => $('detail').querySelector('[data-peek]:focus-visible')?.dataset.peek || null;
function peek(id, wait) { clearTimeout(peekIn); if (id !== peeked) peekIn = setTimeout(() => { peeked = id; $('tag').textContent = parts[id || document.body.dataset.part].name; view?.preview(id); }, wait); }
function unpeek() { clearTimeout(peekIn); peeked = null; rolled = false; }
{
  const sheet = $('detail'), far = (a, e, d) => !a || Math.hypot(a.x - e.clientX, a.y - e.clientY) > d, here = e => ({ x: e.clientX, y: e.clientY });
  let clicked = null; // rows that slide under a resting pointer don't count, unless the list was rolled
  const hover = e => { if (!open || !far(mouse, e, 0) && !rolled || !far(clicked, e, 6) && clicked) return; clicked = null; rolled = false; mouse = here(e); const id = rowAt(e); peek(id || focused(), id ? 50 : 110); };
  sheet.addEventListener('pointermove', hover); sheet.addEventListener('pointerover', hover); sheet.addEventListener('wheel', () => { rolled = true; }, { passive: true });
  sheet.addEventListener('pointerleave', e => { if (open) { mouse = null; peek(focused(), 110); } });
  sheet.addEventListener('focusin', e => { if (rowAt(e) && e.target.matches(':focus-visible')) peek(rowAt(e), 50); });
  sheet.addEventListener('focusout', e => { if (rowAt(e) && open) peek(null, 110); });
  sheet.addEventListener('click', e => { if (e.detail) clicked = here(e); }, true);
}
// ---- hide, isolate, take the body off
const press = (b, on) => b.setAttribute('aria-pressed', String(on));
function peel() {
  $('peel').hidden = !view?.peeled(); const id = document.body.dataset.part, hide = $('hide'); if (!open || !hide) return;
  hide.textContent = view.isHidden(id) ? 'Show' : 'Hide'; hide.disabled = view.needed(id); press($('isolate'), view.isolated() === id);
}
function hidePart() { const id = document.body.dataset.part; if ($('hide').disabled) return; if (view.isHidden(id)) return view.unhide(id); view.hide(id); closePart(); }
const isolatePart = () => view.isolate(document.body.dataset.part), zoomPart = () => view.zoomTo(document.body.dataset.part);
function closePart(still) {
  if (!open) return; const { tag } = open; shutPart(); $('tag').textContent = tag; view?.deselect(still === true);
}

// ---- the tools of a job, collected from its steps. Pointing at a tool, clicking it or moving to it with Tab shows the steps that need it
const checkSteps = c => Object.values(c.steps || {}).flatMap(s => s.run ? procedures[s.run].steps : [s]);
// `uses`: the steps, each with `word` and, if it can be opened, `number` and `on`
function toolRows(uses) {
  return Object.keys(toolbox).map(id => {
    const own = uses.filter(s => s.tools?.some(t => t.replace('?', '') === id)); if (!own.length) return null;
    const lines = [...new Map(own.map(s => [s.number || s.do, s])).values()];
    const line = row(toolbox[id].name, `${lines.length} ${uses[0].word}${lines.length > 1 ? 's' : ''}`, () => { line.firstChild.focus(); showNeeds(line); }, own.some(s => s.tools.includes(id + '?'))); let wait;
    const later = (then, ms) => { clearTimeout(wait); wait = setTimeout(then, ms); };
    line.append(el('ol', { className: 'needs', hidden: true, ariaLabel: 'Needed for' }, ...lines.map(s => el('li', {}, s.on ? el('button', { on: s.on }, el('b', { textContent: s.number }), el('span', { textContent: s.do })) : s.do))));
    // slower while another box is open, so that the pointer can cross other rows on its way into it
    line.addEventListener('pointerenter', () => later(() => showNeeds(line), shownTool ? 250 : 60));
    line.addEventListener('pointerleave', () => later(() => { if (shownTool === line && !line.contains(document.activeElement)) hideNeeds(); }, 300));
    line.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) showNeeds(line); });
    line.addEventListener('focusout', e => { if (shownTool === line && !line.contains(e.relatedTarget)) hideNeeds(); });
    line.firstChild.setAttribute('aria-expanded', 'false'); return line;
  }).filter(Boolean);
}
let shownTool = null; // the row whose steps are on show
function hideNeeds() { if (!shownTool) return; shownTool.lastChild.hidden = true; shownTool.firstChild.setAttribute('aria-expanded', 'false'); shownTool = null; }
function showNeeds(line) { if (shownTool === line || !line.isConnected) return; hideNeeds(); shownTool = line; line.lastChild.hidden = false; line.firstChild.setAttribute('aria-expanded', 'true'); placeNeeds(); }
// beside the row, inside the window
function placeNeeds() { if (!shownTool) return; const box = shownTool.lastChild, r = shownTool.getBoundingClientRect(); box.style.left = $('side').getBoundingClientRect().right - 8 + 'px'; box.style.top = Math.max(8, Math.min(r.top, innerHeight - box.offsetHeight - 8)) + 'px'; }
$('sheet').addEventListener('scroll', placeNeeds);

// ---- a job: parts, tools and safety
function openJob(id) {
  leave();
  const { job, list, steps, before } = plan(id), [j, end] = id.split('/'), st = progress(j), found = st && st.at === end, tree = !end && checks[j], at = place(id), on = extras(id); area = areaFor(job, { part: job.part }); screen = () => openJob(id); awake(false);
  frame({ mode: 'job', title: job.name, up: end ? [jobs[j].name, () => openJob(j)] : ['Jobs', openJobs], stage: tree ? tree.start ? 'Starts with checks' : `${Object.keys(tree.ends).length} versions` : found && !job.ok && end !== 'none' ? 'Cause found' : steps.length ? `${steps.length} ${steps.length === 1 ? 'step' : 'steps'}` : 'Checks finished', tag: parts[job.part].name }); live.job = j;
  const need = [...job.parts, ...(job.also || []).filter(a => on.includes(a.id)).map(a => a.part)];
  const tick = a => el('li', {}, el('label', { className: 'tick' }, el('input', { type: 'checkbox', checked: on.includes(a.id), onchange: e => { store.set('also-' + id, e.target.checked ? [...on, a.id] : on.filter(x => x !== a.id)); const y = $('sheet').scrollTop; openJob(id); $('sheet').scrollTop = y; } }),
    el('span', {}, el('b', { textContent: 'Replace the ' + parts[a.part].name.toLowerCase() }), el('small', { textContent: a.why }))));
  const safe = [...new Set([...union(list, 'safety'), ...(tree?.safety || [])])], tools = toolRows(tree ? checkSteps(tree).map(s => ({ ...s, word: 'check' })) : steps.map((s, i) => ({ ...s, word: 'step', number: i + 1, on: () => guide(id, i) }))), supplies = union(list, 'supplies');
  const sides = job.sides && !end && el('div', { id: 'areas', role: 'group', ariaLabel: 'Side of the car' }, ...['driver', 'passenger'].map(s => { const b = el('button', { textContent: sideName(s).replace(/^./, c => c.toUpperCase()), on: () => { store.set('side-' + j, s); openJob(id); } }); b.setAttribute('aria-pressed', String(s === sideOf(j))); return b; }));
  const go = (textContent, on) => el('button', { className: 'go', textContent, on }), again = () => { keep(j, null); store.set('at-' + key(id), null); runCheck(j); };
  const over = () => { for (const e in checks[j].ends) store.set('at-' + key(j + '/' + e), null); keep(j, null); runCheck(j); };
  const undoLast = () => { keep(j, { path: st.path.slice(0, -1), at: st.path.at(-1)[0], i: 9999 }); runCheck(j); };
  const nav = tree && !tree.start ? el('nav', { hidden: true }) : tree ? el('nav', { className: st ? 'two' : 'one' }, st && el('button', { textContent: 'Start over', on: over }), go(!st ? 'Start checks' : tree.ends[st.at] ? 'Continue' : `Continue at check ${asked(j, st) + 1}`, () => runCheck(j)))
    : !steps.length && end ? el('nav', { className: 'two' }, el('button', { textContent: 'Check again', on: again }), go('Finish', () => finish(id)))
    : found && at <= 0 ? el('nav', { className: 'two' }, el('button', { textContent: 'Back', on: undoLast }), go(end === 'none' || job.ok ? 'Put parts back' : 'Start', () => guide(id, 0)))
    : null;
  const reset = saved(j).length > 0 && el('p', { className: 'saved' }, el('button', { className: 'quiet', textContent: 'Reset job', on: () => { clearProgress(j); openJob(j); } }));
  const ends = tree && rows(Object.entries(tree.ends).filter(([, e]) => e.procedures?.length).map(([k, e]) => { const own = j + '/' + k, at = place(own); return row(e.name, at >= 0 ? `Step ${at + 1} of ${plan(own).steps.length}` : e.installs && onCar(e.installs) ? 'Fitted' : '', () => openJob(own)); }));
  const lines = [...need.map(p => el('li', {}, el('span', { textContent: parts[p].name }), el('b', { textContent: parts[p].number || '' }))), ...supplies.map(t => el('li', { textContent: t }))];
  $('sheet').replaceChildren(...[sides, job.why && el('p', { id: 'does', textContent: job.why }), ...(job.installs ? clashNotes(job.installs) : []), job.advice && block('What to do next', bullets(job.advice)), tree && !tree.start && block(tree.ask || 'Which one do you have?', ends),
    el('div', { className: 'folds' }, ...[
      tree?.start && fold('causes', 'Causes', ends.children.length, ends),
      lines.length > 0 && !tree && fold('parts', 'Parts', lines.length, el('ul', { className: 'lines' }, ...lines)),
      job.also?.length > 0 && fold('also', 'While you’re in there', job.also.length, el('ul', { className: 'ticks' }, ...job.also.map(tick))),
      tools.length > 0 && fold('tools', 'Tools', tools.length, rows(tools)),
      steps.length > 0 && !tree && fold('stages', 'Stages', list.length, rows(list.map((p, i) => row(procedures[p].name, '', () => guide(id, steps.findIndex(s => s.stage === i))))))].filter(Boolean)),
    safe.length > 0 && block('Safety', bullets(safe.map(k => safety[k]))),
    job.related?.length > 0 && block('Related jobs', el('ul', { className: 'notes' }, ...job.related.filter(([j]) => jobs[j]).map(([j, why]) => el('li', {}, el('button', { className: 'row', on: () => openJob(j) }, el('span', {}, jobs[j].name, el('small', { textContent: why }))))))),
    reset].filter(Boolean),
    nav || el('nav', { className: at > 0 ? 'two' : 'one' }, at > 0 && el('button', { textContent: 'Start over', on: () => guide(id, 0) }), el('button', { className: 'go', textContent: at > 0 ? `Continue at step ${at + 1}` : 'Start', on: () => guide(id, Math.max(0, at)) })));
  // a job that puts on the part it shows: the car as it is with that part, so the bar's seats and trims fit around it
  const fits = job.installs && absent(job.part, j) && asTried(job.installs, () => !absent(job.part)), look = () => fits ? asTried(job.installs, () => [offCar([], 0, before), atRest()]) : [offCar([], 0, before, j, job.part), atRest(j)];
  view?.enter(area, using(job, area), job.shows, sideOf(id)); when(needs(job, area), areas[area].name, () => { const [off, rest] = look(); view.feature(job.part, follow(job).view || areas[area].view, job.seeThrough, off, held([], 0, before), rest); bodyButtons(); });
}

// ---- the guide
// finishing a fix: ask if it helped, go on with the checks, or end the job
function finish(id) {
  leave();
  const [j, end] = id.split('/'), e = end && checks[j].ends[end], st = end && progress(j), on = st && st.at === end; store.set('at-' + key(id), null);
  if (end && choice(j)) for (const k in checks[j].ends) store.set('at-' + key(j + '/' + k), null);
  const go = to => { keep(j, { path: [...st.path, [end, null]], at: to }); runCheck(j); };
  if (on && e.then) return go(e.then);
  const stop = () => { if (end) keep(j, null); if (!end || e.ok || e.procedures?.length) { const now = Date.now(); store.set('done-' + key(j), now); store.set('log-' + now, { job: id, ...(jobOf(id).sides && { side: sideOf(id) }) }); const { installs } = jobOf(id); if (installs) setFitted(...installs.split('/'), now); } openJobs(); };
  if (!on || !e.after) return stop();
  const again = () => finish(id), job = jobOf(id); screen = again;
  frame({ mode: 'guide', title: 'Last check', up: [job.name, () => openJob(id)], far: 1 });
  $('sheet').replaceChildren(el('div', { id: 'now' }, el('p', { id: 'do', textContent: e.after.ask }), answers([['Yes', stop], ['No', () => go(e.after.no)]]))); live = { mode: 'guide' };
}
const answers = list => el('ul', { id: 'answers' }, ...list.map(([text, on], i) => el('li', {}, el('button', { on, title: `Press ${i + 1}` }, el('kbd', { textContent: i + 1 }), text))));
// one check, or a step of the work on the way to the next one
function runCheck(j) {
  leave();
  const c = checks[j], st = progress(j) || { path: [], at: c.start }, node = c.steps[st.at]; if (!node) return openJob(j + '/' + st.at);
  const job = jobs[j], before = history(j, st), num = asked(j, st) + 1, go = (a, to) => { keep(j, { path: [...st.path, [st.at, a]], at: to }); runCheck(j); };
  const back = () => { if (!st.path.length) return openJob(j); const [k] = st.path.at(-1), run = c.steps[k]?.run || c.ends[k]; keep(j, { path: st.path.slice(0, -1), at: k, i: run ? 9999 : 0 }); runCheck(j); };
  keep(j, st); screen = () => runCheck(j); awake(true);
  const own = sideFor(sideOf(j), node.side), steps = (node.run ? procedures[node.run].steps.map(s => ({ ...current(s, j), side: sideFor(own, s.side) })) : [{ ...current(node, j), side: own }]), i = Math.min(st.i || 0, steps.length - 1), s = steps[i]; area = areaFor(job, { ...s, area: s.area || node.area }); const to = k => { keep(j, { ...st, i: k }); runCheck(j); };
  frame({ mode: 'guide', title: node.run ? procedures[node.run].name : 'Checks', up: [job.name, () => openJob(j)], far: node.run ? (i + 1) / steps.length : 0, count: node.run ? `Step ${i + 1} of ${steps.length}` : `Check ${num}`, tag: s.part ? parts[s.part].name : '' });
  const next = node.run && (() => i < steps.length - 1 ? to(i + 1) : go(null, node.to)), prev = () => node.run && i ? to(i - 1) : back();
  stepSheet(s, prev, node.run ? nextButton('Next', next) : null, node.ask && [el('h2', { id: 'ask', textContent: node.ask }), answers(node.answers.map(([t, k], a) => [t, () => go(a, k)]))], node.run && steps.length > 1 ? outline([node.run], steps.map(x => ({ ...x, stage: 0 })), i, to) : answered(j, st));
  live = { mode: 'guide', job: j, next, back: prev }; view?.enter(area, using(job, area), job.shows, s.side); when(needs(job, area, s), areas[area].name, () => { view.show(follow(s), offCar(steps, i, before, j), follow(job).view || areas[area].view, held(steps, i, before), atRest(j)); bodyButtons(); });
}
const nextButton = (textContent, on) => el('button', { className: 'go', id: 'next', textContent, on, title: 'Right arrow key' });
// the steps of the open stage, and the names of the others
function outline(list, steps, at, jump) {
  return el('ol', { id: 'outline' }, ...list.map((p, stage) => { const first = steps.findIndex(s => s.stage === stage), now = steps[at].stage === stage, own = steps.filter(s => s.stage === stage);
    const step = (s, i) => { const k = first + i, b = el('button', { className: k < at ? 'past' : '', on: () => jump(k) }, el('b', { textContent: k + 1 }), el('span', { textContent: s.do })); if (k === at) b.setAttribute('aria-current', 'step'); return el('li', {}, b); };
    return el('li', {}, el('button', { className: 'stage', on: () => jump(first) }, el('span', { textContent: procedures[p].name }), el('small', { textContent: `${own.length} ${own.length === 1 ? 'step' : 'steps'}` })), now && el('ol', {}, ...own.map(step))); }));
}
// the checks answered so far
function answered(j, st) {
  const c = checks[j].steps, said = st.path.filter(([k]) => c[k]?.ask); if (!said.length) return null;
  return el('div', { id: 'outline' }, ...said.map(([k, a]) => el('p', { className: 'said' }, el('span', { textContent: c[k].ask }), el('b', { textContent: c[k].answers[a]?.[0] || '' }))));
}
// the user's note on a step, with its button beside the step's number
function noteFor(s) {
  const box = el('div', { id: 'note' }), open = el('button', { id: 'noteOpen', className: 'quiet', on: () => write() }); $('sub').append(open);
  const show = focus => { const n = noteOn(s); box.replaceChildren(...(n ? [el('p', { textContent: n.text })] : [])); box.hidden = !n; open.hidden = false; open.textContent = n ? 'Edit note' : 'Add a note'; if (focus) open.focus(); };
  const write = text => {
    const n = noteOn(s), field = el('textarea', { rows: 2, maxLength: 400, value: text ?? n?.text ?? '', placeholder: 'For example, a size or a part you had to order' }); field.setAttribute('aria-label', 'Note on this step');
    const save = () => { const now = field.value.trim(); if (now !== (n?.text || '')) store.set(n?.k || 'note-' + Date.now(), now ? { text: now, step: s.do, part: s.named || s.part || null, job: live.job, side: s.side || null } : null); };
    const close = () => { draft = null; show(true); }, keep = () => { save(); close(); };
    field.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); keep(); } };
    open.hidden = true; box.hidden = false; box.replaceChildren(field, el('div', {}, el('button', { textContent: 'Save', on: keep }), el('button', { textContent: 'Cancel', on: close }))); field.focus(); box.scrollIntoView({ block: 'nearest' });
    draft = { save, text: () => field.value };
  };
  rewrite = write; show(); return box;
}
function stepSheet(s, back, next, more, below) {
  const help = el('ul', { id: 'help', hidden: true }, ...(s.stuck || []).map(t => el('li', { textContent: t })));
  const stuck = s.stuck?.length > 0 && el('button', { id: 'stuck', textContent: 'Stuck?', on: () => { help.hidden = !help.hidden; stuck.setAttribute('aria-expanded', String(!help.hidden)); if (!help.hidden) help.scrollIntoView({ block: 'nearest' }); } }); if (stuck) { stuck.setAttribute('aria-expanded', 'false'); stuck.setAttribute('aria-controls', 'help'); }
  const list = below && fold('steps', next ? 'All steps' : 'Answers so far', '', below); list?.addEventListener('toggle', centre);
  const prev = el('button', { on: back, title: 'Left arrow key' }, arrow()); prev.setAttribute('aria-label', next ? 'Previous step' : 'Back');
  $('sheet').replaceChildren(...[el('div', { id: 'now' }, el('p', { id: 'do', textContent: s.do }), (s.tools || s.specs?.length > 0) && specTable(s.specs || [], s.tools), help, noteFor(s), ...(more || [])), list, el('nav', { className: next ? '' : 'pair' }, prev, stuck, next)].filter(Boolean));
  centre();
}
// the current step in the middle of the open list
function centre() {
  const box = $('outline')?.parentElement, here = box?.querySelector('[aria-current]'); if (!box?.open) return;
  const top = box.firstChild.offsetHeight; // the title stays on top of the list
  box.scrollTop = here ? Math.max(here.closest('ol').parentElement.offsetTop - top, here.offsetTop + (here.offsetHeight - box.clientHeight - top) / 2) : box.scrollHeight;
}
function guide(id, at) {
  leave();
  const { job, list, steps, before } = plan(id), s = steps[at], total = steps.length; area = areaFor(job, s); screen = () => guide(id, at); awake(true);
  store.set('at-' + key(id), { proc: s.proc, i: s.i });
  frame({ mode: 'guide', title: procedures[s.proc].name, up: [job.name, () => openJob(id)], far: (at + 1) / total, count: `Step ${at + 1} of ${total}`, tag: s.part ? parts[s.part].name : '' });
  const next = () => { if (at < total - 1) return guide(id, at + 1); finish(id); }, back = () => at ? guide(id, at - 1) : openJob(id);
  stepSheet(s, back, nextButton(at === total - 1 ? 'Finish' : 'Next', next), null, outline(list, steps, at, k => guide(id, k)));
  live = { mode: 'guide', job: id, next, back }; view?.enter(area, using(job, area), job.shows, s.side); when(needs(job, area, s), areas[area].name, () => { view.show(follow(s), offCar(steps, at, before, root(id)), areas[area].view, held(steps, at, before), atRest(root(id))); bodyButtons(); });
}

const bodyButtons = () => { $('hood').hidden = !view?.hasHood(); $('body').hidden = !view?.hasBody(); if (!view) return; $('hood').textContent = view.raised() ? 'Close hood' : 'Open hood'; $('body').textContent = view.stripped() ? 'Show body' : 'Hide body'; };
$('hood').onclick = () => { view.raiseHood(!view.raised()); bodyButtons(); };
$('undo').onclick = () => view.undo(); $('showAll').onclick = () => view.showAll();
$('body').onclick = () => { view.stripBody(!view.stripped()); bodyButtons(); const id = document.body.dataset.part; if (id && view.stripped() && view.inBody(id)) closePart(); };
$('reset').onclick = () => { view.recentre(); $('reset').hidden = true; };
// ---- mouse and keyboard
const list = [['Turn', 'Drag'], ['Move', 'Right-drag or Shift-drag'], ['Zoom', 'Scroll'], ['Part details', 'Click'], ['Zoom to a part', 'Double-click or F'], ['Hide part', 'H'], ['Isolate part', 'I'], ['Close details', 'Esc'], ['Hide or show the body', 'B'], ['Reset view', 'R'], ['Open or close the hood', 'O'], ['Undo hide or isolate', 'U'], ['Show all', 'A'], ['Next or previous step', '→ or ←'], ['Answer a check', '1 to 9'], ['Find', '/']];
$('keyList').append(...list.map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v }))));
const showKeys = on => { $('keyList').hidden = !on; $('keys').setAttribute('aria-expanded', String(on)); };
$('keys').onclick = () => showKeys($('keyList').hidden);
$('search').oninput = e => find(e.target.value); $('search').onkeydown = e => { if (e.key === 'Enter') $('sheet').querySelector('.row')?.click(); };
$('brand').textContent = car.name; $('sections').querySelector('[data-section=wiring]').hidden = !Object.keys(circuits).length; $('brand').onclick = home;
const sections = { jobs: openJobs, car: openFitted, wiring: openWiring, cars: openCars }; if (shown !== cars[0]) document.title = shown.name; for (const b of $('sections').children) b.onclick = sections[b.dataset.section];
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const typing = e.target.matches?.('input:not([type=checkbox]):not([type=radio]),textarea');
  if (e.key === 'Escape') { if (!$('keyList').hidden) showKeys(false); else if (typing) { e.target.value = ''; find(''); e.target.blur(); } else if (shownTool) hideNeeds(); else closePart(); return; }
  if (typing) return;
  if (e.key === 'ArrowRight') return live.next?.(); if (e.key === 'ArrowLeft') return live.back?.(); if (e.repeat) return;
  const k = e.key.toLowerCase(), press = id => { if ($(id) && !$(id).closest('[hidden]') && !$(id).disabled) $(id).click(); }, button = { b: 'body', r: 'reset', u: 'undo', o: 'hood', a: 'showAll', h: 'hide', i: 'isolate', f: 'zoom' }[k];
  if (button) press(button); else if (k === '/') { e.preventDefault(); $('search').select(); } else if (/^[1-9]$/.test(k)) $('answers')?.querySelectorAll('button')[k - 1]?.click();
});
// the name of the part under the pointer
function hover(id, x, y) { const tip = $('tip'), on = !!id && id !== document.body.dataset.part; $('gl').classList.toggle('over', !!id); tip.hidden = !on; if (!on) return; tip.textContent = parts[id].name; const w = $('view').clientWidth - covered; tip.style.transform = `translate(${x + 16 + tip.offsetWidth > w - 6 ? x - tip.offsetWidth - 10 : x + 16}px,${Math.min(y + 18, $('view').clientHeight - 32)}px)`; }

// keep the screen on while a guide is open
let lock = null, wantLock = false;
async function awake(on) { wantLock = on; try { if (on && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } else if (!on && lock) await lock.release(); } catch {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && wantLock) awake(true); });

// callout: label parked near a corner, leader line to the part
function callout(p) {
  const w = $('view').clientWidth - covered, h = $('view').clientHeight, tag = $('tag'), none = !p || !tag.textContent; tag.style.visibility = none ? 'hidden' : ''; if (none) { $('leader').style.visibility = 'hidden'; return; }
  const px = p.x * (w + covered), py = p.y * h, tw = tag.offsetWidth, left = px > w / 2 ? 16 : w - tw - 16, head = 16, top = py < head + 72 ? h - tag.offsetHeight - 68 : head;
  $('leader').style.visibility = p.seen && px > 0 && px < w && py > 0 && py < h ? '' : 'hidden'; tag.style.transform = `translate(${left}px,${top}px)`;
  const ex = left + (px > w / 2 ? tw - 14 : 14), ey = py < head + 72 ? top : top + tag.offsetHeight;
  for (const id of ['l1', 'l2']) { const l = $(id); l.setAttribute('x1', ex); l.setAttribute('y1', ey); l.setAttribute('x2', px); l.setAttribute('y2', py); }
  $('dot').setAttribute('cx', px); $('dot').setAttribute('cy', py);
}

home();
// saved in the account too. What comes in from another browser shows at once, but never moves the user off a step
connect(changed => {
  if (changed) { view?.refresh(); if (view && browsing()) rest(); }
  if (screen === openFitted || changed && !open && (screen === home || screen === openJobs)) screen();
});
try {
  store.set('version', null); // left over from when there were two sets of parts
  const paths = await (await fetch(pathsFile)).json();
  view = await createViewer($('gl'), { paths, parts, areas, files, absent, resting: atRest, onPeel: peel, onFrame: callout, onMoved: () => { $('reset').hidden = false; }, onHover: hover, onPick: (id, point) => id ? openPart(id, point) : closePart() });
  $('view').classList.add('ready'); redraw(); window.garage = { ...view, guide, openJob, openJobs, openWiring, openFitted, openCars, at: shown.at, find, openCircuit, openPart, closePart, home, plan, check: runCheck, finish, ready: () => $('load').hidden, loaded: () => !busy && $('load').hidden && here.size > 0 };
} catch (e) { console.error(e); $('load').textContent = 'The 3D view didn’t load. Reload the page to try again.'; }
