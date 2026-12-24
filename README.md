# Lira Deck

**Un tableau de bord gratuit pour la télémétrie de Star Citizen, sous Windows 10 et 11 x64.** Affiche la vitesse, les boucliers, le carburant et les alertes de ton vaisseau en direct sur un deuxième écran, tactile ou non.

[**Télécharger pour Windows**](https://github.com/Anthanaab/LiraDeck/releases/latest) · [Guide complet](docs/lira-deck.md) · [Notice et confidentialité](docs/cockpit-local.md) · [Signaler un problème](https://github.com/Anthanaab/LiraDeck/issues)

![Tableau de vol avec vitesse, carburant, altitude, hologramme du vaisseau vu de derrière, contrat suivi et lieu, données simulées](docs/lira-deck-tableau.png)

*Tableau de vol avec des données simulées.*

> Lira Deck est non officiel et indépendant, sans affiliation à Cloud Imperium Games (CIG), Roberts Space Industries (RSI) ou l’équipe de Star Citizen. Ces organisations ne l’ont pas approuvé.

## Lira Deck ou LiraOS ?

Ce sont deux applications gratuites et indépendantes. Tu peux installer l’une, l’autre ou les deux.

| | **Lira Deck** (ici) | [**LiraOS**](https://github.com/Anthanaab/LiraOS) |
| --- | --- | --- |
| **C’est quoi ?** | Un tableau de bord pour Star Citizen | Un assistant IA |
| **Ça sert à** | Afficher la télémétrie de ton vaisseau | Discuter, jouer un rôle, piloter tes services |
| **IA conversationnelle** | Non | Oui, avec le modèle de ton choix |
| **Lit les données du jeu en direct** | Oui, par l’interface officielle locale | Non |
| **Agit dans le jeu** | Oui, si tu l’autorises | Non |
| **Utile sans Star Citizen** | Non | Oui |

## Ce que fait Lira Deck

- **Tableau de vol** : un écran qui s’adapte au vol, au combat, au saut quantique et à l’approche, avec des modules que tu places et agrandis comme tu veux, et une alerte missile.
- **Hologramme 3D** : un modèle 3D du vaisseau, réacteurs au premier plan, montre l’état des boucliers et les impacts. L’inclinaison et la position des dégâts sont estimées.
- **À pied et en EVA** : pouls, santé, oxygène, hydratation et environnement remplacent automatiquement les instruments du vaisseau, autour d’un personnage 3D animé.
- **Studio** : pars d’un des 16 postes de constructeurs ou d’un métier comme Combat, Minage ou Transport, puis déplace, remplace et redimensionne chaque instrument.
- **Atelier de design** : choisis un des six styles, change les couleurs, le fond et les cadres, puis partage le résultat avec un code.
- **Plusieurs écrans** : jusqu’à huit cockpits, avec une disposition qui peut revenir automatiquement selon le vaisseau.
- **Boutons et roue de commandes** : train, phares, portes et autres actions proposées par le jeu. Rien n’est affecté d’avance.
- **Voix** : commande une action, demande ton carburant au copilote ou écoute des annonces de vol. Les phrases sont comparées sur ton PC, sans modèle d’IA conversationnelle.

| Poste Drake | À pied |
| --- | --- |
| ![Poste Drake en démonstration](docs/lira-deck-drake.png) | ![Écran du personnage à pied en simulation](docs/lira-deck-pieton.png) |
| **Roue de commandes** | **Atelier de design** |
| ![Roue de commandes ouverte sur le thème Éclairage](docs/lira-deck-roue.png) | ![Atelier de design avec le style Course](docs/lira-deck-atelier.png) |

## Installer et essayer sans le jeu

Télécharge `LiraDeck-Setup-x.y.z.exe` dans la [dernière version](https://github.com/Anthanaab/LiraDeck/releases/latest) et lance l’installateur. Les mises à jour se font ensuite depuis l’application.

1. Dans **Accueil**, clique sur **Ouvrir le tableau**. Hors connexion, la fenêtre affiche des données de démonstration.
2. Le tableau de vol s’affiche. La page **Tableaux** permet d’en créer d’autres et de les associer à tes vaisseaux.
3. Clique sur **Modifier le tableau** pour ouvrir le Studio et choisir un autre modèle ou modifier la page. **Tester** essaie tes changements sans rien envoyer au jeu.

## Connecter Star Citizen

1. Dans le jeu, règle **Local Services Access** sur **Local Only** et active **Game Telemetry**.
2. Dans **Accueil → Connexion au jeu**, saisis la **Game Telemetry Passphrase** et clique sur **Connecter au jeu**. N’utilise jamais le mot de passe de ton compte.
3. Pour utiliser les boutons, active aussi **Game Telemetry Actions** dans le jeu, puis associe une action à chaque bouton dans **Boutons et voix**. La même page propose des phrases prêtes à dire. Pour rester en lecture seule, laisse cette option désactivée.

Un tiret indique une donnée que le jeu n’envoie pas. Les commandes passent uniquement par l’interface officielle du jeu, jamais par des frappes clavier. [Vérifier la connexion](docs/lira-deck.md#vérifier-la-connexion)

## Aller plus loin

- [Personnaliser une page dans le Studio](docs/lira-deck.md#lira-deck-studio)
- [Retrouver ses écrans en changeant de vaisseau](docs/lira-deck.md#retrouver-ses-écrans-en-changeant-de-vaisseau)
- [Commander le jeu à la voix](docs/lira-deck.md#commander-le-jeu-à-la-voix) et [régler les annonces de vol](docs/lira-deck.md#annonces-de-vol)
- [Relire ses vols](docs/lira-deck.md#revoir-les-vols)
- [Afficher le cockpit sur une tablette ou un autre PC](docs/cockpit-local.md#deuxième-écran-et-confidentialité)

> **Fonctions expérimentales** : le partage sur le réseau et la voix comme entrée de jeu restent à confirmer auprès de CIG. Réserve le partage réseau à la simulation.

## Prix et données

- Lira Deck est gratuit, sans achat, publicité ni abonnement. Seuls les services de transcription facultatifs peuvent être payants.
- Aucune mesure du jeu n’est envoyée à un service en ligne. Avec le moteur vocal de Windows, ta voix reste sur ton PC. Elle n’est envoyée à un service de transcription que si tu en choisis un dans **Réglages → Micro**. Les voix de vaisseau sont livrées avec l’application et ne demandent aucune connexion.
- Lis la [notice](docs/cockpit-local.md) avant l’installation pour connaître les limites et les données conservées.

## Aide et développement

- [Signaler un problème](https://github.com/Anthanaab/LiraDeck/issues) : indique la version et les étapes pour le reproduire. Retire tes clés, phrases de télémétrie, codes d’association et données personnelles.
- [Installer les dépendances, tester et publier](docs/developpement.md)
