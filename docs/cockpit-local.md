# LiraOS et Lira Deck · notice avant installation

## Version 0.1.48 · Windows

LiraOS et Lira Deck sont des projets indépendants et non officiels. Ils ne sont affiliés ni à Cloud Imperium Games (CIG), ni à Roberts Space Industries (RSI), ni à l’équipe de Star Citizen. CIG et RSI ne les approuvent pas et n’en assurent pas le support. Aucun achat, publicité, abonnement ou don ne conditionne les fonctions de Lira Deck. Le jeu nécessite ses propres droits d’accès. Les fournisseurs externes facultatifs de l’assistant général ont leurs propres tarifs. Le cockpit fonctionne sans leur concours.

Pour les essais, utilise **Cockpit → En vol**, jeu fermé. La 0.1.47 et les versions précédentes conservent leurs anciens comportements. Les contrôles décrits ici ne les modifient pas.

## Usages et limites

- Lira lit sur ce PC les instruments du véhicule du joueur via l’interface officielle locale. Les valeurs sont indicatives, peuvent être lissées et dépendent du jeu. Un tiret indique une donnée manquante. Des données sans progression deviennent périmées après deux secondes.
- La connexion au jeu utilise uniquement 127.0.0.1:2942. Conserve le réglage Local Only. Par défaut, la phrase de télémétrie reste en mémoire pendant la connexion et les essais de reconnexion. Sur Windows, **Mémoriser la nouvelle phrase** conserve une copie chiffrée par Windows (DPAPI) dans le fichier local `sc-telemetry.bin` après réception du premier message du jeu. Utilise cette option uniquement sur ton compte personnel. Les logiciels exécutés sous le même compte peuvent potentiellement la déchiffrer. Pour réutiliser la phrase, laisse le champ vide et clique sur **Connecter au jeu**. **Oublier la phrase** supprime la copie sur disque. Déconnecte-toi aussi pour arrêter la session en cours. Après une coupure temporaire ou cinq secondes de flux figé, Lira tente de rétablir la lecture après 2, 4, 8, 16 puis 30 secondes. Une phrase refusée interrompt les tentatives. **Déconnecter** les annule. Les commandes restent verrouillées à la reprise. Ne saisis jamais le mot de passe de ton compte. Déconnecte le jeu dans Lira pour arrêter le flux. Renouvelle la phrase dans les options du jeu si elle a été exposée.
- Les commandes locales sont verrouillées au démarrage. Après autorisation, le Deck propose les actions hors combat de la liste fournie par le jeu via `ListTriggerableActions`. Un appui direct transmet au plus une demande. Un refus ne déclenche jamais une frappe clavier. Les HUD de boucliers, énergie et circuits restent en lecture seule en jeu.
- Au chargement, le Deck retire les anciennes touches Windows des profils locaux. Les actions API valides et non ambiguës restent configurées. La touche micro est partagée entre la dictée du chat et les commandes vocales du cockpit, selon la rubrique active.
- Seuls les boutons qui ont perdu leur affectation doivent être reconfigurés. Les raccourcis vocaux d’envoi de touches sont retirés pour toutes les applications. La dictée et le raccourci du micro restent disponibles. Aucun modèle IA ni moteur de synthèse vocale ne reçoit les jauges. La voix et le chat généraux peuvent envoyer les propos que tu leur fournis aux services configurés. Ne leur dicte pas de secret ou de relevé.

## Voix du cockpit

