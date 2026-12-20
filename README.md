# LiraOS 🛸

**Assistant personnel gratuit pour Windows et cockpit Lira Deck compatible avec Star Citizen.**

LiraOS et Lira Deck sont des projets indépendants et non officiels. Ils ne sont affiliés ni à Cloud Imperium Games (CIG), ni à Roberts Space Industries (RSI), ni à l’équipe de Star Citizen. CIG et RSI ne les approuvent pas et n’en assurent pas le support.

> **Avant toute installation**, consulte la [notice sur les fonctions, les données, les limites et le support](docs/cockpit-local.md). L’affichage sur un PC autonome reste expérimental. En attendant une clarification de RSI, essaie le partage par URL avec les données de simulation et privilégie un écran local pour le jeu.

## Nouveautés de la 0.1.40

Le Deck local affiche les actions hors combat proposées par le jeu, par catégorie. Une option expérimentale permet aussi d’affecter une combinaison clavier par bouton sous Windows x64. Cette option hors API reste désactivée par défaut. **L’autorisation de CIG pour cet usage n’est pas confirmée.** Voir les [limites avant utilisation](docs/cockpit-local.md).

## Nouveautés de la 0.1.39

- **Cockpit local** — jauges et HUD personnalisables, écrans tactiles et sélection du moniteur.
- **Écran réseau** — six jauges en image par HTTPS, URL ou QR code, code temporaire et confirmation de chaque écran. Aucun pilotage à distance.
- **Commandes** — lecture seule par défaut. Le train et le ping simple exigent une autorisation de session et une action proposée par le jeu.
- **Migration** — réaffecte les boutons après la mise à jour. Le serveur USB et l’envoi de touches par le Deck ou la voix sont retirés. La dictée et le raccourci micro restent disponibles.

<p>
  <img alt="Version" src="https://img.shields.io/github/v/release/Anthanaab/LiraOS?label=version&color=22d3ee">
  <img alt="Plateforme" src="https://img.shields.io/badge/plateforme-Windows-blue">
</p>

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
- **Commandes vocales** (type Voice Attack) : mot-clé → action (texte, URL, appli, outil…)
- **Commandes slash** (`/help`, `/image`, `/persona`…) avec autocomplétion · 📌 **réponses rapides**

### Lira Deck · cockpit en lecture seule par défaut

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

#### Écran réseau par URL

Une fois le flux actif, va dans **Cockpit → Écran réseau · Jauges par URL**.
Choisis une carte du réseau privé, puis **Activer le partage réseau**. Pour tester sur
la même machine, choisis **Ce PC uniquement**. Vérifie l’empreinte du certificat sur
ton deuxième PC avant d’utiliser le code. Compare les identifiants puis sélectionne
**Confirmer cet écran** sur le PC de jeu. Le navigateur affiche une image des six jauges.
Le partage de données brutes et les commandes à distance sont désactivés.
Le mode USB par serveur est retiré. Voir [les précautions et limites](docs/cockpit-local.md).

### Compatibilité des anciens profils

Les commandes vocales de type script et clavier et les anciens champs de licence sont
ignorés à la lecture et supprimés à la prochaine sauvegarde. Le raccourci micro reste disponible.
Réaffecte les boutons du Deck après migration.
L’ouverture de fichiers se limite aux applications Windows .exe et aux formats courants
de documents, images, audio et vidéo. Les appels directs Home Assistant sont limités
aux domaines des appareils et des scènes pris en charge. Vérifie les outils HTTP personnalisés
activés dans tes anciens profils avant utilisation, ils sont accessibles sans clé LiraOS.

### 🔬 Avancé
- **Regex** (style SillyTavern) · **mises à jour automatiques** (avec changelog intégré) · import/export de personas (cartes SillyTavern)

---

## 📥 Installation (Windows)

