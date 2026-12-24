// ============================================================================
//  RIDING TOGETHER: rooms, matches and other people's horses.
//  It follows Battle on Wi-Fi in Thunderwake: one player makes a room, the rest
//  scan its picture or type its code, and the host picks the ride and starts it.
//  Each device rides its own horse and tells the others where it is. The host
//  keeps the score. If the host leaves, the next player takes over.
// ============================================================================
const HOME_URL = 'https://claudejatin1.github.io/horse-riding/', SLOT_COL = [['#e8574c', 'Red'], ['#4d95f0', 'Blue'], ['#f0b429', 'Gold'], ['#45bd74', 'Green'], ['#b071ea', 'Violet'], ['#f1ede2', 'White']];
const GAMES = { race: { name: 'Gate race', text: n => 'First through ' + n + ' gates wins. Every animal has the same speed.', limits: [3, 5, 10] }, hunt: { name: 'Horseshoe hunt', text: n => 'First to find ' + n + ' golden horseshoes wins.', limits: [3, 5, 10] }, free: { name: 'Free ride', text: () => 'No score and no clock. Explore together.', limits: [] } }, MATCH_S = 360;
const NET = { room: null, code: '', seat: 0, t0: 0, err: '', peers: new Map(), m: null, n: 0, my: 0, ready: new Set(), sendT: 0, idleT: 0, place: 0, askCode: '', gone: {} };
const nowS = () => performance.now() / 1000, numOr = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d, cleanName = s => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 12);
const inRide = () => !!NET.room, inMatch = () => !!NET.room && NET.n > 0, matchMode = () => inMatch() ? NET.m.game : '', liveRiders = () => [...NET.peers.values()].filter(p => p.h), linkCode = () => cleanCode((/[#&]join=([^&]+)/.exec(location.hash) || [])[1]), hosted = () => location.protocol === 'https:' && !/claude/.test(location.hostname);
const myInfo = () => ({ name: G.set.name, seat: NET.seat, breed: G.breed, coat: G.coat, jacket: G.jacket });

// ---------------------------------------------------------------------------- people
function people() { const r = NET.room; return [{ id: r.id, name: G.set.name, seat: NET.seat, me: true, breed: G.breed }, ...r.peers.map(l => ({ id: l.id, name: cleanName(l.info?.name) || 'Rider', seat: numOr(l.info?.seat, 0, 1e15, 1e15), breed: goodBreed(l.info?.breed), link: l }))].sort((a, b) => a.seat - b.seat || (a.id < b.id ? -1 : 1)); }
const goodBreed = b => Object.hasOwn(BREEDS, b) && !BREEDS[b].hidden ? b : 'quarter';
const isHost = () => !!NET.room && (NET.seat === 0 || NET.room.peers.length > 0) && !!people()[0].me, slotOf = id => NET.m.slots[id] ?? 0, scoreOf = id => NET.m.score[id] || 0, ranked = () => people().sort((a, b) => scoreOf(b.id) - scoreOf(a.id)), nameOf = id => people().find(p => p.id === id)?.name || NET.gone[id] || 'Someone';

// ---------------------------------------------------------------------------- joining and leaving
function rideFail(t) { NET.err = t; const e = $('rerr'); if (e) e.textContent = t; else reopen('ride'); }
function reopen(k) { panel.keep = G.panel === k; panel(k); panel.keep = false; }
function enterRoom(code, create) {
  const name = cleanName($('rname')?.value ?? G.set.name); if (!name) { rideFail('Type your name first.'); $('rname')?.focus(); return; } if (!code) { rideFail('A ride code has 5 letters and numbers. Check it and try again.'); $('rcode')?.focus(); return; } if (!Room.supported()) { rideFail('This page cannot open connections. Open the game at ' + HOME_URL); return; }
  G.set.name = name; save(); const o = G.set.ride ||= {}, d = GAMES[o.game] ? o.game : 'race'; Object.assign(NET, { err: '', code, seat: create ? 0 : Date.now(), t0: performance.now(), gone: {}, n: 0, my: 0, ready: new Set() });
  NET.m = { v: create ? 1 : 0, n: 0, phase: 'lobby', game: d, limit: GAMES[d].limits.includes(o.limit) ? o.limit : 5, map: G.map, season: G.season, weather: G.auto ? 'auto' : G.weather, time: env.time, day: G.set.day, seed: 0, go: 0, slots: {}, score: {}, got: {}, win: '' }; NET.born = Date.now(); NET.endAt = 0; NET.goAt = 0;
  NET.room = new Room(code, myInfo(), { join: onJoin, leave: onLeave, data: onData, state: roomLive, full: () => { leaveRoom(true); rideFail('That ride is full. A ride holds ' + (MAX_PEERS + 1) + ' people.'); } }); if (create) seatRiders(); stayAwake(true); NET.clock = setInterval(beat, 500); refreshNav(); reopen('ride');
}
function leaveRoom(quiet) {
  const r = NET.room; if (!r) return; const was = NET.n; NET.room = null; clearInterval(NET.clock); stayAwake(false); for (const p of [...NET.peers.values()]) dropPeer(p); endMatch(); r.close(); if (/join=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); NET.askCode = ''; board();
  if (was) { G.played = false; openMenu(false); } refreshNav(); if (!quiet) reopen('ride');
}
async function stayAwake(on) { try { if (on) NET.lock = await navigator.wakeLock?.request('screen'); else { NET.lock?.release(); NET.lock = null; } } catch { } }
function onJoin(l) { l.send({ t: 'm', m: shareMatch() }); if (isHost()) { seatRiders(); pushMatch(); } syncPeers(); if (snd.on) snd.chime(2); toast((cleanName(l.info?.name) || 'Someone') + ' joined'); if (NET.n && NET.loaded) l.send({ t: 'ready', n: NET.n }); roomLive(); }
function onLeave(l) { const n = cleanName(l.info?.name) || 'Someone'; NET.gone[l.id] = n; const p = NET.peers.get(l.id); if (p) dropPeer(p); toast(n + ' left'); if (isHost()) { seatRiders(); pushMatch(); } roomLive(); }
function onData(l, m) {
  if (m.t === 's') { const p = NET.peers.get(l.id); if (p) onState(p, m.s); } else if (m.t === 'm') adoptMatch(m.m); else if (m.t === 'bye') NET.room.drop(l); else if (m.t === 'info' && m.info && typeof m.info === 'object') { l.info = m.info; syncPeers(); roomLive(); }
  else if (m.t === 'ready') { if (m.n === NET.m.n) NET.ready.add(l.id); } else if (m.t === 'gate') tally(l.id, m.k, m.n); else if (m.t === 'shoe') claimShoe(l.id, m.i, m.n);
}
function sendInfo() { const r = NET.room; if (!r) return; r.info = myInfo(); r.send({ t: 'info', info: r.info }); r.hello(); roomLive(); }
function syncPeers() { // keeps one horse for every other person in the room
  const r = NET.room; if (!r) return; for (const l of r.peers) { let p = NET.peers.get(l.id); if (!p) { p = { id: l.id, buf: [], off: null, map: -1, seen: 0 }; NET.peers.set(l.id, p); } p.link = l; const d = l.info || {}, f = { breed: goodBreed(d.breed), coat: coatFits(goodBreed(d.breed), d.coat) ? d.coat : BREEDS[goodBreed(d.breed)].coat, jacket: ['navy', 'red', 'green', 'tan', 'black'].includes(d.jacket) ? d.jacket : 'navy' }; p.name = cleanName(d.name) || 'Rider'; if (!p.prof || ['breed', 'coat', 'jacket'].some(k => f[k] !== p.prof[k])) { p.prof = f; p.dirty = true; } if (p.tag) p.tag.firstChild.textContent = p.name; }
}
addEventListener('pagehide', () => { NET.room?.cast({ t: 'bye' }); NET.room?.send({ t: 'bye' }); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && NET.room) { stayAwake(true); NET.room.hello(); } });

// ---------------------------------------------------------------------------- the match, kept by the host
const shareMatch = () => ({ ...NET.m, age: Date.now() - NET.born, go: NET.goAt ? Math.max(0, NET.goAt - nowS()) : -1, left: NET.endAt ? Math.max(0, NET.endAt - nowS()) : -1 });
function pushMatch() { NET.m.v++; NET.room.send({ t: 'm', m: shareMatch() }); }
function seatRiders() { const live = people().map(p => p.id), old = NET.m.slots, s = {}; for (const id of live) if (old[id] !== undefined) s[id] = old[id]; for (const id of live) if (s[id] === undefined) { const u = Object.values(s); s[id] = Math.max(0, SLOT_COL.findIndex((c, i) => !u.includes(i))); } NET.m.slots = s; }
function adoptMatch(q) {
  if (!q || typeof q !== 'object' || !(q.v > NET.m.v) || !Object.hasOwn(MAPS, q.map) || !Object.hasOwn(GAMES, q.game) || !SEASONS.includes(q.season) || !(q.weather === 'auto' || Object.hasOwn(WEATHER, q.weather)) || !['lobby', 'play', 'over'].includes(q.phase)) return;
  const tab = (o, max, id) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k]) => id.test(k)).slice(0, 40).map(([k, v]) => [k, numOr(v, 0, max) | 0])), ID = /^[0-9a-f]{12}$/, was = NET.m;
  NET.m = { v: numOr(q.v, 0, 1e9), n: numOr(q.n, 0, 1e9), phase: q.phase, game: q.game, limit: numOr(q.limit, 1, 99, 5), map: q.map, season: q.season, weather: q.weather, time: numOr(q.time, 0, 24, 10), day: numOr(q.day, 0, 10, 1), seed: numOr(q.seed, 0, 1e6), slots: tab(q.slots, 5, ID), score: tab(q.score, 999, ID), got: tab(q.got, 1, /^\d$/), win: String(q.win || '').slice(0, 12) };
  NET.born = Date.now() - numOr(q.age, 0, 1e9); const go = numOr(q.go, -1, 60, -1), left = numOr(q.left, -1, MATCH_S, -1), fix = (a, b) => Math.abs(a - b) > .25 ? b : a; NET.goAt = go < 0 ? 0 : go > 0 ? fix(NET.goAt, nowS() + go) : NET.goAt || nowS(); NET.endAt = left < 0 ? 0 : fix(NET.endAt, nowS() + left); if (was.phase !== NET.m.phase || was.v === 0) refreshNav(); roomLive();
}
function setRide(k, v) { const m = NET.m; if (!isHost() || m.phase !== 'lobby') return; if (k === 'game' && GAMES[v]) { m.game = v; if (GAMES[v].limits.length && !GAMES[v].limits.includes(m.limit)) m.limit = 5; } else if (k === 'limit') m.limit = +v; else if (k === 'map' && MAPS[v]) { m.map = v; m.season = MAPS[v].season; } else if (k === 'season' || k === 'weather') m[k] = v; G.set.ride = { game: m.game, limit: m.limit }; save(); pushMatch(); roomLive(); }
function startMatch() { if (!isHost() || !NET.room.peers.length) return; seatRiders(); NET.ready = new Set(); NET.goAt = NET.endAt = 0; NET.born = Date.now(); Object.assign(NET.m, { n: NET.m.n + 1, phase: 'play', score: {}, got: {}, win: '', time: env.time, day: G.set.day, seed: Math.floor(Math.random() * 1e6) }); pushMatch(); }
function toLobby() { if (!isHost()) return; NET.m.phase = 'lobby'; NET.goAt = NET.endAt = 0; seatRiders(); pushMatch(); }
function finishMatch(win) { NET.m.phase = 'over'; NET.m.win = win; pushMatch(); }
function addPoint(id, v) { const m = NET.m; m.score[id] = v; if (v >= m.limit) finishMatch(id); else pushMatch(); board(); }
function tally(id, k, n) { const m = NET.m; if (isHost() && m.phase === 'play' && m.game === 'race' && n === m.n && NET.goAt && m.slots[id] !== undefined && k === scoreOf(id) + 1) addPoint(id, k); }
function claimShoe(id, i, n) { const m = NET.m; if (!isHost() || m.phase !== 'play' || m.game !== 'hunt' || n !== m.n || !NET.goAt || m.slots[id] === undefined || !Number.isInteger(i) || i < 0 || i > 9 || m.got[i]) return; m.got[i] = 1; if (Object.keys(m.got).length >= 10) m.got = {}; addPoint(id, scoreOf(id) + 1); }
function beat() {
  const m = NET.m; if (!NET.room) return; if (isHost() && m.phase === 'play') {
    if (!NET.goAt) { NET.wait ||= nowS(); if (NET.n === m.n && NET.loaded && NET.room.peers.every(l => NET.ready.has(l.id)) || nowS() - NET.wait > 25) { NET.goAt = nowS() + (m.game === 'free' ? .1 : 4); NET.endAt = m.game === 'free' ? 0 : NET.goAt + MATCH_S; pushMatch(); } }
    else if (NET.endAt && nowS() > NET.endAt) { const p = ranked(); finishMatch(p.length > 1 && scoreOf(p[0].id) === scoreOf(p[1].id) ? '' : p[0].id); } else if ((NET.bn = (NET.bn || 0) + 1) % 4 === 0) pushMatch();
  } if (m.phase !== 'play' || NET.goAt) NET.wait = 0;
  if (inMatch() && m.phase === 'play' && m.game === 'race' && NET.my > scoreOf(NET.room.id)) report({ t: 'gate', k: scoreOf(NET.room.id) + 1, n: m.n }); roomLive(); board();
}
const report = q => { if (isHost()) { q.t === 'gate' ? tally(NET.room.id, q.k, q.n) : claimShoe(NET.room.id, q.i, q.n); } else NET.room.send(q); };

