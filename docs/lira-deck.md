# Personnaliser Lira Deck

[Premiers pas](../README.md) · [Notice et partage réseau](cockpit-local.md)

## Mes tableaux

La page **Tableaux** montre tout ce que tu peux afficher. Un tableau est ce que tu vois sur un écran.

![Page Tableaux avec trois tableaux](lira-deck-tableaux.png)

- **Nouveau tableau** : pars d’un modèle, choisis son nom, sa couleur, son écran et les vaisseaux avec lesquels l’utiliser.
- **Ouvrir** affiche le tableau sur son écran.
- **Modifier** l’ouvre dans le Studio.
- **Design** ouvre l’atelier de design, décrit plus bas.
- **Options** change son nom, sa couleur et ses vaisseaux, ou le supprime.
- **Copier** crée une copie indépendante, sur le même écran ou sur un autre.
- **Hors du vaisseau**, plus bas, montre les écrans **À pied** et **EVA** de chaque écran, puis la vue **Véhicule terrestre** de chacun de ses tableaux de vol. **Modifier** les ouvre aussi dans le Studio.

Un tableau associé à un vaisseau s’affiche tout seul quand tu prends ses commandes. Un vaisseau n’appelle qu’un tableau par écran. Les profils créés avec une version précédente sont dans la même liste, sans conversion.

### Atelier de design

Ouvre **Tableaux → Design** sur un tableau. L’aperçu montre ce tableau avec des valeurs d’exemple et suit chaque réglage. Rien ne change avant **Enregistrer**.

![Atelier de design avec le style Course](lira-deck-atelier.png)

- **Six styles tout prêts** : Lira, Épuré, Atelier, Radar, Course et Cabine claire. **Lira** rend au tableau son apparence d’origine.
- **Retouches** : couleurs, fond, cadres, titres, jauges, touches, police, remplissage, contour, épaisseur et lueur. **Suivre le constructeur du vaisseau** garde la couleur du vaisseau piloté. **Annuler mes retouches** revient au style choisi.
- **Ton image** : PNG, JPEG ou WebP, 5 Mo maximum. Elle reste sur ce PC. Un écran réseau affiche le fond **Halo** à la place.
- **Voir une alerte missile** vérifie que l’alerte ressort. Elle reste rouge dans tous les styles, et une couleur trop proche du fond est ajustée pour rester lisible.

#### Partager un design

- **Copier le code** met une ligne `LIRA1-…` dans le presse-papiers, à envoyer par message. Elle contient tous les réglages, sauf l’image de fond, remplacée par **Halo**.
- **Exporter le fichier** crée un petit fichier `.json` qui contient aussi ton image de fond si tu l’utilises.
- Pour recevoir un design, ouvre l’atelier sur un de tes tableaux, puis colle le code ou choisis **Importer un fichier**. L’aperçu le montre tout de suite. Il n’est gardé qu’avec **Enregistrer**.

Le partage se fait sans serveur en ligne. Seule l’apparence est partagée : ni le nom du tableau, ni ses boutons, ni ses vaisseaux. Un design reçu ne peut ajouter aucune action.

#### Skins

Un skin habille le cockpit avec des images : le fond, les cartes, le bandeau du haut, les touches et les touches allumées. Trois skins sont livrés : **Épave**, **Nacre** et **Abysse**.

- **Tout le cockpit** ou **Une carte** choisit ce que le skin habille. Avec **Une carte**, clique sur une carte de l’aperçu, puis sur un skin. Une carte garde son skin dans toutes les vues du tableau.
- **Importer un skin** accepte un fichier de skin reçu d’un autre joueur, ou une simple image PNG, JPEG ou WebP. L’image ouvre la création d’un skin, avec elle comme fond.
- **Créer un skin** part de tes images, 5 Mo maximum chacune. Toutes les parties sont facultatives. **Bord gardé** protège les coins de l’image : seul le centre s’étire. Les couleurs et la police réglées à côté partent avec le skin.
- **Exporter le skin** crée un fichier `.json` à envoyer, images comprises. Vérifie d’abord que tu as le droit de partager ces images.
- **Supprimer le skin** l’enlève de ce PC. Les tableaux qui l’utilisaient gardent leurs couleurs.

Un skin ne contient que des images et des réglages. Un lien web, du code ou une police dans le fichier n’est jamais gardé, et chaque image est redessinée avant d’être enregistrée. L’alerte missile reste rouge. L’hologramme et l’écran à pied ne prennent pas de skin. Les instruments détaillés des tableaux de métier gardent un écran sombre au milieu du cadre.

Les images restent sur ce PC. Un tableau exporté n’emporte pas son skin : envoie aussi le fichier du skin.

Chaque tableau garde son design. Une copie ou un export l’emporte avec lui. Sur les tableaux de métier, les titres gardent leur forme et les leviers, molettes et capots restent en place. Avec un fond clair, les instruments les plus détaillés gardent un écran sombre.

## Lira Deck Studio

Ouvre **Accueil → Modifier le tableau** dans la fenêtre principale ou **Studio ↗** dans une fenêtre de pilotage. Les huit postes sont numérotés en haut. Survole un numéro pour voir son aperçu : une image de sa fenêtre si le poste est ouvert, sinon son rendu avec des valeurs de démonstration. Un point signale un écran connecté. Le numéro identifie le cockpit Lira et peut différer du numéro de l’écran dans Windows.

![Le Studio ouvert sur le tableau de vol, avec les huit postes numérotés en haut](lira-deck-studio.png)

- **Bibliothèque** réunit **Mes cockpits**, **Constructeurs**, **Métiers** et **Transférer** pour le cockpit sélectionné. Les réglages de ces panneaux sont enregistrés immédiatement. Enregistre ou annule la disposition en cours avant de les ouvrir. **Éditer** ramène au tableau.
- **Écran**, suivi du numéro du poste, réunit la lumière, la nuit, la cadence, **Identifier**, les écrans ouverts et les écrans réseau. **Régler** y ouvre les sons, les seuils et l’équipage.
- **Mes vaisseaux** réunit les huit postes. Le raccourci **Mes configurations** sous **Écrans et réseau** ouvre le même panneau.
- **Tester** ouvre une copie temporaire de ta page. Essaie les boutons, change de MFD ou de page puis choisis **Retour à l’éditeur**. Tu retrouves ton brouillon. Les essais ne transmettent aucune action. La voix du jeu et les actions réseau du poste peuvent nécessiter une nouvelle autorisation.
- **Aperçus** : l’Accueil, **Mes tableaux**, la **Bibliothèque** du Studio et le survol des postes montrent une vraie image de chaque cockpit. Si le tableau est fermé, elle montre des valeurs de démonstration. Lira Deck ne la dessine que lorsque sa fenêtre est au premier plan, donc jamais pendant que tu joues.
- **Vaisseaux d’un tableau** : la liste suit Star Citizen Alpha 5.0 (décembre 2026) et se filtre avec **Chercher un vaisseau**. Un vaisseau plus récent s’ajoute dès que tu le pilotes. Son nom est gardé sur ce PC et reste proposé ensuite.
- **Ouvrir** lance une fenêtre de pilotage. **Démonstration** indique les valeurs fictives hors connexion. Connecte Lira au jeu depuis **Accueil → Connexion au jeu**. Toutes les fenêtres locales suivent la connexion. Les mesures périmées disparaissent pendant une reconnexion. **Déconnecter** ramène la démonstration.


1. Sélectionne un numéro de poste, puis **Écran → Identifier** pour afficher le numéro sur les vues déjà ouvertes. Choisis le profil dans la liste et la page en bas de l’éditeur. Pour créer un profil, utilise **Mes cockpits** dans le Studio.
2. Ouvre **Composants et images**. Glisse un bouton ou un instrument sur la page, ou dépose un instrument sur un MFD pour le remplacer. Ouvre **Style et son du bouton** pour choisir sa forme, doser le halo et rendre le fond transparent. Les trois couleurs différencient repos, activité et indisponibilité. Pour reprendre ces réglages, nomme le style, clique sur **Mémoriser**, puis sur **Appliquer** sur une autre touche. Le style ne change pas les affectations.
3. Dans **Disposition**, active **Sélection multiple** ou maintiens **Ctrl** en cliquant. **Rectangle** ou **Maj + glisser** sélectionne les cartes touchées. **Grouper** crée un groupe permanent. Un clic droit permet notamment de grouper ou dissocier. Pour transférer une carte, clique sur **Copier**, sélectionne un autre poste dans le Studio et clique sur **Coller**. Le transfert entre postes exclut les commandes et images privées. Déplace la sélection ou tire une poignée pour la redimensionner. La grille attire les bords et les centres proches. Aligne les bords, égalise les espaces ou modifie les plans. **Dégager** cherche des emplacements libres en préservant les cartes verrouillées. Si la place manque, réduis les cartes ou utilise une autre page. La loupe de l’éditeur va de 100 à 200 % et ne change jamais la taille du cockpit projeté.
4. L’éditeur utilise des instruments simulés. Les écrans locaux en pilotage et les navigateurs approuvés affichant ce cockpit prévisualisent la disposition avec leurs propres mesures. Les textes du brouillon deviennent visibles sur les écrans associés. Les images personnelles, les raccourcis et les affectations restent sur le PC hôte.
5. **Enregistrer** conserve le profil, sa disposition et la page du poste local. **Annuler** retire le brouillon. Une reconnexion en cours d’édition retrouve l’aperçu du même cockpit. Si le Studio disparaît sans se fermer normalement, le dernier aperçu expire après quelques secondes. L’aperçu ne lance aucune action en jeu. Vérifie les libellés, puis réactive explicitement les commandes vocales ou réseau si nécessaire.

**Historique local** conserve un brouillon par profil sur ce PC. Rouvre le même poste et le même profil, puis clique sur **Reprendre** pour revoir tes modifications. **Restaurer** ouvre une des huit versions précédentes dans l’éditeur. Vérifie le résultat avant de cliquer sur **Enregistrer**. **Annuler** supprime le brouillon. Une nouvelle modification remplace le brouillon précédent.

### Bibliothèque de cockpits

Dans **Accueil → Modifier le tableau**, sélectionne le numéro du poste à équiper. Les modèles sont intégrés à Lira Deck et disponibles hors connexion. Aucun téléchargement ni fichier JSON à préparer.

![Bibliothèque des constructeurs dans le Studio](lira-deck-constructeurs.png)

