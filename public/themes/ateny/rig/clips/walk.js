'use strict';
// Chód lalki Aten. Klucze nie są rozpisane ręcznie: cykl liczy generator AtGait z mechaniki stopy (przetoczenie z pięty
// przez całą stopę na palce, przeniesienie po łuku), bo stopa na ziemi musi cofać się w stałym tempie, a kąty stawów
// CSS interpoluje liniowo, więc klucze są gęste i liniowe, a kształt ruchu siedzi w tych liczbach.
// Generator jest wspólny (core/rig.js, KISRig.gait); tu tylko wymiary Aten: stopa zmierzona na części `foot`, skale
// postaci na mapie (figure.scale w art.js) i punkt chwytu drzewca flagi [6,5, −24] pochylonego o 2,6° (flag.js).
// Prędkość silnika bierze z window.KISMotion, więc krok nadąża za mapą także po zmianie stałych ruchu.
window.AtGait = window.KISRig.gait({
  bones: window.AT_RIG_PARTS?.bones || {},
  foot: { heel: 1.25, ball: 2.9, toe: 1.8 },
  scale: { hero: 1.45, helper: 1.1 },
  pole: [6.5, -24],
  poleTilt: 2.6,
});

// Marsz. Tempo gry to prawie dwie wysokości bohatera i ponad dwie i pół pomocnika na sekundę, czyli szybciej niż zwykły chód:
// krótki krok dawał 4 i 6 kroków na sekundę (nerwowe dreptanie). Dlatego stopy nie ślizgają się dzięki długiemu krokowi,
// a nie częstemu: bohater idzie sprężystym marszem z krótkim podporem, pomocnik biegnie truchtem z fazą lotu i rękami
// zgiętymi w łokciach. Każdy ma własny klip, bo długości kroku są różne. Bliższa ręka wymachuje przeciwnie do bliższej
// nogi (przedramię spóźnia się za ramieniem), dalsza dłoń trzyma drzewce flagi.
(() => {
  const G = window.AtGait;
  const lenU = G.BONES.ua || 6.1;
  const lenF = G.BONES.fa || 5.4;
  // Dłoń na drzewcu 2,6 u poniżej punktu chwytu flagi, na wysokości pasa: przy chwycie na wysokości piersi bark był tak
  // blisko dłoni, że łokieć składał się o 132 do 140°; niżej ręka zgina się o ok. 100 do 110°, przedramię idzie w przód.
  const GRIP = G.flagWrist(-82, 2.6);

  function march(name, selector, tempo, o) {
    const T = G.rd(G.cycle(o.stride, o.mul, o.k));
    const keys = G.keys(Object.assign({}, o, {
      T,
      pose(ph, { hipX, hipY, lean, N, dbl }) {
        const swing = Math.cos(G.TAU * (ph - 0.53)); // +1 ręka w przodzie, gdy bliższa noga w tyle
        const late = Math.cos(G.TAU * (ph - 0.59));
        const ua = o.armBase + o.armSwing * swing;
        const fa = ua + o.elbow + o.elbowSwing * (0.5 + 0.5 * late);
        const sh = G.shoulder(hipX, hipY, lean);
        // Spódnica idzie za bliższym udem z lekkim opóźnieniem.
        const leg = G.deg(Math.atan2(N[0] - hipX, N[1] - hipY));
        return {
          handN: G.hand(sh, ua, fa, lenU, lenF),
          handF: GRIP,
          handFa: -82,
          skirt: G.rd(-leg * 0.16),
          skirtS: [G.rd(1.03 + 0.03 * dbl), 1],
        };
      },
    }));
    AtRig.clip(name, { act: 'walk', selector, dur: T, [tempo]: T, keys });
  }

  // Bohater: krok 23 u, ok. 3,2 kroku na sekundę, podpór na granicy marszu i biegu.
  march('walk', '.w.hero.act-walk .rig', 'durHero', {
    stride: 46,
    mul: 1,
    k: G.K.hero,
    duty: 0.5,
    heelA: 15,
    toeA: 44,
    heelEnd: 0.07,
    heelOff: 0.28,
    lift: 3,
    cx: 0.25,
    hipX: 0.9,
    hipY: -18.4,
    bob: 0.15,
    tilt: 0.8,
    lean: 6,
    nod: -0.8,
    head: 2,
    headKeep: 0.85,
    armBase: -4,
    armSwing: 27,
    elbow: 16,
    elbowSwing: 20,
  });

  // Pomocnik: trucht, krok 23 u, ok. 4,8 kroku na sekundę, stopa na ziemi przez 40% cyklu, w środku krótki lot; miednica
  // opada w podporze i wznosi się w locie, odwrotnie niż w marszu, stopa ląduje prawie płasko, a pięta idzie wysoko.
  march('walk-pom', '.w.peltast.act-walk .rig', 'durHelper', {
    stride: 46,
    mul: G.M.factor.helper,
    k: G.K.helper,
    duty: 0.4,
    heelA: 8,
    toeA: 44,
    heelEnd: 0.05,
    heelOff: 0.2,
    lift: 4.8,
    cx: 0.7,
    hipX: 1,
    hipY: -18.4,
    bob: -0.4,
    tilt: 0.6,
    lean: 9,
    nod: 0.9,
    head: 2,
    headKeep: 0.9,
    armBase: -8,
    armSwing: 30,
    elbow: 58,
    elbowSwing: 22,
  });
})();
