# Développer et publier Lira Deck

Electron + electron-vite · React 18 + Tailwind · electron-updater (mises à jour auto) ·
gRPC local (télémétrie du jeu) · commandes vocales par Windows ou transcription en ligne · voix enregistrées ou voix Windows.

## Démarrage local

Avec Node.js 22.12 ou plus récent, lancer `npm ci`, puis `npm run dev`.
Depuis Electron 42, `npm ci` ne télécharge plus Electron : `npm run dev` et `npm start` s’en chargent au premier lancement.

Le dépôt ne contient aucun fichier du SDK de Star Citizen, ni icône ou image du jeu.

## Tests et publication

Lance `node --test` puis `npm run build` avant de proposer tes changements. Termine les tests unitaires avant de lancer le parcours Electron, car les deux utilisent le même port de télémétrie.

Le profil des boutons est partagé entre la fenêtre principale et le Deck par `src/renderer/public/deck/profiles.js`. Vérifie **Boutons et voix → Boutons du cockpit** hors jeu, la synchronisation avec un Deck déjà ouvert et le verrouillage pendant l’édition. Le parcours Electron vérifie aussi le choix des voix dans **Réglages → Voix**, avec et sans voix Windows locale. Il ne valide pas les voix installées sur Windows.

Les voix livrées sont dans `resources/voices`. Si une phrase fournie change, `node --test` signale les extraits manquants : relance `scripts/make-voices.py` (le modèle Kokoro et ffmpeg servent seulement à ce moment, ils ne sont pas livrés).

Le moteur vocal de Windows passe par `native/LiraEcoute.cs`, compilé par `scripts/build-ear.mjs` avec le compilateur C# de Windows lors de `npm run package:win`. En développement, lance ce script une fois. `scripts/check-ear.mjs` vérifie le programme empaqueté avec une voix Windows anglaise. La reconnaissance en français demande le module vocal français de Windows.

Pour tester le parcours complet, ferme le jeu, utilise une session graphique et lance `node scripts/check-cockpit.cjs` après `npm ci` et `npm run build`. Le workflow Windows lance ce parcours et ses quatre variantes à chaque push et pull request. Un échec bloque la publication. Définis la variable `LIRA_TEST_BROWSER` avec le chemin de Chromium pour inclure deux navigateurs tactiles. Le test démarre un serveur synthétique sur 127.0.0.1:2942 et utilise un profil Electron temporaire. Il vérifie la migration des groupes, le raccourci micro, les autorisations API, la reprise après coupure et la révocation des écrans. Le parcours vocal utilise un micro synthétique et teste un serveur de transcription temporaire sur la boucle locale. Il vérifie le modèle, la langue, les erreurs et les résultats tardifs. Le test des voix simule Windows. Il vérifie le débit, l’exclusion des voix distantes, la dictée annulée, les variantes et la coupure de la lecture avant le micro avec deux cockpits ouverts. Sur Windows, vérifie aussi la liste réelle des voix, la lecture, le débit et la capture physique. Le parcours du cockpit vérifie le choix de lecture seule, le catalogue automatique et le verrouillage après reconnexion. Il teste la capture, la conversion audio, les phrases complètes et le verrouillage pendant la transcription. Le test de la voix remplace la synthèse. Il vérifie le raccourci micro depuis une autre page, le mot d’appel facultatif par défaut et personnalisé, le rejet des répétitions et des phrases ajoutées, la sélection du son selon la réponse de l’API, les questions au copilote sans action et l’annulation des résultats tardifs. Le parcours teste aussi l’export et l’import des variantes, les confirmations personnalisées, le maintien du bouton micro, la simulation d’un refus, le retour sur la tuile du Deck et la restauration des réglages des deux écrans. Les tests de la touche globale simulent ses transitions. Sur Windows, vérifie séparément le maintien et le relâchement physiques dans **Entraînement avec Lira**. La dépendance native Koffi sert uniquement à lire l’état de la touche micro configurée et, si le joueur l’active, des touches de **Réglages → Personnage**. `node scripts/check-posture.mjs` vérifie cette seconde lecture sous Windows devant une fenêtre nommée comme le jeu. Les joysticks passent par DirectInput, aussi avec Koffi (`src/main/sticks.js`). `node scripts/check-mic.mjs` vérifie cette lecture sous Windows devant une fenêtre qui coupe les raccourcis globaux. Pour vérifier la précision du modèle, utilise **Tester au micro** avec ton matériel. Les délais mesurés en boucle locale ne prédisent pas ceux du Wi-Fi.