| Rubrique | Contenu |
| --- | --- |
| **Mes cockpits** | Les profils personnels du poste sélectionné, avec un aperçu de leur dernière page et une coche sur le profil actif. |
| **Constructeurs** | 16 postes avec leurs couleurs, leurs instruments et leurs raccourcis MFD. Chaque poste comprend Vol, Approche, Systèmes et Console. |
| **Métiers** | Combat, Minage, Transport, Exploration, Récupération et Course. Chaque métier ajoute sa page dédiée aux quatre pages du constructeur. Le menu donne aussi accès aux 13 modèles de vaisseaux et aux 4 exemples. |
| **Mes vaisseaux** | Les configurations multi-écrans. Vérifie le profil et la page de chacun des huit postes avant de rappeler un ensemble. |

**Installer** active immédiatement une copie personnelle sur ce poste. Lira conserve tes autres profils, y compris les homonymes, et attribue un nom distinct à la copie. Le modèle ne fournit aucune action du jeu. Affecte les boutons aux actions autorisées et proposées par le jeu. Les libellés des boutons sont des suggestions.

**Aperçu** montre les pages avant installation. Tu peux modifier le nom ou annuler. Si le modèle est déjà installé, choisis **Installer une autre copie** pour repartir de l’original. Si tu veux garder tes modifications et tes affectations, choisis **Mes cockpits → Dupliquer**.

Pour revenir à ton ancienne disposition, sélectionne sa carte dans **Mes cockpits**. L’installation ne change pas les associations de vaisseaux. Pour modifier un ensemble déjà mémorisé, choisis les postes souhaités, puis actualise sa configuration dans **Mes vaisseaux**.

### Tableau de vol

Un écran neuf s’ouvre directement sur ce tableau. Si tu utilisais déjà Lira Deck, **Nouveau tableau**, en haut du cockpit, en installe une copie. Tes profils restent dans la page **Tableaux**.

- En haut, une ligne d’état. Elle reste verte quand tout va bien et n’affiche que les problèmes : ambre pour à surveiller, rouge pour le danger.
- Au centre l’hologramme, en bas les commandes, autour les modules utiles au moment.
- **Vues automatiques** : le tableau passe de **Vol normal** à **Combat**, **Saut quantique**, **Approche** ou **Véhicule terrestre** selon les données du jeu. Le bouton en haut à droite indique la vue affichée. Touche-le pour **Bloquer une vue** ou **Suivre le vol** à nouveau. Seul l’affichage change, aucune action n’est envoyée.
- **Modifier la disposition**, dans le même menu : glisse un module pour le déplacer, tire son coin pour l’agrandir, retire-le ou choisis **Ajouter un module**. Chaque vue a sa disposition. Un module épinglé garde la même place dans toutes les vues. **Annuler** revient d’un pas, **Disposition d’origine** remet la vue affichée et **Tout remettre à zéro** remet les cinq. Les commandes sont suspendues jusqu’à **Terminé**.
- **Véhicule terrestre** : cette vue s’affiche dès que tu prends le volant d’un véhicule à roues ou antigravité, et se quitte quand tu en descends. Le jeu annonce lui-même le type du véhicule. **Conduite** donne la vitesse en km/h, la pente estimée, le boost et l’hydrogène. **Commandes du véhicule** réunit les phares, la vision nocturne, les portes, les verrous, le contact, les boucliers, le ping radar et la roue. Couper le contact demande un second appui. L’hologramme prend une forme de véhicule. Une touche reste grisée si le jeu ne propose pas son action, et un tiret signale une mesure que le jeu n’envoie pas. Un tableau de vol déjà enregistré reçoit cette vue sans autre changement. Pour l’essayer sans le jeu, choisis **Véhicule terrestre** sous **Bloquer une vue**.
- **Ajouter un module** range tous les écrans par thème : énergie et carburant, vol, vaisseau et boucliers, combat, voyage et atterrissage, outils.
- **Énergie** : quatre touches, **Général**, **Moteurs**, **Boucliers** et **Armes**, montrent l’état de chaque circuit et l’allument ou le coupent. Couper **Général** ou **Moteurs** demande un second appui sur **Confirmer**. Sans action autorisée, la carte affiche **Lecture seule**. Le jeu transmet seulement la marche et l’arrêt : la répartition de l’énergie (les pips) n’est ni lisible ni réglable depuis Lira dans l’Alpha 5.0. Des touches **−**, **+** et **Égaliser** apparaîtront dans cette carte si le jeu propose un jour ces commandes aux applications.
- **Modules à ajouter** : **Serveur** (images par seconde, latence, pertes, nom du serveur), **Recherche et loi** (CrimeStat, juridiction, zone d’armistice) et **Aides au vol**. Le module Serveur demande l’option **Game Telemetry Debug Info** du jeu. Serveur, loi et recherche restent sur le PC de jeu et ne partent jamais vers un écran réseau.
- **Star Fleet** : si ta corporation utilise cet outil, cette carte montre ton hangar, sa soute totale et tes routes commerciales enregistrées. Un losange signale une route partagée avec ta corporation. Connecte-toi d’abord dans **Réglages → Star Fleet**, puis ajoute le module, rangé dans **Outils**. La carte est en lecture seule, se relit toutes les cinq minutes quand elle est affichée et ne part jamais vers un écran réseau. Les bénéfices viennent des prix enregistrés avec la route, pas des prix du moment.
- **En attente** : cette carte réunit le temps restant du contrat suivi et jusqu’à six minuteurs, par exemple pour une raffinerie. Ajoute le module, rangé dans **Outils**, puis touche **+ Minuteur**, règle la durée et **Démarrer**. La fin la plus proche est en haut. **×** retire un minuteur. Les minuteurs se règlent à la main, car Lira Deck ne lit pas les travaux de raffinerie. Ils sont communs à tous tes cockpits, continuent quand Lira Deck est fermé et ne partent jamais vers un écran réseau. Un minuteur terminé disparaît au bout de douze heures.
- **Minage** : cette carte estime si ton laser de vaisseau peut casser un rocher. Ajoute le module, rangé dans **Outils**. Touche **Masse**, tape la valeur de ton scan, puis la résistance. La touche du bas choisit le laser, le nombre de lasers, les modules et un gadget. **Ça passe** demande au moins 15 % de réserve, **Trop juste** signale une réserve plus faible, **Trop gros** un rocher hors de portée. Si un gadget ou des lasers de plus suffisent, la carte le dit. Les modules marqués ▸ comptent comme activés. Le calcul suppose le laser à pleine puissance et à bonne distance, et ne tient pas compte de l’instabilité, qui peut rendre la charge difficile à tenir. CIG ne publie pas sa règle : la formule vient des joueurs, avec les valeurs des fichiers de l’Alpha 5.0. Elle peut changer à chaque version du jeu. Le minage à la main et en véhicule terrestre n’est pas couvert. Le choix du laser reste sur ce PC, le rocher n’est pas enregistré.
- **Risque de décrochage** et **Boost critique** s’ajoutent à la ligne d’état et au journal. Leurs annonces vocales se règlent dans **Vols → Annonces de vol**.
- **Appui maintenu** : pour une action que le jeu laisse maintenir, comme un ping radar chargé, le Studio propose une **Durée d’appui** sous l’action du bouton. Le jeu relâche lui-même la touche. Un écran réseau et la voix envoient toujours un appui bref.
- **Alerte missile** : seulement quand un missile est tiré vers toi, pas quand un ennemi te verrouille. La ligne d’état et le bord de l’écran passent au rouge. Hors jeu, **Essayer l’alerte missile** la montre. L’alerte ne déclenche aucune action.
- **Roue** : choisis un thème sur l’arc de gauche, puis une commande sur l’arc de droite. **Suite**, au centre, montre les commandes suivantes du thème. Un appui envoie une seule demande. Couper le vaisseau ou ses moteurs demande un second appui. La roue ne contient que les actions autorisées par le jeu et fonctionne aux commandes d’un vaisseau. Une action que Lira ne connaît pas encore est rangée dans **Autres** avec le nom donné par le jeu.
- Le bouton **⋯** d’un écran change son contenu.
- À pied, une barre affiche le lieu et le contrat suivi.

### Poste pilote

1. Sélectionne le cockpit dans le Studio. Ouvre **Bibliothèque → Métiers → Poste pilote** pour prévisualiser les trois pages. **Installer la copie** active une copie sur ce poste uniquement. Tu peux reprendre ton ancien profil dans **Mes cockpits**.
2. Choisis **Mes cockpits → Thème du cockpit** pour changer le style Drake ou suivre automatiquement le constructeur. Les commandes actives s’éclairent et le voyant indique l’état reçu. Un tiret indique une valeur inconnue. **À définir** indique une action à affecter, même quand son voyant est allumé.
3. Dans l’éditeur, clique sur **Composer**, puis choisis la zone et son nouvel instrument. Le symbole ⇄ signale un échange avec une autre zone visible. Chaque zone garde sa taille, sa teinte et sa luminosité. Pour afficher deux fois la même source, utilise **Donnée affichée** sur l’élément sélectionné. **Enregistrer** applique le brouillon. En pilotage local, le menu **MFD** mémorise le changement immédiatement.
4. Configure les actions dans le Studio. **Copier l’action vers…** propose les autres pages du poste dont le même bouton occupe exactement la même place, utilise le même mécanisme simple ou protégé et reste libre. La copie est facultative et ne remplace aucune affectation. Les boutons restent indépendants et modifiables. Changer de page ou de source ne transmet aucune commande.
5. Pour reprendre seulement le style sur une page existante, choisis **Disposition et cadres → Cadres des instruments → Poste pilote**. La disposition et les affectations sont conservées.

**Composer → + Page Console** ajoute un écran d’alimentation et huit commandes sans affectation. Tu peux modifier chacune d’elles, déplacer les cartes ou supprimer la page. Pour partir de zéro, choisis **+ Page libre** puis ouvre **Composants et images**. Essaie les changements avec **Tester**, puis clique sur **Enregistrer** pour les garder. Tes pages existantes restent en place.

Sur le PC hôte, trois touches sous chaque MFD permettent de choisir directement un instrument. Dans le Studio, sélectionne le panneau puis ouvre **Raccourcis du MFD**. Choisis les trois sources. Si une source est déjà affectée à une autre touche de cette rangée, les deux choix s’échangent. Si le cadre est trop petit, la rangée disparaît pour préserver la lisibilité. **MFD ▾** reste accessible et permet aussi de régler le rétroéclairage et le mode nuit de ce panneau. Ce réglage reste attaché à l’emplacement quand tu échanges deux instruments. Le bouton lune de la fenêtre agit sur tout le poste.

