# LiraOS 🛸

**Assistant IA personnel** pour Windows — un compagnon vocal inspiré de LIRA,
l'IA de bord de *Star Citizen*. Tu branches l'IA de ton choix (OpenRouter, OpenAI,
Anthropic, Ollama local…) avec **ta** clé, et tu gardes la main sur tes données.

<p>
  <img alt="Version" src="https://img.shields.io/github/v/release/Anthanaab/LiraOS?label=version&color=22d3ee">
  <img alt="Plateforme" src="https://img.shields.io/badge/plateforme-Windows-blue">
</p>

> 📥 **Installer l'app** : va dans **[Releases](https://github.com/Anthanaab/LiraOS/releases)**
> et télécharge le dernier `LiraOS-Setup-x.y.z.exe`. Les mises à jour suivantes sont automatiques.

---

## ✨ Fonctionnalités

### 💬 Chat & IA
- **Chat multi-fournisseurs** en streaming : OpenRouter, Anthropic, OpenAI, Ollama (local)
- **Tool calling** : l'IA appelle des outils automatiquement (+ agent de secours pour fiabiliser)
- **Chat de groupe** (bêta) : plusieurs personas dans une conversation, qui se répondent
- **Suivi des tokens et du coût réel** de la session

### 🎭 Personnalités & présentation
- **Multi-personas** : nom, avatar, voix, personnalité, curseurs de génération par perso
- **Expressions** : images d'émotion qui changent selon le ton (émotions **personnalisables**)
- **Live2D** : personnage 2D animé (respiration, clignement, **lip-sync** sur la voix, regard qui suit la souris)
- **World Info** + **bibliothèques de lore** partagées (lore à tags, réutilisable entre personas)

### 🎤 Voix
- **Synthèse vocale** (Edge TTS) — voix naturelles, lecture au fil de l'eau
- **Reconnaissance vocale** : locale (Whisper, GPU/CPU) ou cloud (Groq, OpenAI…), avec raccourci global

### 🛠️ Outils (function calling)
- 🔧 **Outils HTTP personnalisés** — brancher une API
- 🎵 **Spotify** — contrôle de la musique (lecture, pause, recherche, playlists)
- 💡 **Philips Hue** — pilotage des lumières (couleurs, ambiances, « alerte rouge »)
- 🏠 **Home Assistant** — toute la domotique (appareils, scènes, volets…)
- 🌐 **Recherche web** (Tavily) · 🚀 **UEX Corp** (Star Citizen)
- 🎨 **Génération d'images** : OpenRouter, OpenAI, ou **Stable Diffusion local** (LoRAs) · 🖼️ **galerie** des images générées

### ⚡ Commandes & raccourcis
- **Commandes vocales** (type Voice Attack) : mot-clé → action (texte, URL, appli, raccourci, outil…)
- **Commandes slash** (`/help`, `/image`, `/persona`…) avec autocomplétion · 📌 **réponses rapides**

### Lira Star Citizen · cockpit en lecture seule par défaut

Module indépendant et non officiel pour Star Citizen 5.0.0, API 5.0.4. Il utilise
[TelemetryStream](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/)
sur le PC du joueur, sans plugin StarDeck, fichier SDK ni appel à un modèle IA.
Les six mesures sont l’hydrogène, le carburant quantique, la vitesse, le cap, l’altitude
au-dessus du niveau de la mer et la réserve de boost. Une nouvelle version du jeu
peut nécessiter une adaptation.

1. Ouvre **Cockpit** dans LiraOS. Pour essayer sans le jeu, clique sur **En vol**.
   Le libellé **SIMULATION** distingue les données fictives.
2. Pour le jeu, sélectionne **Local Services Access → Local Only** dans ses options,
   active **Game Telemetry** et laisse **Game Telemetry Actions** désactivé.
   Saisis la **Game Telemetry Passphrase** dans Lira, puis clique sur **Connecter au jeu**.
   N’utilise jamais le mot de passe de ton compte. Les mesures apparaissent aux commandes
   d’un véhicule. Après un changement de phrase ou une coupure, reconnecte-toi manuellement.