// ---------------------------------------------------------------------------- playing it
async function beginMatch() { // everyone runs this when the host starts a ride
  const m = NET.m; NET.n = m.n; NET.my = 0; NET.loaded = false; NET.fin = false; NET.cd = 9; NET.ask = 0; const w = m.weather === 'auto' ? rideWeather() : m.weather; closePanel(); if (act) endAct();
  if (m.map !== G.map) await change(m.map, m.season, w); if (!NET.room) return;
  G.st = { stamina: 1, fed: .8, clean: .85, bond: G.st.bond || .3 }; G.cam = 'third'; world.shoes.forEach(s => { s.got = m.game === 'race'; s.m.visible = !s.got; }); NET.gates = m.game === 'race' ? raceGates(m.limit) : [];
  if (m.game === 'free') { world.shoes.forEach((s, i) => { s.got = !!G.shoes?.[G.map]?.includes(i); s.m.visible = !s.got; }); if (NET.goAt) NET.place = nowS(); }
  lineUp(); resume(); NET.loaded = true; NET.room.send({ t: 'ready', n: m.n }); toast(GAMES[m.game].name, m.game === 'free' ? MAPS[m.map].name : 'Waiting for everyone to arrive');
}
function endMatch() { if (!NET.n) return; NET.n = 0; NET.gates = []; showGates(); if (env) { env.auto = G.auto; env.autoT = 60; } world.shoes?.forEach((s, i) => { s.got = !!G.shoes?.[G.map]?.includes(i); s.m.visible = !s.got; }); }
const rideTime = () => (((NET.m.time + (Date.now() - NET.born) / 60000 * NET.m.day) % 24) + 24) % 24;
function rideWeather() { const m = NET.m; if (m.weather !== 'auto') return m.weather; const i = Math.floor((Date.now() - NET.born) / 110000), cold = m.season === 'winter' || m.map === 'snow', o = cold ? ['sunny', 'snow', 'blizzard', 'fog', 'windy', 'snow'] : m.map === 'desert' ? ['sunny', 'windy', 'storm', 'sunny'] : ['sunny', 'rain', 'storm', 'fog', 'windy', 'sunny']; return o[Math.floor(RNG(m.seed + i * 7919 + 1)() * o.length)]; }
function applyWorld() { const m = NET.m, w = rideWeather(); if (m.season !== G.season) { G.season = m.season; env.setSeason(world, m.season, false); drawMap(); } if (w !== env.weather) { G.weather = w; env.setWeather(w); } env.auto = false; env.time = G.time = rideTime(); }
const locked = () => inMatch() && (NET.m.phase !== 'play' || !NET.goAt || nowS() < NET.goAt);
const EVEN = { speed: 13.6, stamina: 1, jump: 1 }; let evenB = null, evenK = ''; const raceBreed = b => { if (matchMode() !== 'race') return b; if (evenK !== b) { evenK = b; evenB = { ...b, ...EVEN }; } return evenB; };
// gates stand where the horseshoes would be, because a horse can always reach those
function raceGates(n) { const L = world.shoes.map(s => [s.x, s.z]), o = []; let p = MAPS[G.map].spawn; while (o.length < n && L.length) { let b = 0, bd = 1e9; L.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; b = i; } }); const q = L.splice(b, 1)[0]; o.push({ x: q[0], z: q[1], a: Math.atan2(q[0] - p[0], q[1] - p[1]) }); p = q; } return o; }
let gateM = null; function showGates() { // the next gate glows, the one after it is faint
  if (!gateM) { gateM = [0, 1].map(i => { const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: .6 }), red = new THREE.MeshStandardMaterial({ color: 0xc93a30, roughness: .6, side: THREE.DoubleSide }), glow = new THREE.MeshBasicMaterial({ color: 0xffc94d, transparent: true, opacity: i ? .10 : .26, depthWrite: false, side: THREE.DoubleSide, fog: false }); for (const x of [-4, 4]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.11, .14, 5.4, 10), wood); p.position.set(x, 2.2, 0); p.castShadow = true; g.add(p); } const b = new THREE.Mesh(new THREE.BoxGeometry(8.4, .8, .08), red); b.position.y = 4.6; b.castShadow = true; g.add(b); const c = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 90, 20, 1, true), glow); c.position.y = 50; g.add(c); g.visible = false; scene.add(g); return g; }); }
  for (const i of [0, 1]) { const q = NET.gates?.[NET.my + i], g = gateM[i]; g.visible = !!q && inMatch(); if (q) { g.position.set(q.x, world.terrain(q.x, q.z), q.z); g.rotation.y = q.a; } }
}
function playMatch(dt) {
  const m = NET.m; if (m.phase !== 'play') return; const T = NET.goAt ? NET.goAt - nowS() : 99; if (m.game !== 'free' && T < 3.2) { const c = Math.max(0, Math.ceil(T)); if (c < NET.cd) { NET.cd = c; toast(c ? String(c) : 'Go!', c ? '' : GAMES[m.game].text(m.limit)); if (snd.on) snd.chime(c ? 0 : 4); } }
  if (m.game === 'race') { showGates(); const q = NET.gates[NET.my]; if (q && T <= 0 && rider.m >= 1 && Math.hypot(q.x - horse.pos.x, q.z - horse.pos.z) < 5.2) { NET.my++; report({ t: 'gate', k: NET.my, n: m.n }); if (snd.on) snd.chime(NET.my % 5); if (NET.my < m.limit) toast('Gate ' + NET.my + ' of ' + m.limit); board(); } }
  if (m.game === 'hunt') world.shoes.forEach((s, i) => { const g = !!m.got[i]; if (g !== s.got) { s.got = g; s.m.visible = !g; } });
  board();
}
function touchShoe(i) { if (locked() || nowS() - (NET.ask || 0) < .4) return; NET.ask = nowS(); if (snd.on) snd.chime(2); report({ t: 'shoe', i, n: NET.m.n }); toast('Golden horseshoe'); }
function showResult() { NET.fin = true; openMenu(true); reopen('ride'); if (snd.on) { snd.chime(NET.m.win === NET.room.id ? 4 : 0); if (NET.m.win === NET.room.id) { horse.neighT = 1.6; snd.cry(G.breed, .9); } } }