**Vol** réunit le cadran de vitesse en m/s, l’altitude mer, la vitesse verticale, le cap, l’hologramme et les réserves. Le cadran passe de 400 à 2 000 m/s au-delà de 400 m/s. La valeur centrale reste numérique au-delà de l’échelle. Glisse sur le vaisseau pour le faire pivoter et appuie sur **Recentrer** pour revenir à la vue initiale. **Impact** est réservé à la démonstration. La face indiquée avec un point d’interrogation reste une estimation.

**Approche** place la hauteur radar au centre. Elle mesure le terrain sous le vaisseau. L’altitude mer reste à gauche et ne remplace jamais le radar. Le quadrillage est un repère graphique. En démonstration, essaie **Train** pour changer son état à 12 m du terrain. En jeu, seul le flux renseigne l’état du train et le contact au sol.

**Systèmes** réunit l’alimentation, l’hologramme et l’intégrité. Le nombre de faces suit les données du vaisseau. Les circuits sont manipulables en démonstration et en lecture seule en jeu. Les six boutons du bas utilisent uniquement les actions API autorisées et affectées par le joueur.

La police Chakra Petch est incluse localement sous licence SIL Open Font License 1.1.

### Ouvrir tous ses cockpits d’un coup

Lira Deck retient la dernière place de chaque cockpit et des jauges : moniteur, position, taille, plein écran, vue immersive et HUD transparent. La fenêtre y revient à chaque ouverture, même après un redémarrage.

1. Ouvre chaque cockpit une première fois et place-le sur le bon moniteur.
2. Dans **Accueil → Mes écrans**, coche les cockpits à ouvrir ensemble.
3. Clique sur **Ouvrir mes cockpits**. Coche **Les ouvrir aussi au lancement de Lira Deck** pour ne plus avoir à cliquer.

Si un moniteur est éteint ou débranché, le cockpit s’ouvre ailleurs sans perdre sa place. Il y retourne quand le moniteur revient.

### Retrouver ses écrans en changeant de vaisseau

1. Place tes fenêtres Windows, choisis les profils et les pages. Donne un nom distinct à chaque navigateur dans ses préférences. Termine les modifications ouvertes.
2. Dans **Studio → Mes vaisseaux**, saisis un nom puis choisis **Mémoriser**. Tu peux rappeler une configuration hors jeu. Pour compléter une ancienne disposition limitée aux fenêtres, rappelle-la, vérifie les huit profils et mémorise-la à nouveau.
3. Quand le jeu fournit le modèle, clique sur **Associer à…**. Un seul rappel est actif par modèle, prioritaire sur les profils individuels. Il attend la fin de l’édition et une télémétrie valide. Le prochain passage à ce modèle rappelle les huit postes. Les moniteurs absents et navigateurs déconnectés, non approuvés ou sans nom unique sont ignorés. Reconnecte-les puis clique sur **Rappeler**. Le rappel ne ferme pas les autres fenêtres, n’ouvre aucun partage, n’envoie rien au jeu et laisse les commandes réseau et vocales à réactiver.
4. Le rappel utilise la dernière version de chaque profil. Pour modifier un vaisseau indépendamment, sélectionne la configuration source, saisis un autre nom et choisis **Dupliquer les 8 profils**. Rappelle la copie, adapte-la et mémorise-la sous son nom avant de l’associer au nouveau modèle. **Dissocier** conserve la disposition et les profils. **Retirer** supprime uniquement la disposition.
5. **Exporter** crée un fichier JSON avec huit dispositions et les emplacements. Vérifie ses libellés avant de le transmettre. **Importer un fichier** vérifie le contenu et propose huit nouveaux profils (8 Mio maximum). Les écrans sont repérés par ordre local et les fenêtres importées suivent la connexion du PC destinataire. Vérifie les positions et affectations avant de mémoriser. Les images, affectations API, noms réseau, associations au vaisseau, autorisations, historiques et secrets restent sur le PC source.

### Piloter plusieurs écrans

Dans **Écran**, **Lumière** et **Cadence** agissent immédiatement sur le cockpit sélectionné. Une cadence basse limite les rafraîchissements sur un PC chargé. **Hz auto** laisse le Deck lire les instruments à 10 Hz sur le PC et adapte la projection aux navigateurs, jusqu’à 16 images par seconde. La fréquence des mesures du jeu et la qualité du réseau peuvent être inférieures.

**Mes vaisseaux** regroupe profils, pages, luminosités et cadences des huit postes avec les positions des fenêtres, leurs rôles et les réglages des navigateurs nommés. La disparition d’un profil ou d’une page bloque le rappel. **Nuit sur les huit postes** baisse toutes les luminosités. Désactive ce réglage pour retrouver les valeurs précédentes. Un rappel applique les luminosités de la configuration choisie.

**Écran → Écrans** montre les miniatures disponibles pour le poste et les dimensions de chaque vue en pixels logiques. Clique sur les dimensions pour vérifier le rendu à ce format. Les indications de latence et d’images par seconde concernent les navigateurs connectés. Les postes fermés montrent une image de leur page avec des valeurs de démonstration. L’aperçu à l’échelle est une image fixe sans commande.

Avec les effets activés, chaque thème dispose d’un démarrage visuel et les pages apparaissent progressivement. Le réglage système de réduction des animations est respecté. Dans **Style et son du bouton**, choisis un timbre et un volume ou **Muet**. **Écouter** joue un échantillon local. Les sons en pilotage dépendent du réglage général des sons mécaniques du Deck sur PC.

Dans **Réseau**, visible quand un navigateur est approuvé pour les cockpits, choisis son poste, sa page et sa cadence. La latence et le débit d’images sont indiqués par appareil. **Page libre** laisse le navigateur retrouver sa propre page après l’aperçu. Une page imposée revient après l’aperçu. Le mode **Jauges** seul ne montre pas le cockpit. Change de poste uniquement après avoir vérifié l’appareil destinataire.

### Agrandir un instrument et interroger le copilote

En pilotage, double-clique ou touche deux fois la surface d’un instrument, en dehors de ses commandes. Utilise **Retour au cockpit** ou répète le geste pour revenir. Le navigateur agrandit son image localement. Les zones d’action sont retirées pendant le zoom. Les autres écrans conservent leur vue.

Active **Boutons et voix → Voix du jeu → Questions au copilote**, puis utilise ton raccourci micro depuis n’importe quelle page. « Lira » est facultatif, au début ou à la fin de la phrase.

- « Lira, combien de temps je peux encore voler ? » utilise la consommation mesurée d’hydrogène.
- « Lira, quel est l’état de mon vaisseau ? » donne un bilan des instruments disponibles.
- « Lira, résume-moi les derniers impacts. » utilise au plus la dernière minute observée. La dernière face probable reste une estimation. Une donnée absente ne vaut jamais zéro.
- « Lira, affiche l’ingénierie sur l’écran deux. » demande le panneau pendant 30 secondes sur les vues ouvertes du cockpit 2, hors édition. Utilise un numéro de 1 à 8. La demande change uniquement l’affichage de Lira.

## Préparer les boutons hors jeu

![Affectation du bouton Phares et accès à sa phrase vocale](lira-deck-commandes.png)

1. Dans **Boutons et voix → Boutons du cockpit**, choisis le cockpit, le profil et la page.
2. Recherche un bouton par nom ou identifiant. Saisis un identifiant API connu hors jeu. En jeu, après autorisation, choisis une action proposée par la session. Une molette a deux affectations et un sélecteur en a une par cran. Un voyant seul indique un état.
3. Clique sur **Enregistrer l’affectation** pour actualiser le profil sur ce PC sans exécuter l’action. Le Deck en pilotage récupère les affectations du profil ouvert. Termine d’abord toute édition ouverte dans le Studio. Pour retirer une affectation, efface le champ puis enregistre.
4. Clique sur **Ajouter une phrase vocale** ou sur la phrase existante pour ouvrir la fiche de la même action dans **Voix du jeu**. La sélection du cockpit de travail ne change ni la touche micro ni le poste vocal.
5. Dans **Accueil → Modifier le tableau**, sélectionne directement un bouton pour modifier son libellé, son voyant et son action. Clique sur **Enregistrer** pour appliquer le brouillon.

Si **Boutons du cockpit** reste ouvert, enregistrer dans le Deck conserve le profil, la page et le bouton que tu consultes, même après un renommage. Si tu supprimes ce bouton, Lira sélectionne le suivant ou, en fin de liste, le précédent. Le brouillon reste sur son bouton tant que le mécanisme et les affectations ne changent pas.

### Éditeur et test local

- L’éditeur signale les autres boutons du profil qui utilisent la même action API.
- **Dupliquer le bouton** crée une copie sur la page en cours. **Copier** puis **Coller** permet aussi de passer sur une autre page. La copie reste dans la fenêtre et dans le même mode. Elle conserve l’affectation sans donner d’autorisation supplémentaire.
- **Tester les boutons** affiche une fiche par bouton de la page, même quand les commandes sont verrouillées. Appuie sur **Essayer**, un sens ou un cran pour consulter l’affectation. Le voyant passe de l’état inconnu à ON puis OFF. Les tests ne déclenchent aucune frappe ni requête de commande et ne modifient pas les mesures.
- Le diagnostic distingue un bouton vide, un flux absent, des commandes verrouillées ou une action absente du catalogue. Le jeu peut encore refuser une action selon le contexte.

## Activer les commandes locales

Un voyant **ON** ou **OFF** affiche ce que le jeu transmet. **À définir** indique que le bouton attend une affectation. Un bouton peut donc être allumé sans pouvoir encore agir.

### Depuis le Deck sur le PC de jeu

1. Dans les options de Star Citizen, active **Game Telemetry Actions**. Dans Lira, choisis **Accueil → Connecter au jeu**, puis ouvre le Studio.
2. Par défaut, le catalogue local se charge dès que le jeu fournit des instruments valides. Si tu as verrouillé les commandes, touche **Activer les actions**, puis **Activer les actions API**.
3. Choisis une action proposée par le jeu pour chaque bouton souhaité, puis **Enregistrer**. Par exemple, pour le train, cherche `v_deploy_landing_system` si le jeu le propose. Aucun envoi ne se produit pendant le réglage.
4. Appuie sur un bouton affecté pour demander l’action. Une tuile simple **À définir** ouvre le Studio sur le bon bouton. **Jeu · actif** donne accès au Studio et au verrouillage des commandes.

