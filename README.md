# LiraOS

**Un assistant personnel et un cockpit personnalisable pour Windows 10 et 11 x64.** Discute avec tes personnages, dicte un message ou transforme un deuxième écran en tableau de bord pour Star Citizen.

[**Télécharger pour Windows**](https://github.com/Anthanaab/LiraOS/releases/latest) · [Guide Lira Deck](docs/lira-deck.md) · [Signaler un problème](https://github.com/Anthanaab/LiraOS/issues)

> **Avant l’installation**, lis la [notice sur les données, les limites et la confidentialité](docs/cockpit-local.md). LiraOS est gratuit. Certains services externes facultatifs peuvent être payants.

## Installer ou mettre à jour

Télécharge le fichier `LiraOS-Setup-*.exe` dans la dernière version stable. Ferme LiraOS puis lance l’installateur. Si LiraOS est déjà installé, tu peux utiliser la mise à jour intégrée sur chaque PC.

## Commandes et voix

Dans le **Studio**, sélectionne un bouton pour lui attribuer une action du jeu. **Commandes → Boutons du cockpit** donne aussi accès aux affectations par liste et aux phrases associées. Ouvre **Voix du jeu** pour les essais vocaux ou **Commandes du chat** pour tes applications et outils.

Dans **Commandes → Voix du jeu**, associe plusieurs formulations à une action, par exemple « Allume les phares » et « Active les feux ». Avec **Dicter ma commande**, relis la transcription, choisis si elle remplace la phrase ou ajoute une variante, puis clique sur **Enregistrer la phrase**. La dictée d’édition ne commande jamais le jeu. Tu peux aussi écrire les réponses du personnage en cas d’acceptation ou de refus. **Entraînement avec le personnage** permet de les essayer jeu fermé. Le chat, le Deck et les essais au micro suivent **Réglages → Micro**. Whisper local traite la voix sur le PC. Si tu choisis un moteur en ligne, chaque prise audio est envoyée au service choisi. Les confirmations vocales sont réglables séparément.

- **Profils vocaux** — Les anciennes phrases forment le profil commun. Personnalise une action par cockpit ou modèle de vaisseau, puis exporte les phrases et réponses de ce profil en JSON.
- **Micro** — Choisis **Bascule** ou **Maintien** dans **Réglages → Micro**. Le diagnostic local affiche la dernière commande entendue et le temps de reconnaissance.
- **Voix de synthèse** — Dans **Réglages → Voix**, choisis **Windows** pour lire sur le PC ou **Edge TTS** pour utiliser le service en ligne. Avec Windows, sélectionne une voix installée, ajuste le débit et clique sur **Tester**, puis **Enregistrer**. Une voix différente peut être attribuée à chaque personnage dans **Personas**.
- **Écrans** — Sur le Deck, un symbole indique le résultat et un micro signale une commande vocale. Dans le navigateur, **Écran** permet de nommer le poste, de choisir sa page d’ouverture, de régler sa teinte et sa luminosité et de consulter la qualité de connexion.

**Commandes écrites et vocales dans le chat**

1. Enregistre **Allume les phares** une seule fois dans **Commandes → Voix du jeu**, sans le nom du personnage.
2. Connecte le jeu dans **Cockpit** et vérifie que **Commandes actives** apparaît. Le chat reconnaît les mêmes phrases à l’écrit et au micro.
3. Pendant la conversation, écris ou dis par exemple « On arrive à la station, **allume les phares**, et tu en penses quoi ? ». La demande part au jeu et le reste de la phrase suit les réglages du chat. Active **Réponses vocales** pour entendre la confirmation avec la voix du personnage.

À l’écrit, le bandeau indique l’action prévue avant l’envoi. **Entrée** ou **Envoyer** valide le message. **Maj + Entrée** ajoute une ligne. Pour discuter des commandes sans agir en jeu, clique sur **Pause**.

Chaque envoi manuel ou prise micro volontaire permet au plus une demande API. Le modèle conversationnel ne pilote jamais le vaisseau.

[Configurer une phrase et vérifier sa reconnaissance](docs/lira-deck.md#commander-le-jeu-à-la-voix). Fonction expérimentale dont l’utilisation en jeu reste à confirmer auprès de CIG.

## Changements précédents · 0.1.47

- Les boutons de jeu passent exclusivement par les actions API proposées par Star Citizen. Une ancienne touche Windows redevient **À définir**. Pour le micro de Lira, ouvre **Réglages → Micro → Modifier**. Presse la combinaison puis clique sur **Enregistrer**. Dans le chat, ce raccourci active ou coupe la dictée.
- Le chat individuel et les personnages restent disponibles. La bêta **Groupes** est retirée. Les anciens échanges de groupe ne sont plus accessibles dans le chat. Les historiques existants restent dans le stockage local et dans l’export complet, qui contient aussi tes clés en clair. Garde cet export privé.
- Le Deck propose 13 modèles de vaisseaux personnalisables, un MFD **Trajectoire** et des alertes visuelles. Sur le réseau, tu peux fixer une page par appareil et masquer la navigation avec **Immersion**.

## Choisir ton premier essai

| Tu veux… | Par où commencer |
| --- | --- |
| Discuter avec un personnage | Choisis Ollama en local ou configure la clé de ton fournisseur en ligne. Personnalise la voix, les expressions et l’avatar Live2D. |
| Utiliser la voix | Active la dictée locale avec Whisper ou choisis un fournisseur en ligne. Windows ou Edge TTS peut lire les réponses. |
| Connecter tes outils | Configure Spotify, Philips Hue, Home Assistant ou une API HTTP. Tape `/help` dans le chat pour découvrir les commandes. |
| Essayer le cockpit sans le jeu | Ouvre **Cockpit → Éditeur de cockpits · Studio → Tester** pour essayer la page sans envoi au jeu. |

## Lira Deck

### Affichage du cockpit

Les cartes compactes réservent plus de place aux libellés. Un impact illumine les bords du cockpit, avec un repère du côté probable quand il est connu. L’animation est réglable dans **Immersion**.

### Lira Deck Studio

Ouvre **Cockpit → Éditeur de cockpits · Studio** dans la fenêtre principale. Les huit miniatures restent visibles dans une fenêtre compacte. Une image montre un écran ouvert et un schéma représente un poste fermé. Depuis un cockpit, **Studio ↗** retrouve directement son numéro.

![Studio en fenêtre compacte, avec les huit cockpits et les réglages du poste 2 sur des données de démonstration](docs/lira-deck-studio.png)

1. Choisis une miniature. **Mes profils** regroupe tes créations et leurs thèmes. **Modèles** crée une copie à personnaliser. **Écran et rôle** règle les effets et le poste d’équipage.
2. Place tes instruments et tes boutons. **Tester** essaie le brouillon avec des données d’exemple, sans envoi au jeu. **Retour à l’éditeur** retrouve la page en cours. **Enregistrer** applique la disposition. **Annuler** restaure la précédente.
3. Clique sur **Ouvrir le cockpit** pour piloter. La fenêtre affiche la démonstration hors connexion et suit automatiquement la connexion de Lira au jeu. Un même profil sert dans les deux cas.

**Mes configurations** mémorise les huit postes, les fenêtres et les écrans réseau nommés. Une fois le vaisseau détecté, choisis **Associer à…** pour retrouver ton installation à chaque changement de modèle. Ce rappel n’envoie aucune action au jeu.

- Pour préparer un deuxième vaisseau, donne un autre nom et clique sur **Dupliquer les 8 profils**. Rappelle cette copie avant de la modifier. Chaque cockpit garde un brouillon local et jusqu’à huit versions précédentes par profil. L’export de la configuration exclut les actions et les autorisations.
- Glisse un instrument depuis **Composants et images**. Avec **Rectangle**, **Maj + glisser** ou **Ctrl + clic**, sélectionne plusieurs cartes à grouper, déplacer, redimensionner ou aligner. Copie un panneau vers un autre poste et choisis le style et le son de ses boutons.
- En pilotage, touche deux fois un instrument pour l’agrandir. Touche **Retour au cockpit** pour retrouver la page.
- **Écrans** montre les vues disponibles et permet de vérifier les dimensions. **Réseau** attribue un cockpit et une page aux navigateurs approuvés. **Nuit · tous** atténue les huit cockpits ensemble.
- Dans le chat, active **Questions au copilote** et dis « Lira, affiche l’ingénierie sur l’écran deux ». Lira agrandit le panneau pendant 30 secondes sur le cockpit 2 ouvert.

[Guide du Studio et du partage en direct](docs/lira-deck.md#lira-deck-studio)

### Ingénierie et grille étendue

Essaie **Studio → Modèles → Exemples → Ingénierie · Suivi de vol** pour réunir l’hologramme, les courbes et la relecture sur une page.

Sur le PC hôte, ouvre **MFD ▾ → Ingénierie** pour suivre la coque, les boucliers et les deux réservoirs. Sur un autre panneau, ouvre **Boîte noire** puis déplace le curseur pour revoir la dernière minute. **Direct** revient au présent. La relecture reste en mémoire et ne commande rien dans le jeu.

Dans **Studio → Disposition et cadres**, choisis une grille de 4 × 3 à 16 × 12. Les grandes cartes peuvent couvrir plusieurs cases. **Une case par carte** permet de placer jusqu’à 96 panneaux ou décors et 96 boutons par page. Tes pages existantes conservent leurs positions jusqu’à ce que tu appliques une nouvelle disposition.

Le bouton **☾** rappelle la luminosité de nuit de cet écran. Dans **Studio → Écran et rôle**, personnalise les seuils et le contour lumineux. Dans **Cockpit → Annonces de vol**, essaie le style Calme ou Technique et active la réplique de recharge si tu la souhaites. [Découvrir les mesures et leurs limites](docs/lira-deck.md#ingénierie-et-relecture).

### Hologramme 3D et trajectoire

Sur le PC hôte, ouvre **MFD ▾ → Hologramme 3D**. Fais pivoter le modèle générique de Lira avec la souris ou le doigt. En simulation, touche **Impact** pour essayer l’alerte. La teinte du vaisseau suit son intégrité globale. Un secteur marqué « ? » indique la face de bouclier probablement touchée. La position des dégâts reste inconnue.

**MFD ▾ → Trajectoire** indique la montée ou la descente, la vitesse verticale et la pente estimée. [Comprendre les mesures et leurs limites](docs/lira-deck.md#hologramme-3d-et-impacts).

### Modifier les panneaux du cockpit

Dans le cockpit, fais un **clic droit** ou un **appui long** sur un MFD, un bouton ou un décor puis choisis **Modifier dans le Studio**. Un clic droit dans le Studio permet de dupliquer, copier, masquer ou supprimer la carte. Sur une zone vide, tu peux ajouter un panneau. Utilise **↶ Annuler** pour corriger une erreur, puis **Enregistrer** pour conserver tes changements.

### Préparer son premier vol

1. Dans **Studio → Modèles**, choisis une base par métier ou par vaisseau. Vérifie les pages, donne un nom à ta copie et clique sur **Ajouter à mes profils**.
2. Dans le **Studio**, ajoute un MFD **Diagnostic** ou **Checklist** avec **+ MFD / décor**. Dans **Disposition et cadres**, essaie les **Touches physiques** pour changer d’instrument ou passer en mode nuit. Les étapes manuelles restent à cocher sur le PC.
3. En jeu, associe tes écrans au modèle détecté sous **Studio → Mes configurations** et personnalise ses **Annonces de vol**. Un changement de vaisseau peut rappeler les affichages. Il ne commande rien dans le jeu.
4. Si tu as activé la conservation des vols dans **Cockpit → Boîte noire**, tu peux revoir tes courbes et comparer deux vols sur ce PC. [Guide du Deck](docs/lira-deck.md#profils-édition-et-partage).

### Essayer le copilote et l’approche

- Jeu fermé, ouvre **Cockpit → Approche**. Dans la simulation du Deck, choisis **MFD ▾ → Atterrissage**. Observe la hauteur radar, le train et la vitesse verticale. Quand le radar disparaît, l’alerte de proximité s’éteint. Seul le signal du jeu confirme que le vaisseau est posé.
- Dans **Chat → Options du Deck vocal**, coche **Questions au copilote**. Dis au micro « Lira, fais-moi un rapport de situation ». Les mesures restent sur ton PC et Windows lit la réponse. Les commandes de jeu peuvent rester désactivées. Le moteur de transcription suit **Réglages → Micro**.
- Dans le **Studio**, duplique un MFD, verrouille sa position ou vérifie le panneau au format tablette. **Écran et rôle** permet d’ajuster les effets et de suivre l’alimentation.

### Profils et voix

Pour essayer le cockpit jeu fermé, ouvre **Studio → Modèles → Exemples**. Sélectionne **Mustang Gamma · Course**, examine les quatre pages et choisis **Ajouter à mes profils**. Deux autres exemples proposent un poste d’ingénierie vertical et une console copilote.

Dans **Cockpit → Poste de pilotage → Annonces de vol**, choisis **Persona actif**, puis un ton. **Dicter / ajouter** permet de personnaliser chaque alerte avec une réplique principale et jusqu’à cinq variantes. Windows les lit directement sur le PC. Avec Edge TTS, clique sur **Préparer la voix** pour envoyer les textes fixes et la voix choisie à Microsoft. En vol, Lira joue les extraits sur le PC sans transmettre les mesures. [Configurer la voix du persona](docs/lira-deck.md#annonces-de-vol).

Dans **Écrans et réseau**, tu peux attribuer un cockpit, un format et une qualité à chaque appareil confirmé. Le réglage **Automatique** adapte la qualité à la latence de chaque navigateur. [Voir les réglages et les limites](docs/lira-deck.md#plusieurs-écrans-et-pages).

**Prépare tes boutons hors jeu** dans **Commandes → Boutons du cockpit**. Choisis un cockpit, un profil, une page et un bouton. Saisis un identifiant API connu ou choisis une action du catalogue du jeu après autorisation. **Enregistrer l’affectation** ne déclenche aucune action.

Utilise **Tester** pour essayer la page dans le Studio. Les boutons de jeu passent exclusivement par les actions API. Tu peux toujours choisir ton raccourci micro dans les réglages de Lira.

![Affectation du bouton Phares et accès à sa phrase vocale](docs/lira-deck-commandes.png)

### Connecter Star Citizen

1. Dans les options du jeu, règle **Local Services Access** sur **Local Only** et active **Game Telemetry**. Pour afficher les jauges seules, laisse **Game Telemetry Actions** désactivé.
2. Dans **Cockpit**, saisis la **Game Telemetry Passphrase** et clique sur **Connecter au jeu**. Sur Windows, coche **Mémoriser la nouvelle phrase** pour la réutiliser ensuite en laissant le champ vide. N’utilise jamais le mot de passe de ton compte.
3. Prends les commandes d’un vaisseau. Si **Game Telemetry Actions** est activé dans le jeu, Lira charge automatiquement les actions API locales disponibles. Pour rester en lecture seule, décoche **Activer les actions API locales à la connexion** avant de te connecter. Lira mémorise ce choix sur ce PC. La voix et les commandes des écrans réseau restent à activer séparément.

### Choisir un écran

Dans **Cockpit**, **Poste de pilotage** ouvre le Deck et gère la connexion au jeu. **Écrans et réseau** regroupe les jauges détachées et l’association par URL.

| Écran | Fonctionnement |
| --- | --- |
| Moniteur du PC de jeu | **Ouvrir les jauges** affiche l’hydrogène, le carburant quantique, la vitesse, le cap, l’altitude et le boost. |
| Écran tactile ou secondaire du même PC | **Ouvrir Lira Deck** donne accès aux HUD, boutons et pages. Choisis un numéro différent pour chaque fenêtre. |
| Autre PC ou tablette | **Écran réseau** projette les jauges et, sur option, un cockpit par URL ou QR code. Chaque écran démarre en lecture seule, avec navigation libre ou page imposée par le PC. Les boutons API nécessitent ton autorisation sur le PC pour cet écran. [Consulter les étapes de connexion](docs/cockpit-local.md#deuxième-écran-et-confidentialité). |

[Personnaliser les boutons, profils, écrans multifonctions et thèmes](docs/lira-deck.md)

> **Partage réseau expérimental** — L’utilisation sur un second appareil reste à confirmer auprès de CIG. En attendant, réserve le partage réseau à la simulation.

## Aide et développement

- **Anciens profils** — Si une commande affiche **À définir**, réaffecte son bouton dans le Studio. Les anciens scripts et raccourcis clavier vocaux sont désactivés. Vérifie tes outils HTTP avant de les réutiliser.
- **Assistance** — Dans un signalement public, indique la version et les étapes pour reproduire le problème. Retire les clés, phrases de télémétrie, codes d’association et données personnelles.
- **Contribution** — [Installer les dépendances, tester et publier avec GitHub Actions](docs/developpement.md).

LiraOS et Lira Deck sont des projets indépendants et non officiels. Ils ne sont ni affiliés à Cloud Imperium Games (CIG), Roberts Space Industries (RSI) ou l’équipe de Star Citizen, ni approuvés par ces organisations.