Pour vérifier le HUD du personnage, lance le parcours Electron avec `LIRA_TEST_CHARACTER=1`. Le test ouvre deux postes. Il referme la démonstration avec **Cockpit** puis **Échap**, relance le même scénario, passe en EVA et vérifie que la préférence de jeu est conservée. Il contrôle ensuite le gel et le retour du flux simulé sans envoi de commande.

Pour vérifier la bibliothèque, lance séparément le parcours Electron avec `LIRA_TEST_LIBRARY=1`. Il ouvre deux cockpits temporaires, vérifie les aperçus et la recherche, installe un modèle homonyme par double clic, crée volontairement une seconde copie et simule un conflit de stockage. Le second poste doit rester intact. `LIRA_TEST_PILOT=1` isole les essais du poste pilote. Définis `LIRA_SHOTS` avec un dossier temporaire si tu veux conserver les captures de ces parcours.

Pour isoler le rappel multi-écrans, exécute une deuxième fois le même script avec la variable d’environnement `LIRA_TEST_RIGS=1`. Le jeu doit rester fermé. Ce parcours ouvre deux cockpits dans Electron, vérifie les huit postes à 1 060 × 670, duplique un profil depuis le deuxième poste, teste un brouillon sans commande, crée une configuration depuis le Studio, récupère le fichier JSON en mémoire puis le réimporte. Il duplique les huit profils pour le second modèle. Il alterne les modèles Mustang et Vulture depuis les réglages avec la télémétrie synthétique et vérifie les pages, les huit profils actifs, la cadence et l’absence de demandes d’action. Le test standard contrôle aussi l’ouverture ciblée du Studio depuis une carte, le catalogue, les commandes suspendues pendant **Tester**, les brouillons, la restauration, le mode nuit et la reconnexion d’un navigateur pendant l’édition.

Vérifie aussi le MFD **Atterrissage** sur les quatre phases du scénario, le rappel de deux postes, l’aperçu portrait, le transfert d’un MFD entre pages et les questions au copilote sans action. Le test accepte `LIRA_LANDING_SCREENSHOT` et `LIRA_SCENE_SCREENSHOT` comme chemins de capture facultatifs. Sur Windows, complète les essais avec des moniteurs physiques, le retour de veille, une voix locale installée et une vraie tablette sur ton réseau privé.

- Développer sur `dev`, vérifier les tests et la compilation Windows, puis intégrer sur `main`.
- Avant chaque nouvelle version, rédiger `docs/nouveautes.md`, repris comme notes de version, et mettre à jour le numéro dans package.json et package-lock.json
  avec `npm version patch --no-git-tag-version` si nécessaire et intégrer les deux fichiers.
- Après validation Windows et vérification des droits de diffusion, ouvrir
  [Actions → Lira Deck Windows](https://github.com/Anthanaab/LiraDeck/actions/workflows/windows.yml),
  choisir **Run workflow**, sélectionner **main** et saisir la version sans le préfixe v.
  Cette opération publie automatiquement une version stable après validation.
  Les simples push et pull requests exécutent les contrôles sans publication.
  Un push sur `dev` garde aussi l’installateur pendant 7 jours, dans **Artifacts** en bas de la page du passage GitHub Actions.
- Le jeton GitHub temporaire du workflow suffit. Aucun jeton personnel à ajouter.

Le chasseur de l’hologramme vient d’un modèle `.glb`. `node scripts/make-ship.mjs modele.glb chasseur 2` le convertit en module dans `deck/models/`, car la page du Deck ne charge aucun fichier de données. Le `2` tourne d’un demi-tour un modèle dont le nez regarde +Y dans Blender. Les objets nommés `tuyere…` et `verriere` reçoivent leur propre lumière. Au-delà de 25 000 triangles, le modèle est allégé. Le transport, le vaisseau mère, l’industriel et l’arme viennent de Meshy en un seul bloc, nez vers -X : ils se convertissent avec `1`. La place de leurs tuyères est écrite dans `deck/airframe3d.js`, et celle des mains sur l’arme dans `deck/body.js`.

Le personnage vient lui aussi d’un `.glb`, avec un squelette Mixamo : `node scripts/make-figure.mjs personnage.glb pieton Walking Running`. La marche et la course sont celles du fichier. `deck/body.js` pose l’accroupi, l’arme et l’EVA sur ce squelette.
