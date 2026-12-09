// Existing registered frontal artwork, not a complete 360-degree scene.
export const maxLibertyFront = {
 id:"max-liberty-front",
 coverage:"frontal-only",
 master:"00_fond_complet.webp",
 layers:[
  {file:"01_plage_horizon.webp",depth:-5},
  {file:"02_structure_bar.webp",depth:-2},
  {file:"03_comptoir_tabourets.webp",depth:2},
  {file:"04_table_premier_plan.webp",depth:6},
  {file:"05_vegetation_avant.webp",depth:9},
 ],
 missingFaces:["south","east","west","ceiling","floor"],
} as const;
