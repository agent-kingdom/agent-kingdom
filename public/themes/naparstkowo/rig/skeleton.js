'use strict';
// Naparstkowo: szkielet skrzata (spec §A.1) i kości stylu (KISRig cfg.extraBones, docs/RIG.md §Vector skins).
// Liczby zmierzone na dawnym rysunku (art.js, kanon B): stopy w (0,0), twarzą w +x, y w dół, jednostka u postaci.
//   window.NP_RIG_BONES   wymiary kości dla KISRig (bones)
//   window.NP_RIG_EXTRA   kości stylu; inne pliki mogą dopisać własne (push) przed pierwszym render()
// Kości stylu (klasa np-<id>, kanał klipu w nawiasie):
//   cape    peleryna, rodzic hip, za wszystkim (przed armF); zaczep jedzie z tułowiem, kąt 0,65·lean + kanał
//           (cape: liczba = kąt w stopniach albo [kąt, sy]); rąbek nigdy nie schodzi niżej niż 0,6 u nad ziemią
//   apron   dół fartucha (część 'apron'), rodzic hip, staw w pasie (nie w biodrze), więc fartuch wisi z paska;
//           kąt = kanał skirt klipu albo 0,45 · średni kąt ud + 0,25 · lean, skala z skirtS
//   thimble naparstek z lampką albo szpilką (część 'thimble'), rodzic head (hat: [x, y, kąt] — zdjęcie naparstka)
//   face    twarz (część 'face': czaszka i rysy wariantu look.face), rodzic head, nad włosami; bez kanału
//   bangs   grzywka (część 'bangs'), rodzic head, nad twarzą, pod naparstkiem; bez kanału
//   cargo   ładunek silnika (część 'cargo': jedyne <g class="tool np-load">), rodzic torso, przed głową i bliższą ręką
//           (cargo: [x, y, kąt] względem [5,6; −3,2] od pasa)
//   flagH   flaga-szpilka trzymana w dalszej dłoni (część 'flagHeld'), w punkcie chwytu, zawsze odchylona 14° do tyłu
// Bez NpDraw (inny styl niż Naparstkowo, rig/draw.js) plik niczego nie definiuje.
if (window.NpDraw) window.NP_RIG_BONES = {
  thigh: 5.4, // biodro → kolano
  shin: 4.05, // kolano → kostka
  ankle: 1.55, // kostka nad podeszwą
  ua: 4.9, // bark → łokieć
  fa: 3.85, // łokieć → nadgarstek
  hand: 2.6, // nadgarstek → koniec mitenki
  grip: [0, 1.05], // punkt chwytu w kości dłoni
  hipStand: [0.1, -11.0], // miednica w pozie stojącej
  hipN: [2.1, 0],
  hipF: [-2.1, 0],
  waist: [0.3, -15.0], // staw pasa w świecie (informacyjnie; rdzeń liczy go z torsoAt)
  torsoAt: [0.2, -4.0], // waist − hipStand
  neck: [0.9, -6.5], // względem pasa → świat [1,2; −21,5]
  shoulderN: [3.7, -6.0], // → świat [4; −21]
  shoulderF: [0.4, -6.0], // → świat [0,7; −21]: celowo pod napierśnikiem (dalsza ręka sięga stanowiska)
  height: 38.0, // czubek naparstka
  foot: { heel: 1.9, ball: 3.1, toe: 1.5 }, // geometria stopy dla generatora chodu
};

(() => {
  const B = window.NP_RIG_BONES;
  if (!B) return;
  const RAD = Math.PI / 180;
  const rotv = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];
  const angleOf = ([x, y]) => Math.atan2(-x, y) / RAD;
  const CAPE_A0 = [0.4, -8.5]; // zaczep peleryny względem pasa (świat [0,7; −23,5])
  const CAPE_LEN = { hero: 20.4, helper: 16.8 };
  // Klip pomocnika (selektor z .peltast) ma krótszą pelerynę; reszta liczy z długą (bezpieczniej dla rąbka).
  const kindOf = (clip) => (/\.peltast\b/.test(window.NapRig?.clips?.get(clip)?.selector || '') ? 'helper' : 'hero');
  window.NP_RIG_EXTRA = [
    {
      id: 'cape', parent: 'hip', before: 'armF', at: B.torsoAt, fmt: 'trs', channel: 'cape', part: 'cape',
      auto(p, j, info) {
        const t = rotv(CAPE_A0, p.lean);
        const ch = p.cape;
        const sway = Array.isArray(ch) ? ch[0] || 0 : ch || 0;
        const sMul = Array.isArray(ch) && ch[1] != null ? ch[1] : 1;
        // zaczep w układzie korzenia: pas + zaczep obrócony o miednicę i tułów; ziemia y = 0 (przesunięcie root w y też)
        const a = rotv(CAPE_A0, p.hipa + p.lean);
        const anchorY = j.waist[1] + a[1] + (p.root?.[1] || 0);
        const lying = Math.abs(p.rot || 0) > 30;
        const sy = lying ? 1 : Math.min(1, (-anchorY - 0.6) / CAPE_LEN[kindOf(info.clip)]);
        return [t[0], t[1], 0.65 * p.lean + sway, 1, Math.max(0.35, sy) * sMul];
      },
    },
    // Naramiennika (dawna kość capeS nad bliższym barkiem) już nie ma: płat w barwie drużyny zasłaniał ramię i dłoń
    // z narzędziem, a z daleka czytał się jak niebieska rękawica; barwę drużyny niesie peleryna.
    {
      id: 'apron', parent: 'hip', before: 'skirt', at: B.torsoAt, fmt: 'rs', part: 'apron',
      auto(p, j) {
        const s = p.skirtS || [1, 1];
        if (p.skirt != null) return [p.skirt, s[0], s[1]];
        const tN = angleOf([j.kneeN[0] - j.hipN[0], j.kneeN[1] - j.hipN[1]]) - p.hipa;
        const tF = angleOf([j.kneeF[0] - j.hipF[0], j.kneeF[1] - j.hipF[1]]) - p.hipa;
        const a = Math.max(-48, Math.min(30, 0.45 * ((tN + tF) / 2) + 0.25 * p.lean));
        return [a, s[0], s[1]];
      },
    },
    { id: 'thimble', parent: 'head', after: 'part', fmt: 'tr', channel: 'hat', part: 'thimble' },
    // twarz i grzywka (parts/base.js): nad włosami i czaszką, pod naparstkiem; bez kanału, więc bez animacji
    { id: 'face', parent: 'head', after: 'part', part: 'face' },
    { id: 'bangs', parent: 'head', after: 'face', part: 'bangs' },
    { id: 'cargo', parent: 'torso', after: 'part', at: [5.6, -3.2], fmt: 'tr', channel: 'cargo', part: 'cargo' },
    {
      id: 'flagH', parent: 'handF', before: 'part', at: B.grip, part: 'flagHeld', tol: [0.6],
      // drzewce odchylone od pionu świata o 14° do tyłu (główka za karkiem, jak niesiony sztandar), niezależnie od kąta
      // dłoni i obrotu całej postaci: płat i wszywka wloką się za postacią, nad peleryną, a nie przed twarzą
      auto: (p, j) => -14 - j.handFA - (p.rot || 0),
    },
  ];
})();
