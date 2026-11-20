'use strict';
// Lista plików lalki Naparstkowa (docs/RIG.md): części statusów i strojów oraz klipy. themes/catalog.js dopisuje je do
// grupy art w kolejności: art.js, draw, skeleton, parts/*, rig, flag, palanquin, view, legend, clips/*. Nowy klip albo
// zestaw części to tylko wpis tutaj; pusty plik z tej listy niczego nie psuje.
window.NP_RIG_MANIFEST = {
  parts: ['base', 'poor', 'rich', 'royal', 'sets'],
  clips: ['idle', 'walk', 'carry', 'forge', 'drill', 'fit', 'treasury', 'harbor', 'sail', 'archive', 'scribe', 'painter', 'site-measure', 'site-pin', 'site-chalk', 'site-lever', 'camp', 'palace', 'palanquin'],
};
