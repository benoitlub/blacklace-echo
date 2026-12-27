// Dernier export d’Eddy fils fourni par Benoît le 27 décembre 2026 à 12h53.
// Neuf positions conservées et onze liaisons ; coordonnées en pourcentages HoloMap.
export const ISLAND_PLAN = {
  "version": 1,
  "nodes": [
    {
      "id": "port",
      "label": "Port Porsa Rotas",
      "x": 27,
      "y": 69
    },
    {
      "id": "rotas",
      "label": "Village de Rotas",
      "x": 34,
      "y": 54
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
      "x": 23.840382893880207,
      "y": 59.60419336954753
    },
    {
      "id": "sator",
      "label": "Clairière SATOR",
      "x": 64.90104675292969,
      "y": 47.683353424072266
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
      "x": 52,
      "y": 22
    },
    {
      "id": "reboot",
      "label": "Cascade Reboot",
      "x": 78,
      "y": 58
    },
    {
      "id": "observatoire",
      "label": "Observatoire",
      "x": 28.641832139756943,
      "y": 31.54054959615072
    }
  ],
  "edges": [
    {
      "from": "port",
      "to": "rotas"
    },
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
    }
  ]
} as const;
