// Библиотека персонажей: SVG 100×100 с собственной анимацией внутри.
// Люди собираются генератором chibi(), монстры нарисованы отдельно.

const ANIM = `<style>
.bob{animation:bob 2.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes bob{50%{transform:translateY(-2.5px)}}
.blink{animation:blink 4s infinite;transform-box:fill-box;transform-origin:center}
@keyframes blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
.flapL{animation:flapL .7s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:100% 100%}
.flapR{animation:flapR .7s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:0% 100%}
@keyframes flapL{from{transform:rotate(14deg)}to{transform:rotate(-16deg)}}
@keyframes flapR{from{transform:rotate(-14deg)}to{transform:rotate(16deg)}}
.sway{animation:sway 1.8s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:0% 50%}
@keyframes sway{from{transform:rotate(-10deg)}to{transform:rotate(12deg)}}
.flick{animation:flick .35s steps(2) infinite}
@keyframes flick{50%{opacity:.35}}
.glow{animation:glow 1.6s ease-in-out infinite alternate}
@keyframes glow{from{opacity:.55}to{opacity:1}}
.spin{animation:spin 3s linear infinite;transform-box:fill-box;transform-origin:center}
@keyframes spin{to{transform:rotate(360deg)}}
.wob{animation:wob 1.4s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 100%}
@keyframes wob{from{transform:scale(1.04,.96)}to{transform:scale(.97,1.04)}}
</style>`;