1. Lis la [notice avant installation](docs/cockpit-local.md).
2. Sur la [page de la dernière version stable](https://github.com/Anthanaab/LiraOS/releases/latest), télécharge le fichier `LiraOS-Setup-*.exe`.
3. Ferme LiraOS avant de lancer l’installateur. Si LiraOS est déjà installé, tu peux aussi utiliser la mise à jour intégrée.
4. Dans **Cockpit**, choisis **En vol** pour essayer les jauges sans lancer le jeu.

Les anciennes copies déjà installées ne sont pas supprimées à distance. Mets-les à jour sur chaque PC.

## ⚙️ Configuration requise
- **Windows 10 / 11** (64 bits)
- Pour le chat en ligne uniquement, une **clé API** d'un fournisseur LLM (ex. [OpenRouter](https://openrouter.ai) — modèles gratuits dispo)
- *(Optionnel)* Stable Diffusion local, un pont Philips Hue / Home Assistant, Spotify Premium

### Stack technique
Electron + electron-vite · React 18 + Tailwind · electron-updater (mises à jour auto) ·
PIXI.js + Cubism (Live2D) · Whisper / Edge TTS (voix).

---

*Projet personnel. 🚀*

## Développement et mises à jour

La dernière version installable est
celle de [GitHub Releases](https://github.com/Anthanaab/LiraOS/releases/latest).

Avec Node.js 22, lancer `npm ci`, `node scripts/restore-live2d.mjs`, puis `npm run dev`.
Le script récupère le moteur propriétaire Live2D depuis le dernier installateur stable,
sans l’exécuter. Il compare le SHA-256 de l’installateur à celui de GitHub et celui du moteur à une valeur fixe du dépôt. Le moteur reste couvert par les [conditions Live2D](https://www.live2d.com/eula/live2d-proprietary-software-license-agreement_en.html)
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

### Lira Deck · 0.1.40

#### Affichage et commandes

Dans **Cockpit**, choisis **Ouvrir Lira Deck 1** pour personnaliser tes pages, HUD et commandes.
Le numéro suit la fenêtre sélectionnée. **Ouvrir les jauges** affiche les six instruments en lecture seule.

Les jauges de carburant et les boucliers conservent les décimales pour le dessin et évoluent
progressivement entre les mesures. Les chiffres et les alertes suivent la dernière mesure reçue.
Une valeur absente ou périmée efface le remplissage immédiatement.

Même sur une petite tuile, **Voyant** indique une simple lecture, **À définir** une commande
sans affectation. Une commande autorisée affiche son nom. **Bloqué** indique une action indisponible.

#### Équipage et mode ingénieur

Dans **Profils → Équipage et profils du PC**, sélectionne Pilote, Copilote ou Ingénieur,
puis **Créer le poste de ce rôle**. Les rôles proposent des dispositions et ne donnent
aucun droit de commande. Le poste Ingénieur regroupe le diagnostic, les neuf circuits,
la gestion d’énergie et six voyants indépendants. Les données absentes sont marquées —.

Pour copier une disposition entre fenêtres du même PC, choisis le même rôle puis
**Copier pour les fenêtres locales** dans la première fenêtre et **Charger la copie locale**
dans la deuxième. Les images et commandes sont exclues. La copie temporaire disparaît à la fermeture.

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
  Le choix est enregistré pour cette page du profil. En jeu, les boucliers sont en lecture seule.
- En **Édition**, sélectionne un bouton puis son **Mécanisme**. Le levier déclenche
  une action à chaque appui. Sur la molette, touche la moitié gauche pour diminuer
  ou la droite pour augmenter. Affecte les deux sens séparément. Pour une commande
  protégée, soulève le capot puis confirme par un deuxième appui sous quatre secondes.
- Les MFD **Énergie** et **Alimentation** sont en lecture seule en jeu.
  Les répartitions et les commutateurs de circuit sont disponibles en simulation.
- Dans **Profils**, crée un profil Combat, Minage, Transport, Récupération ou
  Exploration. Il est indépendant des profils existants. Configure les commandes
  depuis le mode jeu. Les affectations ne sont pas incluses dans les exports.
- Dans **Profils → Mode nuit et alertes sonores**, règle la luminosité de 20 à 100 %
  par emplacement de cockpit ou navigateur. Le bouton Jour / nuit passe de 100 à 35 %.
  Les sons sont facultatifs par session. Après le son de test, une alerte retentit
  à l’apparition d’un risque en jeu (carburant ≤ 15 %, bouclier ou face ≤ 25 %,
  intégrité ≤ 75 %). Un risque persistant ne déclenche pas de boucle sonore.


#### Thèmes par constructeur

Dans **Profils**, laisse le thème en automatique pour utiliser le constructeur du vaisseau,
puis son modèle ou son nom si nécessaire. Si aucun des 16 constructeurs ne correspond,
le Deck conserve la palette Lira. Tu peux aussi imposer un thème par profil. Chaque fenêtre conserve ses profils locaux.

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
Les circuits sont en lecture seule en jeu. Le jeu transmet des états de
marche et d’arrêt. Aucun pourcentage de puissance n’est déduit de ces états.

Chaque bouton peut suivre un **Voyant en jeu** indépendant de sa commande.
Un tiret indique une valeur indisponible ou en transition. Les alertes visuelles
apparaissent à 25 % de bouclier global ou par face, à 15 % d’hydrogène ou de
carburant quantique et à 75 % d’intégrité, ou sous ces seuils. Elles restent
visibles en immersion et ne déclenchent aucune action.

#### Répartition tactile des boucliers en simulation uniquement

En **Pilotage**, touche la face à renforcer ou le cercle au centre du vaisseau
pour rééquilibrer. Un bouclier à deux faces propose uniquement l’avant et l’arrière.
Une bulle unique reste en lecture seule. La simulation permet d'essayer les trois
configurations en sélectionnant le vaisseau dans **Édition**.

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
  affiche un tiret.

#### Connexion et commandes locales

Dans **Cockpit**, l’encart **Lira Deck** affiche **En attente du jeu** tant que la télémétrie locale du vaisseau est absente ou simulée. Dès que le flux du jeu est actif, choisis les permissions dans cet encart.

1. Pour les actions API, active **Game Telemetry Actions** dans le jeu. Le catalogue dépend du jeu et de la session.
2. Pour l’option expérimentale **Clavier manuel**, saisis les raccourcis à autoriser, par exemple `N, L, Ctrl+G`. Laisse l’option décochée pour rester sur l’API seule.
3. Clique sur **Activer les commandes**. L’encart indique **Commandes actives** en vert. Dans **Lira Deck → Jeu local → Édition**, sélectionne un bouton, choisis une action API ou une touche dans **Action du jeu**, puis enregistre. **Aucune affectation** efface ce choix.

En pilotage, chaque appui manuel peut envoyer une seule demande. Sur le PC, **Verrouiller les commandes**
révoque l’autorisation. Une déconnexion, une perte du flux ou un changement de véhicule imposent une nouvelle autorisation.
