// Dernier export d’Eddy fils fourni par Benoît le 27 décembre 2026 à 13h20.
// La table conserve tous les repères et liaisons; les lieux de simulation restent les neuf secteurs connus.
export const EDDY_AUTHORED_PLAN = {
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
    },
    {
      "id": "natasha-loft",
      "label": "Loft de Natasha",
      "x": 44.01799096001519,
      "y": 58.86435190836589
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
      "x": 33.54948043823242,
      "y": 64.92113749186198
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
      "from": "port",
      "to": "porsa-crossroads"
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
    }
  ]
} as const;

const primaryIds = ["port","rotas","max","ludmila","sator","institute","fournaise","reboot","observatoire"] as const;
type PrimaryId = typeof primaryIds[number];
const isPrimary = (id: string): id is PrimaryId => (primaryIds as readonly string[]).includes(id);
type PrimaryNode = Extract<typeof EDDY_AUTHORED_PLAN.nodes[number], {id:PrimaryId}>;
type PrimaryEdge = Extract<typeof EDDY_AUTHORED_PLAN.edges[number], {from:PrimaryId;to:PrimaryId}>;
// Intermediate locations remain editable, without introducing unsupported PNJ PlaceIds.
export const ISLAND_PLAN = {
  version: 1,
  nodes: EDDY_AUTHORED_PLAN.nodes.filter((n): n is PrimaryNode => isPrimary(n.id)),
  edges: EDDY_AUTHORED_PLAN.edges.filter((e): e is PrimaryEdge => isPrimary(e.from) && isPrimary(e.to)),
} as const;