const wrap = (body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${ANIM}<defs>${defs}</defs>${body}</svg>`;
const shadow = '<ellipse cx="50" cy="95" rx="24" ry="4" fill="#000" opacity=".25"/>';

/* ───────────── чиби-генератор ───────────── */
function chibi(o) {
  const skin = o.skin || '#ffe0cc';
  const hair = o.hair || '#4a2d1f';
  const eye = o.eye || '#3b5bdb';
  const out = o.outfit || '#2f4fb5';
  const out2 = o.outfit2 || '#ffffff';
  const acc = new Set(o.acc || []);
  let back = '', body = '', front = '', top = '';

  if (acc.has('wings')) back += `<g class="flapL"><path d="M34 66 C14 52 6 60 8 72 C16 70 22 76 34 74Z" fill="#fff" stroke="#cfd8e6" stroke-width="1.5"/></g><g class="flapR"><path d="M66 66 C86 52 94 60 92 72 C84 70 78 76 66 74Z" fill="#fff" stroke="#cfd8e6" stroke-width="1.5"/></g>`;
  if (acc.has('batwings')) back += `<g class="flapL"><path d="M34 66 L8 52 L14 64 L6 70 L18 72 L14 80 L34 74Z" fill="#3a1030"/></g><g class="flapR"><path d="M66 66 L92 52 L86 64 L94 70 L82 72 L86 80 L66 74Z" fill="#3a1030"/></g>`;
  if (acc.has('cape')) back += `<path d="M34 60 L24 94 L76 94 L66 60Z" fill="${o.cape || '#b3122e'}"/><path d="M34 60 L30 70 L38 66Z M66 60 L70 70 L62 66Z" fill="${o.cape2 || '#2b0a12'}"/>`;
  if (acc.has('tail')) back += `<path class="sway" d="M62 84 C80 86 84 74 78 68 L84 64 L80 72" stroke="#2b0a12" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  if (acc.has('scythe')) back += `<path d="M80 28 L74 94" stroke="#5b4030" stroke-width="3" stroke-linecap="round"/><path d="M79 30 C70 14 52 12 44 22 C56 20 68 24 77 36Z" fill="#cfd6e0" stroke="#8c96a3"/>`;
  if (acc.has('staff')) back += `<path d="M82 34 L78 94" stroke="#7a4b24" stroke-width="3.5" stroke-linecap="round"/><circle class="glow" cx="82" cy="30" r="6" fill="${o.orb || '#7fd8ff'}"/>`;
  if (acc.has('sword')) back += `<path d="M80 40 L80 82" stroke="#d9dee6" stroke-width="4" stroke-linecap="round"/><path d="M74 78 L86 78" stroke="#c9a227" stroke-width="3" stroke-linecap="round"/>`;

  // волосы сзади
  if (o.hairStyle === 'twintails') back += `<g class="sway"><ellipse cx="22" cy="52" rx="8" ry="20" fill="${hair}"/></g><g class="sway" style="animation-delay:-.9s"><ellipse cx="78" cy="52" rx="8" ry="20" fill="${hair}"/></g>`;
  if (o.hairStyle === 'long') back += `<path d="M27 38 C24 64 26 80 34 88 L66 88 C74 80 76 64 73 38Z" fill="${hair}"/>`;
  if (o.hairStyle === 'pony') back += `<path class="sway" d="M66 26 C88 28 86 54 76 66 C80 50 76 38 66 34Z" fill="${hair}"/>`;

  // тело
  const dress = o.dress
    ? `<path d="M38 62 L62 62 L72 92 Q50 97 28 92Z" fill="${out}"/>`
    : `<path d="M37 62 L63 62 L66 92 L34 92Z" fill="${out}"/><path d="M34 86 L66 86 L66 92 L34 92Z" fill="${o.legs || '#2b2b3a'}"/>`;
  body += dress;
  if (acc.has('sailor')) body += `<path d="M38 62 L50 74 L62 62Z" fill="${out2}"/><path d="M46 70 L50 78 L54 70Z" fill="#e03131"/>`;
  if (acc.has('armor')) body += `<path d="M37 62 L63 62 L64 80 L36 80Z" fill="#c7ced8" stroke="#8a94a3"/><path d="M50 62 L50 80" stroke="#8a94a3"/>`;
  if (acc.has('bones')) body += `<path d="M44 66 H56 M42 71 H58 M44 76 H56 M50 64 V84" stroke="#f1efe6" stroke-width="2"/>`;
  if (acc.has('rags')) body += `<path d="M34 92 L38 86 L42 92 L46 86 L50 92 L54 86 L58 92 L62 86 L66 92Z" fill="${o.legs || '#2b2b3a'}"/>`;
  // руки
  body += `<circle cx="33" cy="72" r="5" fill="${skin}"/><circle cx="67" cy="72" r="5" fill="${skin}"/>`;
  if (o.armsUp) body += `<circle cx="30" cy="62" r="5" fill="${skin}"/>`;

  // голова
  front += `<circle cx="50" cy="40" r="22" fill="${skin}"/>`;
  if (acc.has('hood')) front = `<path d="M24 46 C22 16 78 16 76 46 L72 62 L28 62Z" fill="${o.hoodColor || '#151319'}"/>` + front.replace(skin, o.faceShadow || skin);
  // глаза
  const eyesY = 45;
  const glowEye = acc.has('glowEyes');
  front += `<g class="blink"><ellipse cx="41.5" cy="${eyesY}" rx="3.8" ry="5" fill="${glowEye ? '#ff2d2d' : eye}"/><ellipse cx="58.5" cy="${eyesY}" rx="3.8" ry="5" fill="${glowEye ? '#ff2d2d' : eye}"/>`;
  if (!glowEye) front += `<circle cx="40.3" cy="${eyesY - 1.8}" r="1.4" fill="#fff"/><circle cx="57.3" cy="${eyesY - 1.8}" r="1.4" fill="#fff"/>`;
  front += `</g>`;
  if (acc.has('angry')) front += `<path d="M36 37 L45 40 M64 37 L55 40" stroke="#5a2b1a" stroke-width="2" stroke-linecap="round"/>`;
  if (acc.has('blush')) front += `<ellipse cx="36" cy="52" rx="4.5" ry="2.4" fill="#ff7b9c" opacity=".6"/><ellipse cx="64" cy="52" rx="4.5" ry="2.4" fill="#ff7b9c" opacity=".6"/>`;
  // рот
  if (acc.has('mask')) front += `<path d="M28 48 L72 48 L70 60 Q50 66 30 60Z" fill="${o.maskColor || '#1d1d26'}"/>`;
  else if (acc.has('angry')) front += `<path d="M46 56 Q50 53 54 56" stroke="#7a2e2e" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
  else if (acc.has('fangs')) front += `<path d="M45 54 Q50 58 55 54" stroke="#7a2e2e" stroke-width="1.6" fill="none"/><path d="M46.5 55 l1 3 l1-2.6 M51.5 55.4 l1 2.6 l1-3" fill="#fff" stroke="#fff"/>`;
  else front += `<path d="M46 54 Q50 58 54 54" stroke="#7a2e2e" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  if (acc.has('stitches')) front += `<path d="M60 32 L66 38 M62 31 l-2 3 M65 34 l-2 3" stroke="#3a2a2a" stroke-width="1.2"/>`;

  // чёлка
  const bangs = {
    short: `<path d="M28 42 C26 14 74 14 72 42 C68 30 62 32 58 28 C54 34 46 34 42 28 C38 32 32 30 28 42Z" fill="${hair}"/>`,
    spiky: `<path d="M27 42 L30 22 L36 30 L40 16 L46 28 L52 14 L56 28 L62 16 L66 30 L72 22 L73 42 C66 30 34 30 27 42Z" fill="${hair}"/>`,
    twintails: `<path d="M27 44 C24 12 76 12 73 44 C70 32 64 28 60 34 C57 26 53 32 50 26 C47 32 43 26 40 34 C36 28 30 32 27 44Z" fill="${hair}"/>`,
    long: `<path d="M27 46 C24 12 76 12 73 46 C70 32 64 28 60 34 C57 26 53 32 50 26 C47 32 43 26 40 34 C36 28 30 32 27 46Z" fill="${hair}"/>`,
    pony: `<path d="M28 42 C26 14 74 14 72 42 C68 30 60 26 50 30 C42 27 34 30 28 42Z" fill="${hair}"/>`,
    slick: `<path d="M28 40 C28 16 72 16 72 40 C66 26 56 24 50 34 C44 24 34 26 28 40Z" fill="${hair}"/>`,
    bald: '',
  };
  if (!acc.has('hood') && !acc.has('helmet')) front += bangs[o.hairStyle || 'short'] || bangs.short;
  if (acc.has('ribbon')) top += `<path d="M64 20 L76 14 L74 26Z M64 20 L60 8 L70 12Z" fill="#e03131"/><circle cx="65" cy="19" r="3" fill="#c92a2a"/>`;
  if (acc.has('crown')) top += `<path d="M36 22 L38 8 L44 16 L50 4 L56 16 L62 8 L64 22Z" fill="#ffd43b" stroke="#e8a317" stroke-width="1"/><circle cx="50" cy="13" r="2" fill="#e03131"/>`;
  if (acc.has('halo')) top += `<ellipse class="glow" cx="50" cy="12" rx="15" ry="4" fill="none" stroke="#ffe066" stroke-width="3"/>`;
  if (acc.has('horns')) top += `<path d="M33 24 C28 14 30 8 34 4 C34 12 38 16 40 20Z M67 24 C72 14 70 8 66 4 C66 12 62 16 60 20Z" fill="#2b0a12"/>`;
  if (acc.has('catears')) top += `<path d="M30 28 L32 10 L44 20Z M70 28 L68 10 L56 20Z" fill="${hair}"/>`;
  if (acc.has('witchhat')) top += `<path d="M22 26 Q50 32 78 26 Q50 20 22 26Z" fill="${o.hat || '#3b1f6e'}"/><path d="M34 25 L54 -2 L66 25Z" fill="${o.hat || '#3b1f6e'}"/><path d="M36 22 L64 22 L64 25 L36 25Z" fill="#ffd43b"/>`;
  if (acc.has('wizardhat')) top += `<path d="M24 26 Q50 32 76 26 Q50 20 24 26Z" fill="${o.hat || '#1c4fb5'}"/><path d="M34 25 L50 -4 L66 25Z" fill="${o.hat || '#1c4fb5'}"/><path d="M47 10 l2 4 l4 1 l-3 3 l1 4 l-4-2 l-4 2 l1-4 l-3-3 l4-1Z" fill="#ffe066"/>`;
  if (acc.has('beard')) top += `<path d="M32 50 C34 76 66 76 68 50 C60 58 40 58 32 50Z" fill="#e9ecef"/>`;
  if (acc.has('helmet')) top += `<path d="M27 42 C26 12 74 12 73 42 L73 48 L27 48Z" fill="${o.helmetColor || '#aeb6c2'}" stroke="#7d8794"/><path d="M27 42 L73 42" stroke="#7d8794" stroke-width="2"/>${o.plume ? `<path class="sway" d="M50 16 C58 2 74 4 78 14 C68 10 60 12 54 18Z" fill="#e03131"/>` : ''}`;
  if (acc.has('headband')) top += `<path d="M28 32 L72 32 L72 37 L28 37Z" fill="#c92a2a"/><path class="sway" d="M72 34 L86 30 M72 35 L84 40" stroke="#c92a2a" stroke-width="3" stroke-linecap="round"/>`;
  if (acc.has('bandage')) top += `<path d="M30 30 L68 24 L69 29 L31 35Z" fill="#f1efe6" opacity=".9"/>`;
  if (acc.has('glasses')) top += `<circle cx="41.5" cy="45" r="6" fill="none" stroke="#222" stroke-width="1.6"/><circle cx="58.5" cy="45" r="6" fill="none" stroke="#222" stroke-width="1.6"/><path d="M47.5 45 H52.5" stroke="#222" stroke-width="1.6"/>`;
  if (acc.has('wand')) top += `<path d="M66 74 L82 58" stroke="#5b3a1e" stroke-width="2.5" stroke-linecap="round"/><path class="glow" d="M83 52 l1.6 3.4 3.6.6 -2.6 2.6 .6 3.6 -3.2-1.7 -3.2 1.7 .6-3.6 -2.6-2.6 3.6-.6Z" fill="#ffe066"/>`;

  return wrap(`${shadow}<g class="bob">${back}${body}${front}${top}</g>`);
}

