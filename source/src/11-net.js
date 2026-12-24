// ============================================================================
//  RIDING TOGETHER: other people's horses in your world.
//  Browsers talk straight to each other over WebRTC. Trystero introduces them
//  through public Nostr relays; riders on one Wi-Fi share a public address,
//  so a room named after that address brings them together with no code.
// ============================================================================
const LIVE_URL = 'https://claudejatin1.github.io/horse-riding/', NET_APP = 'claudejatin1.github.io/horse-riding', NET_CFG = window.LONGREIN_NET || {}, NET_MAX = 8;
const CODE_CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', JACKETS = { navy: '#5d7bd0', red: '#e2574c', green: '#58ab6d', tan: '#e0b67c', black: '#a9a9b4' };
const NET = { room: null, kind: '', code: '', status: '', peers: new Map(), S: null, id: '', sendT: 0, idleT: 0, t0: 0, place: 0, joining: 0, tried: 0 };
const nowS = () => performance.now() / 1000, cleanName = s => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f]/g, '').trim().slice(0, 16), cleanCode = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const inRide = () => !!NET.room, liveRiders = () => [...NET.peers.values()].filter(p => p.h);

// ---------------------------------------------------------------------------- finding each other
function publicAddress() { // asks a STUN server which address this network shows to the internet
  return new Promise(done => {
    let pc, t; const end = v => { clearTimeout(t); try { pc?.close(); } catch { } done(v); };
    try { pc = new RTCPeerConnection({ iceServers: [{ urls: NET_CFG.stun || ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] }); } catch { end(null); return; }
    t = setTimeout(() => end(null), 6000);
    pc.onicecandidate = e => { const m = e.candidate?.candidate.match(/ (\d+\.\d+\.\d+\.\d+) \d+ typ srflx/); if (m) end(m[1]); };
    pc.createDataChannel('x'); pc.createOffer().then(o => pc.setLocalDescription(o)).catch(() => end(null));
  });
}
const newCode = () => [...crypto.getRandomValues(new Uint8Array(5))].map(b => CODE_CH[b % CODE_CH.length]).join('');
function netStatus(s) { NET.status = s; if (G.panel === 'ride') ridePanelLive(); }
async function netJoin(kind, code) {
  await netLeave(true); const tk = ++NET.tried; NET.joining = 1; NET.kind = kind; NET.code = code || ''; netStatus('Connecting');
  if (!window.RTCPeerConnection || !crypto.subtle) { NET.joining = 0; netStatus('This browser cannot connect to other riders here. Open the game at ' + LIVE_URL); return; }
  let name = 'code-' + code; if (kind === 'wifi') { const a = await publicAddress(); if (tk !== NET.tried) return; if (!a) { NET.joining = 0; netStatus('Your Wi-Fi network could not be recognised. Use a ride code instead: one person makes it, the others type it in.'); return; } name = 'net-' + a; }
  try {
    const room = Trystero.joinRoom({ appId: NET_APP, identity: 'none', maxUsers: NET_MAX, maxReceiveBytes: 262144, relayConfig: { warnOnRelayFailure: false, ...(NET_CFG.relays ? { urls: NET_CFG.relays } : { redundancy: 7 }) }, ...(NET_CFG.rtc ? { rtcConfig: NET_CFG.rtc } : {}) }, name);
    const aS = room.makeAction('state'), aP = room.makeAction('rider'), aW = room.makeAction('world'); Object.assign(NET, { room, aS, aP, aW, t0: nowS(), since: Date.now(), S: null, id: '', place: 0 });
    const self = await room.getSelf(); if (tk !== NET.tried) return; NET.id = self.peerId; NET.S = { ...worldNow(), rev: 0, by: NET.id, since: Date.now() }; NET.joining = 0;
    aP.onMessage((d, c) => { const p = peerOf(c.peerId); if (p && d && typeof d === 'object') setProfile(p, d); }); aS.onMessage((d, c) => { const p = peerOf(c.peerId); if (p) onState(p, d); }); aW.onMessage((d, c) => { if (peerOf(c.peerId)) onWorld(d); });
    room.onPeerJoin(({ peerId }) => { peerOf(peerId); aP.send(myProfile(), { target: peerId }).catch(() => { }); aW.send(wireWorld(), { target: peerId }).catch(() => { }); NET.idleT = 9; netStatus(''); }, { replay: true });
    room.onPeerLeave(({ peerId }) => { const p = NET.peers.get(peerId); if (!p) return; if (p.name) toast(p.name + ' left the ride'); dropPeer(p); netStatus(''); });
    room.onError(e => { if (e.code === 'room-full' && !Object.keys(room.getPeers()).length) { netLeave(true); netStatus('That ride is full. Up to ' + NET_MAX + ' people can ride together.'); } else if (e.code === 'relay-failed') netStatus('The service that introduces riders could not be reached. Check your internet connection and try again.'); else if (e.code === 'peer-connect-failed' && !NET.peers.size) netStatus('Another rider was found, but this network would not let the two devices connect. Guest Wi-Fi often blocks this. Try a home network or a phone hotspot.'); });
    refreshNav(); netStatus(''); netUi();
  } catch (e) { console.warn(e); NET.joining = 0; NET.room = null; netStatus('Could not start the ride: ' + e.message); }
}
async function netLeave(quiet) {
  NET.tried++; NET.joining = 0; const r = NET.room; NET.room = null; for (const p of [...NET.peers.values()]) dropPeer(p); NET.S = null; NET.status = ''; if (env) { env.auto = G.auto; env.autoT = 60; }
  if (r) { try { await Promise.race([r.leave(), new Promise(q => setTimeout(q, 1500))]); } catch { } if (!quiet) toast('You left the ride'); } netUi(); if (NAV.length) refreshNav();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) NET.hid = Date.now(); else if (NET.room && Date.now() - NET.hid > 20000) setTimeout(() => { if (NET.room && !Object.values(NET.room.getPeers()).some(p => p.connection?.connectionState === 'connected')) netJoin(NET.kind, NET.code); }, 2500); });
