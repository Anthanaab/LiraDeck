# LiraOS

**Un assistant personnel et un cockpit personnalisable pour Windows 10 et 11 x64.** Discute avec tes personnages, dicte un message ou transforme un deuxième écran en tableau de bord pour Star Citizen.

[**Télécharger pour Windows**](https://github.com/Anthanaab/LiraOS/releases/latest) · [Guide Lira Deck](docs/lira-deck.md) · [Signaler un problème](https://github.com/Anthanaab/LiraOS/issues)

> **Avant l’installation**, lis la [notice sur les données, les limites et la confidentialité](docs/cockpit-local.md). LiraOS est gratuit. Certains services externes facultatifs peuvent être payants.

## Installer ou mettre à jour

Télécharge le fichier `LiraOS-Setup-*.exe` dans la dernière version stable. Ferme LiraOS puis lance l’installateur. Si LiraOS est déjà installé, tu peux utiliser la mise à jour intégrée sur chaque PC.

## Commandes vocales Star Citizen · 0.1.48

Ouvre **Commandes → Star Citizen · Commandes vocales** ou le même panneau dans **Cockpit**. Associe ta phrase à une action API et choisis **Tester au micro**. L’essai n’envoie rien au jeu. Le mode vocal du Deck utilise Whisper local et ta touche micro habituelle. Il faut l’autoriser pour chaque session.

**Pendant une conversation**, ouvre **Chat → Lira Deck · Commandes vocales**, choisis ton mot déclencheur et clique sur **Activer dans le chat**. Avec « Nova » et la phrase « allume les phares », dis « Nova, allume les phares » au micro. Une question ordinaire reste une conversation. Le personnage confirme avec sa voix si l’API accepte la demande. Les messages tapés ne pilotent jamais le jeu.

[Configurer une phrase et vérifier sa reconnaissance](docs/lira-deck.md#commander-le-jeu-à-la-voix). Fonction expérimentale dont l’utilisation en jeu reste à confirmer auprès de CIG.

## Changements précédents · 0.1.47

- Les boutons de jeu passent exclusivement par les actions API proposées par Star Citizen. Une ancienne touche Windows redevient **À définir**. Pour le micro de Lira, ouvre **Réglages → Micro → Modifier**. Presse la combinaison puis clique sur **Enregistrer**. Dans le chat, ce raccourci active ou coupe la dictée.
- Le chat individuel et les personnages restent disponibles. La bêta **Groupes** est retirée. Les anciens échanges de groupe ne sont plus accessibles dans le chat. Les historiques existants restent dans le stockage local et dans l’export complet, qui contient aussi tes clés en clair. Garde cet export privé.
- Le Deck propose 11 modèles personnalisables, un MFD **Trajectoire** et des alertes visuelles. Sur le réseau, tu peux fixer une page par appareil et masquer la navigation avec **Immersion**.

## Choisir ton premier essai

| Tu veux… | Par où commencer |
| --- | --- |
| Discuter avec un personnage | Choisis Ollama en local ou configure la clé de ton fournisseur en ligne. Personnalise la voix, les expressions et l’avatar Live2D. |
| Utiliser la voix | Active la dictée locale avec Whisper ou choisis un fournisseur en ligne. Edge TTS peut lire les réponses. |
| Connecter tes outils | Configure Spotify, Philips Hue, Home Assistant ou une API HTTP. Tape `/help` dans le chat pour découvrir les commandes. |
| Essayer le cockpit sans le jeu | Ouvre **Cockpit → En vol**. Les données simulées permettent de tester les écrans sans clé API ni modèle d’IA. |

## Lira Deck

**Prépare tes boutons hors jeu** dans **Cockpit → Configurer les actions**. Vérifie leur disposition et leurs voyants avec **Tester les boutons**. Pour associer une commande, active les actions en jeu et choisis une action API proposée pour la session. Lira Deck ne simule plus de frappe Windows. Tu peux toujours choisir ton raccourci micro dans les réglages de Lira.

![Encart Lira Deck hors jeu avec accès à la configuration des actions](docs/lira-deck-commandes.png)

### Connecter Star Citizen

1. Dans les options du jeu, règle **Local Services Access** sur **Local Only** et active **Game Telemetry**. Pour afficher les jauges seules, laisse **Game Telemetry Actions** désactivé.
2. Dans **Cockpit**, saisis la **Game Telemetry Passphrase** et clique sur **Connecter au jeu**. Sur Windows, coche **Mémoriser la nouvelle phrase** pour la réutiliser ensuite en laissant le champ vide. N’utilise jamais le mot de passe de ton compte.
3. Prends les commandes d’un vaisseau. **En attente du jeu** disparaît dès que Lira reçoit les mesures. Un tiret indique une valeur indisponible.

### Choisir un écran

| Écran | Fonctionnement |
| --- | --- |
| Moniteur du PC de jeu | **Ouvrir les jauges** affiche l’hydrogène, le carburant quantique, la vitesse, le cap, l’altitude et le boost. |
| Écran tactile ou secondaire du même PC | **Ouvrir Lira Deck** donne accès aux HUD, boutons et pages. Choisis un numéro différent pour chaque fenêtre. |
| Autre PC ou tablette | **Écran réseau** projette les jauges et, sur option, un cockpit par URL ou QR code. Chaque écran démarre en lecture seule, avec navigation libre ou page imposée par le PC. Les boutons API nécessitent ton autorisation sur le PC pour cet écran. [Consulter les étapes de connexion](docs/cockpit-local.md#deuxième-écran-et-confidentialité). |

[Personnaliser les boutons, profils, écrans multifonctions et thèmes](docs/lira-deck.md)

> **Partage réseau expérimental** — L’utilisation sur un second appareil reste à confirmer auprès de CIG. En attendant, réserve le partage réseau à la simulation.

## Aide et développement

- **Anciens profils** — Si une commande affiche **À définir**, réaffecte son bouton en mode Édition. Les anciens scripts et raccourcis clavier vocaux sont désactivés. Vérifie tes outils HTTP avant de les réutiliser.
- **Assistance** — Dans un signalement public, indique la version et les étapes pour reproduire le problème. Retire les clés, phrases de télémétrie, codes d’association et données personnelles.
- **Contribution** — [Installer les dépendances, tester et publier avec GitHub Actions](docs/developpement.md).

LiraOS et Lira Deck sont des projets indépendants et non officiels. Ils ne sont ni affiliés à Cloud Imperium Games (CIG), Roberts Space Industries (RSI) ou l’équipe de Star Citizen, ni approuvés par ces organisations.