/* ───────────── монстры и звери ───────────── */
const DRAGON = wrap(`${shadow}<g class="bob">
<g class="flapL"><path d="M44 50 C30 20 10 18 4 30 C12 30 14 36 10 42 C18 40 22 46 18 52 C28 48 34 54 44 58Z" fill="#8f1d1d"/><path d="M44 50 C32 28 18 26 10 32" stroke="#5e1010" stroke-width="1.5" fill="none"/></g>
<g class="flapR"><path d="M50 52 C66 18 92 20 96 34 C88 32 84 40 88 46 C80 42 74 48 76 56 C68 50 60 56 52 60Z" fill="#a61e1e"/><path d="M52 52 C66 30 82 28 92 34" stroke="#5e1010" stroke-width="1.5" fill="none"/></g>
<path class="sway" d="M30 74 C14 80 8 70 4 62 C10 66 16 66 22 64" stroke="#c92a2a" stroke-width="7" fill="none" stroke-linecap="round"/>
<path d="M4 62 l-2 -6 l6 3Z" fill="#c92a2a"/>
<ellipse cx="44" cy="70" rx="20" ry="15" fill="#c92a2a"/>
<ellipse cx="46" cy="75" rx="13" ry="8" fill="#ffc078"/>
<path d="M52 62 C58 48 62 40 66 34" stroke="#c92a2a" stroke-width="12" stroke-linecap="round" fill="none"/>
<path d="M58 30 C62 18 84 18 90 28 C92 34 86 38 78 38 L64 40 C58 40 56 34 58 30Z" fill="#c92a2a"/>
<path d="M78 38 L90 34 L88 40 L76 42Z" fill="#ffc078"/>
<path d="M62 22 L56 10 L66 20Z M70 20 L70 6 L74 19Z" fill="#ffd8a8"/>
<circle class="blink" cx="74" cy="27" r="3.2" fill="#ffe066"/><path d="M74 25 V29" stroke="#222" stroke-width="1.4"/>
<path d="M88 30 l3 -1" stroke="#5e1010" stroke-width="1.5"/>
<path d="M36 82 l-2 9 h6Z M52 82 l0 9 h6Z" fill="#8f1d1d"/>
<path d="M40 56 l4 -6 l3 6 l4 -6 l3 6" fill="#ffd8a8"/>

<g class="flick"><path d="M91 33 C96 31 99 34 99 36 C97 35 95 36 92 36Z" fill="#ff922b"/></g>
</g>`);