addEventListener('pagehide', () => { NET.room?.leave(); });

// ---------------------------------------------------------------------------- one shared world: the newest change wins, and a longer-running ride beats a new one
const SHARED = ['map', 'season', 'weather', 'auto', 'day'];
const worldNow = () => ({ map: G.map, season: G.season, weather: G.weather, auto: !!G.auto, day: G.set.day, time: env.time, t0: Date.now(), seed: Math.floor(Math.random() * 1e6) });
const wireWorld = () => { const n = Date.now(), S = NET.S; return { ...S, since: undefined, t0: undefined, age: n - S.since, tAge: n - S.t0 }; };
const rideTime = S => (((S.time + (Date.now() - S.t0) / 60000 * S.day) % 24) + 24) % 24;
function rideWeather(S) { if (!S.auto) return S.weather; const i = Math.floor((Date.now() - S.t0) / 110000); if (!i) return S.weather; const cold = S.season === 'winter' || S.map === 'snow', o = cold ? ['sunny', 'snow', 'blizzard', 'fog', 'windy', 'snow'] : S.map === 'desert' ? ['sunny', 'windy', 'storm', 'sunny'] : ['sunny', 'rain', 'storm', 'fog', 'windy', 'sunny']; return o[Math.floor(RNG(S.seed + i * 7919)() * o.length)]; }
function netPush() { // called after this player changes the world
  const S = NET.S; if (!NET.room || !S) return; const w = worldNow(); if (!SHARED.some(k => k !== 'weather' && w[k] !== S[k]) && (w.auto || w.weather === S.weather) && Math.abs(wrapPi((w.time - rideTime(S)) / 24 * TAU)) < .004) return;
  const alone = !NET.peers.size; NET.S = { ...w, rev: S.rev + (alone ? 0 : 1), by: NET.id, since: alone ? S.since : Date.now() }; NET.aW.send(wireWorld()).catch(() => { });
}
function onWorld(d) {
  const S = NET.S, num = (v, a, b) => typeof v === 'number' && v >= a && v <= b; if (!S || !d || !Object.hasOwn(MAPS, d.map) || !SEASONS.includes(d.season) || !Object.hasOwn(WEATHER, d.weather) || !num(d.time, 0, 24) || !num(d.day, 0, 10) || !num(d.age, 0, 1e10) || !num(d.tAge, 0, 1e10) || !num(d.rev, 0, 1e9) || !num(d.seed, 0, 1e6) || typeof d.by !== 'string') return;
  const n = Date.now(), older = S.since - (n - d.age); if (d.rev < S.rev || d.rev === S.rev && (d.by === S.by || (Math.abs(older) > 600 ? older < 0 : d.by > S.by))) return;
  const first = S.by === NET.id && !NET.place; NET.S = { map: d.map, season: d.season, weather: d.weather, auto: !!d.auto, day: d.day, time: d.time, seed: d.seed, rev: d.rev, by: d.by, since: n - d.age, t0: n - d.tAge }; if (first && !NET.met) { NET.place = nowS(); NET.met = 1; }
}
function applyWorld() { // makes this screen match the shared world
  const S = NET.S; if (!S) return; if (S.map !== G.map) { NET.place = nowS(); const st = G.state; toast(MAPS[S.map].name, 'The ride is moving'); change(S.map, S.season, rideWeather(S)).then(() => { G.state = st; if (st === 'play') last = performance.now(); redraw(); }); return; }
  let ch = false; const w = rideWeather(S); if (S.season !== G.season) { G.season = S.season; env.setSeason(world, S.season, false); drawMap(); toast(cap(S.season), 'The season has changed'); ch = true; } if (w !== env.weather) { G.weather = w; env.setWeather(w); if (G.state === 'play') toast(WEATHER[w].name, 'The weather is turning'); ch = true; } if (G.auto !== S.auto) { G.auto = S.auto; ch = true; } env.auto = false; env.time = G.time = rideTime(S); if (ch) redraw();
  function redraw() { refreshNav(); if (['env', 'season', 'weather'].includes(G.panel)) { panel.keep = true; panel(G.panel); panel.keep = false; } }
}

