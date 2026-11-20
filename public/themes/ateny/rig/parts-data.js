// Generuje tools/rig/cut.py, nie edytuj ręcznie. Specyfikacja: docs/RIG.md.
// bones: długości w u. neck, shoulderN, shoulderF: względem stawu pasa (r-torso). hipN, hipF: względem r-hip.
// waist: staw pasa względem stóp w pozie stojącej, hipStand: r-hip względem stóp w tej samej pozie,
// więc r-torso stoi w r-hip w punkcie torsoAt = waist - hipStand. ankle: wysokość stawu skokowego nad podeszwą
// (cel IK stopy w kluczach klipu jest na ziemi, staw leży o ankle wyżej). hand: długość dłoni, grip: punkt chwytu
// w kości dłoni. part.ax, part.ay: staw w pikselach obrazka; f względem public/themes/ateny/rig/.
window.AT_RIG_PARTS = {
  "px": 29,
  "bones": {
    "ua": 6.11,
    "fa": 5.41,
    "thigh": 8.62,
    "shin": 9.17,
    "ankle": 2.25,
    "hand": 2.55,
    "torso": 9.19,
    "neck": [
      0.6,
      -9.17
    ],
    "shoulderN": [
      -1.81,
      -6.51
    ],
    "shoulderF": [
      0.44,
      -6.27
    ],
    "hipN": [
      0.5,
      0.0
    ],
    "hipF": [
      -0.5,
      0.0
    ],
    "hipStand": [
      0.0,
      -20.04
    ],
    "waist": [
      0.0,
      -23.62
    ],
    "torsoAt": [
      0.0,
      -3.58
    ],
    "grip": [
      0.0,
      2.1
    ],
    "height": 38.82
  },
  "sets": {
    "base": {
      "ua": {
        "f": "parts/base/ua.webp",
        "w": 111,
        "h": 262,
        "ax": 48.0,
        "ay": 56.0,
        "dye": false
      },
      "uaN": {
        "f": "parts/base/ua.webp",
        "w": 111,
        "h": 262,
        "ax": 48.0,
        "ay": 56.0,
        "dye": false
      },
      "uaF": {
        "f": "parts/base/ua_far.webp",
        "w": 111,
        "h": 262,
        "ax": 48.0,
        "ay": 56.0,
        "dye": false
      },
      "fa": {
        "f": "parts/base/fa.webp",
        "w": 73,
        "h": 216,
        "ax": 33.0,
        "ay": 33.0,
        "dye": false
      },
      "faN": {
        "f": "parts/base/fa.webp",
        "w": 73,
        "h": 216,
        "ax": 33.0,
        "ay": 33.0,
        "dye": false
      },
      "faF": {
        "f": "parts/base/fa_far.webp",
        "w": 73,
        "h": 216,
        "ax": 33.0,
        "ay": 33.0,
        "dye": false
      },
      "hand": {
        "f": "parts/base/hand.webp",
        "w": 80,
        "h": 127,
        "ax": 37.0,
        "ay": 32.0,
        "dye": false
      },
      "handN": {
        "f": "parts/base/hand.webp",
        "w": 80,
        "h": 127,
        "ax": 37.0,
        "ay": 32.0,
        "dye": false
      },
      "handF": {
        "f": "parts/base/hand_far.webp",
        "w": 80,
        "h": 127,
        "ax": 37.0,
        "ay": 32.0,
        "dye": false
      },
      "torso": {
        "f": "parts/base/torso.webp",
        "w": 229,
        "h": 321,
        "ax": 130.0,
        "ay": 293.0,
        "dye": true
      },
      "skirt": {
        "f": "parts/base/skirt.webp",
        "w": 265,
        "h": 277,
        "ax": 146.0,
        "ay": 110.0,
        "dye": true
      },
      "thigh": {
        "f": "parts/base/thigh.webp",
        "w": 131,
        "h": 324,
        "ax": 72.0,
        "ay": 54.0,
        "dye": false
      },
      "thighN": {
        "f": "parts/base/thigh.webp",
        "w": 131,
        "h": 324,
        "ax": 72.0,
        "ay": 54.0,
        "dye": false
      },
      "thighF": {
        "f": "parts/base/thigh_far.webp",
        "w": 131,
        "h": 324,
        "ax": 72.0,
        "ay": 54.0,
        "dye": false
      },
      "shin": {
        "f": "parts/base/shin.webp",
        "w": 99,
        "h": 340,
        "ax": 53.0,
        "ay": 44.0,
        "dye": false
      },
      "shinN": {
        "f": "parts/base/shin.webp",
        "w": 99,
        "h": 340,
        "ax": 53.0,
        "ay": 44.0,
        "dye": false
      },
      "shinF": {
        "f": "parts/base/shin_far.webp",
        "w": 99,
        "h": 340,
        "ax": 53.0,
        "ay": 44.0,
        "dye": false
      },
      "foot": {
        "f": "parts/base/foot.webp",
        "w": 186,
        "h": 113,
        "ax": 42.0,
        "ay": 43.0,
        "dye": false
      },
      "footN": {
        "f": "parts/base/foot.webp",
        "w": 186,
        "h": 113,
        "ax": 42.0,
        "ay": 43.0,
        "dye": false
      },
      "footF": {
        "f": "parts/base/foot_far.webp",
        "w": 186,
        "h": 113,
        "ax": 42.0,
        "ay": 43.0,
        "dye": false
      },
      "head": {
        "f": "parts/base/head.webp",
        "w": 165,
        "h": 206,
        "ax": 78.0,
        "ay": 179.0,
        "dye": false
      }
    }
  },
  "props": {
    "hammer": {
      "f": "parts/props/hammer.webp",
      "w": 104,
      "h": 249,
      "ax": 53.0,
      "ay": 38.0,
      "dye": false,
      "tip": [
        -0.84,
        6.17
      ]
    },
    "anvil": {
      "f": "parts/props/anvil.webp",
      "w": 345,
      "h": 413,
      "ax": 161.0,
      "ay": 408.0,
      "dye": false,
      "tip": [
        0.69,
        -13.79
      ]
    },
    "brush": {
      "f": "parts/props/brush.webp",
      "w": 29,
      "h": 318,
      "ax": 16.4,
      "ay": 131.3,
      "dye": false,
      "tip": [
        -0.15,
        6.23
      ]
    },
    "palette": {
      "f": "parts/props/palette.webp",
      "w": 206,
      "h": 142,
      "ax": 38.0,
      "ay": 94.0,
      "dye": false,
      "tip": [
        2.41,
        -1.1
      ]
    },
    "scroll": {
      "f": "parts/props/scroll.webp",
      "w": 239,
      "h": 193,
      "ax": 61.0,
      "ay": 87.0,
      "dye": false,
      "tip": [
        3.03,
        0.28
      ]
    },
    "oar": {
      "f": "parts/props/oar.webp",
      "w": 73,
      "h": 810,
      "ax": 41.5,
      "ay": 53.0,
      "dye": false,
      "tip": [
        0.0,
        24.14
      ]
    },
    "bag": {
      "f": "parts/props/bag.webp",
      "w": 104,
      "h": 182,
      "ax": 32.0,
      "ay": 13.0,
      "dye": false
    },
    "branch": {
      "f": "parts/props/branch.webp",
      "w": 125,
      "h": 416,
      "ax": 74.0,
      "ay": 159.0,
      "dye": false,
      "tip": [
        -0.41,
        8.55
      ]
    },
    "glove": {
      "f": "parts/props/glove.webp",
      "w": 98,
      "h": 125,
      "ax": 41.0,
      "ay": 55.0,
      "dye": false
    }
  }
};