const KAIJU = wrap(`${shadow}<g class="bob">
<path class="sway" d="M30 80 C14 84 6 78 2 70 C8 72 14 70 20 68" stroke="#2f5d3a" stroke-width="10" fill="none" stroke-linecap="round"/>
<path d="M34 92 L30 60 C30 40 40 28 54 28 C66 28 72 38 70 52 L66 92Z" fill="#2f5d3a"/>
<path d="M44 92 L42 66 C44 56 58 56 60 66 L58 92Z" fill="#6b8f5a"/>
<g class="glow"><path d="M32 70 L22 64 L30 60 L20 52 L30 50 L22 40 L34 42 L30 30 L40 34 L40 24 L48 30Z" fill="#8ce8ff"/></g>
<path d="M50 18 C58 12 74 14 80 22 C84 28 82 34 76 36 L66 38 C58 38 52 34 50 28Z" fill="#2f5d3a"/>
<path d="M68 34 L82 32 L80 38 L68 40Z" fill="#1d3a24"/>
<path d="M70 34 l1.5 2.5 l1.5-2.5 l1.5 2.5 l1.5-2.5 l1.5 2.5" stroke="#fff" stroke-width="1" fill="none"/>
<circle class="blink" cx="68" cy="24" r="2.6" fill="#ffe066"/>
<path d="M63 20 L72 22" stroke="#1d3a24" stroke-width="2"/>
<path d="M60 52 C66 54 70 58 72 62 M62 58 L70 64" stroke="#2f5d3a" stroke-width="5" stroke-linecap="round"/>
<path d="M34 92 h12 M54 92 h12" stroke="#1d3a24" stroke-width="3"/>
</g>`);

const CAT = wrap(`${shadow}<g class="bob">
<path class="sway" d="M66 84 C86 84 90 64 82 56" stroke="#f08c00" stroke-width="7" fill="none" stroke-linecap="round"/>
<ellipse cx="50" cy="78" rx="20" ry="16" fill="#ff922b"/>
<ellipse cx="50" cy="82" rx="11" ry="10" fill="#fff4e6"/>
<path d="M28 44 L30 18 L44 32Z M72 44 L70 18 L56 32Z" fill="#ff922b"/><path d="M31 38 L32 24 L40 32Z M69 38 L68 24 L60 32Z" fill="#ffc9c9"/>
<circle cx="50" cy="46" r="22" fill="#ff922b"/>
<path d="M40 28 L44 36 M50 25 V34 M60 28 L56 36" stroke="#d9480f" stroke-width="2.5" stroke-linecap="round"/>
<g class="blink"><ellipse cx="41" cy="47" rx="4" ry="5" fill="#2b8a3e"/><ellipse cx="59" cy="47" rx="4" ry="5" fill="#2b8a3e"/><ellipse cx="41" cy="47" rx="1.3" ry="4" fill="#111"/><ellipse cx="59" cy="47" rx="1.3" ry="4" fill="#111"/></g>
<path d="M48 54 L52 54 L50 56Z" fill="#e64980"/><path d="M50 56 Q46 60 43 58 M50 56 Q54 60 57 58" stroke="#7a2e2e" stroke-width="1.3" fill="none"/>
<path d="M30 54 L40 55 M30 58 L40 57 M70 54 L60 55 M70 58 L60 57" stroke="#fff" stroke-width="1"/>
</g>`);

const DOG = wrap(`${shadow}<g class="bob">
<path class="sway" d="M66 80 C80 76 82 66 78 60" stroke="#e8a35a" stroke-width="7" fill="none" stroke-linecap="round"/>
<ellipse cx="50" cy="78" rx="20" ry="15" fill="#e8a35a"/><ellipse cx="50" cy="82" rx="11" ry="9" fill="#fff"/>
<path d="M28 40 L32 18 L44 30Z M72 40 L68 18 L56 30Z" fill="#c27a35"/>
<circle cx="50" cy="45" r="22" fill="#e8a35a"/>
<ellipse cx="50" cy="54" rx="13" ry="10" fill="#fff"/>
<g class="blink"><circle cx="41" cy="44" r="3.4" fill="#222"/><circle cx="59" cy="44" r="3.4" fill="#222"/></g>
<ellipse cx="50" cy="51" rx="4" ry="3" fill="#222"/>
<path d="M50 54 Q46 59 43 57 M50 54 Q54 59 57 57" stroke="#222" stroke-width="1.4" fill="none"/>
<path d="M48 58 Q50 66 52 58Z" fill="#ff6b8b"/>
</g>`);

const UNICORN = wrap(`${shadow}<g class="bob">
<path d="M34 92 V74 M44 92 V76 M58 92 V76 M68 92 V74" stroke="#e9e4f5" stroke-width="6" stroke-linecap="round"/>
<ellipse cx="50" cy="70" rx="24" ry="14" fill="#fff"/>
<path class="sway" d="M26 66 C12 64 10 78 16 84 C14 76 20 72 26 74Z" fill="#b197fc"/>
<path d="M62 62 C64 46 66 36 70 30" stroke="#fff" stroke-width="14" stroke-linecap="round"/>
<ellipse cx="76" cy="30" rx="13" ry="10" fill="#fff"/>
<path d="M76 20 L84 2 L80 21Z" fill="#ffd43b" stroke="#f59f00"/>
<path d="M64 22 C56 26 54 38 58 50 C60 40 62 34 68 30Z" fill="#ff8cc6"/><path d="M60 32 C54 38 54 48 58 56" stroke="#74c0fc" stroke-width="4" fill="none"/>
<circle class="blink" cx="78" cy="28" r="2.4" fill="#5f3dc4"/>
<ellipse cx="86" cy="34" rx="2" ry="1.4" fill="#ffc9c9"/>
</g>`);

const BOMB = wrap(`${shadow}<g class="bob">
<circle cx="48" cy="62" r="28" fill="#25262b"/><circle cx="38" cy="52" r="7" fill="#5c5f66" opacity=".7"/>
<rect x="56" y="28" width="12" height="10" rx="2" fill="#495057" transform="rotate(35 62 33)"/>
<path d="M66 28 C72 18 82 20 84 12" stroke="#c99a5b" stroke-width="2.5" fill="none"/>
<g class="flick"><circle cx="85" cy="10" r="5" fill="#ffd43b"/><path d="M85 2 V-1 M92 10 H95 M78 4 l-2-2 M91 4 l2-2" stroke="#ff922b" stroke-width="2"/></g>
<g class="blink"><ellipse cx="40" cy="62" rx="3" ry="4" fill="#fff"/><ellipse cx="54" cy="62" rx="3" ry="4" fill="#fff"/></g>
<path d="M40 72 Q47 76 54 72" stroke="#fff" stroke-width="1.8" fill="none"/>
</g>`);