// ---------------------------------------------------------------------------- the other riders
const myProfile = () => ({ name: riderName(), breed: G.breed, coat: G.coat, jacket: G.jacket }); const riderName = () => cleanName(G.set.name) || 'Rider';
function sendProfile() { NET.aP && NET.room && NET.aP.send(myProfile()).catch(() => { }); }
function peerOf(id) { if (!NET.room) return null; let p = NET.peers.get(id); if (!p) { if (NET.peers.size >= NET_MAX) return null; p = { id, buf: [], off: null, name: '', map: -1, seen: 0 }; NET.peers.set(id, p); } return p; }
function setProfile(p, d) {
  const isNew = !p.prof; p.name = cleanName(d.name) || 'Rider'; p.prof = { breed: Object.hasOwn(BREEDS, d.breed) && !BREEDS[d.breed].hidden ? d.breed : 'quarter', coat: Object.hasOwn(COATS, d.coat) && !COATS[d.coat].hidden ? d.coat : 'bay', jacket: Object.hasOwn(JACKETS, d.jacket) ? d.jacket : 'navy' }; p.dirty = true; if (p.tag) p.tag.firstChild.textContent = p.name; if (isNew) { toast(p.name + ' joined the ride'); if (snd.on) snd.chime(2); } netStatus(''); netUi();
}
const NET_RES = .0185; // the coarsest size that still has a saddle and bridle
function buildPeer(p) { // the first time a breed is seen its horse is sculpted, so one rider is built per frame at most
  p.dirty = false; const f = p.prof; if (!p.h) { p.h = new Horse({ breed: f.breed, coat: f.coat, res: NET_RES, tack: true, ground: (x, z) => world.ground(x, z) }); p.r = new Rider(scene); p.r.groundAt = (x, z) => world.ground(x, z); scene.add(p.h.group); p.h.onStep = (l, sp) => peerStep(p, l, sp); p.fresh = true; const t = p.tag = document.createElement('div'); t.className = 'tag'; t.append(document.createElement('b'), document.createElement('small')); t.firstChild.textContent = p.name; $('tags').append(t); show(p, false); }
  else if (p.h.breedKey !== f.breed) (p.h.setBreed(f.breed, f.coat), p.sh = null); else if (p.h.coatKey !== f.coat) p.h.setCoat(f.coat); if (p.r.jacket !== f.jacket) p.r.setColors(f.jacket); p.tag.style.setProperty('--c', JACKETS[f.jacket]); env.envT = 0;
}
function show(p, v) { p.h.group.visible = p.r.group.visible = p.r.reins.visible = v; if (!v) p.tag.style.display = 'none'; p.shown = v; }
function dropPeer(p) { NET.peers.delete(p.id); if (!p.h) return; scene.remove(p.h.group, p.r.group, p.r.reins); p.tag.remove(); p.r.geo.dispose(); p.r.reinGeo.dispose(); p.h.matCoat.dispose(); p.h.matHair.dispose(); p.r.mat.dispose(); p.h = null; }
const F_AIR = 1, F_NEIGH = 2, F_REAR = 4, F_FEED = 8, F_BRUSH = 16, F_PAT = 32, NF = 18, MAPK = Object.keys(MAPS);
function netSend(dt) {
  NET.sendT += dt; NET.idleT += dt; if (NET.sendT < .062) return; const h = horse, r = rider, on = G.state === 'play', still = !on || Math.abs(h.speed) < .02 && !h.air && Math.abs(h.yawRate) < .02 && r.m === r.mt && Math.abs(r.speed) < .02 && !act && !(h.neighT > 0) && !(h.patT > 0); if (still && NET.idleT < .5) return; NET.sendT = NET.idleT = 0;
  const f = (h.air ? F_AIR : 0) | (h.neighT > 0 ? F_NEIGH : 0) | (h.rear > .2 ? F_REAR : 0) | (act?.on ? act.k === 'feed' ? F_FEED : F_BRUSH : 0) | (h.patT > 0 ? F_PAT : 0);
  NET.aS.send(new Float32Array([nowS() - NET.t0, h.pos.x, h.pos.y, h.pos.z, h.yaw, on ? h.speed : 0, on ? h.yawRate : 0, h.vy, f, r.m, r.pos.x, r.pos.z, r.yaw, on ? r.speed : 0, h.grazeT, h.effort, MAPK.indexOf(G.map), h.lookT || 0])).catch(() => { });
}
function onState(p, d) {
  if (!(d instanceof Uint8Array) || d.byteLength !== NF * 4) return; const a = new Float32Array(d.slice().buffer); if (!a.every(Number.isFinite) || Math.abs(a[1]) > 800 || Math.abs(a[3]) > 800 || Math.abs(a[2]) > 900 || Math.abs(a[5]) > 25 || Math.abs(a[10]) > 800 || Math.abs(a[11]) > 800 || Math.abs(a[4]) > 1e4 || Math.abs(a[12]) > 1e4) return;
  const n = nowS(), o = n - a[0], L = p.buf[p.buf.length - 1]; if (L && a[0] <= L[0]) return; if (n - p.seen > 4) { p.off = null; p.buf.length = 0; } p.off = p.off === null || o < p.off ? o : p.off + (o - p.off) * .02; p.seen = n; p.map = a[16]; p.buf.push(a); if (p.buf.length > 24) p.buf.shift();
}
function updatePeer(p, dt) {
  const h = p.h, r = p.r, B = p.buf, vis = B.length > 0 && MAPK[p.map] === G.map; if (vis !== p.shown) { show(p, vis); p.fresh = true; } if (!vis) return;
  const rt = nowS() - p.off - .16; while (B.length > 2 && B[1][0] <= rt) B.shift(); const a = B[0], b = B[1] || a, away = nowS() - p.seen > 5; let q = b === a ? 0 : clamp((rt - a[0]) / (b[0] - a[0])); const L = i => lerp(a[i], b[i], q), A = i => a[i] + wrapPi(b[i] - a[i]) * q, n = q < .5 ? a : b, f = n[8];
  let x = L(1), z = L(3), yaw = A(4), sp = L(5), y = L(2); const late = clamp(rt - b[0], 0, .35); if (late > 0) { yaw += b[6] * late; x += Math.sin(yaw) * sp * late; z += Math.cos(yaw) * sp * late; if (rt - b[0] > .7) sp = 0; } if (Math.hypot(b[1] - a[1], b[3] - a[3]) > 9) { x = b[1]; z = b[3]; yaw = b[4]; }
  const jump = p.fresh || Math.hypot(x - h.pos.x, z - h.pos.z) > 6, air = !!(f & F_AIR); if (air && !h.air) { h.airT = 0; h.crouch = .6; } if (!air && h.air) { h.crouch = clamp(-h.vy * .16, .3, 1); h.phase = .55; h.vy = 0; for (const l of h.legs) if (l.fore) peerStep(p, l, 9); }
  h.air = air; if (air) { h.airT += dt; h.vy = L(7); } h.speed = sp; h.yawRate = L(6); h.yaw = yaw; h.pos.set(x, air ? y : world.ground(x, z), z); h.grazeT = n[14]; h.effort = clamp(L(15)); h.lookT = clamp(n[17], -1.2, 1.2); if (f & F_NEIGH) { if (!(h.neighT > 0)) { const v = near01(h.pos, 140); if (v > .02) snd.neigh(v * .8, v < .4, .94 + (p.id.charCodeAt(0) % 10) * .014); } h.neighT = .2; } if (f & F_REAR) h.rear = Math.max(h.rear, .8);
  r.m = clamp(L(9)); r.pos.set(L(10), 0, L(11)); r.pos.y = world.ground(r.pos.x, r.pos.z); r.yaw = A(12); r.speed = away ? 0 : L(13); if (f & F_PAT) h.patT = Math.max(h.patT || 0, .15);
  const feed = !!(f & F_FEED), br = !!(f & F_BRUSH); r.carrot.visible = feed; r.brush.visible = br; h.reachT = feed ? .42 : 0; h.chewT = feed ? 1 : 0; r.handK = damp(r.handK || 0, feed || br ? 1 : 0, 5, dt); if (feed || br) { r.handT ||= v3(); if (feed) { r.handT.set(0, -.45, .42).applyMatrix4(h.b.head.matrixWorld); } else { const t = r.t; side(h, .335 * h.breed.girth, .15 + Math.sin(t * .55) * .42 + Math.cos(t * 2.5) * .16, r.handT); r.handT.y = h.bodyY + (1.32 + Math.sin(t * 2.5) * .11) * h.breed.size; } }
  if (jump) { h.resetFeet(); p.fresh = false; p.acc = 0; } p.acc = (p.acc || 0) + dt; const d = h.pos.distanceTo(cam.position); if (d < 70 || p.acc > .05) { const s = Math.min(p.acc, .06); h.animate(s); r.update(h, s); p.acc = 0; }
  // name above the rider
  const t = p.tag; _v.set(r.m > .5 ? h.pos.x : r.pos.x, (r.m > .5 ? h.bodyY + 1.55 * h.breed.size : r.pos.y) + 1.35, r.m > .5 ? h.pos.z : r.pos.z).project(cam); const on = G.state === 'play' && _v.z < 1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05; t.style.display = on ? '' : 'none'; if (on) { t.style.transform = `translate(${((_v.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - _v.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; const s = away ? 'away' : d > 45 ? Math.round(d / 10) * 10 + ' m' : ''; if (t.lastChild.textContent !== s) t.lastChild.textContent = s; t.style.opacity = away ? .5 : 1; }
  // riders behind the camera or far away are simulated but not drawn, and only close ones cast shadows
  const seen = d < 10 || d < 480 && _v.z < 1 && Math.abs(_v.x) < 1.3; h.group.visible = r.group.visible = r.reins.visible = seen; const sh = d < (isTouch ? 24 : 50); if (sh !== p.sh) { p.sh = sh; for (const g of [h.group, r.group]) g.traverse(o => { if (o.isMesh) o.castShadow = sh; }); r.reins.castShadow = sh; }
}
const near01 = (p, R) => Math.pow(clamp(1 - p.distanceTo(focus) / R), 2);
function peerStep(p, l, sp) { const v = near01(p.h.pos, 45), s = world.surface(l.w.x, l.w.z); if (v > .03) snd.hoof(s, sp, l.fore, v * .75); if (p.h.pos.distanceToSquared(cam.position) < 3600 && ['sand', 'snow', 'dirt', 'water'].includes(s) && !(s === 'dirt' && U.uWet.value > .5)) { const R = Math.random, k = clamp(sp / 12); if (s === 'water') for (let i = 0; i < 4; i++) env.puffs.add(l.w.x, .05, l.w.z, (R() - .5) * 2, 1 + R() * 2.4 * k, (R() - .5) * 2, { life: .6, size: .06, grow: .2, a: .7, c: PC.water, grav: 9, drag: .3, hard: 1 }); else env.puffs.add(l.w.x, l.w.y + .06, l.w.z, (R() - .5) * .6, .3 + R() * .5, (R() - .5) * .6, { life: .8 + R() * k, size: .16 + .3 * k, grow: 2.6, a: .4 * (.35 + k), c: PC[s] }); } }

// ---------------------------------------------------------------------------- meeting up
function clearSpot(x, z) { for (let i = 0; i < 40; i++) { const a = i * 2.4 + .8, d = 3.6 + i * .35, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (Math.abs(X) > 765 || Math.abs(Z) > 765 || world.terrain(X, Z) < .15 || Math.abs(world.terrain(X + 1, Z) - world.terrain(X - 1, Z)) > 1.2) continue; if (world.near(X, Z).some(k => Math.hypot(k.x - X, k.z - Z) < (k.r || Math.hypot(k.hx, k.hz)) + 1.5)) continue; if (liveRiders().some(p => p.shown && Math.hypot(p.h.pos.x - X, p.h.pos.z - Z) < 3)) continue; return [X, Z]; } return [x, z]; }
function placeNear(p) { const s = p ? [p.h.pos.x, p.h.pos.z, p.h.yaw] : MAPS[G.map].spawn, c = clearSpot(s[0], s[1]); spawn([c[0], c[1], s[2]]); }
function netUpdate(dt) {
  if (!NET.room || !NET.S) return; applyWorld(); if (G.busy) return; let built = false; for (const p of NET.peers.values()) { if (p.dirty && !built && p.prof) { buildPeer(p); built = true; } if (p.h) updatePeer(p, dt); }
  if (NET.place) { const p = liveRiders().find(p => p.shown && !p.fresh); if (p || nowS() - NET.place > 5) { placeNear(p); NET.place = 0; } }
  if (!act) for (const p of liveRiders()) if (p.shown && !horse.air && rider.m >= 1 && G.state === 'play') { const dx = horse.pos.x - p.h.pos.x, dz = horse.pos.z - p.h.pos.z, d = Math.hypot(dx, dz); if (d < 1.15 && d > .001 && Math.abs(horse.pos.y - p.h.pos.y) < 1.2) { const k = (1.15 - d) * Math.min(1, dt * 8); horse.pos.x += dx / d * k; horse.pos.z += dz / d * k; } }
  netSend(dt);
}
function netUi() { const n = NET.peers.size, e = $('riders'); e.hidden = !inRide(); e.textContent = n ? n + 1 + ' riding' : 'Waiting for riders'; }

// ---------------------------------------------------------------------------- the Ride Together screen
const rideLink = () => (/^https?:$/.test(location.protocol) && !/claude/.test(location.hostname) ? location.origin + location.pathname : LIVE_URL) + (NET.kind === 'code' && NET.code ? '#ride=' + NET.code : '#ride');
async function shareRide() { const url = rideLink(), text = NET.kind === 'code' ? 'Ride with me in Long Rein. Code: ' + NET.code : 'Ride with me in Long Rein. Open this on the same Wi-Fi.'; try { if (navigator.share && isTouch) { await navigator.share({ title: 'Long Rein', text, url }); return; } await navigator.clipboard.writeText(url); toastPanel('Link copied'); } catch (e) { if (e.name !== 'AbortError') toastPanel(url); } }
const toastPanel = s => { const e = $('rnote'); if (e) e.textContent = s; };
function ridePanel(head) {
  const P = $('panel'), code = NET.ask || ''; if (NET.room || NET.joining) {
    P.innerHTML = head('Ride together') + `<p id="rstat" role="status"></p>${NET.kind === 'code' ? `<div class="code" aria-label="Ride code">${NET.code}</div>` : ''}<div id="rlist"></div><div class="row2"><button class="btn go" id="rgo">Start riding</button><button class="btn" id="rshare">${isTouch && navigator.share ? 'Invite riders' : 'Copy invite link'}</button><button class="btn" id="rleave">Leave ride</button></div><p class="note" id="rnote"></p><p class="note">Everyone shares one map, season, weather and time of day. Any rider can change them from the menu.</p>`;
    $('rgo').onclick = () => { snd.click(); G.played ? resume() : play(); }; $('rshare').onclick = () => { snd.click(); shareRide(); }; $('rleave').onclick = async () => { snd.click(); await netLeave(); if (G.panel === 'ride') { panel.keep = true; panel('ride'); panel.keep = false; } };
  } else {
    P.innerHTML = head('Ride together') + `<label class="fld">Your name<input id="rname" type="text" maxlength="16" autocomplete="nickname" spellcheck="false"></label><button class="btn go wide" id="rwifi">${ic('wifi')}<span>Ride with people on this Wi-Fi</span></button><p class="note">Everyone opens this game on the same Wi-Fi and taps this button. Up to ${NET_MAX} riders.</p><h3>Or use a ride code</h3><div class="row2"><input id="rcode" type="text" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Code" aria-label="Ride code"><button class="btn" id="rjoin">Join</button><button class="btn" id="rnew">Make a code</button></div><p class="note">A code also works for friends who are somewhere else.</p><p id="rstat" role="status"></p><p class="note">Riders you join can see the name you enter here. On office, campus or mobile networks, that can include people you don't know, so a code is the private choice there.</p>`;
    const nm = $('rname'); nm.value = G.set.name || ''; nm.placeholder = 'Rider'; nm.oninput = () => { G.set.name = cleanName(nm.value); save(); }; const c = $('rcode'); c.value = code; const go = (k, v) => { snd.start(); snd.click(); NET.ask = ''; NET.met = 0; const j = netJoin(k, v); redraw(); j.then(redraw); }, redraw = () => { if (G.panel === 'ride') { panel.keep = true; panel('ride'); panel.keep = false; } };
    $('rwifi').onclick = () => go('wifi'); $('rnew').onclick = () => go('code', newCode()); $('rjoin').onclick = () => { const v = cleanCode(c.value); if (v.length !== 5) { netStatus('A ride code has 5 letters and numbers.'); c.focus(); return; } go('code', v); }; c.onkeydown = e => { if (e.key === 'Enter') $('rjoin').click(); };
  } ridePanelLive();
}
function ridePanelLive() {
  const s = $('rstat'); if (!s) return; const L = $('rlist'), ps = [...NET.peers.values()].filter(p => p.prof); s.textContent = NET.status || (!L ? '' : ps.length ? ps.length + 1 + ' riders in this ride' : NET.kind === 'code' ? 'Waiting for riders. Others can type this code or open your invite link.' : 'Looking for riders on this Wi-Fi. Ask the others to open the game and tap the same button.'); if (!L) return;
  L.replaceChildren(...[{ me: 1, name: riderName() + ' (you)', prof: G }, ...ps].map(p => { const r = document.createElement('div'), i = document.createElement('i'), n = document.createElement('b'), h = document.createElement('span'); r.className = 'rider'; i.style.background = JACKETS[p.prof.jacket]; n.textContent = p.name; h.textContent = BREEDS[p.prof.breed].name; r.append(i, n, h); if (!p.me) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Ride to'; b.setAttribute('aria-label', 'Ride to ' + p.name); b.onclick = () => { snd.click(); if (!p.h || !p.shown) { toastPanel(p.name + ' is still arriving. Try again in a moment.'); return; } if (!G.played) G.st.bond ||= .3; placeNear(p); resume(); }; r.append(b); } return r; }));
}
function rideFromLink() { const m = location.hash.match(/^#ride(?:=([A-Za-z0-9]{5}))?$/); if (!m) return; NET.ask = m[1] ? cleanCode(m[1]) : ''; if (NET.room) return; if (G.state === 'play') openMenu(true); if (G.panel !== 'ride') panel('ride'); else { panel.keep = true; panel('ride'); panel.keep = false; } } addEventListener('hashchange', rideFromLink);