Le [mode vocal du Deck](lira-deck.md#commander-le-jeu-à-la-voix) est facultatif et désactivé au démarrage. Chaque prise nécessite un démarrage et un arrêt volontaires. Seule une correspondance complète peut demander une action du catalogue autorisé. Aucun envoi de touche, aucune écoute continue. La reconnaissance peut se tromper. L’utilisation de la voix comme entrée de jeu reste à confirmer auprès de CIG. Les essais hors jeu restent disponibles.

Les phrases et identifiants sont enregistrés en clair dans le stockage local de la fenêtre principale, hors export des réglages. N’y saisis aucun secret. Supprime les associations depuis le panneau vocal. Whisper peut télécharger ses fichiers au premier usage. L’audio du Deck est traité sur le PC, sans envoi au chat ni au fournisseur de dictée cloud. Lira ne conserve ni enregistrement ni historique de transcription du Deck. Ces garanties concernent le mode vocal du cockpit. Dans le chat, ses propres réglages de dictée s’appliquent sauf si tu actives le Deck vocal.

**Deck vocal dans le chat.** Le mot déclencheur est enregistré localement en clair à l’activation. Les prises utilisent Whisper local, même si la dictée habituelle est configurée dans le cloud. Les commandes reconnues sont traitées sans demander de décision au modèle conversationnel. Les autres propos, y compris une phrase mal reconnue, peuvent être envoyés aux services du chat selon tes réglages. Ne dicte aucun secret.

À chaque activation dans le chat, Lira demande à Edge TTS de préparer trois messages fixes avec la voix du personnage ou, à défaut, la voix globale. Cela fonctionne indépendamment de la lecture automatique des réponses. Le service reçoit les trois textes et la voix choisie. Lira sélectionne ensuite le son sur le PC, sans transmettre à la synthèse le résultat de l’action, la phrase personnalisée, le mot déclencheur ou les jauges.

## Deuxième écran et confidentialité

Le choix le plus prudent est un écran local étendu, tactile ou non. Dans Cockpit, actualise les écrans, sélectionne le moniteur, puis ouvre les jauges. Lira Deck possède aussi ses propres fenêtres locales.

**Écran réseau expérimental.** La qualification d’un autre PC comme périphérique local du même joueur reste à confirmer avec RSI. Dans l’attente, utilise le mode réseau uniquement avec la simulation. Le partage peut aussi projeter les mesures du jeu si tu l’actives en cours de connexion. Une image contient des données lisibles. Les convertir en image ne constitue pas une autorisation de transfert.

1. Utilise exclusivement ton réseau privé de confiance et tes écrans personnels. N’ouvre pas de port sur le routeur. N’utilise pas de tunnel, de redirection Internet ou de réseau public. Le serveur est arrêté par défaut. Aucun partage par USB.
2. Sous **Écran réseau · Jauges et cockpit par URL**, choisis l’IPv4 privée du PC et **Jauges seules** (par défaut) ou **Jauges + cockpit N**. Sélectionne ensuite **Activer le partage réseau**. Le navigateur reçoit une page HTTPS sur le port 2944. Le QR code contient seulement son adresse. Vérifie l’empreinte SHA-256 du certificat temporaire dans le navigateur avant toute saisie. Si elle diffère ou si tu ne peux pas la vérifier, ferme la page.
3. Saisis le code d’association à huit chiffres valable cinq minutes et une seule fois. Compare l’identifiant sur les deux écrans, puis confirme personnellement le bon écran sous deux minutes. Les invitations sont individuelles. Limite de huit écrans. Actualiser le même onglet reprend la demande ou l’écran confirmé et sa page. Le navigateur conserve un jeton de session, l’identifiant court et le numéro de page dans le stockage de cet onglet. Le code à usage unique et la phrase du jeu n’y sont jamais enregistrés. Si le navigateur bloque ce stockage, il faudra réassocier l’écran après actualisation.
4. Dans le navigateur, **Jauges** affiche les six instruments. Si le PC l’autorise, **Cockpit N** affiche le profil **Jeu local** enregistré pour ce numéro, même en simulation. Les flèches changent la page de cet écran uniquement. Sur le PC, choisis **Fixer la page** pour affecter une page à cet appareil, ou **Navigation libre** pour rendre la main au navigateur. L’affectation dure le temps de l’association. **Immersion** masque la navigation, **☰** ou **Échap** la rétablit. Le délai en ms mesure le temps jusqu’à réception des en-têtes HTTP, hors décodage et traitement du jeu. Par défaut les boutons servent de voyants. Les images peuvent révéler les mesures, les alertes, les noms de pages et les libellés personnalisés. Vérifie ces textes avant de partager. Les illustrations personnelles sont exclues. Un écran peut la photographier ou l’enregistrer. La phrase et les identifiants des actions restent sur le PC de jeu. Ne partage jamais ces images avec des tiers.
5. **Commandes réseau expérimentales**. Dans le jeu, active **Game Telemetry Actions**. Sur le PC hôte, associe une action du catalogue à un poussoir ou un levier visible et dégagé, enregistre le profil **Jeu local** du cockpit partagé puis reviens en **Pilotage**. Dans **Écran réseau**, vérifie l’identifiant de l’écran confirmé. Clique sur **Activer l’API et autoriser cet écran** pour activer les commandes API locales et les autoriser sur cet écran uniquement parmi les écrans réseau. Si elles sont déjà actives sur le PC, choisis **Autoriser les actions sur cet écran**. La simulation reste en lecture seule. Le navigateur reçoit les zones tactiles et un jeton éphémère. Appuie sur un bouton encadré **API** pour envoyer une demande. Aucun raccourci clavier, maintien ou renvoi automatique. Les voyants, capots, sélecteurs et molettes restent inactifs à distance. En cas de doute sur le résultat, vérifie dans le jeu avant tout nouvel appui.
6. Autorise uniquement ton propre navigateur de confiance. Un logiciel qui contrôle ce navigateur pourrait aussi envoyer des demandes autorisées. **Retirer les actions** remet cet écran en lecture seule. Un verrouillage global, une perte du flux ou une nouvelle session nécessitent une nouvelle autorisation. Une image illisible ou une coupure brève déclenche une nouvelle tentative de lecture. Si le rendu du cockpit se bloque, Lira le relance sans modifier l’association. Une image assombrie portant la mention **Image figée** est temporairement conservée avec les boutons désactivés. Une perte de télémétrie efface les mesures. En cas de perte durable l’image disparaît pour éviter toute mesure trompeuse.
7. Révoque un écran ou arrête le partage dans Cockpit. Une coupure peut prendre un court délai à effacer l’image dans le navigateur. Ferme aussi les onglets. Après 15 minutes sans requête pour un écran autorisé, il doit être réassocié. Durée maximale du serveur de huit heures. Changer de source ou arrêter la connexion ferme le serveur.

## Données et suppression

Lira garde en mémoire les mesures courantes et jusqu’à deux minutes d’historique de carburant pour les instruments. Le réseau facultatif conserve en mémoire une image récente par vue active, les adresses locales des écrans, les identifiants, codes, jetons et certificats nécessaires à la session. Fermer Lira termine les sessions. Le navigateur peut garder l’adresse dans son historique. Efface ses données de site pour la supprimer.

Les dispositions, images choisies et préférences sont stockées localement. Le modèle de véhicule peut être conservé si tu l’associes à un profil. Dissocie-le ou supprime ce profil dans le Deck. Les exports de disposition omettent les images, mesures, commandes et associations de modèle. Vérifie tes libellés avant de partager un fichier. Pour effacer l’ensemble des données locales de Lira, ferme l’application et supprime son dossier de données utilisateur après sauvegarde des éléments à garder. Cela efface aussi tes conversations et réglages. Les sauvegardes et exports déjà créés sont à supprimer séparément.

## Migration du chat

La bêta **Groupes** est retirée. Si un groupe était actif, Lira sélectionne le premier personnage disponible. Les anciennes conversations de groupe ne sont plus proposées dans l’interface. Elles restent stockées localement et figurent dans l’export complet. Conserve cet export en lieu sûr car il contient aussi les clés des services configurés en clair.

Pour changer la touche micro, ouvre **Réglages → Micro → Modifier**, presse ta combinaison puis choisis **Enregistrer**. Vérifie que le raccourci est indiqué comme actif. Il n’envoie aucune touche au jeu.

## Assistance et confidentialité

Le point de contact public du projet est https://github.com/Anthanaab/LiraOS/issues pour les questions générales d’assistance ou de confidentialité. N’y publie aucune donnée personnelle, capture de session, adresse réseau, phrase, code, secret ou détail de sécurité. Le canal privé du responsable reste à confirmer. N’envoie aucun élément confidentiel en attendant.

## Question à clarifier avec CIG

Le navigateur d’un second PC personnel dédié au simulateur, sur le même réseau privé, est-il un périphérique local autorisé pour afficher les instruments et transmettre un appui du joueur vers une action officielle du catalogue ?

## Références

- Conditions de développement RSI, notamment sections 1 à 5 — https://raw.githubusercontent.com/cig-oss/starcitizen-sdk/sc-5.0.4/LICENSES/LicenseRef-StarCitizen-Developer-Terms.txt
- Interface de télémétrie — https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/
- Règles de conduite — https://support.robertsspaceindustries.com/hc/en-us/articles/4409491235351-Rules-of-Conduct