const GHOST = wrap(`<ellipse cx="50" cy="96" rx="18" ry="3" fill="#000" opacity=".18"/><g class="bob">
<path class="wob" d="M24 50 C24 20 76 20 76 50 L76 86 L68 80 L60 88 L50 80 L40 88 L32 80 L24 86Z" fill="#f8f9fa" stroke="#dee2e6" stroke-width="1.5"/>
<g class="blink"><ellipse cx="41" cy="48" rx="4.5" ry="6" fill="#212529"/><ellipse cx="59" cy="48" rx="4.5" ry="6" fill="#212529"/></g>
<ellipse cx="50" cy="62" rx="5" ry="6" fill="#212529"/>
<ellipse cx="34" cy="58" rx="4" ry="2" fill="#ffb3c6" opacity=".6"/><ellipse cx="66" cy="58" rx="4" ry="2" fill="#ffb3c6" opacity=".6"/>
</g>`);

const ROBOT = wrap(`${shadow}<g class="bob">
<rect x="32" y="62" width="36" height="28" rx="5" fill="#868e96"/><rect x="40" y="68" width="20" height="10" rx="2" fill="#343a40"/>
<circle class="flick" cx="45" cy="73" r="2" fill="#69db7c"/><circle cx="55" cy="73" r="2" fill="#ff6b6b"/>
<path d="M32 70 L22 78 M68 70 L78 78" stroke="#adb5bd" stroke-width="5" stroke-linecap="round"/>
<rect x="26" y="22" width="48" height="38" rx="9" fill="#ced4da" stroke="#868e96" stroke-width="2"/>
<path d="M50 22 V10" stroke="#868e96" stroke-width="3"/><circle class="flick" cx="50" cy="8" r="4" fill="#ff6b6b"/>
<rect x="32" y="32" width="36" height="16" rx="6" fill="#212529"/>
<g class="blink"><rect x="38" y="36" width="8" height="8" rx="2" fill="#4dabf7"/><rect x="54" y="36" width="8" height="8" rx="2" fill="#4dabf7"/></g>
<path d="M40 54 H60" stroke="#495057" stroke-width="2" stroke-dasharray="3 2"/>
</g>`);

const SLIME = wrap(`<ellipse cx="50" cy="94" rx="30" ry="4" fill="#000" opacity=".22"/><g class="wob">
<path d="M16 92 C14 60 30 36 50 36 C70 36 86 60 84 92Z" fill="#51cf66" opacity=".92"/>
<path d="M26 60 C30 48 40 42 48 42" stroke="#b2f2bb" stroke-width="5" fill="none" stroke-linecap="round"/>
<g class="blink"><ellipse cx="40" cy="66" rx="4" ry="6" fill="#1b4332"/><ellipse cx="60" cy="66" rx="4" ry="6" fill="#1b4332"/></g>
<path d="M44 78 Q50 83 56 78" stroke="#1b4332" stroke-width="2" fill="none" stroke-linecap="round"/>
</g>`);

const GOLEM = wrap(`${shadow}<g class="bob">
<path d="M30 92 L32 76 L44 76 L44 92Z M56 92 L56 76 L68 76 L70 92Z" fill="#6c6f78"/>
<path d="M24 46 L76 46 L80 78 L20 78Z" fill="#868e96" stroke="#5c5f66" stroke-width="2"/>
<path d="M14 50 L24 48 L26 72 L12 72Z M86 50 L76 48 L74 72 L88 72Z" fill="#7a7f88" stroke="#5c5f66" stroke-width="2"/>
<path d="M36 52 L44 60 L40 68 M62 54 L58 62" stroke="#5c5f66" stroke-width="2" fill="none"/>
<path d="M34 18 L66 18 L70 46 L30 46Z" fill="#9aa0a8" stroke="#5c5f66" stroke-width="2"/>
<g class="glow"><rect x="38" y="28" width="8" height="5" fill="#74f0ff"/><rect x="54" y="28" width="8" height="5" fill="#74f0ff"/></g>
<path d="M42 39 H58" stroke="#5c5f66" stroke-width="2.5"/>
<path class="glow" d="M48 60 l4 0 l-1 6 l3 0 l-5 8 l1-6 l-3 0Z" fill="#74f0ff"/>
</g>`);

const GIANT = wrap(`${shadow}<g class="bob">
<path d="M30 92 L34 70 L66 70 L70 92Z" fill="#6f4e37"/>
<path d="M28 52 L72 52 L68 76 L32 76Z" fill="#8d6e4a"/>
<path d="M28 54 L14 74 M72 54 L86 72" stroke="#c99c74" stroke-width="9" stroke-linecap="round"/>
<path d="M84 72 L92 42" stroke="#6b4423" stroke-width="7" stroke-linecap="round"/><ellipse cx="92" cy="38" rx="7" ry="9" fill="#6b4423"/>
<circle cx="50" cy="34" r="20" fill="#c99c74"/>
<path d="M34 24 C38 14 62 14 66 24" stroke="#5c3d2e" stroke-width="5" fill="none"/>
<circle class="blink" cx="50" cy="34" r="6" fill="#fff"/><circle cx="50" cy="34" r="3" fill="#2b2b2b"/>
<path d="M40 46 Q50 42 60 46" stroke="#5c3d2e" stroke-width="2.5" fill="none"/><path d="M44 45 l2 3 l2 -3 M52 45 l2 3 l2-3" fill="#fff"/>
</g>`);

