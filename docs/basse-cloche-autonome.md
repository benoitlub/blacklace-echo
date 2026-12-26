## Basse-Cloche : visite autonome

Accès direct `/blacklace-echo/basse-cloche/`; aucun nouveau chemin géographique. Trois cadrages du même décor : maisons, arcades, baie. Glissement et retour local; jour/nuit selon heure du navigateur avec bascule manuelle. Deux PNG d'origine référencés par SHA256 dans `public/basse-cloche/manifest.json`.

### Réutiliser
1. Préserver les masters jour/nuit cohérents et donner leurs tailles/empreintes.
2. Séparer les ouvertures visibles par des masques SVG adoucis en retrait de la pierre. Bouger de quelques pixels le fond et moins le plan intermédiaire, conserver le premier plan fixe. Ne pas inventer les surfaces cachées.
3. Ajouter uniquement des effets localisés sur les détails existants : reflets de l'eau masqués et lumière nocturne. CSS arrête les animations hors cadre, onglet masqué et préférence mouvement réduit. Aucune API, audio ou simulation PNJ.
4. Tester le véritable point d'entrée en 390×844 et 844×390, les deux ambiances, retour et glissement, requêtes strictement locales. Un lien extérieur ne doit être ajouté qu'après validation du raccord réel.
