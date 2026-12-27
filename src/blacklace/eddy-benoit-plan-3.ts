import type { Plan } from "./eddy-geometry";

// Export de Benoît, conservé avec ses coordonnées et raccords d’origine.
export const BENOIT_PLAN_3: Plan = {
  "version": 1,
  "nodes": [
    {
      "id": "port",
      "label": "Port Porsa Rotas",
      "x": 31.392044491238064,
      "y": 82.8125
    },
    {
      "id": "rotas",
      "label": "Village de Rotas",
      "x": 38.446968926323784,
      "y": 54.82954661051433
    },
    {
      "id": "max",
      "label": "Max Liberty",
      "x": 61,
      "y": 68
    },
    {
      "id": "ludmila",
      "label": "Le Miracle (à ouvrir)",
      "x": 23.61111111111111,
      "y": 46.875
    },
    {
      "id": "sator",
      "label": "Clairière SATOR",
      "x": 57.78166029188368,
      "y": 49.67015902201335
    },
    {
      "id": "institute",
      "label": "Feuch Institute",
      "x": 36.589058770073784,
      "y": 44.206441243489586
    },
    {
      "id": "fournaise",
      "label": "Cratère du Feuch",
      "x": 52.651515536838104,
      "y": 20.454543431599937
    },
    {
      "id": "reboot",
      "label": "Cascade Reboot",
      "x": 78.50965711805556,
      "y": 65.0367037455241
    },
    {
      "id": "observatoire",
      "label": "Observatoire",
      "x": 28.641832139756943,
      "y": 31.54054959615072
    },
    {
      "id": "natasha-loft",
      "label": "Loft de Natasha",
      "x": 44.12878672281901,
      "y": 76.13636016845703
    },
    {
      "id": "birdy-cafe",
      "label": "Café Birdy",
      "x": 52.4675793117947,
      "y": 59.873816172281906
    },
    {
      "id": "porsa-crossroads",
      "label": "Rond-point de Porsa Rotas",
      "x": 27.272726694742836,
      "y": 65.34090677897136
    },
    {
      "id": "basse-cloche",
      "label": "Basse Cloche",
      "x": 90.71903652615018,
      "y": 34.356689453125
    },
    {
      "id": "haute-cloche",
      "label": "Haute Cloche",
      "x": 77.24583095974393,
      "y": 34.356689453125
    },
    {
      "id": "urbex-ternaire",
      "label": "Urbex ternaire",
      "x": 69.31160396999783,
      "y": 26.497316360473633
    }
  ],
  "edges": [
    {
      "from": "rotas",
      "to": "max"
    },
    {
      "from": "rotas",
      "to": "ludmila"
    },
    {
      "from": "rotas",
      "to": "sator"
    },
    {
      "from": "rotas",
      "to": "institute"
    },
    {
      "from": "sator",
      "to": "reboot"
    },
    {
      "from": "rotas",
      "to": "observatoire"
    },
    {
      "from": "fournaise",
      "to": "reboot"
    },
    {
      "from": "institute",
      "to": "sator"
    },
    {
      "from": "institute",
      "to": "observatoire"
    },
    {
      "from": "observatoire",
      "to": "fournaise"
    },
    {
      "from": "natasha-loft",
      "to": "rotas"
    },
    {
      "from": "port",
      "to": "max"
    },
    {
      "from": "sator",
      "to": "birdy-cafe"
    },
    {
      "from": "porsa-crossroads",
      "to": "max"
    },
    {
      "from": "rotas",
      "to": "porsa-crossroads"
    },
    {
      "from": "observatoire",
      "to": "porsa-crossroads"
    },
    {
      "from": "porsa-crossroads",
      "to": "port"
    },
    {
      "from": "reboot",
      "to": "basse-cloche"
    },
    {
      "from": "basse-cloche",
      "to": "haute-cloche"
    }
  ],
  "rotas": {
    "nodes": [
      {
        "id": "rotas",
        "label": "Place de Rotas",
        "x": 50,
        "z": 50
      },
      {
        "id": "rotas-street-eye",
        "label": "Rue de la Maison de l’Œil",
        "x": 21.754342702859176,
        "z": 45.621975603435416
      },
      {
        "id": "rotas-street-tea",
        "label": "Passage du Salon de thé",
        "x": 30.00144614035372,
        "z": 24.378156032773575
      },
      {
        "id": "rotas-street-market",
        "label": "Place du Marché",
        "x": 86.03956974075211,
        "z": 58.6747826554168
      },
      {
        "id": "rotas-street-stalls",
        "label": "Ruelle des Échoppes",
        "x": 79.35093227429162,
        "z": 11.017066826490602
      },
      {
        "id": "rotas-street-prohibited",
        "label": "Rue Pro.Hibited",
        "x": 90.68162385032595,
        "z": 24.408986981226608
      },
      {
        "id": "feuch-rolls",
        "label": "Boutique Feuch Rolls",
        "x": 96.90385715912365,
        "z": 33.605803741691886
      },
      {
        "id": "rotas-street-fountain",
        "label": "Fontaine centrale",
        "x": 51.44530082019202,
        "z": 63.43039760365886
      },
      {
        "id": "rotas-street-coast",
        "label": "Escaliers vers la Côte",
        "x": 83.70720148351553,
        "z": 45.04911597738327
      },
      {
        "id": "petit-port-descente",
        "label": "Descente vers le petit port de Rotas",
        "x": 78.78088004596906,
        "z": 67.84501137648799
      },
      {
        "id": "porsa-crossroads",
        "label": "Rond-point de Porsa Rotas",
        "x": 23.382879295712524,
        "z": 80.65342392794109
      },
      {
        "id": "petit-port-rotas",
        "label": "Petit port de Rotas — quai",
        "x": 79.35078093886835,
        "z": 76.33714305697687
      },
      {
        "id": "porsa-quai",
        "label": "Quai de Porsa Rotas",
        "x": 20.50537450611352,
        "z": 90.00535572512453
      },
      {
        "id": "petit-port-terrasse",
        "label": "Terrasse du petit port de Rotas",
        "x": 83.52318140882117,
        "z": 81.80443166347143
      },
      {
        "id": "rotas-derniere-maisons",
        "label": "Les dernières maisons de Rotas",
        "x": 52.158141735674256,
        "z": 99.35727371505898
      },
      {
        "id": "rotas-belvedere",
        "label": "Belvédère de la baie de Rotas",
        "x": 76.61710196232372,
        "z": 89.57372840763401
      },
      {
        "id": "port-guerite-mj",
        "label": "Guérite de Marie-Jeanne",
        "x": 47.26635150407994,
        "z": 88.7104736844315
      },
      {
        "id": "basse-cloche",
        "label": "Basse Cloche",
        "x": 94.45785961387013,
        "z": 59.50361955704785
      },
      {
        "id": "haute-cloche",
        "label": "Haute Cloche",
        "x": 95.3211643185376,
        "z": 46.8424783873692
      },
      {
        "id": "arepo-inn",
        "label": "Auberge Arepo",
        "x": 32.810201232727806,
        "z": 54.59168757175625
      }
    ],
    "edges": [
      {
        "from": "rotas",
        "to": "rotas-street-tea"
      },
      {
        "from": "rotas-street-eye",
        "to": "rotas"
      },
      {
        "from": "rotas-street-eye",
        "to": "rotas-street-tea"
      },
      {
        "from": "rotas-street-stalls",
        "to": "rotas"
      },
      {
        "from": "rotas-street-market",
        "to": "rotas-street-stalls"
      },
      {
        "from": "rotas-street-stalls",
        "to": "rotas-street-prohibited"
      },
      {
        "from": "rotas-street-prohibited",
        "to": "feuch-rolls"
      },
      {
        "from": "rotas-street-fountain",
        "to": "rotas"
      },
      {
        "from": "rotas-street-fountain",
        "to": "rotas-street-market"
      },
      {
        "from": "feuch-rolls",
        "to": "rotas-street-coast"
      },
      {
        "from": "rotas-street-coast",
        "to": "rotas"
      },
      {
        "from": "rotas-street-coast",
        "to": "petit-port-descente"
      },
      {
        "from": "rotas-street-tea",
        "to": "rotas-street-coast"
      },
      {
        "from": "rotas-street-fountain",
        "to": "porsa-crossroads"
      },
      {
        "from": "porsa-crossroads",
        "to": "petit-port-rotas"
      },
      {
        "from": "petit-port-descente",
        "to": "petit-port-rotas"
      },
      {
        "from": "porsa-quai",
        "to": "porsa-crossroads"
      },
      {
        "from": "porsa-quai",
        "to": "petit-port-rotas"
      },
      {
        "from": "petit-port-rotas",
        "to": "petit-port-terrasse"
      },
      {
        "from": "petit-port-rotas",
        "to": "rotas-derniere-maisons"
      },
      {
        "from": "rotas-derniere-maisons",
        "to": "rotas-belvedere"
      },
      {
        "from": "port-guerite-mj",
        "to": "porsa-quai"
      },
      {
        "from": "porsa-crossroads",
        "to": "port-guerite-mj"
      },
      {
        "from": "basse-cloche",
        "to": "petit-port-descente"
      },
      {
        "from": "haute-cloche",
        "to": "basse-cloche"
      },
      {
        "from": "rotas",
        "to": "arepo-inn"
      },
      {
        "from": "rotas-street-eye",
        "to": "arepo-inn"
      }
    ]
  }
};