const UFO = wrap(`<g class="bob">
<path class="glow" d="M38 58 L22 96 L78 96 L62 58Z" fill="#b2f2bb" opacity=".35"/>
<ellipse cx="50" cy="42" rx="18" ry="16" fill="#a5d8ff" opacity=".85"/>
<circle cx="50" cy="42" r="9" fill="#8ce99a"/><g class="blink"><ellipse cx="46" cy="41" rx="2.6" ry="3.6" fill="#111"/><ellipse cx="54" cy="41" rx="2.6" ry="3.6" fill="#111"/></g>
<ellipse cx="50" cy="56" rx="42" ry="11" fill="#868e96"/><ellipse cx="50" cy="53" rx="42" ry="8" fill="#ced4da"/>
<g class="flick"><circle cx="24" cy="57" r="3" fill="#ffd43b"/><circle cx="50" cy="61" r="3" fill="#ff6b6b"/><circle cx="76" cy="57" r="3" fill="#4dabf7"/></g>
</g>`);

const PHOENIX = wrap(`<g class="bob">
<g class="flick"><path d="M50 70 C44 84 40 92 30 98 C44 96 50 90 52 82 C54 92 62 98 72 98 C60 90 56 82 54 70Z" fill="#ffd43b"/></g>
<path d="M48 66 C40 84 34 92 24 96 C40 94 48 86 50 78 C52 86 60 94 76 96 C66 92 60 84 52 66Z" fill="#ff922b"/>
<g class="flapL"><path d="M44 50 C26 30 8 34 4 44 C14 42 18 50 14 58 C24 52 32 58 44 60Z" fill="#f03e3e"/><path d="M42 52 C28 40 16 40 10 46" stroke="#ffd43b" stroke-width="2" fill="none"/></g>
<g class="flapR"><path d="M56 50 C74 30 92 34 96 44 C86 42 82 50 86 58 C76 52 68 58 56 60Z" fill="#f03e3e"/><path d="M58 52 C72 40 84 40 90 46" stroke="#ffd43b" stroke-width="2" fill="none"/></g>
<ellipse cx="50" cy="56" rx="11" ry="15" fill="#f76707"/>
<circle cx="50" cy="36" r="10" fill="#f76707"/>
<path d="M46 26 C44 16 50 12 52 6 C54 14 58 18 54 26Z" fill="#ffd43b"/>
<path d="M50 40 L46 46 L54 42Z" fill="#ffd43b"/>
<circle class="blink" cx="47" cy="34" r="1.8" fill="#212529"/><circle class="blink" cx="54" cy="34" r="1.8" fill="#212529"/>
</g>`);

const KRAKEN = wrap(`<ellipse cx="50" cy="96" rx="30" ry="3" fill="#000" opacity=".2"/><g class="bob">
<g class="sway"><path d="M30 64 C18 74 12 88 20 94 C22 84 28 78 34 72" stroke="#9c36b5" stroke-width="7" fill="none" stroke-linecap="round"/></g>
<g class="sway" style="animation-delay:-.6s"><path d="M42 70 C38 82 38 92 46 96" stroke="#9c36b5" stroke-width="7" fill="none" stroke-linecap="round"/></g>
<g class="sway" style="animation-delay:-1.1s"><path d="M58 70 C62 82 62 92 54 96" stroke="#9c36b5" stroke-width="7" fill="none" stroke-linecap="round"/></g>
<g class="sway" style="animation-delay:-.3s"><path d="M70 64 C82 74 88 88 80 94 C78 84 72 78 66 72" stroke="#9c36b5" stroke-width="7" fill="none" stroke-linecap="round"/></g>
<path d="M24 56 C20 20 80 20 76 56 C72 70 28 70 24 56Z" fill="#ae3ec9"/>
<circle cx="38" cy="34" r="3" fill="#e599f7"/><circle cx="62" cy="30" r="2.4" fill="#e599f7"/><circle cx="54" cy="24" r="1.8" fill="#e599f7"/>
<g class="blink"><circle cx="40" cy="50" r="6" fill="#fff"/><circle cx="60" cy="50" r="6" fill="#fff"/><circle cx="41" cy="51" r="3" fill="#212529"/><circle cx="61" cy="51" r="3" fill="#212529"/></g>
<path d="M44 60 Q50 64 56 60" stroke="#5f1a6e" stroke-width="2" fill="none"/>
</g>`);

const SPIRIT = wrap(`<g class="bob">
<circle class="glow" cx="50" cy="52" r="30" fill="#b197fc" opacity=".35"/>
<circle cx="50" cy="52" r="21" fill="#e5dbff"/>
<g class="spin"><path d="M50 14 l2 6 6 2 -6 2 -2 6 -2-6 -6-2 6-2Z M84 52 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5-4 -4-1.5 4-1.5Z M18 70 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5-4 -4-1.5 4-1.5Z" fill="#ffe066"/></g>
<g class="blink"><ellipse cx="43" cy="51" rx="3.4" ry="4.6" fill="#5f3dc4"/><ellipse cx="57" cy="51" rx="3.4" ry="4.6" fill="#5f3dc4"/></g>
<path d="M45 60 Q50 64 55 60" stroke="#5f3dc4" stroke-width="1.8" fill="none" stroke-linecap="round"/>
</g>`);