3. **Ouvrir les jauges** affiche les instruments en lecture seule sur le deuxième écran disponible ou sur le PC.
   Dans **Configurer**, ajoute ou retire un instrument, touche deux cartes pour les permuter,
   puis sélectionne une à trois colonnes. **Terminer** verrouille la disposition.
   Chaque navigateur conserve uniquement sa disposition. **Réinitialiser** rétablit les six instruments.
4. Un tiret indique une valeur absente. La perte du véhicule ou la déconnexion efface les valeurs.
   Deux secondes sans progression de la séquence signalent des données périmées.
   **Déconnecter** arrête le flux, qui reste autrement actif pendant la navigation dans Lira.

#### Tablette Android par USB, en option

Le partage est désactivé au démarrage. Il écoute uniquement sur 127.0.0.1:2943 et les commandes
restent verrouillées par défaut. Utilise uniquement ton appareil et ton PC de confiance.
Installe les [Android Platform Tools](https://developer.android.com/tools/releases/platform-tools),
active le débogage USB sur la tablette, connecte le câble et autorise ton PC.
Dans Lira, clique sur **Activer le partage USB**. Depuis un terminal sur le PC, lance
`adb reverse tcp:2943 tcp:2943`. Ouvre `http://127.0.0.1:2943` sur la tablette et saisis
le code temporaire à huit chiffres affiché par Lira. Le code est distinct de la phrase du jeu.
Pour arrêter, clique sur **Couper le partage**, puis lance `adb reverse --remove tcp:2943`
et désactive le débogage USB. Une tablette déjà reconnue comme écran Windows étendu peut
simplement utiliser la fenêtre PC. Pour le réseau local, voir **Second PC** ci-dessous.

Le client gRPC se limite à 127.0.0.1:2942, sans proxy. La phrase du jeu reste en mémoire
pour la connexion. Le partage transmet les mesures et l’état du module ainsi que les commandes autorisées pour la tablette, jamais la phrase.
Aucun historique de télémétrie. Fermer Lira coupe le flux et le partage.
Avant diffusion, vérifier les [conditions RSI](https://raw.githubusercontent.com/cig-oss/starcitizen-sdk/sc-5.0.4/LICENSES/LicenseRef-StarCitizen-Developer-Terms.txt)
et le périmètre d’autorisation de LiraOS. Ce module n’est ni approuvé ni pris en charge par RSI ou CIG.

Pour tester, fermer le jeu et le partage USB afin de libérer les ports 2942 et 2943.
Lancer `node --test` puis `npm run build`. Dans le cockpit, essayer **Réservoirs vides**,
**Sans réservoir quantique**, **À pied**, **Figer le flux** puis **En vol**.

### Compatibilité des anciens profils

Les commandes de type script et les anciens champs de licence sont ignorés à la lecture
et supprimés à la prochaine sauvegarde. Les raccourcis acceptent une seule combinaison.
L’ouverture de fichiers se limite aux applications Windows .exe et aux formats courants
de documents, images, audio et vidéo. Les appels directs Home Assistant sont limités
aux domaines des appareils et des scènes pris en charge. Vérifie les outils HTTP personnalisés
activés dans tes anciens profils avant utilisation, ils sont accessibles sans clé LiraOS.

### 🔬 Avancé
- **Regex** (style SillyTavern) · **mises à jour automatiques** (avec changelog intégré) · import/export de personas (cartes SillyTavern)

---

## 📥 Installation (Windows)

1. **[Releases](https://github.com/Anthanaab/LiraOS/releases)** → télécharge `LiraOS-Setup-x.y.z.exe`
2. Lance l'installeur. Windows affiche « éditeur inconnu » (l'app n'est pas signée) :
   → **Informations complémentaires** puis **Exécuter quand même**
3. Au 1er lancement : **Réglages** → clé API + modèle

Les versions suivantes s'installent **automatiquement**.

---

## ⚙️ Configuration requise
- **Windows 10 / 11** (64 bits)
- Une **clé API** d'un fournisseur LLM (ex. [OpenRouter](https://openrouter.ai) — modèles gratuits dispo)
- *(Optionnel)* Stable Diffusion local, un pont Philips Hue / Home Assistant, Spotify Premium

### Stack technique
Electron + electron-vite · React 18 + Tailwind · electron-updater (mises à jour auto) ·
PIXI.js + Cubism (Live2D) · Whisper / Edge TTS (voix).

---

*Projet personnel. 🚀*

## Développement et mises à jour

Les sources de la prochaine version sont ici. La dernière version installable reste
celle de [GitHub Releases](https://github.com/Anthanaab/LiraOS/releases/latest).

Avec Node.js 22, lancer `npm ci`, `node scripts/restore-live2d.mjs`, puis `npm run dev`.
Le script récupère le moteur propriétaire Live2D depuis l’installateur public 0.1.29,
sans l’exécuter. Il contrôle les empreintes des deux fichiers. Conserver cette version
en ligne. Le moteur reste couvert par les [conditions Live2D](https://www.live2d.com/eula/live2d-proprietary-software-license-agreement_en.html)
et ne fait pas partie du code libre du dépôt.

- Développer sur `dev`, vérifier les tests et la compilation Windows, puis intégrer sur `main`.
- Avant chaque nouvelle version, mettre à jour le numéro dans package.json et package-lock.json
  avec `npm version patch --no-git-tag-version` si nécessaire et intégrer les deux fichiers.
- Après validation Windows et vérification des droits de diffusion, ouvrir
  [Actions → LiraOS Windows](https://github.com/Anthanaab/LiraOS/actions/workflows/windows.yml),
  choisir **Run workflow**, sélectionner **main** et saisir la version sans le préfixe v.
  Cette opération publie automatiquement une version stable après validation.
  Les simples push et pull requests exécutent les contrôles sans publication.
- Le jeton GitHub temporaire du workflow suffit. Aucun jeton personnel à ajouter.

### Lira Deck · version 0.1.38

#### Affichage et commandes

Dans **Cockpit**, choisis **Ouvrir Lira Deck 1** pour personnaliser tes pages, HUD et commandes.
Le numéro suit la fenêtre sélectionnée. **Ouvrir les jauges** affiche les six instruments en lecture seule.

Les jauges de carburant et les boucliers conservent les décimales pour le dessin et évoluent
progressivement entre les mesures. Les chiffres et les alertes suivent la dernière mesure reçue.
Une valeur absente ou périmée efface le remplissage immédiatement.

Même sur une petite tuile, **Voyant** indique une simple lecture, **À définir** une commande
sans affectation, **Jeu · API** une action du jeu et **PC · G** un raccourci clavier, ici G.
**Bloqué** indique une commande configurée mais indisponible ou verrouillée.

#### Équipage et mode ingénieur

Dans **Profils → Équipage et profils du PC**, sélectionne Pilote, Copilote ou Ingénieur,
puis **Créer le poste de ce rôle**. Les rôles proposent des dispositions et ne donnent
aucun droit de commande. Le poste Ingénieur regroupe le diagnostic, les neuf circuits,
la gestion d’énergie et six voyants indépendants. Les données absentes sont marquées —.

Depuis une fenêtre Deck de Lira sur le PC, choisis le rôle destinataire et publie le
profil actif. Sur un deuxième Deck local, USB ou associé au réseau, choisis le même rôle
et **Récupérer du PC**. La synchronisation est manuelle. Chaque réception crée une copie
sans écraser tes réglages. Le PC garde en mémoire la dernière disposition publiée par
rôle jusqu’à la fermeture de Lira. Les images, commandes et secrets restent locaux.

Dans le menu **MFD**, le diagnostic affiche la coque, les boucliers, le boost et les
circuits. Le poste Copilote propose deux checklists manuelles, les mesures de vol et
l’historique d’hydrogène des deux dernières minutes. Après au moins 30 secondes de
consommation mesurable, l’autonomie extrapole le rythme observé. Un plein, une rupture
du flux ou un changement de modèle redémarre la mesure. L’instrument Vol affiche la
vitesse verticale. Les angles absolus nécessaires à un horizon artificiel manquent dans
[les instruments de vol RSI](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/api/sc-game-telemetry-v1/messages/vehicleflightinstruments/).

#### Atelier et immersion

Dans **Édition → Composants et images**, touche un composant ou dépose-le à la position
souhaitée. Un voyant affiche un état sans envoyer d’action. Le sélecteur possède 3, 5 ou
7 crans. Touche à gauche ou à droite pour choisir le cran précédent ou suivant. En jeu,
affecte chaque cran séparément. La position indique la sélection locale. Les images PNG,
JPEG et WebP jusqu’à 5 Mo sont réduites et enregistrées sur l’appareil. Les poussoirs
et voyants acceptent une icône personnelle. Les flèches Annuler et Rétablir conservent
jusqu’à 24 modifications pendant l’édition.

Dans **Profils → Mode nuit, sons et immersion**, active les sons mécaniques et les effets
visuels. Les transitions d’allumage suivent le style du constructeur. Les dégâts provoquent
un assombrissement bref à 75 % et 30 % d’intégrité. Le réglage système de réduction
des animations est respecté. Depuis une fenêtre Deck de Lira, active le HUD transparent
en lecture seule sur le moniteur principal, de préférence avec le jeu en mode fenêtré
sans bordure. Le HUD laisse passer les clics. Désactive-le au même endroit.


#### Écrans multifonctions et commandes

- En pilotage, touche **MFD ▾** sur l’un des trois écrans pour changer son contenu.
  Le choix est enregistré pour cette page du profil. Les écrans Vaisseau de la même
  page utilisent les mêmes commandes de boucliers.
- En **Édition**, sélectionne un bouton puis son **Mécanisme**. Le levier déclenche
  une action à chaque appui. Sur la molette, touche la moitié gauche pour diminuer
  ou la droite pour augmenter. Affecte les deux sens séparément. Pour une commande
  protégée, soulève le capot puis confirme par un deuxième appui sous quatre secondes.
- Le MFD **Énergie** propose six réglages, un bouton − et un bouton + pour les armes,
  les moteurs et les boucliers. En jeu, associe chacun à une action disponible ou
  à un raccourci autorisé dans Lira. ON et OFF indiquent la mise sous tension.
  Le symbole — indique une donnée absente. La répartition de 12 unités est propre
  à la simulation. Le MFD **Alimentation** conserve les neuf interrupteurs.
- Dans **Profils**, crée un profil Combat, Minage, Transport, Récupération ou
  Exploration. Il est indépendant des profils existants. Configure les commandes
  depuis le mode jeu. Les affectations ne sont pas incluses dans les exports.
- Dans **Profils → Mode nuit et alertes sonores**, règle la luminosité de 20 à 100 %
  par emplacement de cockpit ou navigateur. Le bouton Jour / nuit passe de 100 à 35 %.
  Les sons sont facultatifs par session. Après le son de test, une alerte retentit
  à l’apparition d’un risque en jeu (carburant ≤ 15 %, bouclier ou face ≤ 25 %,
  intégrité ≤ 75 %). Un risque persistant ne déclenche pas de boucle sonore.


#### Second PC sur le réseau local

1. Connecte les deux PC au même sous-réseau privé de confiance, en Ethernet ou Wi-Fi.
   Sur le PC de jeu, ouvre **Cockpit → Lira Deck · Second PC**, sélectionne l’adresse
   de la carte réseau et clique sur **Activer le partage réseau**. Le partage est désactivé
   au démarrage. Lira ne modifie pas le pare-feu. Si Windows le demande, limite l’accès
   au réseau privé. Ne redirige pas le port TCP 2944 sur le routeur.
2. Sur le deuxième PC, ouvre l’adresse affichée, par exemple `https://192.168.1.20:2944/deck/`.
   Sur tablette, **Afficher le QR code du Deck** permet aussi de scanner cette adresse.
   Le code d’association reste à saisir séparément.
   Le certificat est généré à chaque démarrage du partage. Dans le navigateur, consulte
   les détails du certificat et compare son empreinte SHA-256 complète à celle de Lira
   avant d’accepter une exception temporaire. Si tu ne peux pas la vérifier ou qu’elle
   diffère, ferme la page. N’installe pas le certificat sur le système.
3. Saisis le code à huit chiffres dans le Deck. Il expire après cinq minutes ou cinq erreurs.
   Utilise **Ajouter un appareil** pour chaque nouvel écran, jusqu’à huit sessions.
   Chaque jeton reste en mémoire et expire après quinze minutes sans lecture du flux.
   Après un rechargement, déconnecte l’ancienne session et utilise un nouveau code.
4. Le HUD est en lecture seule par défaut. Pour agir sur le jeu, sélectionne les commandes
   permises sur le PC de jeu, coche **Autoriser les commandes du second PC** et valide.
   Compare le numéro d’écran affiché dans Profils avec celui de Lira avant de cocher
   chaque appareil. Déconnecter un appareil préserve les autres sessions. Renouveler
   pour tous ou arrêter le partage reverrouille les commandes. Le partage prend fin au bout de huit heures ou à la fermeture de Lira.
   La connexion de télémétrie au jeu reste locale au PC de jeu.

#### Thèmes par constructeur

Dans **Profils**, laisse le thème en automatique pour utiliser le constructeur du vaisseau,
puis son modèle ou son nom si nécessaire. Si aucun des 16 constructeurs ne correspond,
le Deck conserve la palette Lira. Tu peux aussi imposer un thème par profil. Les profils
restent propres au navigateur. Utilise l’export et l’import pour transférer une disposition
et son thème sur l’autre PC, puis configure les commandes sur cet appareil.

[Voir les cockpits de référence des constructeurs](docs/cockpits.md)

#### Profils, édition et partage

- Dans **Profils**, duplique la disposition actuelle et renomme la copie. En jeu,
  **Associer au vaisseau actuel** rappelle ce profil à la prochaine détection du
  modèle. Chaque fenêtre conserve ses profils locaux. Changer de modèle verrouille
  les commandes. Le changement de profil ne déclenche aucune action.
- **Exporter** crée un fichier JSON du profil actif avec ses pages, positions,
  couleurs et voyants. **Importer** crée un profil distinct. Les raccourcis,
  commandes, associations de modèle, autorisations, codes et relevés de jeu
  sont exclus du fichier. Vérifie les noms saisis avant tout partage.
- En **Édition**, utilise **+ Bouton** et **Retirer**. La grille magnétique de 2 %
  se désactive avec **Grille 2 %**. **Replacer** répartit les éléments sur la page.
  En **Pilotage**, **Immersion** masque les menus. Touche **Menu** ou presse
  **Échap** pour les retrouver.

#### Alimentation, voyants et alertes

Dans une jauge latérale, choisis **Donnée affichée → Alimentation**. Le panneau
indique les états des [neuf circuits RSI](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/api/sc-game-telemetry-v1/messages/vehiclepowerstate/).
En jeu, associe à chaque circuit une commande proposée ou un raccourci autorisé.
Le trait bleu indique un circuit tactile configuré. Le jeu transmet des états de
marche et d’arrêt. Aucun pourcentage de puissance n’est déduit de ces états.

Chaque bouton peut suivre un **Voyant en jeu** indépendant de sa commande.
Un tiret indique une valeur indisponible ou en transition. Les alertes visuelles
apparaissent à 25 % de bouclier global ou par face, à 15 % d’hydrogène ou de
carburant quantique et à 75 % d’intégrité, ou sous ces seuils. Elles restent
visibles en immersion et ne déclenchent aucune action.

#### Répartition tactile des boucliers

En **Pilotage**, touche la face à renforcer ou le cercle au centre du vaisseau
pour rééquilibrer. Un bouclier à deux faces propose uniquement l’avant et l’arrière.
Une bulle unique reste en lecture seule. La simulation permet d'essayer les trois
configurations en sélectionnant le vaisseau dans **Édition**.

Dans **Jeu local**, autorise les commandes sur le PC, puis ouvre **Édition**.
Sélectionne le vaisseau, choisis **Zone du bouclier** et associe chaque face à
l’action de renforcement correspondante. Pour **Centre · rééquilibrer**, sélectionne
la commande de rééquilibrage. Utilise une action proposée par le jeu ou un raccourci
autorisé sur le PC. Vérifie tes affectations et clique sur **Enregistrer**.
Les affectations sont propres à la page. Aucune commande n’est prédéfinie.
L’impulsion lumineuse indique un appui. Seule la télémétrie actualise les niveaux
en jeu. La disponibilité des commandes dépend du jeu et du véhicule.

#### Plusieurs écrans et pages

Dans **Cockpit**, choisis **Cockpit 1** puis **Ouvrir Lira Deck**. Recommence avec
**Cockpit 2** pour ouvrir une deuxième fenêtre. Chaque numéro ouvre ou rappelle
une fenêtre indépendante, jusqu’à huit. Lira répartit les fenêtres sur les écrans
secondaires disponibles. Tu peux aussi les déplacer, puis utiliser **F11** ou le
bouton plein écran. **Échap** quitte le plein écran.

- En **Édition**, déplace un bouton ou un HUD avec le doigt ou la souris. Tire
  la poignée en bas à droite pour le redimensionner. **Replacer** rétablit les
  positions et tailles de la page en conservant les affectations.
- **Dupliquer** crée une page à partir de la page active, jusqu’à 24 par cockpit.
  Donne-lui un nom et masque les éléments inutiles. Le menu **Élément** permet de
  retrouver un bouton masqué ou recouvert. Chaque page accepte jusqu’à 48 boutons, deux
  instruments latéraux et le vaisseau central. **Enregistrer** valide les changements de toutes
  les pages. **Annuler** restaure la dernière disposition enregistrée.
- Les dispositions restent locales à chaque appareil et chaque numéro de cockpit.
  La configuration de la 0.1.32 est reprise dans **Cockpit 1**. Le jeu et la simulation
  conservent leurs propres réglages et leur dernière page.
- Les arcs autour du vaisseau montrent les [boucliers par face](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/api/sc-game-telemetry-v1/messages/vehicleshields/).
  L’avant est en haut. Le niveau global apparaît sous le vaisseau. Une mesure absente
  affiche un tiret. Les actions dont le nom ou groupe mentionne les boucliers sont
  regroupées dans le sélecteur API selon la liste fournie par le jeu.

#### Connexion et commandes

La version 0.1.30 affiche uniquement la télémétrie. À partir de la version 0.1.31,
**Cockpit → Ouvrir Lira Deck** ouvre une fenêtre sur le deuxième écran disponible.
Sur tablette Android, utilise le partage USB décrit plus haut et ouvre
`http://127.0.0.1:2943/deck/`. Le Deck démarre en **Simulation** à chaque ouverture.
Les dispositions de la simulation et du jeu sont enregistrées séparément sur chaque appareil.

1. Connecte Lira au jeu et prends les commandes du véhicule. Pour les actions de
   l’API, active **Game Telemetry Actions** dans le jeu et coche **Actions proposées par le jeu**
   dans Lira. Le Deck propose la liste renvoyée par `ListTriggerableActions`.
2. Pour utiliser uniquement le clavier, décoche cette option et renseigne les raccourcis
   autorisés sur le PC, par exemple `N, L, Ctrl+G`. Laisse le champ vide pour désactiver le clavier.
   Le mode clavier est expérimental sur Windows x64, hors API. Vérifie les conditions RSI
   et les raccourcis du jeu avant usage. Ferme le chat et garde le jeu au premier plan.
3. Si nécessaire, coche **Autoriser aussi la tablette** avant **Autoriser les commandes**.
   Toute personne qui possède le code USB et accède au port local pourra alors utiliser ces commandes.
4. Dans le Deck, touche **Jeu local** et saisis le code sur la tablette. En **Édition**,
   touche un bouton, donne-lui un nom et choisis une action API ou un raccourci.
   Touche **Enregistrer** pour revenir en **Pilotage**. Un appui déclenche une seule
   demande. Un refus de l’API ne déclenche jamais le clavier. L’envoi d’une touche
   ne confirme pas son effet dans le jeu. Les mesures indisponibles affichent un tiret.
5. **Verrouiller les commandes** coupe les deux écrans. La perte du flux, la sortie du
   véhicule ou l’arrêt du partage USB imposent une nouvelle autorisation sur le PC.
