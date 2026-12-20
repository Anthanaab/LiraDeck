# LiraOS

**Un assistant personnel et un cockpit personnalisable pour Windows 10 et 11 x64.** Discute avec tes personnages, dicte un message ou transforme un deuxième écran en tableau de bord pour Star Citizen.

[**Télécharger pour Windows**](https://github.com/Anthanaab/LiraOS/releases/latest) · [Guide Lira Deck](docs/lira-deck.md) · [Signaler un problème](https://github.com/Anthanaab/LiraOS/issues)

> **Avant l’installation**, lis la [notice sur les données, les limites et la confidentialité](docs/cockpit-local.md). LiraOS est gratuit. Certains services externes facultatifs peuvent être payants.

## Installer ou mettre à jour

Télécharge le fichier `LiraOS-Setup-*.exe` dans la dernière version stable. Ferme LiraOS puis lance l’installateur. Si LiraOS est déjà installé, tu peux utiliser la mise à jour intégrée sur chaque PC.

## Choisir ton premier essai

| Tu veux… | Par où commencer |
| --- | --- |
| Discuter avec un personnage | Choisis Ollama en local ou configure la clé de ton fournisseur en ligne. Personnalise la voix, les expressions et l’avatar Live2D. |
| Utiliser la voix | Active la dictée locale avec Whisper ou choisis un fournisseur en ligne. Edge TTS peut lire les réponses. |
| Connecter tes outils | Configure Spotify, Philips Hue, Home Assistant ou une API HTTP. Tape `/help` dans le chat pour découvrir les commandes. |
| Essayer le cockpit sans le jeu | Ouvre **Cockpit → En vol**. Les données simulées permettent de tester les écrans sans clé API ni modèle d’IA. |

## Lira Deck

**Prépare tes boutons hors jeu** dans **Cockpit → Configurer les touches**. Choisis un bouton, sélectionne une touche dans **Action du jeu** et enregistre. Utilise **Tester les boutons** pour vérifier les raccourcis et les voyants sans aucun envoi. Les commandes restent verrouillées jusqu’à ton autorisation pour la session.

![Encart Lira Deck avec le bouton Configurer les touches disponible en attente du jeu](docs/lira-deck-commandes.png)

### Connecter Star Citizen

1. Dans les options du jeu, règle **Local Services Access** sur **Local Only** et active **Game Telemetry**. Pour afficher les jauges seules, laisse **Game Telemetry Actions** désactivé.
2. Dans **Cockpit**, saisis la **Game Telemetry Passphrase** et clique sur **Connecter au jeu**. Sur Windows, coche **Mémoriser la nouvelle phrase** pour la réutiliser ensuite en laissant le champ vide. N’utilise jamais le mot de passe de ton compte.
3. Prends les commandes d’un vaisseau. **En attente du jeu** disparaît dès que Lira reçoit les mesures. Un tiret indique une valeur indisponible.

### Choisir un écran

| Écran | Fonctionnement |
| --- | --- |
| Moniteur du PC de jeu | **Ouvrir les jauges** affiche l’hydrogène, le carburant quantique, la vitesse, le cap, l’altitude et le boost. |
| Écran tactile ou secondaire du même PC | **Ouvrir Lira Deck** donne accès aux HUD, boutons et pages. Choisis un numéro différent pour chaque fenêtre. |
| Autre PC ou tablette | **Écran réseau** projette les jauges et, sur option, un cockpit par URL ou QR code. Chaque écran choisit sa page et démarre en lecture seule. Les boutons API nécessitent ton autorisation sur le PC pour cet écran. [Consulter les étapes de connexion](docs/cockpit-local.md#deuxième-écran-et-confidentialité). |

[Personnaliser les boutons, profils, écrans multifonctions et thèmes](docs/lira-deck.md)

> **Fonctions expérimentales** — L’autorisation du clavier manuel hors API et du cockpit réseau interactif sur un autre appareil reste à confirmer. En attendant, laisse le clavier désactivé et réserve le partage réseau à la simulation.

## Aide et développement

- **Anciens profils** — Si une commande affiche **À définir**, réaffecte son bouton en mode Édition. Les anciens scripts et raccourcis clavier vocaux sont désactivés. Vérifie tes outils HTTP avant de les réutiliser.
- **Assistance** — Dans un signalement public, indique la version et les étapes pour reproduire le problème. Retire les clés, phrases de télémétrie, codes d’association et données personnelles.
- **Contribution** — [Installer les dépendances, tester et publier avec GitHub Actions](docs/developpement.md).

LiraOS et Lira Deck sont des projets indépendants et non officiels. Ils ne sont ni affiliés à Cloud Imperium Games (CIG), Roberts Space Industries (RSI) ou l’équipe de Star Citizen, ni approuvés par ces organisations.
