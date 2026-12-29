# Feuch Frequency — aperçu audio local

Aperçu volontaire uniquement (`?festival-preview=1#celestial-plateau` sur la route côtière). Le MP3 n'est ni versionné, ni hébergé, ni transféré par la page : l'utilisateur choisit sa copie locale. Aucun changement de programme de la visite publique. Le moteur de musique utilise le même contexte Web Audio et les mêmes bandes que le reste de l'île. La piste n'est sélectionnée que sur le Plateau Céleste, reste stable pendant les changements de caméra et reprend à sa position précédente en cas de retour. L'approche de la scène est une estimation par la progression de la marche existante, pas encore une distance géométrique 3D. Le gain varie progressivement de 0,12 à 0,42. Les animations utilisent une réponse lissée et bornée, et respectent l'option calme et la préférence de mouvement réduit.

## Enregistrement et attribution
- Overdream (Maxim « Makus » et Olga « Dana Do » Kurushyns), « Ultramarine », EP *Soundprints* (Sun Station Records, 2011).
- Publication du label : https://archive.org/details/SSTAR12 ; https://sunstation.ru/releases/sstar12-overdream-soundprints-ep/ ; licence de la publication : https://creativecommons.org/licenses/by/3.0/.
- Copie MP3 fournie par Benoît : 11 395 340 octets, stéréo 44 100 Hz, 454,087 s. SHA256 `ab890f2023265e46ccb19709b068e443f288862d2a3ce1960bb81516a1efc4d4`. Décodage intégral FFmpeg sans erreur. Aucune modification du fichier, volume appliqué en lecture.
- La vérification de l'empreinte évite d'attribuer les crédits d'Overdream à un autre enregistrement. La publication éventuelle de l'audio et l'intégration définitive font l'objet d'une étape séparée.

## Vérification
Chromium local, portrait 390×844 et paysage 844×390, modules réels et vrai fichier fourni : rejet d'un fichier incorrect, décodage Web Audio, bandes non nulles, modulation des faisceaux, gain 0,12→0,42 sans redémarrage, changement jour/nuit sans reprise de zéro, calme, sortie et retour avec reprise, arrêt et restauration de la piste normale (fixture silencieuse), absence de module sans opt-in. Aucun audio protégé n'est téléversé dans le dépôt. Le chapiteau reste une maquette visuelle, pas un décor final ni une foule traversable.

Entrée réelle `coastal-walk/?festival-preview=1#celestial-plateau` : Chromium a chargé le master 1672×941, séquence de marche active, véritable MP3 local et faisceaux modulés en portrait et paysage, sans erreur JavaScript. Les dépendances de la scène ont été résolues sur la révision Git épinglée ; les appels externes au moteur de présence et sons distants ont été bloqués pour le contrôle. Pas de visite comptée et aucun déploiement.
