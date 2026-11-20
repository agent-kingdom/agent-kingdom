'use strict';
// Antyk: wymiary szkieletu lalki ze stawami (u postaci: stopy w (0,0), twarz w +x, y w dół), zmierzone na rysunku sk7
// z themes/antyk/art.js (hoplita i peltast w kanonie 7 głów). Silnik (engine.js) podaje je KISRig.create jako bones;
// klipy i testy czytają je z AkRig.bones, a geometrię stopy (generator chodu) z AkRig.foot.
(() => {
  if (document.documentElement.dataset.theme !== 'antyk') return; // Ateny (baza antyk) mają własną lalkę
  const AK_BONES = {
    // długości w u
    ua: 5.6, // bark → łokieć (ARM7: łokieć w 5,6)
    fa: 4.5, // łokieć → nadgarstek (ARM7: nadgarstek 10,1)
    hand: 2.35, // nadgarstek → koniec dłoni (HAND7 do 12,45)
    grip: [0, 1.1], // chwyt w kości dłoni (W7_TOOLS: dłoń w 11,2 od barku)
    thigh: 7.5, // staw biodrowy → kolano (sk7: biodro −15,8, kolano −8,3)
    shin: 7.4, // kolano → kostka (sk7 7,2; wydłużone o 0,2, żeby noga sięgała w staniu)
    ankle: 1.1, // kostka nad podeszwą (LEG7: kostka 9,9 pod osią −11)
    torso: 9.2, // pas → szyja (informacyjnie)
    hipStand: [0, -15.8], // miednica w staniu (prawdziwe biodro sk7)
    torsoAt: [0.2, -1.6], // staw pasa względem miednicy → pas w (0,2; −17,4) (dół pancerza / pas)
    hipN: [0.9, 0], // stawy biodrowe względem miednicy
    hipF: [-0.7, 0],
    shoulderN: [1.0, -7.0], // bark bliższy względem pasa → (1,2; −24,4) jak arm7
    shoulderF: [-1.6, -6.8], // bark dalszy → (−1,4; −24,2), za tułowiem
    neck: [0.7, -9.2], // oś głowy względem pasa → (0,9; −26,6) (górny koniec szyi sk7)
    height: 36.7, // szczyt grzebienia hoplity (CREST7[1]: −36,7)
  };
  // Stopa dla generatora chodu (KISRig.gait): pięta i palce od kostki w u (FOOT7: pięta x −1,16, palce 3,46, kostka 0,15).
  const AK_FOOT = { heel: 1.3, ball: 2.2, toe: 1.05, ankle: 1.1 };
  // Punkty obrotu kości w pozie stojącej (bezwzględne u) — części rysują ścieżki sk7 w tych współrzędnych i owijają je
  // w translate(−pivot) (AkRig.kit.at).
  const AK_PIVOTS = {
    hip: [0, -15.8],
    waist: [0.2, -17.4],
    neck: [0.9, -26.6],
    shoulderN: [1.2, -24.4],
    shoulderF: [-1.4, -24.2],
    hipJointN: [0.9, -15.8],
    hipJointF: [-0.7, -15.8],
  };
  window.AkRig = Object.assign(window.AkRig || {}, { bones: AK_BONES, foot: AK_FOOT, pivots: AK_PIVOTS });
})();