// ---------------------------------------------------------------------------- the other riders
const NET_RES = .0185; // the coarsest size that still has a saddle and bridle
function buildPeer(p) { // the first time a breed is seen its horse is sculpted, so one rider is built per frame at most
  p.dirty = false; const f = p.prof; if (!p.h) { p.h = new Horse({ breed: f.breed, coat: f.coat, res: NET_RES, tack: true, ground: (x, z) => world.ground(x, z) }); p.r = new Rider(scene); p.r.groundAt = (x, z) => world.ground(x, z); scene.add(p.h.group); p.h.onStep = (l, sp) => peerStep(p, l, sp); p.fresh = true; const t = p.tag = document.createElement('div'); t.className = 'tag'; t.append(document.createElement('b'), document.createElement('small')); t.firstChild.textContent = p.name; $('tags').append(t); show(p, false); p.sh = null; }
  else if (p.h.breedKey !== f.breed) (p.h.setBreed(f.breed, f.coat), p.sh = null); else if (p.h.coatKey !== f.coat) p.h.setCoat(f.coat); if (p.r.jacket !== f.jacket) p.r.setColors(f.jacket); env.envT = 0;
}
function show(p, v) { p.h.group.visible = p.r.group.visible = p.r.reins.visible = v; if (!v) p.tag.style.display = 'none'; p.shown = v; }
function dropPeer(p) { NET.peers.delete(p.id); if (!p.h) return; scene.remove(p.h.group, p.r.group, p.r.reins); p.tag.remove(); p.r.geo.dispose(); p.r.reinGeo.dispose(); p.h.matCoat.dispose(); p.h.matHair.dispose(); p.r.mat.dispose(); p.h = null; }
const F_AIR = 1, F_NEIGH = 2, F_REAR = 4, F_FEED = 8, F_BRUSH = 16, F_PAT = 32, NF = 18, MAPK = Object.keys(MAPS);
const r3 = v => Math.round(v * 1000) / 1000;
function netSend(dt) { // [seconds, x, y, z, yaw, speed, turn, rise, flags, mounted, rider x, rider z, rider yaw, rider speed, grazing, effort, map, look]
  NET.sendT += dt; NET.idleT += dt; if (NET.sendT < .05) return; const h = horse, r = rider, on = G.state === 'play', still = !on || Math.abs(h.speed) < .02 && !h.air && Math.abs(h.yawRate) < .02 && r.m === r.mt && Math.abs(r.speed) < .02 && !act && !(h.neighT > 0) && !(h.patT > 0); if (still && NET.idleT < .4) return; NET.sendT = NET.idleT = 0;
  const f = (h.air ? F_AIR : 0) | (h.neighT > 0 ? F_NEIGH : 0) | (h.rear > .2 ? F_REAR : 0) | (act?.on ? act.k === 'feed' ? F_FEED : F_BRUSH : 0) | (h.patT > 0 ? F_PAT : 0);
  NET.room.send({ t: 's', s: [nowS(), h.pos.x, h.pos.y, h.pos.z, h.yaw, on ? h.speed : 0, on ? h.yawRate : 0, h.vy, f, r.m, r.pos.x, r.pos.z, r.yaw, on ? r.speed : 0, h.grazeT, h.effort, MAPK.indexOf(G.map), h.lookT || 0].map(r3) }, true);
}
function onState(p, a) {
  if (!Array.isArray(a) || a.length !== NF || !a.every(Number.isFinite) || [1, 3, 10, 11].some(i => Math.abs(a[i]) > 800) || Math.abs(a[2]) > 900 || Math.abs(a[5]) > 25 || Math.abs(a[4]) > 1e4 || Math.abs(a[12]) > 1e4) return;
  const n = nowS(), o = n - a[0], L = p.buf[p.buf.length - 1]; if (n - p.seen > 4) { p.off = null; p.buf.length = 0; } else if (L && a[0] <= L[0]) return; p.off = p.off === null || o < p.off ? o : p.off + (o - p.off) * .02; p.seen = n; p.map = a[16]; p.buf.push(a); if (p.buf.length > 30) p.buf.shift();
}
function updatePeer(p, dt) {
  const h = p.h, r = p.r, B = p.buf, vis = B.length > 0 && MAPK[p.map] === G.map; if (vis !== p.shown) { show(p, vis); p.fresh = true; } if (!vis) return;
  const rt = nowS() - p.off - (p.link.direct ? .13 : .42); // movement through the brokers arrives less evenly
  while (B.length > 2 && B[1][0] <= rt) B.shift(); const a = B[0], b = B[1] || a, away = nowS() - p.seen > 5; let q = b === a ? 0 : clamp((rt - a[0]) / (b[0] - a[0])); const L = i => lerp(a[i], b[i], q), A = i => a[i] + wrapPi(b[i] - a[i]) * q, n = q < .5 ? a : b, f = n[8];
  let x = L(1), z = L(3), yaw = A(4), sp = L(5), y = L(2); const late = clamp(rt - b[0], 0, .35); if (late > 0) { yaw += b[6] * late; x += Math.sin(yaw) * sp * late; z += Math.cos(yaw) * sp * late; if (rt - b[0] > .7) sp = 0; } if (Math.hypot(b[1] - a[1], b[3] - a[3]) > 9) { x = b[1]; z = b[3]; yaw = b[4]; }
  const jump = p.fresh || Math.hypot(x - h.pos.x, z - h.pos.z) > 6, air = !!(f & F_AIR); if (air && !h.air) { h.airT = 0; h.crouch = .6; } if (!air && h.air) { h.crouch = clamp(-h.vy * .16, .3, 1); h.phase = .55; h.vy = 0; for (const l of h.legs) if (l.fore) peerStep(p, l, 9); }
  h.air = air; if (air) { h.airT += dt; h.vy = L(7); } h.speed = sp; h.yawRate = L(6); h.yaw = yaw; h.pos.set(x, air ? y : world.ground(x, z), z); h.grazeT = n[14]; h.effort = clamp(L(15)); h.lookT = clamp(n[17], -1.2, 1.2); if (f & F_NEIGH) { if (!(h.neighT > 0)) { const v = near01(h.pos, 140); if (v > .02) snd.cry(h.breedKey, v * .8, v < .4, .94 + (p.id.charCodeAt(0) % 10) * .014); } h.neighT = .2; } if (f & F_REAR) h.rear = Math.max(h.rear, .8);
  r.m = clamp(L(9)); r.pos.set(L(10), 0, L(11)); r.pos.y = world.ground(r.pos.x, r.pos.z); r.yaw = A(12); r.speed = away ? 0 : L(13); if (f & F_PAT) h.patT = Math.max(h.patT || 0, .15);
  const feed = !!(f & F_FEED), br = !!(f & F_BRUSH); r.carrot.visible = feed; r.brush.visible = br; h.reachT = feed ? .42 : 0; h.chewT = feed ? 1 : 0; r.handK = damp(r.handK || 0, feed || br ? 1 : 0, 5, dt); if (feed || br) { r.handT ||= v3(); if (feed) { h.mouth(r.handT); if (h.breed.feedG) h.grazeT = h.breed.feedG; } else { const t = r.t; side(h, .335 * (h.breed.wide || h.breed.girth), .15 + Math.sin(t * .55) * .42 + Math.cos(t * 2.5) * .16, r.handT); r.handT.y = h.bodyY + Math.min(1.75, (1.32 + Math.sin(t * 2.5) * .11) * h.breed.size); } }
  if (jump) { h.resetFeet(); p.fresh = false; p.acc = 0; } p.acc = (p.acc || 0) + dt; const d = h.pos.distanceTo(cam.position); if (d < 70 || p.acc > .05) { const s = Math.min(p.acc, .06); h.animate(s); r.update(h, s); p.acc = 0; }
  // name above the rider
  const t = p.tag; _v.set(r.m > .5 ? h.pos.x : r.pos.x, (r.m > .5 ? h.bodyY + 1.55 * h.breed.size : r.pos.y) + 1.35, r.m > .5 ? h.pos.z : r.pos.z).project(cam); const on = G.state === 'play' && G.set.hud && _v.z < 1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05; t.style.display = on ? '' : 'none'; if (on) { t.style.transform = `translate(${((_v.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - _v.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; const s = away ? 'away' : d > 45 ? Math.round(d / 10) * 10 + ' m' : ''; if (t.lastChild.textContent !== s) t.lastChild.textContent = s; t.style.opacity = away ? .5 : 1; }
  // riders behind the camera or far away are simulated but not drawn, and only close ones cast shadows
  const seen = d < 10 || d < 480 && _v.z < 1 && Math.abs(_v.x) < 1.3; h.group.visible = r.group.visible = r.reins.visible = seen; const sh = d < (isTouch ? 24 : 50); if (sh !== p.sh) { p.sh = sh; for (const g of [h.group, r.group]) g.traverse(o => { if (o.isMesh) o.castShadow = sh; }); r.reins.castShadow = sh; }
}
const near01 = (p, R) => Math.pow(clamp(1 - p.distanceTo(focus) / R), 2);
function peerStep(p, l, sp) { const v = near01(p.h.pos, 45), s = world.surface(l.w.x, l.w.z); if (v > .03) snd.hoof(s, sp, l.fore, v * .75 * tread(p.h)); if (p.h.pos.distanceToSquared(cam.position) < 3600 && ['sand', 'snow', 'dirt', 'water'].includes(s) && !(s === 'dirt' && U.uWet.value > .5)) { const R = Math.random, k = clamp(sp / 12); if (s === 'water') for (let i = 0; i < 4; i++) env.puffs.add(l.w.x, .05, l.w.z, (R() - .5) * 2, 1 + R() * 2.4 * k, (R() - .5) * 2, { life: .6, size: .06, grow: .2, a: .7, c: PC.water, grav: 9, drag: .3, hard: 1 }); else env.puffs.add(l.w.x, l.w.y + .06, l.w.z, (R() - .5) * .6, .3 + R() * .5, (R() - .5) * .6, { life: .8 + R() * k, size: .16 + .3 * k, grow: 2.6, a: .4 * (.35 + k), c: PC[s] }); } }

// ---------------------------------------------------------------------------- places to stand
function spotOk(X, Z) { return Math.abs(X) < 765 && Math.abs(Z) < 765 && world.terrain(X, Z) > .15 && Math.abs(world.terrain(X + 1, Z) - world.terrain(X - 1, Z)) < 1.2 && !world.near(X, Z).some(k => Math.hypot(k.x - X, k.z - Z) < (k.r || Math.hypot(k.hx, k.hz)) + 1.3); }
function lineUp() { const s = MAPS[G.map].spawn, o = (slotOf(NET.room.id) - 2.5) * 2.6, c = Math.cos(s[2]), n = Math.sin(s[2]); for (const b of [0, 2, -2, 4, -4, 6]) { const x = s[0] + c * o + n * b, z = s[1] - n * o + c * b; if (spotOk(x, z)) { spawn([x, z, s[2]]); return; } } spawn([s[0] + c * o, s[1] - n * o, s[2]]); }
function placeNear(p) { const x = p.h.pos.x, z = p.h.pos.z; for (let i = 0; i < 40; i++) { const a = i * 2.4 + .8, d = 3.6 + i * .35, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (spotOk(X, Z) && !liveRiders().some(q => q.shown && Math.hypot(q.h.pos.x - X, q.h.pos.z - Z) < 3)) { spawn([X, Z, p.h.yaw]); return; } } spawn([x, z, p.h.yaw]); }
function netUpdate(dt) { // once a frame, whenever no map is loading
  if (!NET.room) return; const m = NET.m; if (m.phase === 'play' && NET.n !== m.n && m.slots[NET.room.id] !== undefined) { beginMatch(); return; } if (m.phase === 'lobby' && NET.n) { endMatch(); G.played = false; openMenu(false); reopen('ride'); }
  if (inMatch()) { applyWorld(); playMatch(dt); if (m.phase === 'over' && !NET.fin) showResult(); }
  let built = false; for (const p of NET.peers.values()) { if (p.dirty && !built) { buildPeer(p); built = true; } if (p.h) { p.tag.style.setProperty('--c', SLOT_COL[slotOf(p.id)][0]); updatePeer(p, dt); } }
  if (NET.place) { const p = liveRiders().find(p => p.shown && !p.fresh); if (p || nowS() - NET.place > 5) { if (p) placeNear(p); NET.place = 0; } }
  if (!act && inMatch()) for (const p of liveRiders()) if (p.shown && !horse.air && rider.m >= 1 && G.state === 'play') { const dx = horse.pos.x - p.h.pos.x, dz = horse.pos.z - p.h.pos.z, d = Math.hypot(dx, dz); if (d < 1.15 && d > .001 && Math.abs(horse.pos.y - p.h.pos.y) < 1.2) { const k = (1.15 - d) * Math.min(1, dt * 8); horse.pos.x += dx / d * k; horse.pos.z += dz / d * k; } }
  if (inMatch() && NET.loaded) netSend(dt);
}

// ---------------------------------------------------------------------------- score board
const mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
function board() {
  const e = $('board'); e.hidden = !inMatch(); if (e.hidden) return; const m = NET.m, free = m.game === 'free'; let g = null, label = '';
  if (m.game === 'race') { g = NET.gates?.[NET.my]; label = g ? 'Gate ' + (NET.my + 1) + ' of ' + m.limit : 'Finished'; } else if (m.game === 'hunt') { let bd = 1e9; for (const s of world.shoes) if (!s.got) { const d = Math.hypot(s.x - focus.x, s.z - focus.z); if (d < bd) { bd = d; g = s; } } label = 'Horseshoe'; }
  if (!e.firstChild) e.innerHTML = '<p><span></span><b></b></p><div id="goal"><svg class="i"><use href="#i-arrow"/></svg><span></span></div><ul></ul>'; const [P, D, U] = e.children, set = (n, s) => { if (n.textContent !== s) n.textContent = s; };
  set(P.firstChild, GAMES[m.game].name); set(P.lastChild, free ? '' : mmss(NET.endAt && nowS() > NET.goAt ? Math.max(0, NET.endAt - nowS()) : MATCH_S)); D.style.display = free ? 'none' : ''; if (!free) { set(D.lastChild, g ? label + ', ' + Math.round(Math.hypot(g.x - focus.x, g.z - focus.z)) + ' m' : label); D.firstChild.style.visibility = g ? '' : 'hidden'; if (g) D.firstChild.style.transform = `rotate(${(-wrapPi(Math.atan2(g.x - focus.x, g.z - focus.z) - Math.atan2(camS.look.x - cam.position.x, camS.look.z - cam.position.z))).toFixed(2)}rad)`; }
  const L = ranked(), key = L.map(p => p.id + p.name + slotOf(p.id) + scoreOf(p.id)).join('|') + free; if (NET.bk !== key || !U.children.length) { NET.bk = key; U.replaceChildren(...L.map(p => { const r = document.createElement('li'), n = document.createElement('span'), s = document.createElement('b'); r.style.setProperty('--c', SLOT_COL[slotOf(p.id)][0]); n.textContent = p.me ? 'You' : p.name; s.textContent = free ? '' : scoreOf(p.id); r.append(n, s); return r; })); }
}

// ---------------------------------------------------------------------------- the Ride Together screens
const roomUrl = () => (hosted() || location.hostname === 'localhost' ? location.origin + location.pathname : HOME_URL) + '#join=' + NET.code;
async function shareRide() { const url = roomUrl(), note = t => { const e = $('rnote'); if (e) e.textContent = t; }; try { if (navigator.share && isTouch) { await navigator.share({ title: 'Long Rein', text: 'Ride with me in Long Rein. Ride code ' + NET.code, url }); return; } await navigator.clipboard.writeText(url); note('Link copied'); } catch (e) { if (e.name !== 'AbortError') note('Could not share from here. Read the code out instead.'); } }
function roomStatus() { const r = NET.room, n = r.peers.length, s = (performance.now() - NET.t0) / 1000; if (!r.online && !n) return s > 10 ? 'Still not connected. Check that this device is online, and that the page is open in a browser.' : 'Connecting'; if (!n) return NET.seat === 0 ? 'Waiting for others to join.' : s > 14 ? 'Nobody answers in this ride. Check the code, and that the other device still shows the ride.' : 'Looking for the ride'; return r.peers.some(l => !l.direct) ? 'Connected. This Wi-Fi blocks direct links for some riders, so expect a little delay.' : 'Everyone is linked directly over the network.'; }
function ridePanel(head) {
  const P = $('panel'), on = (id, f) => $(id)?.addEventListener('click', () => { snd.start(); snd.click(); f(); }); if (!NET.room) {
    const ask = NET.askCode, bad = !hosted() && location.hostname !== 'localhost'; P.innerHTML = head('Ride together') + `<p class="note">Up to ${MAX_PEERS + 1} people ride together, each on their own device. Everyone can be on the same Wi-Fi, or anywhere with internet.</p><label class="fld">Your name<input id="rname" type="text" maxlength="12" autocomplete="nickname" spellcheck="false"></label><div class="two">${ask ? '' : `<section><h3>Start a ride</h3><p class="note">You get a code and a picture to scan.</p><button class="btn go" id="rnew">Create ride</button></section>`}<section><h3>Join a ride</h3><label class="fld">Ride code<input id="rcode" type="text" maxlength="7" autocapitalize="characters" autocomplete="off" spellcheck="false"></label><button class="btn ${ask ? 'go' : ''}" id="rjoin">Join ride</button></section></div><p id="rerr" role="alert"></p>${bad ? `<p class="note">Riding together needs the web version: <a href="${HOME_URL}" target="_blank" rel="noopener">${HOME_URL.slice(8)}</a></p>` : ''}`;
    $('rname').value = G.set.name || ''; $('rcode').value = ask; $('rerr').textContent = NET.err; on('rnew', () => enterRoom(newCode(), true)); on('rjoin', () => enterRoom(cleanCode($('rcode').value))); $('rcode').onkeydown = e => { if (e.key === 'Enter') $('rjoin').click(); }; return;
  }
  const m = NET.m, h = isHost(); NET.view = m.phase + h + m.n; if (m.phase === 'over') { P.innerHTML = head('Ride over') + `<p id="rwin"></p><ul class="riders" id="rlist"></ul><div class="row2">${h ? '<button class="btn go" id="rstart">Ride again</button><button class="btn" id="rlobby">Change the ride</button>' : ''}<button class="btn" id="rleave">Leave</button></div>${h ? '' : '<p class="note">The host can start the next ride.</p>'}<p id="rstat" class="note"></p>`; $('rwin').textContent = m.win ? m.win === NET.room.id ? 'You win' : nameOf(m.win) + ' wins' : 'A draw'; }
  else {
    if (NET.qc !== NET.code) { NET.qc = NET.code; const q = qrcode(0, 'M'); q.addData(roomUrl()); q.make(); NET.qr = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); } const opt = (id, n, o) => `<label for="r-${id}">${n}</label><select id="r-${id}" ${h ? '' : 'disabled'}>${o.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`, play = m.phase === 'play';
    P.innerHTML = head(play ? 'Your ride' : 'Ride lobby') + `<div class="lobby"><aside><div id="qr" role="img" aria-label="Picture to scan">${NET.qr}</div><p class="note">Ride code</p><strong class="code">${NET.code}</strong><button class="btn" id="rshare">${navigator.share && isTouch ? 'Send link' : 'Copy link'}</button><p class="note" id="rnote" role="status"></p></aside><div><p class="note">Others scan the picture with their camera, or open <u>${roomUrl().replace(/^https?:\/\//, '').split('#')[0]}</u>, choose Ride Together and type the code.</p><ul class="riders" id="rlist"></ul><p id="rstat" class="note" aria-live="polite"></p></div></div>` + (play ? `<div class="row2"><button class="btn go" id="rback">Back to the ride</button>${h ? '<button class="btn" id="rlobby">Change the ride</button>' : ''}<button class="btn" id="rleave">Leave</button></div>` : `${h ? '<button class="btn go wide" id="rstart"></button>' : '<p class="note" id="rwait"></p>'}<h3>The ride</h3><div class="set">${opt('game', 'Game', Object.entries(GAMES).map(([k, g]) => [k, g.name]))}${opt('limit', 'To win', [3, 5, 10].map(n => [n, n]))}${opt('map', 'Place', Object.entries(MAPS).map(([k, q]) => [k, q.name]))}${opt('season', 'Season', SEASONS.map(s => [s, cap(s)]))}${opt('weather', 'Weather', [...Object.entries(WEATHER).map(([k, w]) => [k, w.name]), ['auto', 'Dynamic']])}</div><p class="note" id="rrule"></p><div class="row2"><button class="btn" id="rhorse">Choose your horse</button><button class="btn" id="rleave">Leave</button></div>`);
    for (const k of ['game', 'limit', 'map', 'season', 'weather']) { const s = $('r-' + k); if (s) s.onchange = () => setRide(k, s.value); }
  }
  on('rshare', shareRide); on('rstart', startMatch); on('rlobby', toLobby); on('rleave', () => leaveRoom()); on('rback', resume); on('rhorse', () => panel('horse')); roomLive();
}
function roomLive() { // refreshes the open screen without redrawing it, so open lists and focus survive
  if (!NET.room || G.panel !== 'ride') return; const m = NET.m, h = isHost(); if (NET.view !== m.phase + h + m.n) { reopen('ride'); return; } const L = m.phase === 'over' ? ranked() : people(), U = $('rlist'), top = people()[0], free = m.game === 'free';
  if (U) { const key = L.map(p => [p.id, p.name, p.breed, slotOf(p.id), scoreOf(p.id), p.id === top.id].join()).join('|') + m.phase + m.game; if (U.dataset.k !== key) { U.dataset.k = key; U.replaceChildren(...L.map(p => { const r = document.createElement('li'), n = document.createElement('b'), s = document.createElement('span'); r.style.setProperty('--c', SLOT_COL[slotOf(p.id)][0]); n.textContent = p.name + (p.me ? ' (you)' : ''); s.textContent = m.phase === 'over' ? scoreOf(p.id) + (m.game === 'race' ? ' of ' + m.limit + ' gates' : scoreOf(p.id) === 1 ? ' horseshoe' : ' horseshoes') : (p.id === top.id && (NET.seat === 0 || L.length > 1) ? 'Host, ' : '') + BREEDS[p.breed].name; r.append(n, s); if (m.phase === 'play' && free && !p.me) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Ride to'; b.setAttribute('aria-label', 'Ride to ' + p.name); b.onclick = () => { const q = NET.peers.get(p.id); snd.click(); if (q?.h && q.shown) { placeNear(q); resume(); } else $('rnote').textContent = p.name + ' is still arriving. Try again in a moment.'; }; r.append(b); } return r; })); } }
  const T = (id, s) => { const e = $(id); if (e && e.textContent !== s) e.textContent = s; }; T('rstat', roomStatus()); T('rwait', L.length > 1 ? 'The host picks the ride and starts it.' : ''); T('rrule', GAMES[m.game].text(m.limit)); const b = $('rstart'); if (b) { b.disabled = L.length < 2; if (m.phase === 'lobby') T('rstart', L.length > 1 ? 'Start the ride' : 'Waiting for a second rider'); } for (const k of ['game', 'limit', 'map', 'season', 'weather']) { const s = $('r-' + k); if (s && s.value !== String(m[k])) s.value = m[k]; } const l = $('r-limit'); if (l) l.disabled = !h || free;
}
function rideFromLink() { const c = linkCode(); if (!c || NET.room) return; NET.askCode = c; if (G.state === 'play') openMenu(true); reopen('ride'); } addEventListener('hashchange', rideFromLink);