Les voyants seuls restent en lecture seule. Configure les molettes et les sélecteurs dans le Studio. Sur un [écran réseau](cockpit-local.md#deuxième-écran-et-confidentialité), tu peux feuilleter les pages du cockpit partagé et lire ses voyants. Sur le PC, dans **Écran réseau**, utilise **Activer l’API et autoriser cet écran** sur la ligne de l’écran confirmé. Les poussoirs et leviers associés à une action proposée par le jeu apparaissent encadrés sur cet écran. Si aucun bouton n’apparaît, vérifie le numéro du cockpit partagé, le profil commun enregistré et les affectations API. Si le cockpit est ouvert sur le PC hôte, vérifie aussi que le jeu est connecté et que le Studio a terminé son aperçu. Les boutons masqués ou recouverts sont exclus. L’édition reste sur le PC hôte.

### Depuis la fenêtre principale

1. Active **Game Telemetry Actions** dans le jeu puis ouvre **Accueil** dans Lira.
2. Laisse **Activer les actions API locales à la connexion** coché et clique sur **Connecter au jeu**. Pour une connexion en lecture seule, décoche cette option avant de te connecter. Lira mémorise ton choix sur ce PC. Si le catalogue est indisponible, vérifie le réglage côté jeu puis utilise **Activer les commandes** pour réessayer. Dans **Accueil → Modifier le tableau**, sélectionne un bouton, puis **Action du jeu**. Choisis une action disponible et enregistre. **Aucune affectation** efface ton choix.
3. En pilotage, un appui manuel envoie au plus une demande. **Verrouiller les commandes** coupe les envois. Le verrouillage manuel reste prioritaire après une coupure, jusqu’à une nouvelle activation ou une nouvelle connexion manuelle.

## Commander le jeu à la voix

### Le plus simple : Boutons et voix

**Boutons et voix** montre une ligne par commande, avec sa phrase et son bouton. Les phrases courantes sont déjà prêtes. Clique une fois sur **Activer la voix** : elle se réactive ensuite à chaque connexion, dès que les commandes du jeu sont actives. Chaque ordre demande toujours un appui sur le micro. **Désactiver la voix** retire cet accord.

Les formulations proches sont acceptées, par exemple « Allumer mes phares » pour « Allume les phares ». Une négation, une condition ou une phrase plus longue n’envoie rien. Certaines actions du jeu sont des bascules : « Éteins les phares » les allume s’ils sont déjà éteints.

**Ajouter des commandes** ouvre une liste rangée par thème : vol, atterrissage et saut, énergie, portes et éclairage, modes et poste. Chaque commande a déjà son nom et sa phrase, que tu peux modifier. Les 22 commandes de base restent en place et **Retirer** enlève un ajout.

- Une commande ajoutée fait exactement ce qu’elle dit. Avec **Ouvrir les portes**, « Ouvre les portes » n’est plus une bascule et ne les referme jamais.
- Une fois connecté, la liste ne garde que les commandes proposées par le jeu. Ses autres actions, comme les emotes, apparaissent à la fin et attendent que tu écrives une phrase.
- N’ajoute que ce que tu utilises : moins il y a de phrases proches, mieux le moteur vocal de Windows les distingue.
- L’autodestruction, l’éjection et la sortie d’urgence n’ont pas de phrase prête.

### Réglages détaillés

Ouvre **Boutons et voix → Voix du jeu** ou **Accueil → Phrases vocales**. Les associations existantes sont conservées dans le profil commun. Choisis le **Poste vocal** que tu pilotes. Le profil de ce cockpit remplace les actions que tu personnalises. Le profil du modèle exact sur ce poste est prioritaire. Les autres actions restent héritées. Si tu supprimes une personnalisation, la version héritée revient.

Pour préparer un vaisseau hors jeu, sélectionne **Ce cockpit et ce vaisseau** et saisis son identifiant de modèle exact. En jeu, le modèle détecté est proposé dans la liste. Une action de bascule inverse l’état actuel. Vérifie le sens de chaque action.

1. Pour charger le catalogue, active **Game Telemetry Actions** dans le jeu, connecte le vaisseau et vérifie **Commandes actives** dans **Accueil**. Hors jeu, tu peux saisir un identifiant connu, par exemple `v_deploy_landing_system`, ou modifier une phrase existante.
2. Choisis **Action API** et saisis ta **Phrase vocale** ou clique sur **Dicter ma commande**. Clique sur **Démarrer la dictée**, parle sans le mot d’appel puis clique sur **Terminer la dictée** avant dix secondes. Relis le texte, corrige-le et choisis la phrase principale ou **Ajouter une variante**. Ce brouillon ne déclenche aucune action en jeu. Le micro suit **Réglages → Micro**. Le moteur de Windows reconnaît tes commandes mais ne prend pas de dictée libre : avec lui, écris la phrase. Dans **Autres formulations**, écris jusqu’à onze variantes supplémentaires, une par ligne. Ajoute jusqu’à six réponses en cas d’acceptation et six en cas de refus. Les variantes alternent à chaque résultat du même type pendant la session. Les champs vides gardent les messages standard. Clique sur **Enregistrer la phrase**. Une même formulation ne peut désigner deux actions du profil actif.
3. Vérifie la correspondance avec **Essai écrit sans envoi** ou **Tester au micro** puis **Terminer le test**. Attends **Écoute en cours** avant de parler. La voix du jeu, le copilote et les essais utilisent le service, la langue et le modèle enregistrés dans **Réglages → Micro**. L’audio est transmis au service choisi, y compris pour les essais hors jeu. En cas d’erreur, vérifie ces réglages.
4. Pour une session réelle, ferme les éditeurs du Deck et vérifie les lignes **Disponible**. Seules celles-ci participent à **Activer la voix du jeu**. La voix reste active quand tu changes de page. Le menu affiche alors **Voix** sur l’entrée **Boutons et voix**. Garde la fenêtre principale de Lira Deck ouverte sur le PC hôte, elle peut rester derrière le jeu.
5. Dans **Réglages → Micro**, choisis **Bascule** pour commencer et terminer par deux appuis ou **Maintien** pour parler en gardant le bouton enfoncé. Le réglage s’applique aussi au raccourci micro global sous Windows. En maintien, relâche la touche principale de la combinaison pour terminer. Si tu relâches avant que le micro soit prêt, recommence. **Annuler l’écoute** interrompt la prise. La limite de dix secondes annule la prise du Deck sans envoi. Un résultat reçu plus de six secondes après l’arrêt est refusé.

### Préparer et essayer son profil hors jeu

- **Entraînement sans envoi** utilise la même voix et les mêmes formulations. Prononce une phrase avec ou sans le mot d’appel. Coche **Simuler un refus** pour entendre ce cas. Tu peux aussi saisir une formulation dans **Essai écrit sans envoi** puis écouter la réponse. Décoche **Réponses vocales** avant de démarrer si tu préfères garder seulement le retour visuel. L’entraînement ne demande aucune autorisation de commande et ne transmet rien au jeu.
- **Afficher le diagnostic local** montre la dernière transcription, l’action reconnue et le délai entre la fin de la prise et le résultat de la transcription. Le diagnostic est temporaire. Aucun historique de ces commandes n’est écrit.
- **Exporter le profil** crée un JSON lisible contenant uniquement les associations propres au niveau choisi. Son contenu inclut les identifiants API, les phrases et les réponses. Les associations héritées, le mot déclencheur, les droits et la phrase de connexion en sont exclus. **Importer** montre un aperçu avant remplacement du niveau sélectionné. Vérifie les textes avant de confirmer. L’import ne donne aucune autorisation. Un profil actif peut utiliser jusqu’à 96 textes de réponse distincts.

Une prise ne contient qu’une commande. Lira compare la transcription complète, en conservant les accents et en ignorant les majuscules, les espaces répétés et la ponctuation finale courante. Le mot d’appel et une formule de politesse sont acceptés autour. « Sors le train si… » ne correspond pas à « sors le train ». Une transcription erronée peut néanmoins correspondre à une autre phrase. Évite les phrases proches et teste dans le bruit habituel du simulateur.

Passer en édition du Deck, ouvrir la fiche vocale d’un autre bouton ou perdre l’autorisation des commandes désactive la voix du jeu. Le navigateur réseau ne peut pas lancer ces phrases. Aucune action n’est choisie par une IA, déclenchée par la télémétrie ou répétée automatiquement. L’utilisation en jeu reste à confirmer auprès de CIG.

### Ce que Lira reconnaît

| Exemple de prise | Résultat |
| --- | --- |
| « Allume les phares » | Une demande si l’action est disponible |
| « Lira, allume les phares » | La même demande |
| « Allume les phares, s’il te plaît » | La même demande |
| « Lira, allume les phares si tu veux » | Aucune demande |
| « On arrive, allume les phares, et on va où ? » | Aucune demande |
| « Combien de carburant il me reste ? » | Réponse du copilote si **Questions au copilote** est coché |

Sous **Questions au copilote**, tu peux remplacer « Lira » par ton propre mot d’appel. Il reste sur ce PC.

Si le jeu accepte la demande, Lira utilise l’une des confirmations prévues ou « Commande acceptée ». Un refus explicite utilise la réponse de refus. En cas de doute, Lira indique « Commande non confirmée ». Un blocage local donne « Commande non envoyée ». Le résultat reste visible si le son est indisponible. Sur le bouton affecté, un micro accompagne le symbole ✓ pour une acceptation, × pour une demande refusée ou bloquée, ou ? pour une réponse incertaine. Vérifie toujours le voyant pour connaître l’état réel.

## Vérifier la connexion

Dans **Accueil**, la fréquence en Hz compte les nouvelles trames sur les deux dernières secondes. L’âge de la dernière trame mesure le temps écoulé depuis sa réception. La latence locale mesure l’aller-retour entre l’interface et le processus de Lira. Le ping du serveur de jeu reste inconnu.

Après une coupure temporaire, la télémétrie peut reprendre seule. Aucune commande ne sera rejouée. Si l’activation automatique est cochée, Lira redemande le catalogue local, sauf après un verrouillage manuel. Réactive séparément la voix et les droits des écrans réseau. **Déconnecter** annule toute reconnexion.

## Lire les instruments

Dans la fenêtre des jauges, **Configurer** permet de choisir les instruments, de toucher deux cartes pour les permuter et de régler le nombre de colonnes. **Terminer** verrouille la disposition.

Les jauges de carburant et les boucliers conservent les décimales pour le dessin et évoluent
progressivement entre les mesures. Les chiffres et les alertes suivent la dernière mesure reçue.
Une valeur absente ou périmée efface le remplissage immédiatement.

Même sur une petite tuile, **Voyant** indique une simple lecture, **À définir** une commande
sans affectation. **Jeu · API** indique une action du jeu. **Bloqué** indique une action indisponible.

## Approche et copilote

**Sans le jeu.** Dans la fenêtre principale, sélectionne **Accueil → Démonstration et mesures → Approche**. Le copilote peut lire cette démonstration. Dans une fenêtre du Deck hors connexion, choisis **MFD ▾ → Atterrissage**. Chaque démonstration tourne indépendamment sur douze secondes.

| Temps | Altitude mer | Radar terrain | Vitesse verticale | Train | Indication |
| --- | --- | --- | --- | --- | --- |
| 0 s | 1 250 m | 12 m | −6 m/s | En sortie | Terrain proche |
| 3 s | 1 250 m | 12 m | −6 m/s | Sorti | Terrain proche |
| 6 s | 1 250 m | — | −6 m/s | Sorti | Fin de l’alerte de proximité |
| 9 s | 1 250 m | — | 0 m/s | Sorti | Posé, signal indépendant |

La hauteur radar mesure le terrain sous le vaisseau. Une plateforme peut être plus haute. L’altitude mer ne remplace jamais le radar. L’alerte de proximité suppose une hauteur radar de 0 à 30 m et une descente supérieure à 0,5 m/s. La mention **Verticale stable** concerne uniquement la vitesse verticale, entre −0,5 et +0,5 m/s en vol. Lira n’évalue ni la sécurité du terrain ni la position d’une plateforme et ne pilote jamais l’approche.

Dans **Vols**, règle le seuil de descente rapide de 1 à 20 m/s (5 par défaut). Sous **Annonces de vol**, active les annonces puis coche séparément **Terrain à 30 m ou moins en descente** et **Descente rapide · train sorti**. Modifie le texte ou utilise **Écouter** pour le tester. Ces deux annonces facultatives utilisent une voix Windows locale. Le scénario de simulation n’émet pas d’annonce automatique.

### Interroger le copilote

Dans **Boutons et voix → Voix du jeu**, coche **Questions au copilote**. Appuie sur ton raccourci micro depuis n’importe quelle page, ou sur le bouton micro de cette rubrique. Les commandes vocales de jeu peuvent rester désactivées. Windows lit la réponse sur ce PC.

| Question au micro | Réponse |
| --- | --- |
| « Lira, fais-moi un rapport de situation » | Intégrité, bouclier global et réservoirs |
| « Combien de carburant il me reste, Lira ? » | Hydrogène et carburant quantique |
| « Lira, état des boucliers » | Niveau global et faces reçues |
| « Lira, quelle est notre autonomie ? » | Estimation sur l’hydrogène après au moins 30 secondes de consommation mesurable, réinitialisée au plein ou à la coupure |
| « Lira, rapport d’approche » | Train, hauteur radar et mouvement vertical |

Une phrase du jeu que tu as enregistrée est prioritaire sur une question identique. La réponse s’affiche dans **Boutons et voix → Voix du jeu** et Windows la lit si une voix locale compatible est disponible. La télémétrie ne quitte pas le PC.

### Revoir les vols

Dans **Vols → Boîte noire**, coche **Conserver mes 20 derniers vols sur ce PC**. Choisis un vol pour afficher la durée, la vitesse maximale, la consommation de chaque réservoir, les dégâts cumulés, les courbes et les alertes horodatées. Les baisses sont comptées en points de pourcentage. Les pleins et réparations n’annulent pas les pertes précédentes. Les coupures interrompent la courbe et le calcul des écarts. La déconnexion, le changement de vaisseau ou l’arrêt de l’enregistrement clôt le bilan. Les simulations sont exclues. **Effacer les vols** demande une confirmation. Décoche également l’enregistrement pour éviter de créer un nouveau bilan.

Sélectionne le bouclier global, la vitesse, l’altitude mer, la consommation cumulée d’hydrogène ou de carburant quantique, ou les dégâts cumulés. La courbe va du début à la fin du vol. Chaque bilan garde au plus 360 points et les 160 derniers événements. Les bilans antérieurs gardent leurs mesures d’origine. Un tiret indique une valeur indisponible.

**Comparer ce vol à** juxtapose les durées, vitesses maximales et pertes de deux vols. **Totaux par modèle** regroupe les vols conservés, y compris le vol en cours. Les totaux ne comprennent que les mesures disponibles.

## Ingénierie et relecture

Pour essayer les trois panneaux ensemble, ouvre **Studio → Bibliothèque → Métiers → Exemples → Ingénierie · Suivi de vol** et choisis **Installer la copie**. En simulation, touche **Impact** sous le vaisseau, puis explore les courbes à droite.

- **MFD ▾ → Ingénierie** affiche la coque, les boucliers, l’hydrogène et le carburant quantique. Les courbes vont de 0 à 100 % et défilent sur une minute. Un tiret indique une valeur inconnue. Zéro reste une mesure.
- **%/min** indique la baisse du niveau en points de réservoir par minute, sur les cinq dernières secondes disponibles. L’autonomie **≈** suppose que la consommation récente se poursuit. Il faut au moins 30 secondes continues et une consommation mesurable. Un plein ou une valeur manquante réinitialise l’estimation de ce réservoir. Un saut quantique ponctuel ne permet pas de prédire une distance.
- **MFD ▾ → Boîte noire** affiche la dernière minute disponible dans ce Deck. Les traits orange indiquent des impacts signalés. Sur le PC, glisse le curseur pour relire les niveaux au même instant, puis touche **Direct**. Le repère blanc suit la sélection. Le « ? » signale une face probable. La relecture ne change ni les autres instruments ni les commandes. Elle revient au direct quand le point sort de la fenêtre.
- La fenêtre conserve en mémoire les niveaux et les impacts récents pendant la réception, même si tu changes de page. Les données disparaissent à la perte de signal, au changement de modèle, au changement de mode ou à la fermeture. Le journal de 20 vols dans **Vols → Boîte noire** reste facultatif et indépendant. La projection affiche une image de son propre suivi en direct, sans curseur distant.
- En démonstration, une minute d’exemple permet d’essayer la relecture jeu fermé. L’exemple ne provient d’aucun profil ou vol réel.

## Équipage et mode ingénieur

Dans **Studio → Écran → Régler → Équipage et profils du PC**, sélectionne Pilote, Copilote ou Ingénieur,
puis **Créer le poste de ce rôle**. Les rôles proposent des dispositions et ne donnent
aucun droit de commande. Le poste Ingénieur regroupe les courbes d’Ingénierie, les neuf circuits,
la gestion d’énergie et six voyants indépendants. Les données absentes sont marquées —.

Dans le Studio, choisis un rôle et **Copier pour les fenêtres locales**. Reviens à l’éditeur, choisis le poste destinataire, retrouve le même rôle et sélectionne **Charger la copie locale**. Les images et commandes sont exclues. La copie temporaire disparaît à la fermeture du Studio.

Dans le menu **MFD**, **Maintenance** affiche la coque, les boucliers, le boost et les
circuits. Le poste Copilote propose des checklists interactives, les mesures de vol et
l’historique d’hydrogène des deux dernières minutes. Après au moins 30 secondes de
consommation mesurable, l’autonomie extrapole le rythme observé. Un plein, une rupture
du flux ou un changement de modèle redémarre la mesure. Le **Débit H₂** indique la consommation récente en points de réservoir par minute. La mesure porte sur les cinq dernières secondes disponibles et demande au moins deux échantillons espacés d’une seconde. Un débit nul est distinct d’une valeur manquante.

**Navigation** regroupe la vitesse, le cap, l’altitude, la vitesse verticale et la pente estimée. Les angles absolus nécessaires à un horizon artificiel manquent dans
[les instruments de vol RSI](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/api/sc-game-telemetry-v1/messages/vehicleflightinstruments/).

## Atelier et immersion

### Modifier un panneau

Dans le cockpit sur le PC hôte, fais un **clic droit** ou un **appui long** puis choisis **Modifier dans le Studio**. Le Studio ouvre le poste, la page et la carte visés. Un clic droit dans le Studio ouvre toutes les options de la carte. Tu peux aussi la sélectionner dans **Élément** puis ouvrir **Options du panneau**. **Échap** ou un appui en dehors du menu le ferme.

- **Modifier** ouvre les réglages de l’élément. **Changer de panneau** remplace l’instrument à cet emplacement.
- **Dupliquer** ajoute une copie à la page. Pour réutiliser un élément ailleurs, choisis **Copier**, puis ouvre le menu de la page de destination et choisis **Coller**. Pour un MFD, choisis la cible ou **Ajouter sans remplacer**.
- **Masquer** garde la configuration. Pour retrouver un élément masqué, sélectionne-le dans **Élément** et choisis **Afficher cet élément**.
- **Supprimer** retire un élément de la page, y compris les jauges et le vaisseau de départ. Un élément verrouillé doit d’abord être déverrouillé. Utilise **↶ Annuler** ou **Ctrl+Z** pour le récupérer avant d’enregistrer.
- Sur une zone vide, ouvre le même menu pour ajouter un panneau, un bouton ou réafficher les éléments masqués. Une page peut rester entièrement vide.

**Enregistrer** conserve la disposition et la page. **Annuler** près d’**Enregistrer** abandonne les modifications du brouillon. Les écrans associés retrouvent alors la disposition enregistrée. L’édition reste sur le PC hôte.

### Composer la page

- Dans **Disposition et cadres**, choisis **Grille de la page → Appliquer la grille**. Les formats disponibles sont 4 × 3, 6 × 4, 8 × 6, 12 × 8 et 16 × 12. Par défaut, les instruments utilisent plusieurs cases si possible. Coche **Une case par carte** pour la densité maximale. Les cartes masquées gardent leur place. La réorganisation est bloquée si une position est verrouillée. Tu peux annuler immédiatement ou enregistrer la page.
- L’aimantation aligne les déplacements et les tailles sur les cases. Désactive-la pour ajuster librement. **Libre · garder les positions** conserve les dimensions actuelles et quitte le placement par cases. Sur un petit écran tactile, essaie 6 × 4 ou 8 × 6. Les grands instruments ont besoin de place pour leurs courbes et leurs commandes.
- Sélectionne une source puis **+ MFD / décor**. La page accepte jusqu’à 96 instruments ou décors et 96 boutons. En grille, un ajout prend une place libre. En mode libre, le Deck cherche un espace libre puis, si nécessaire, partage un emplacement non verrouillé. Vérifie la taille des cibles au format de ton écran.
- Choisis **Texte**, **Séparateur** ou **Zone** pour délimiter tes groupes. Règle la teinte, la police et la luminosité de chaque instrument ou décor.
- Choisis **Disposition et cadres → Touches physiques** pour ajouter cinq touches en bas de chaque MFD. En pilotage sur le PC, les flèches changent d’instrument, les touches − et + règlent sa luminosité et **Nuit** l’atténue sans perdre le réglage de jour.
- **Diagnostic** affiche le schéma du vaisseau, la coque, le bouclier global et six circuits. **Checklist** passe du démarrage au décollage puis à l’atterrissage en touchant le titre. Les étapes automatiques suivent les données disponibles et peuvent repasser en attente. Seul un signal de contact confirme le posé. Coche les étapes manuelles, comme l’autorisation reçue. **Réinitialiser** efface les coches manuelles de cette phase. Les coches sont temporaires et propres à la fenêtre locale. Le navigateur distant reçoit une image indépendante, sans les commandes des MFD.
- **Verrouiller la position** protège la taille et la position d’un bouton ou d’un HUD. Un groupe qui en contient un reste fixe. Déverrouille toutes les positions pour réorganiser la page. Les repères montrent les bords et les centres alignés lorsque **Grille 2 %** est active.
- **Copier**, **Coller** et **Dupliquer** fonctionnent aussi avec Ctrl+C, Ctrl+V et Ctrl+D hors des champs de saisie. Pour le HUD, choisis explicitement le MFD de destination. Tu peux aussi choisir **Ajouter sans remplacer** pour créer un emplacement. Les copies entre pages restent dans le même mode de jeu.
- **Disposition et cadres → Aperçu par résolution** montre une copie statique du panneau sans commandes actives. Choisis l’un des cinq formats, du portrait à l’ultralarge.
- Dans **Studio → Écran → Régler → Mode nuit, sons et immersion**, règle l’intensité des effets et des sons mécaniques. La veille facultative des MFD suit le signal de coupure des réacteurs. Les commandes et menus restent accessibles. Le mode d’édition lève la veille.

- Dans **Studio → Composants et images**, glisse un instrument sur un MFD pour le remplacer. Un appui remplace le MFD sélectionné. Si un bouton est sélectionné, le Deck remplace le MFD central sur une page classique ou ajoute un panneau sur une page dont tu as retiré un MFD d’origine.
- Dans **Disposition et cadres**, choisis **Portrait** ou **Ultralarge** pour réorganiser la page, puis ajoute des équerres ou un double filet. Le choix du format de projection réseau est indépendant.
- Sélectionne un bouton, un instrument ou un décor, choisis **Déplacer avec le groupe** et répète sur les éléments à réunir. Quand tu en déplaces un, les autres gardent leur espacement. Chaque bouton conserve sa taille et son action. **Indépendant** retire un bouton du groupe. La grille peut aussi aligner les bords et les centres sur les éléments visibles.
- Les silhouettes sont des schémas originaux par famille de vaisseaux. Le modèle ou le nom reçu détermine le dessin. Si le modèle est inconnu, Lira garde son vaisseau générique. Les alertes d’impact suivent les mêmes règles que sur l’hologramme. Le mode nuit change progressivement la luminosité. La préférence système de réduction des animations est respectée.

Chaque instrument dispose de sa propre luminosité de 20 à 100 % dans l’éditeur. Pour un bouton, règle **Au repos** et **Actif** ou restaure les **Couleurs du thème**. Le rétroéclairage suit le voyant choisi quand le jeu en fournit l’état. Le contour bref d’une commande en cours ne confirme pas son exécution.

Dans **Studio → Composants et images**, touche un composant ou dépose-le à la position
souhaitée. Un voyant affiche un état sans envoyer d’action. Le sélecteur possède 3, 5 ou
7 crans. Touche à gauche ou à droite pour choisir le cran précédent ou suivant. En jeu,
affecte chaque cran séparément. La position indique la sélection locale. Les images PNG,
JPEG et WebP jusqu’à 5 Mo sont réduites et enregistrées sur l’appareil. Les poussoirs
et voyants acceptent une icône personnelle. Les flèches Annuler et Rétablir conservent
jusqu’à 24 modifications pendant l’édition.

Dans **Studio → Écran → Régler → Mode nuit, sons et immersion**, règle **Accent de cet écran** et la luminosité pour chaque numéro de cockpit. **Suivre le thème** rétablit la couleur du constructeur. L’éditeur de boutons propose 30 icônes, dont le micro, la balise, le sas et l’intercom.

Dans **Studio → Écran → Régler → Mode nuit, sons et immersion**, active les sons mécaniques et les effets
visuels. Les transitions d’allumage suivent le style du constructeur. Les dégâts provoquent
un assombrissement bref au seuil de coque choisi (75 % par défaut), puis à 30 % d’intégrité. Le réglage système de réduction
des animations est respecté. Depuis une fenêtre Deck de Lira, active le HUD transparent
en lecture seule sur le moniteur principal, de préférence avec le jeu en mode fenêtré
sans bordure. Le HUD laisse passer les clics. Désactive-le au même endroit.

## Personnage à pied et en EVA

![Écran du personnage à pied en démonstration](lira-deck-pieton.png)

Dans **Accueil**, ouvre un tableau puis, sous **Démonstration et mesures**, choisis **À pied** ou **EVA**. **En vol** rétablit la vue du vaisseau. Une fois connecté, le mode dépend de l’[état de déplacement](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/api/sc-game-telemetry-v1/enums/actorlocomotionstate/) explicite du personnage. Un réservoir absent ou vide ne déclenche jamais cette vue. Une perte du flux efface les constantes. Les commandes de vol restent verrouillées à pied : seules les émotes sont possibles.

En démonstration, **Cockpit** ou **Échap** ferme le HUD sur ce poste pour cet essai. **Personnage** le rouvre sur cette fenêtre. Un nouveau clic sur **À pied** ou **EVA** dans la fenêtre principale relance la démonstration sur les postes locaux, même si tu sélectionnes le même mode. Le choix de bascule en jeu reste inchangé.

En jeu, **Cockpit** ou **Échap** suspend la vue automatique sur ce poste. Appuie sur **Personnage** lorsque tu es à pied ou en EVA pour la rétablir. Cette préférence est mémorisée séparément pour chaque fenêtre. Les postes peuvent ainsi avoir des vues différentes. Lira conserve la disposition du cockpit, mais efface les valeurs du vaisseau que le jeu cesse de transmettre.

La carte **Émotes**, sous la silhouette, joue les émotes de ton personnage. Choisis un thème (**Saluts**, **Réactions**, **Gestes**, **Provocations**), puis touche une émote : chaque appui en envoie une seule et la réponse du jeu s’affiche en haut de la carte. La liste vient du jeu et demande **Game Telemetry Actions**, comme les commandes du vaisseau. Si elles ne s’activent pas seules à la connexion, touche **Activer les émotes**. En démonstration, rien n’est envoyé. Les émotes ne passent ni par les écrans réseau ni par la voix. En EVA, la carte s’ajoute avec **Modifier**, mais le jeu peut refuser l’émote. Si tu avais déjà rangé cet écran, ajoute-la aussi avec **Modifier → Ajouter un module**.

Pour le ranger à ton goût, même sans le jeu, ouvre **Tableaux → Hors du vaisseau**, puis **Modifier** sous **À pied** ou **EVA**. Les mêmes écrans sont dans la liste en haut du Studio. Rien ne change avant **Enregistrer**. **Modifier**, en haut de l’écran lui-même, fait la même chose sur place et enregistre chaque changement aussitôt.

Glisse une carte pour la déplacer, tire son coin pour l’agrandir, ou touche-la pour **Retirer** ou **Épingler**. **Ajouter un module** remet une carte retirée. **Vue à pied** et **Vue EVA** ont chacune leur disposition ; une carte épinglée garde la même place dans les deux. **Annuler** revient en arrière et **Tout remettre à zéro** rend l’écran d’origine. La disposition est propre à chaque écran et ne change pas le tableau de vol. Sur place, **Terminé** ou **Échap** quitte le rangement.

Le jeu transmet uniquement la fréquence cardiaque. **Tracé simulé** illustre 3,2 secondes au rythme actuel, avec un pic par seconde à 60 BPM et deux à 120. Le cœur et la lueur du torse battent au même rythme. À zéro, le chiffre reste visible et la courbe disparaît. Sans mesure, le pouls affiche un tiret.

**VFX** permet de figer ces effets sur le poste tout en suivant les chiffres. La réduction des animations du système est prioritaire. Tu peux toujours faire tourner la silhouette manuellement.

La silhouette humaine en 3D est un explorateur en combinaison, créé avec Meshy puis animé pour Lira Deck. Le balayage bleu suit le relief du corps. Tourne-la au doigt, à la souris ou avec les flèches. **Recentrer** et la touche Début rétablissent la vue. Le souffle est illustratif. À pied, la démonstration enchaîne les postures : debout, marche, course, accroupi, arme en main. Le jeu transmet seulement « à pied », « EVA » ou « assis ». Pour que la silhouette suive aussi ta marche, ta course, l’accroupi et ton arme, active **Réglages → Personnage → Suivre mes touches quand je suis à pied** et vérifie tes touches. C’est une estimation : elle ignore la manette et ce que le jeu fait seul, comme ranger une arme. La course suit la touche de sprint maintenue, debout et sans reculer. Un saut remet la silhouette debout. Le modèle ne représente ni l’équipement porté ni les blessures par membre. Les [constantes](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/api/sc-game-telemetry-v1/messages/actorvitals/) concernent le personnage du jeu. L’oxygène mesure la saturation sanguine. L’[environnement](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/api/sc-game-telemetry-v1/messages/actorenvironment/) décrit notamment la respirabilité et la température ressentie à l’extérieur. Le jeu ne précise pas d’unité pour le taux de rayonnement.

## Hologramme 3D et impacts

Sur le PC hôte, choisis **MFD ▾ → Hologramme 3D**. Tu peux conserver le panneau **Vaisseau** sur une autre tuile. Le vaisseau est vu de derrière, le nez vers l’avant et les réacteurs au premier plan. En pilotage, glisse le doigt ou la souris sur la vue pour tourner autour du modèle. **Dessus** place le nez en haut et **3D** rétablit la perspective. Au clavier, sélectionne la vue avec Tab puis utilise les flèches et la touche Début. Les écrans réseau conservent leur point de vue initial. La rotation manuelle reste locale et temporaire.

Pendant un saut quantique, l’hologramme suit l’état annoncé par le jeu. Un tunnel se forme pendant l’alignement, le vaisseau s’y élance au départ, y reste jusqu’à l’arrivée avec le temps restant, puis reprend sa place. La lueur au fond du tunnel grandit avec la distance parcourue. Un impact, une alerte ou un missile rétablit tout de suite la vue des boucliers. Si tu as tourné le vaisseau à la main, ta vue est gardée : **Recentrer** rend l’animation. Elle se coupe avec les effets du cockpit et avec la réduction des animations de Windows. Pour l’essayer sans le jeu, choisis **Saut quantique** sous **Bloquer une vue**.

Dans le Studio, sélectionne ce MFD puis **Silhouette 3D**. Choisis **Chasseur**, **Transport**, **Vaisseau mère** ou **Industriel**. Le choix reste propre à cet instrument. Les anciens profils gardent le chasseur. Le même balayage lumineux suit le relief du personnage et des quatre coques. Le thème Lira utilise le bleu de la silhouette humaine. Les autres palettes conservent la teinte du poste. Les faisceaux de projection et la lueur des tuyères sont décoratifs. Les arcs extérieurs indiquent les charges de bouclier reçues.

**Inclinaison → Estimée** illustre les virages d’après la variation de cap et la vitesse. La montée et la descente sont estimées avec la vitesse verticale et la vitesse totale. Le jeu ne transmet pas les angles réels. Cette animation s’arrête à très basse vitesse, à l’arrêt, sur perte de données ou avec la réduction des animations. La vue libre suspend le suivi. Utilise **Recentrer**, la touche Début ou **Dessus** puis **3D** pour le reprendre. **Fixe** désactive le suivi pour ce panneau.

Chaque maquette reprend la teinte du poste et vire à l’orange puis au rouge quand l’intégrité globale diminue. La télémétrie ne fournit ni modèle 3D ni carte des dommages. Les arcs représentent les charges reçues pour une bulle, deux faces ou quatre faces. **Total seul** indique une charge globale sans détail. Un tiret signifie que la valeur manque.

Pour essayer l’effet hors jeu, choisis le nombre de faces sur l’hologramme dans le Studio puis ouvre **Tester** et touche **Impact**. Ce bouton est réservé à la simulation. Il modifie brièvement le dessin de ce panneau.

- En jeu, Lira détecte le début d’une alerte du [voyant d’impact de projectile](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/api/sc-game-telemetry-v1/messages/vehicleannunciator/). Une baisse de charge seule ne produit aucune alerte d’impact.
- Pour estimer une face, Lira compare les [charges de bouclier](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/api/sc-game-telemetry-v1/messages/vehicleshields/) autour de l’alerte, jusqu’à 250 ms avant et 100 ms après. Une seule face doit perdre au moins un demi-point, la charge totale doit baisser et aucune face ne doit remonter. Une perte simultanée sur plusieurs faces, une redistribution détectable, une bulle ou un bouclier épuisé laissent le côté inconnu.
- Un arc rouge et un point d’interrogation indiquent une estimation. Une alerte globale entoure le vaisseau si le côté est inconnu. Même une estimation peut se tromper, notamment si plusieurs événements surviennent entre deux trames. La direction du tir et la pièce touchée restent inconnues.
- La réduction des animations ou la désactivation des effets laisse un marquage fixe pendant l’alerte. Aucun de ces affichages n’envoie de commande.

## Écrans multifonctions et commandes

- En pilotage, touche **MFD ▾** sur un instrument pour changer son contenu.
  Le choix est enregistré pour cette page du profil. En jeu, les boucliers sont en lecture seule.
- Dans le **Studio**, sélectionne un bouton puis son **Mécanisme**. Le levier déclenche
  une action à chaque appui. Sur la molette, touche la moitié gauche pour diminuer
  ou la droite pour augmenter. Affecte les deux sens séparément. Pour une commande
  protégée, soulève le capot puis confirme par un deuxième appui distinct sous quatre secondes.
  Laisse le capot finir son mouvement. Si tu changes de page, quittes la fenêtre ou si la mesure
  devient périmée, il se referme. Une molette ou un capot se manipule sur le PC hôte.
  Sur un écran réseau autorisé, seuls les leviers et les poussoirs affectés peuvent agir sur le jeu.
- Hors du tableau de vol, les MFD **Énergie** et **Alimentation** sont en lecture seule en jeu.
  Les répartitions et les commutateurs de circuit sont disponibles en simulation.
- Dans **Studio → Écran → Régler → Mode nuit, sons et immersion**, règle la luminosité de 20 à 100 %
  par emplacement de cockpit local. Le bouton Jour / nuit rappelle tes deux niveaux, initialement 100 et 35 %.
  Les sons sont facultatifs par écran. Les clics mécaniques et les alertes suivent le constructeur choisi.
  Pour écouter un bouton, sélectionne-le dans le Studio et utilise **Son du bouton → Écouter**.
  Tu peux choisir un timbre ou le rendre muet. Après le son de test, une alerte retentit
  à l’apparition d’un risque en jeu (par défaut, carburant ≤ 15 %, bouclier ou face ≤ 25 %,
  intégrité ≤ 75 %). Un risque persistant ne déclenche pas de boucle sonore.

## Thèmes par constructeur

Dans **Studio → Bibliothèque → Mes cockpits**, laisse le thème en automatique pour utiliser le constructeur du vaisseau,
puis son modèle ou son nom si nécessaire. Si aucun des 16 constructeurs ne correspond,
le Deck conserve la palette Lira. Tu peux aussi imposer un thème par profil.

[Voir les cockpits de référence des constructeurs](cockpits.md)

## Profils, édition et partage

**Mes cockpits** contient tes configurations personnelles. La coche indique le profil actif. Sélectionne une carte pour changer de profil. Tu peux renommer, dupliquer ou supprimer la sélection. Une duplication locale conserve les boutons et leurs affectations. Chaque numéro de cockpit possède sa propre bibliothèque. Le Studio, les fenêtres de pilotage et **Boutons et voix → Boutons du cockpit** utilisent tous cette bibliothèque.

**Préparer un vol.** Choisis ton profil et ta page dans le Studio. Enregistre la disposition puis ouvre le cockpit. Le thème, les MFD, les boutons et leurs affectations suivent le profil. En jeu, un bouton nécessite une action disponible et autorisée. La connexion seule ne déclenche aucune action.

La [bibliothèque de cockpits](#bibliothèque-de-cockpits) propose des modèles à installer ou à prévisualiser. Pour rechercher une coque précise, ouvre **Métiers → Par vaisseau**.

**Rappel du profil**. Essaie **C.O. Mustang Gamma** pour la course, **Drake Cutlass Black** pour le transport polyvalent ou **Drake Caterpillar** pour le transport avec Ingénierie. Chaque copie reprend le thème du constructeur. Pour une base de vaisseau, coche la case de rappel dans l’aperçu, même hors connexion. Lors de la connexion, le rappel associé au modèle peut remplacer la sélection manuelle. Pour toute configuration existante, **Associer au vaisseau actuel** enregistre le modèle exact détecté. Ce lien a priorité sur la reconnaissance d’un modèle générique. **Dissocier ce vaisseau** retire le lien. Décoche **Charger le profil associé au changement de vaisseau** pour désactiver le rappel individuel. Une disposition complète associée séparément reste prioritaire.

**Transférer** permet d’exporter ou d’importer une copie JSON de 4 Mo maximum, avec toutes les pages, positions, groupes, MFD, boutons et styles. Les images WebP du profil et son fond sont facultatifs à l’export. Vérifie tes textes et tes droits sur les images avant de transmettre le fichier. Les anciens fichiers restent lisibles. Les actions, commandes vocales, réglages d’écran, autorisations, codes, relevés et associations de vaisseaux sont exclus. L’import crée une copie après aperçu et confirmation.

- Dans le **Studio**, utilise **+ Bouton** et **Retirer**. En placement libre, la grille magnétique
  se désactive avec **Grille 2 %**. **Replacer** répartit les éléments sur la page.
  En pilotage, **Immersion** masque les menus. Touche **Menu** ou presse
  **Échap** pour les retrouver.

## Instruments de vol

**Chronomètre** affiche la durée de la session depuis la première trame et le temps en mouvement. Seules comptent pour le mouvement deux mesures consécutives du même modèle, espacées de moins de deux secondes, toutes deux au-dessus de 1 m/s. La durée de session inclut les coupures temporaires. Une nouvelle connexion manuelle remet ces compteurs à zéro. En démonstration, le compteur illustre un vol continu.

**Communications** indique la capture micro sur le PC hôte, l’état du Deck vocal et le dernier résultat de commande vocale de la session active. Ce panneau n’affiche ni le son ni la transcription.

Choisis **MFD ▾ → Trajectoire**. Le variomètre affiche la vitesse verticale en mètres par seconde. La flèche représente la pente du déplacement dans le plan vertical, calculée à partir de la vitesse totale et de la vitesse verticale. Par exemple, à 100 m/s avec une montée de 50 m/s, la pente atteint +30°. À l’arrêt ou si les données sont incohérentes, la flèche et l’angle disparaissent. Le flux ne donne ni roulis ni tangage. La variation de vitesse par seconde est estimée localement et reste visible si le panneau est assez grand.

## Choisir la voix du vaisseau

Dans **Réglages → Voix**, clique sur une voix pour la choisir et l’entendre. Le changement s’applique aux confirmations de commandes, au copilote et aux annonces de vol. Le choix du micro reste indépendant.

- **Ordinateur de bord**, **Intercom**, **Synthétique** et **Vaisseau doux** sont livrées avec Lira Deck, en français et en anglais. Elles lisent toutes les phrases fournies, avec le pourcentage exact, sans connexion.
- **Windows** utilise les voix installées que le système propose à Lira comme locales. La liste peut différer des voix disponibles dans le Narrateur Windows. Si elle est vide, ajoute une voix dans les paramètres vocaux de Windows et relance Lira.

Les voix de vaisseau ne connaissent que les phrases fournies. Windows lit les textes que tu écris toi-même, ainsi que les bilans du copilote sur l’autonomie chiffrée, les impacts et l’approche. Règle sa voix et son débit au même endroit.

## Annonces de vol

Dans la fenêtre principale, ouvre **Vols → Annonces de vol**. **Essayer la voix** fonctionne jeu fermé. Pour les annonces en vol, coche **Activer les annonces de vol**. Les marqueurs `{niveau}` et `{face}` insèrent la valeur en pourcentage et la face mesurée. Une alerte sur la bulle commune indique un niveau global.

Quand le jeu identifie un vaisseau, **Personnaliser pour** crée une copie des réglages communs pour ce modèle. **Revenir aux réglages communs** supprime cette copie après confirmation. Le choix de la voix reste commun.

**Missile en approche** est activée d’office et interrompt une autre annonce en cours. Les annonces de saut quantique, d’entrée à bord, d’allumage des réacteurs, de rentrée du train, d’intégrité faible et de contact au sol sont facultatives. **Arrivée du saut dans une minute**, **Contrat bientôt expiré** (cinq minutes avant la fin) et **Minuteur terminé** sont activées d’office. Un saut plus court qu’une minute n’est pas annoncé. L’entrée et la sortie d’une zone d’armistice sont facultatives et se disent aussi à pied. Un minuteur terminé est annoncé même sans le jeu, tant que Lira Deck est ouvert. Modifie les textes sous **Alertes et vie à bord**. Pour la coque, règle le seuil et utilise `{niveau}` pour lire le pourcentage. Le micro est prioritaire. Aucun événement ne déclenche de commande de jeu.

Les seuils vocaux sont indépendants des alertes visuelles. Par défaut, le carburant est signalé à 15 % et les boucliers à 25 %. Un seuil se réarme après une remontée de cinq points. Deux annonces identiques sont espacées d’au moins 30 secondes pour un même vaisseau. Le train est annoncé au passage de rentré à sorti. Le retour du signal peut également être annoncé.

**Recharge des boucliers** est facultative. Lira surveille une hausse durable de la charge globale. Une redistribution entre faces à charge globale constante ne déclenche aucune annonce.

### Personnaliser une annonce

1. Modifie son texte, ou clique sur **Dicter** puis **Remplacer l’annonce**. Utilise `{niveau}` pour le pourcentage et `{face}` pour le côté du bouclier.
2. Clique sur **Écouter** pour l’essayer. Le test utilise le seuil choisi comme exemple.
3. Coche **Activer les annonces de vol**.

Les textes fournis utilisent la voix du vaisseau. Windows lit ceux que tu écris toi-même. **Rétablir les annonces par défaut** remet tous les textes et les seuils d’origine.

Une seule fenêtre parle sur le PC hôte, même avec plusieurs écrans. L’ouverture du micro ou une autre réponse vocale interrompt la lecture. Les annonces manquées ne sont pas rejouées. Aucun événement ne déclenche de commande ni d’appel à un service.

## Alimentation, voyants et alertes

Dans **Studio → Écran → Régler → Seuils visuels de cet écran**, règle les niveaux de chacune des quatre jauges de 1 à 95 %. Ces réglages s’appliquent au bandeau, aux bips et à Ingénierie. Les seuils de la voix et du journal de vol sont indépendants.

Un impact éclaire les quatre bords de l’écran. Le bord clair indique la face probable quand elle est connue. Les impacts rapprochés prolongent la lueur sans répéter les flashs en rafale. Le contour pulse en orange dès qu’un bouclier passe sous le seuil et devient rouge si la coque atteint 30 % ou moins. Dans **Mode nuit, sons et immersion**, règle l’intensité, désactive le contour ou coupe les animations. Lira respecte la réduction des animations du système. Le bouton **☾** du Deck bascule entre deux luminosités mémorisées par numéro de cockpit. Le seuil entre nuit et jour se situe à 45 %. Dans le navigateur déporté, utilise **Jour / nuit** dans les options, puis **Terminer**. Ses réglages restent propres au navigateur.

Dans une jauge latérale, choisis **Donnée affichée → Alimentation**. Le panneau
indique les états des [neuf circuits RSI](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/api/sc-game-telemetry-v1/messages/vehiclepowerstate/).
Les circuits sont en lecture seule en jeu. Le jeu transmet des états de
marche et d’arrêt. Aucun pourcentage de puissance n’est déduit de ces états.

Chaque bouton peut suivre un **Voyant en jeu** indépendant de sa commande.
Un tiret indique une valeur indisponible ou en transition. Par défaut, les alertes visuelles
apparaissent à 25 % de bouclier global ou par face, à 15 % d’hydrogène ou de
carburant quantique et à 75 % d’intégrité, ou sous ces seuils. Elles restent
visibles en immersion et ne déclenchent aucune action.

## Répartition tactile des boucliers en simulation uniquement

En pilotage, touche la face à renforcer ou le cercle au centre du vaisseau
pour rééquilibrer. Un bouclier à deux faces propose uniquement l’avant et l’arrière.
Avec quatre faces, la gauche et la droite sont également disponibles. Une bulle unique reste en lecture seule. En jeu, Lira affiche les niveaux fournis par le vaisseau. Une mesure de bouclier ne garantit pas la disponibilité d’une action API de répartition. La simulation permet d'essayer les trois
configurations en sélectionnant le vaisseau dans le **Studio**.

## Plusieurs écrans et pages

1. Place tes fenêtres et sélectionne tes profils, pages et rôles. Pour les navigateurs associés au cockpit, choisis un nom unique par appareil et fixe la page si nécessaire.
2. Dans **Studio → Mes vaisseaux**, nomme la configuration puis clique sur **Mémoriser**. Jusqu’à 16 configurations locales peuvent être conservées. Termine les modifications avant de mémoriser les postes.
3. **Rappeler** rouvre les fenêtres locales sur les moniteurs disponibles avec la dernière version de chaque profil enregistré. Les fenêtres supplémentaires restent ouvertes. Un moniteur absent ou un profil supprimé doit être reconfiguré.
4. Pour automatiser le rappel, choisis **Associer à** quand le modèle est détecté. Une seule disposition est associée à un modèle à la fois. À la prochaine entrée, les profils et pages indiqués, la luminosité, la teinte et l’intensité des effets sont rappelés. Le rappel attend la fin de l’édition. **Dissocier** conserve la disposition et désactive son rappel automatique.
5. Le rappel ne lance aucun partage et verrouille les commandes réseau. Les navigateurs doivent déjà être connectés, approuvés et identifiables par un nom unique. Le format, la cadence, la qualité, le cockpit et la page imposée ou libre sont rappelés. Contrôle les écrans avant de réautoriser une commande.

Dans **Accueil**, choisis **Écran 1** puis **Ouvrir le tableau**. Recommence avec
**Écran 2** pour ouvrir une deuxième fenêtre. Chaque numéro ouvre ou rappelle
une fenêtre indépendante, jusqu’à huit. Lira répartit les fenêtres sur les écrans
secondaires disponibles. Tu peux aussi les déplacer, puis utiliser **F11** ou le
bouton plein écran. **Échap** quitte le plein écran.

- Dans le **Studio**, déplace un bouton ou un HUD avec le doigt ou la souris. Tire
  la poignée en bas à droite pour le redimensionner. **Replacer** rétablit les
  positions et tailles de la page en conservant les affectations.
- **Dupliquer** crée une page à partir de la page active, jusqu’à 24 par cockpit.
  Donne-lui un nom et masque les éléments inutiles. Le menu **Élément** permet de
  retrouver un bouton masqué ou recouvert. Chaque page accepte jusqu’à 96 boutons et
  96 instruments ou décors. **Enregistrer** valide les changements de toutes
  les pages. **Annuler** restaure la dernière disposition enregistrée.
- Le PC de jeu conserve les dispositions par numéro de cockpit. Dans **Accueil → Écrans et réseau**, démarre un partage avec cockpit et confirme chaque écran. Choisis un numéro de cockpit pour chacun, puis **Fixer la page** si nécessaire. Changer de cockpit remet la navigation en mode libre et retire l’autorisation des commandes de cet appareil. Un partage limité aux jauges reste limité aux jauges. **Navigation libre** lui rend le choix de la page. **Immersion** masque la barre du navigateur Lira Deck. **☰** la rétablit.
- La miniature présente la dernière image envoyée. Le délai réseau est indicatif. Choisis le format du cockpit projeté (paysage 16:9, portrait 9:16 ou ultralarge 21:9). Les jauges seules restent au format paysage. Le mode **Économique** réduit la résolution et la qualité JPEG. Le mode **Automatique** passe en économique à 8 images/s maximum après quatre mesures lissées au-dessus de 160 ms. Il rétablit la qualité standard et la cadence choisie après douze mesures sous 85 ms. L’indicateur de chaque écran montre la latence et le nombre d’images effectivement dessinées par seconde. Une image inchangée peut faire baisser ce compteur. Essaie 8 ou 12 images/s si le réseau sature. Le réglage 16 images/s fixe une limite supérieure, sans garantir la cadence.
- Sur l’appareil distant, **Écran** ouvre les préférences du navigateur. Donne un nom au poste, règle la teinte et la luminosité, et sélectionne les jauges, une page ou la dernière page utilisée. Une page imposée par le PC reste prioritaire. Seules les demandes d’image sont relancées après une interruption. La lecture reprend tant que le PC reconnaît la session. Vérifie l’autorisation des boutons après une coupure.
  Le PC hôte retient la dernière page du profil. Les écrans distants gardent leur propre navigation et voient les modifications enregistrées dans le Studio.
- Pour vérifier les [mesures de bouclier](https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/api/sc-game-telemetry-v1/messages/vehicleshields/), regarde **Accueil → Démonstration et mesures**. Lira indique le vaisseau, le total et le nombre de valeurs reçues du jeu. Le nombre de générateurs ne détermine pas celui des faces.
- Sur les écrans **Vaisseau** et **Boucliers**, une seule mesure donne **Bulle commune**. Dans **Studio → Vaisseau → Affichage d’une bulle unique**, choisis **Anneau** ou **4 arcs liés**. Ces quatre arcs partagent une seule mesure et évoluent ensemble.
- Avec deux ou quatre mesures, Lira affiche automatiquement les niveaux individuels, même si le total ne change pas. **AV** et **AR** indiquent l’avant et l’arrière, **G** et **D** la gauche et la droite. **Total seul** indique que le détail manque. Un tiret indique une valeur indisponible.
