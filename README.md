# LiraOS

**Un assistant personnel et un cockpit personnalisable pour Windows 10 et 11 x64.** Discute avec tes personnages, dicte un message ou transforme un deuxième écran en tableau de bord pour Star Citizen.

[**Télécharger pour Windows**](https://github.com/Anthanaab/LiraOS/releases/latest) · [Guide Lira Deck](docs/lira-deck.md) · [Signaler un problème](https://github.com/Anthanaab/LiraOS/issues)

> **Avant l’installation**, lis la [notice sur les données, les limites et la confidentialité](docs/cockpit-local.md). LiraOS est gratuit. Certains services externes facultatifs peuvent être payants.

## Installer ou mettre à jour

Télécharge le fichier `LiraOS-Setup-*.exe` dans la dernière version stable. Ferme LiraOS puis lance l’installateur. Si LiraOS est déjà installé, tu peux utiliser la mise à jour intégrée sur chaque PC.

## Commandes et voix

Depuis **Commandes**, ouvre **Boutons du cockpit** pour affecter les actions, **Voix du jeu** pour les phrases et les essais, ou **Commandes du chat** pour tes applications et outils. Tu peux modifier un bouton et sa phrase sans ouvrir de fenêtre de pilotage. Si le Deck est ouvert, le centre de commandes garde le profil, la page et le bouton sélectionnés quand tu enregistres la disposition.

Dans **Commandes → Voix du jeu**, associe plusieurs formulations à une action, par exemple « Allume les phares » et « Active les feux ». Avec **Dicter ma commande**, relis la transcription, choisis si elle remplace la phrase ou ajoute une variante, puis clique sur **Enregistrer la phrase**. La dictée d’édition ne commande jamais le jeu. Tu peux aussi écrire les réponses du personnage en cas d’acceptation ou de refus. **Entraînement avec le personnage** permet de les essayer jeu fermé. Le chat, le Deck et les essais au micro suivent **Réglages → Micro**. Whisper local traite la voix sur le PC. Si tu choisis un moteur en ligne, chaque prise audio est envoyée au service choisi. Les confirmations vocales sont réglables séparément.

- **Profils vocaux** — Les anciennes phrases forment le profil commun. Personnalise une action par cockpit ou modèle de vaisseau, puis exporte les phrases et réponses de ce profil en JSON.
- **Micro** — Choisis **Bascule** ou **Maintien** dans **Réglages → Micro**. Le diagnostic local affiche la dernière commande entendue et le temps de reconnaissance.
- **Voix de synthèse** — Dans **Réglages → Voix**, choisis **Windows** pour lire sur le PC ou **Edge TTS** pour utiliser le service en ligne. Avec Windows, sélectionne une voix installée, ajuste le débit et clique sur **Tester**, puis **Enregistrer**. Une voix différente peut être attribuée à chaque personnage dans **Personas**.
- **Écrans** — Sur le Deck, un symbole indique le résultat et un micro signale une commande vocale. Dans le navigateur, **Écran** permet de nommer le poste, de choisir sa page d’ouverture, de régler sa teinte et sa luminosité et de consulter la qualité de connexion.

**Deck vocal dans le chat**

1. Enregistre **Allume les phares** une seule fois dans **Commandes → Voix du jeu**, sans le nom du personnage.
2. Connecte le jeu dans **Cockpit** et vérifie que **Commandes actives** apparaît. Dans **Chat**, clique sur **Activer** au-dessus du micro. Le bandeau indique **Activé** ou te montre l’étape manquante.
3. Au micro, dis **« Lira, allume les phares »** ou **« Allume les phares, Lira »**. Les deux formulations fonctionnent aussi avec le mot choisi dans les options du Deck vocal.

Chaque prise volontaire permet au plus une demande API. Les messages tapés restent dans le chat. Une question ordinaire reste une conversation.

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
| Essayer le cockpit sans le jeu | Ouvre **Cockpit → En vol**. Les données simulées permettent de tester les écrans sans clé API ni modèle d’IA. |

## Lira Deck

### 0.1.60 · Lira Deck Studio

Dans **Cockpit → Lira Deck Studio**, choisis l’une des huit miniatures. Travaille depuis la fenêtre principale et vérifie le résultat sur tes écrans locaux ou réseau. L’aperçu suspend les commandes du poste concerné. **Enregistrer** applique la disposition, **Annuler** retrouve la version précédente.

- **Un simulateur par vaisseau.** Place les fenêtres, nomme chaque écran réseau et ouvre **Simulateur**. Mémorise la configuration puis, en **Jeu local**, choisis **Associer à…**. Quand tu retrouves ce modèle, Lira rappelle les profils, les pages et l’affichage des huit cockpits, replace les fenêtres et réattribue les navigateurs déjà connectés. Ce rappel n’envoie aucune action au jeu.
- Pour préparer un deuxième vaisseau, donne un autre nom et clique sur **Dupliquer les 8 profils**. Rappelle cette copie avant de la modifier. Chaque cockpit garde un brouillon local et jusqu’à huit versions précédentes par profil. L’export du simulateur exclut les actions et les autorisations.
- Glisse un instrument depuis **Composants et images**. Avec **Rectangle**, **Maj + glisser** ou **Ctrl + clic**, sélectionne plusieurs cartes à grouper, déplacer, redimensionner ou aligner. Copie un panneau vers un autre poste et choisis le style et le son de ses boutons.
- En pilotage, touche deux fois un instrument pour l’agrandir. Touche **Retour au cockpit** pour retrouver la page.
- **Écrans** montre les vues disponibles et permet de vérifier les dimensions. **Réseau** attribue un cockpit et une page aux navigateurs approuvés. **Nuit · tous** atténue les huit cockpits ensemble.
- Dans le chat, active **Questions au copilote** et dis « Lira, affiche l’ingénierie sur l’écran deux ». Lira agrandit le panneau pendant 30 secondes sur le cockpit 2 ouvert.

[Guide du Studio et du partage en direct](docs/lira-deck.md#lira-deck-studio)

### Ingénierie et grille étendue

Essaie **Profils → Modèles → Exemples → Ingénierie · Suivi de vol** pour réunir l’hologramme, les courbes et la relecture sur une page.

Sur le PC hôte, ouvre **MFD ▾ → Ingénierie** pour suivre la coque, les boucliers et les deux réservoirs. Sur un autre panneau, ouvre **Boîte noire** puis déplace le curseur pour revoir la dernière minute. **Direct** revient au présent. La relecture reste en mémoire et ne commande rien dans le jeu.

Dans **Édition → Disposition et cadres**, choisis une grille de 4 × 3 à 16 × 12. Les grandes cartes peuvent couvrir plusieurs cases. **Une case par carte** permet de placer jusqu’à 96 panneaux ou décors et 96 boutons par page. Tes pages existantes conservent leurs positions jusqu’à ce que tu appliques une nouvelle disposition.

Le bouton **☾** rappelle la luminosité de nuit de cet écran. Dans **Profils → Écran et rôle**, personnalise les seuils et le contour lumineux. Dans **Cockpit → Annonces de vol**, essaie le style Calme ou Technique et active la réplique de recharge si tu la souhaites. [Découvrir les mesures et leurs limites](docs/lira-deck.md#ingénierie-et-relecture).

### Hologramme 3D et trajectoire

Sur le PC hôte, ouvre **MFD ▾ → Hologramme 3D**. Fais pivoter le modèle générique de Lira avec la souris ou le doigt. En simulation, touche **Impact** pour essayer l’alerte. La teinte du vaisseau suit son intégrité globale. Un secteur marqué « ? » indique la face de bouclier probablement touchée. La position des dégâts reste inconnue.

**MFD ▾ → Trajectoire** indique la montée ou la descente, la vitesse verticale et la pente estimée. [Comprendre les mesures et leurs limites](docs/lira-deck.md#hologramme-3d-et-impacts).

### Modifier les panneaux du cockpit

Sur le PC hôte, fais un **clic droit** ou un **appui long** sur un MFD, un bouton ou un décor pour ouvrir ses options. Tu peux modifier, dupliquer, copier, masquer ou supprimer l’élément, même s’il fait partie du cockpit d’origine. Un clic droit sur une zone vide permet d’ajouter un panneau. Utilise **↶ Annuler** pour corriger une erreur, puis **Enregistrer** pour conserver tes changements.

### Du simulateur au jeu

Chaque numéro de cockpit possède une bibliothèque **Mes profils** commune à **Simulation** et **Jeu local**. Prépare une page en simulation, enregistre-la puis clique sur **Jeu local**. Tu retrouves la même page, les mêmes instruments et les mêmes boutons. En simulation, les appuis restent fictifs. Pour essayer une variante sans toucher au profil d’origine, duplique-le.

1. Dans **Profils → Modèles**, choisis une base par métier ou par vaisseau. Vérifie les pages, donne un nom à ta copie et clique sur **Ajouter à mes profils**.
2. Dans **Édition**, ajoute un MFD **Diagnostic** ou **Checklist** avec **+ MFD / décor**. Dans **Disposition et cadres**, essaie les **Touches physiques** pour changer d’instrument ou passer en mode nuit. Les étapes manuelles restent à cocher sur le PC.
3. En jeu, associe tes écrans au modèle détecté sous **Écrans et réseau** et personnalise ses **Annonces de vol**. Un changement de vaisseau peut rappeler les affichages. Il ne commande rien dans le jeu.
4. Si tu as activé la conservation des vols dans **Cockpit → Boîte noire**, tu peux revoir tes courbes et comparer deux vols sur ce PC. [Guide du Deck](docs/lira-deck.md#profils-édition-et-partage).

### Essayer le copilote et l’approche

- Jeu fermé, ouvre **Cockpit → Approche**. Dans la simulation du Deck, choisis **MFD ▾ → Atterrissage**. Observe la hauteur radar, le train et la vitesse verticale. Quand le radar disparaît, l’alerte de proximité s’éteint. Seul le signal du jeu confirme que le vaisseau est posé.
- Dans **Chat → Options du Deck vocal**, coche **Questions au copilote**. Dis au micro « Lira, fais-moi un rapport de situation ». Les mesures restent sur ton PC et Windows lit la réponse. Les commandes de jeu peuvent rester désactivées. Le moteur de transcription suit **Réglages → Micro**.
- **Écrans et réseau** mémorise tes postes. Dans **Édition**, duplique un MFD, verrouille sa position ou vérifie le panneau au format tablette. **Profils** permet d’ajuster les effets et de suivre l’alimentation.

### Profils et voix

Pour essayer le cockpit jeu fermé, ouvre **Profils → Modèles → Exemples** dans la simulation. Sélectionne **Mustang Gamma · Course**, examine les quatre pages et choisis **Ajouter à mes profils**. Deux autres exemples proposent un poste d’ingénierie vertical et une console copilote.

Dans **Cockpit → Poste de pilotage → Annonces de vol**, choisis **Persona actif**, puis un ton. **Dicter / ajouter** permet de personnaliser chaque alerte avec une réplique principale et jusqu’à cinq variantes. Windows les lit directement sur le PC. Avec Edge TTS, clique sur **Préparer la voix** pour envoyer les textes fixes et la voix choisie à Microsoft. En vol, Lira joue les extraits sur le PC sans transmettre les mesures. [Configurer la voix du persona](docs/lira-deck.md#annonces-de-vol).

Dans **Écrans et réseau**, tu peux attribuer un cockpit, un format et une qualité à chaque appareil confirmé. Le réglage **Automatique** adapte la qualité à la latence de chaque navigateur. [Voir les réglages et les limites](docs/lira-deck.md#plusieurs-écrans-et-pages).

**Prépare tes boutons hors jeu** dans **Commandes → Boutons du cockpit**. Choisis un cockpit, un profil, une page et un bouton. Saisis un identifiant API connu ou choisis une action du catalogue du jeu après autorisation. **Enregistrer l’affectation** ne déclenche aucune action.

Pour placer les HUD et les boutons, utilise **Cockpit → Modifier la disposition**, puis **Tester les boutons** pour les essayer en simulation. Lira Deck ne simule plus de frappe Windows. Tu peux toujours choisir ton raccourci micro dans les réglages de Lira.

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

- **Anciens profils** — Si une commande affiche **À définir**, réaffecte son bouton en mode Édition. Les anciens scripts et raccourcis clavier vocaux sont désactivés. Vérifie tes outils HTTP avant de les réutiliser.
- **Assistance** — Dans un signalement public, indique la version et les étapes pour reproduire le problème. Retire les clés, phrases de télémétrie, codes d’association et données personnelles.
- **Contribution** — [Installer les dépendances, tester et publier avec GitHub Actions](docs/developpement.md).

LiraOS et Lira Deck sont des projets indépendants et non officiels. Ils ne sont ni affiliés à Cloud Imperium Games (CIG), Roberts Space Industries (RSI) ou l’équipe de Star Citizen, ni approuvés par ces organisations.
