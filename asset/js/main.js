const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Day cycle. Change SECONDS to make it faster or slower.
   Phases are anchored to real client time: morning 7am, afternoon 1pm,
   evening 7pm, night 1am — each lasts 6h = 90° of orbit.
   The sun's angle = (hour - 7) * 15°, so 7am = 0° (left horizon),
   1pm = 90° (top), 7pm = 180° (right horizon); moon sits 180° opposite. */
const SECONDS = 10;
const PHASES = ['morning', 'afternoon', 'evening', 'night'];
const sun = document.querySelector('.orb.sun');
const moon = document.querySelector('.orb.moon');
const d = new Date();
const realH = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
let seg = 0, segStart = performance.now(), curPhase = '';

function phaseOf(h) {
    return PHASES[Math.floor((((h - 7) % 24) + 24) % 24 / 6)];
}

function placeOrbs() {
    const p = calm ? .5 : Math.min((performance.now() - segStart) / 1000 / SECONDS, 1);
    const h = realH + seg * 6 + p * 6;
    const a = (((h - 7) * 15) % 360 + 360) % 360;
    const r = Math.min(innerWidth, innerHeight) * .44;
    [sun, moon].forEach((el, i) => {
        const rad = (a + i * 180) * Math.PI / 180;
        const x = innerWidth / 2 - r * Math.cos(rad);
        const y = innerHeight / 2 - r * Math.sin(rad);
        el.style.transform = `translate(${x}px, ${y}px)`;
    });
    const ph = phaseOf(h);
    sun.dataset.band = ph === 'afternoon' ? 'midday' : ph;
    if (ph !== curPhase) {
        curPhase = ph;
        document.body.dataset.phase = ph;
    }
}

function advance() {
    seg++;
    segStart = performance.now();
    placeOrbs();
}

let timer;
function run() {
    clearInterval(timer);
    if (!calm) timer = setInterval(advance, SECONDS * 1000);
}

run();
placeOrbs();

const stars = document.querySelector('.stars');
for (let i = 0; i < 70; i++) {
    const s = document.createElement('i'), z = 1 + Math.random() * 2.2;
    s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 75}%;width:${z}px;height:${z}px;animation-delay:${-Math.random() * 3}s`;
    stars.appendChild(s);
}

/* Extra faint stars that only appear in the night sky */
const deep = document.querySelector('.starsdeep');
for (let i = 0; i < 110; i++) {
    const s = document.createElement('i'), z = .5 + Math.random() * 1.4;
    s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 80}%;width:${z}px;height:${z}px;animation-delay:${-Math.random() * 4}s`;
    deep.appendChild(s);
}

/* Clouds: random direction + random puff shapes each visit */
document.querySelectorAll('.cloud').forEach(c => {
    const r = (a, b) => a + Math.random() * (b - a);
    if (Math.random() < .5) c.classList.add('rev');
    c.style.cssText += `;--h:${r(.25, .55)};--pw:${r(45, 70)}%;--ph:${r(130, 200)}%;` +
        `--pl:${r(5, 20)}%;--pt:-${r(50, 95)}%;--aw:${r(30, 50)}%;--ah:${r(100, 150)}%;` +
        `--ar:${r(10, 25)}%;--at:-${r(40, 80)}%`;
});

/* Falling leaves */
const cv = document.getElementById('leaves'), ctx = cv.getContext('2d');
const colors = ['#c65f3d', '#e08e45', '#e9b457', '#a64b3c', '#b98652', '#98915a'];
const shapes = [
    new Path2D('M0 -12 L3 -5 L9 -8 L7 -1 L12 1 L5 5 L6 9 L1 7 L0 10 L-1 7 L-6 9 L-5 5 L-12 1 L-7 -1 L-9 -8 L-3 -5 Z'),
    new Path2D('M0 -12 C9 -6 9 5 0 11 C-9 5 -9 -6 0 -12 Z')
];
let W, H, leaves = [];
const rand = (a, b) => a + Math.random() * (b - a);

function leaf(top) {
    return {
        x: rand(0, W), y: top ? rand(-80, -20) : rand(0, H), s: rand(.5, 1.35), v: rand(28, 75),
        sway: rand(15, 55), t: rand(0, 9), a: rand(0, 6.3), spin: rand(-1.4, 1.4),
        c: colors[Math.floor(rand(0, colors.length))], p: shapes[Math.random() < .65 ? 0 : 1]
    };
}

function resize() {
    const r = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * r; cv.height = H * r;
    ctx.setTransform(r, 0, 0, r, 0, 0);
    const n = W < 600 ? 45 : 100;
    while (leaves.length < n) leaves.push(leaf(false));
    leaves.length = n;
    placeOrbs();
    if (calm) draw(0);
}

function draw(dt) {
    ctx.clearRect(0, 0, W, H);
    const wind = Math.sin(performance.now() / 4000) * 22 + 14;
    leaves.forEach((l, i) => {
        l.t += dt; l.y += l.v * dt; l.a += l.spin * dt;
        l.x += (Math.sin(l.t * 1.6) * l.sway + wind) * dt;
        if (l.y > H + 25) leaves[i] = leaf(true);
        if (l.x > W + 25) l.x = -20; else if (l.x < -25) l.x = W + 20;
        ctx.save();
        ctx.translate(l.x, l.y); ctx.rotate(l.a);
        ctx.scale(l.s * (.35 + .65 * Math.abs(Math.cos(l.t * 1.8))), l.s);
        ctx.globalAlpha = .88; ctx.fillStyle = l.c; ctx.fill(l.p);
        ctx.strokeStyle = 'rgba(100,45,25,.45)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, 15); ctx.stroke();
        ctx.restore();
    });
}

addEventListener('resize', resize);
resize();

let last = performance.now();
function loop(t) {
    draw(Math.min((t - last) / 1000, .05));
    last = t;
    placeOrbs();
    requestAnimationFrame(loop);
}
if (!calm) requestAnimationFrame(loop);