const FOX = wrap(`${shadow}<g class="bob">
<path class="sway" d="M64 80 C88 84 92 62 80 54 C82 66 76 72 66 72Z" fill="#f76707"/><path d="M84 60 C86 56 84 54 82 54 C82 58 82 60 84 60Z" fill="#fff"/>
<ellipse cx="50" cy="78" rx="18" ry="14" fill="#f76707"/><ellipse cx="50" cy="82" rx="10" ry="9" fill="#fff"/>
<path d="M28 40 L28 12 L46 30Z M72 40 L72 12 L54 30Z" fill="#f76707"/><path d="M31 32 L31 18 L41 28Z M69 32 L69 18 L59 28Z" fill="#343a40"/>
<path d="M26 40 C26 26 74 26 74 40 C74 54 60 64 50 64 C40 64 26 54 26 40Z" fill="#f76707"/>
<path d="M30 46 C36 50 44 52 50 64 C56 52 64 50 70 46 C66 58 58 64 50 64 C42 64 34 58 30 46Z" fill="#fff"/>
<g class="blink"><path d="M37 42 Q41 38 45 42" stroke="#212529" stroke-width="2.4" fill="none"/><path d="M55 42 Q59 38 63 42" stroke="#212529" stroke-width="2.4" fill="none"/></g>
<ellipse cx="50" cy="59" rx="3" ry="2.2" fill="#212529"/>
</g>`);

const SNAKE = wrap(`${shadow}<g class="bob">
<ellipse cx="50" cy="84" rx="30" ry="10" fill="#2f9e44"/><ellipse cx="50" cy="76" rx="22" ry="8" fill="#37b24d"/><ellipse cx="50" cy="68" rx="14" ry="6" fill="#40c057"/>
<path class="sway" d="M54 66 C62 54 56 42 50 36" stroke="#40c057" stroke-width="11" fill="none" stroke-linecap="round"/>
<ellipse cx="48" cy="30" rx="14" ry="11" fill="#40c057"/>
<g class="blink"><ellipse cx="42" cy="27" rx="3" ry="3.6" fill="#ffe066"/><ellipse cx="54" cy="27" rx="3" ry="3.6" fill="#ffe066"/><path d="M42 24.5 V29.5 M54 24.5 V29.5" stroke="#111" stroke-width="1.4"/></g>
<g class="flick"><path d="M48 40 V48 L45 52 M48 48 L51 52" stroke="#e03131" stroke-width="1.6" fill="none"/></g>
<path d="M36 82 h6 M50 86 h6 M62 80 h6" stroke="#2b8a3e" stroke-width="2"/>
</g>`);

const WOLF = wrap(`${shadow}<g class="bob">
<path class="sway" d="M66 82 C84 84 88 70 82 62" stroke="#868e96" stroke-width="8" fill="none" stroke-linecap="round"/>
<ellipse cx="50" cy="78" rx="20" ry="15" fill="#868e96"/><ellipse cx="50" cy="82" rx="11" ry="9" fill="#e9ecef"/>
<path d="M28 42 L28 12 L44 28Z M72 42 L72 12 L56 28Z" fill="#5c5f66"/>
<path d="M26 42 C26 22 74 22 74 42 C74 52 62 56 58 60 L50 70 L42 60 C38 56 26 52 26 42Z" fill="#868e96"/>
<path d="M40 52 C44 56 46 60 50 70 C54 60 56 56 60 52 C56 50 44 50 40 52Z" fill="#e9ecef"/>
<g class="blink"><path d="M36 40 L44 42 L37 45Z M64 40 L56 42 L63 45Z" fill="#ffd43b"/></g>
<ellipse cx="50" cy="60" rx="3.5" ry="2.6" fill="#212529"/>
<path d="M34 34 L44 38 M66 34 L56 38" stroke="#343a40" stroke-width="2"/>
</g>`);

const NOTEBOOK = wrap(`${shadow}<g class="bob">
<rect x="24" y="12" width="52" height="76" rx="3" fill="#141414" stroke="#3a3a3a" stroke-width="2"/>
<rect x="24" y="12" width="7" height="76" fill="#0a0a0a"/>
<path d="M40 32 L66 32 M40 40 L60 40" stroke="#e9ecef" stroke-width="3" stroke-linecap="round"/>
<path d="M44 56 L62 56 M53 50 V70" stroke="#c92a2a" stroke-width="3"/>
<g class="flick"><circle cx="78" cy="14" r="2" fill="#ff6b6b"/></g>
<path class="sway" d="M70 86 L76 98" stroke="#c92a2a" stroke-width="2"/>
</g>`);

const CHICKEN = wrap(`${shadow}<g class="bob">
<path d="M42 90 V82 M56 90 V82" stroke="#f59f00" stroke-width="3"/>
<ellipse cx="50" cy="66" rx="22" ry="18" fill="#fff"/>
<path class="sway" d="M28 60 C18 56 16 66 24 70Z" fill="#f1f3f5"/>
<circle cx="56" cy="40" r="14" fill="#fff"/>
<path d="M50 26 C50 20 54 20 56 24 C58 18 62 20 62 26Z" fill="#e03131"/>
<path d="M68 40 L76 43 L68 46Z" fill="#f59f00"/><path d="M66 48 C68 54 64 56 62 50Z" fill="#e03131"/>
<circle class="blink" cx="60" cy="37" r="2.4" fill="#212529"/>
</g>`);

const TREE = wrap(`${shadow}<g class="bob">
<path d="M44 94 L46 64 L54 64 L56 94Z" fill="#8b5a2b"/>
<g class="sway" style="transform-origin:50% 100%"><circle cx="50" cy="38" r="24" fill="#2f9e44"/><circle cx="32" cy="50" r="14" fill="#37b24d"/><circle cx="68" cy="50" r="14" fill="#37b24d"/><circle cx="50" cy="22" r="14" fill="#40c057"/></g>
<g class="blink"><circle cx="43" cy="44" r="3" fill="#1b4332"/><circle cx="57" cy="44" r="3" fill="#1b4332"/></g>
<path d="M44 52 Q50 56 56 52" stroke="#1b4332" stroke-width="2" fill="none"/>
<circle cx="36" cy="32" r="3" fill="#ff6b6b"/><circle cx="64" cy="30" r="3" fill="#ff6b6b"/>
</g>`);

