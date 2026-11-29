# Genesys Universe — prototype v0.1.0

Système **non officiel** pour Foundry VTT V14, en français.

⚠️ **Version expérimentale.** Le moteur de dés a des tests unitaires locaux, mais aucune validation dans une instance Foundry V14 n'a été effectuée. Ne pas utiliser dans un monde de production.

## Fonctions incluses
- Fiches de personnages, rivaux et némésis.
- Six caractéristiques et compétences modifiables.
- Dés narratifs (aptitude, maîtrise, bonus, difficulté, défi, malus).
- Évaluation des symboles nets, assistant de dépense interactif dans le chat.
- Objets : armes, talents, pouvoirs, équipements.
- Blessures, Stress, encaissement, défense.
- Jet de compétence depuis la fiche et jets d'armes ou de pouvoirs.

## Installation
L'installation à distance utilisera le fichier `system.json` à la racine du dépôt, après publication de l'archive `dist/genesys-universe-v0.1.0.zip`.

Manifeste prévu :
```
https://raw.githubusercontent.com/dallemagnegaetan-debug/genesys-universe/main/system.json
```

Sans archive de distribution correctement publiée, **ce manifeste n'est pas encore installable**.

## Tester
Sur un monde de test Foundry V14 : créer un personnage, modifier ses compétences, lancer un jet et dépenser les symboles dans le chat. Créer un rival, le cibler et tester l'application de dégâts, puis vérifier les droits multijoueurs.

Tests de logique pure : `node --test tests/dice.test.mjs`.

## Limites
- Aucun test d'intégration dans Foundry V14.
- Pas de 3D Dice So Nice ni d'images de dés officielles.
- Pas d'arbres de talents, de points d'histoire, de fiches de véhicules ou de catalogue complet.
- Pas de synchronisation multi-clients pour deux dépenses de symboles simultanées.
- Les effets autres que Stress/dégâts sont consignés et appliqués manuellement.
- Contenus et mécaniques inspirés de Genesys ; aucun texte intégral ni illustration sous droits distribué.

Ce dépôt est indépendant des projets Shadowrun existants.