const SKELETON = wrap(`${shadow}<g class="bob">
<path d="M42 92 L44 76 M58 92 L56 76 M38 66 L28 78 M62 66 L72 78" stroke="#f1efe6" stroke-width="4" stroke-linecap="round"/>
<path d="M50 60 V80 M42 64 H58 M43 69 H57 M44 74 H56" stroke="#f1efe6" stroke-width="3" stroke-linecap="round"/>
<path d="M30 38 C30 16 70 16 70 38 C70 48 64 52 62 56 L38 56 C36 52 30 48 30 38Z" fill="#f8f9fa"/>
<g class="blink"><ellipse cx="41" cy="40" rx="6" ry="7" fill="#212529"/><ellipse cx="59" cy="40" rx="6" ry="7" fill="#212529"/></g>
<circle class="glow" cx="41" cy="41" r="2" fill="#ff6b6b"/><circle class="glow" cx="59" cy="41" r="2" fill="#ff6b6b"/>
<path d="M48 48 L50 44 L52 48Z" fill="#212529"/>
<path d="M40 56 V60 M45 56 V60 M50 56 V60 M55 56 V60 M60 56 V60" stroke="#adb5bd" stroke-width="1.5"/>
</g>`);

export const ART = {
  dragon: DRAGON, kaiju: KAIJU, cat: CAT, dog: DOG, unicorn: UNICORN, bomb: BOMB, ghost: GHOST, robot: ROBOT,
  slime: SLIME, golem: GOLEM, giant: GIANT, ufo: UFO, phoenix: PHOENIX, kraken: KRAKEN, spirit: SPIRIT, fox: FOX,
  snake: SNAKE, wolf: WOLF, notebook: NOTEBOOK, chicken: CHICKEN, tree: TREE, skeleton: SKELETON,
  girl: chibi({ hair: '#ff8fab', hairStyle: 'twintails', eye: '#c2255c', outfit: '#364fc7', outfit2: '#fff', dress: true, acc: ['sailor', 'ribbon', 'blush', 'angry'] }),
  princess: chibi({ hair: '#ffd43b', hairStyle: 'long', eye: '#1971c2', outfit: '#f783ac', dress: true, acc: ['crown', 'blush', 'wand'] }),
  angel: chibi({ hair: '#ffe8a3', hairStyle: 'short', eye: '#4dabf7', outfit: '#f8f9fa', dress: true, acc: ['halo', 'wings', 'blush'] }),
  demon: chibi({ skin: '#ffd3c4', hair: '#7a0d22', hairStyle: 'long', eye: '#e03131', outfit: '#1f1218', dress: true, acc: ['horns', 'batwings', 'tail', 'fangs', 'blush'] }),
  ninja: chibi({ hair: '#1d1d26', hairStyle: 'spiky', eye: '#495057', outfit: '#25262b', acc: ['mask', 'headband', 'sword'] }),
  wizard: chibi({ hair: '#dee2e6', hairStyle: 'short', eye: '#364fc7', outfit: '#1c4fb5', dress: true, acc: ['wizardhat', 'beard', 'staff'] }),
  witch: chibi({ hair: '#212529', hairStyle: 'long', eye: '#7048e8', outfit: '#3b1f6e', dress: true, acc: ['witchhat', 'wand', 'blush'] }),
  knight: chibi({ outfit: '#adb5bd', eye: '#1c7ed6', acc: ['helmet', 'armor', 'sword', 'cape'], plume: true, cape: '#1c4fb5', cape2: '#0b2a6e' }),
  soldier: chibi({ outfit: '#5c7a3a', legs: '#3d5226', eye: '#343a40', acc: ['helmet'], helmetColor: '#4f6b30' }),
  shinigami: chibi({ skin: '#cfd3dc', faceShadow: '#2b2833', outfit: '#151319', legs: '#0b0a0d', acc: ['hood', 'glowEyes', 'scythe', 'rags'] }),
  vampire: chibi({ skin: '#f1e7ef', hair: '#141218', hairStyle: 'slick', eye: '#c92a2a', outfit: '#1b1b22', acc: ['cape', 'fangs'], cape: '#b3122e', cape2: '#2b0a12' }),
  zombie: chibi({ skin: '#9bc28a', hair: '#3d3a2a', hairStyle: 'short', eye: '#e9ecef', outfit: '#6b5b4b', legs: '#3b342b', acc: ['stitches', 'rags', 'bandage'] }),
  shadow: chibi({ skin: '#2b2b38', hair: '#15151d', hairStyle: 'spiky', eye: '#f8f9fa', outfit: '#1b1b24', legs: '#101016', acc: ['glowEyes'] }),
  boy: chibi({ hair: '#5c3d2e', hairStyle: 'spiky', eye: '#2b8a3e', outfit: '#1c7ed6', acc: [] }),
  catgirl: chibi({ hair: '#f8f9fa', hairStyle: 'long', eye: '#f59f00', outfit: '#212529', dress: true, acc: ['catears', 'blush', 'tail'] }),
  nerd: chibi({ hair: '#343a40', hairStyle: 'short', eye: '#495057', outfit: '#e9ecef', acc: ['glasses'] }),
};

const cache = {};
export function artUrl(key, svg) {
  const src = svg || ART[key];
  if (!src) return null;
  const k = svg ? 'svg:' + svg.length + ':' + svg.slice(0, 40) + svg.slice(-40) : key;
  if (!cache[k]) cache[k] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
  return cache[k];
}
