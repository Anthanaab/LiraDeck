# LiraOS et Lira Deck · notice avant installation

## Version de test réservée à la vérification

LiraOS est un projet indépendant, gratuit et non officiel. Il est compatible avec Star Citizen. Ni Roberts Space Industries (RSI) ni Cloud Imperium Games (CIG) ne l’approuvent ou ne le prennent en charge. Aucun achat, publicité, abonnement ou don ne conditionne les fonctions de Lira Deck. Le jeu nécessite ses propres droits d’accès. Les fournisseurs externes facultatifs de l’assistant général ont leurs propres tarifs. Le cockpit fonctionne sans leur concours.

Cette version de test n’a pas été approuvée par CIG. Pour les essais, utilise **Cockpit → En vol**, jeu fermé. La 0.1.38 et les versions précédentes distribuées séparément conservent leurs anciens comportements. Les contrôles décrits ici ne les modifient pas.

## Usages et limites

- Lira lit sur ce PC les instruments du véhicule du joueur via l’interface officielle locale. Les valeurs sont indicatives, peuvent être lissées et dépendent du jeu. Un tiret indique une donnée manquante. Des données sans progression deviennent périmées après deux secondes.
- La connexion au jeu utilise uniquement 127.0.0.1:2942. Conserve le réglage Local Only. La phrase de télémétrie reste en mémoire durant la connexion. Ne saisis jamais le mot de passe de ton compte. Déconnecte le jeu dans Lira pour arrêter le flux. Renouvelle la phrase dans les options du jeu si elle a été exposée.
- Les commandes sont verrouillées au démarrage. Seuls le train d’atterrissage et le ping simple peuvent être affectés après autorisation explicite pour la session, si le jeu les propose. Chaque appui direct sur le Deck local peut transmettre une demande. Aucune répétition, commande vocale de jeu, frappe clavier ou action automatique. Verrouille les commandes pour les révoquer immédiatement. Boucliers, énergie et circuits restent en lecture seule en jeu.
- Les anciennes liaisons doivent être recréées. Les raccourcis vocaux d’envoi de touches sont retirés pour toutes les applications. La dictée et le raccourci du micro restent disponibles. Aucun modèle IA ni moteur de synthèse vocale ne reçoit les jauges. La voix et le chat généraux peuvent envoyer les propos que tu leur fournis aux services configurés. Ne leur dicte pas de secret ou de relevé.

## Deuxième écran et confidentialité

Le choix le plus prudent est un écran local étendu, tactile ou non. Dans Cockpit, actualise les écrans, sélectionne le moniteur, puis ouvre les jauges. Lira Deck possède aussi ses propres fenêtres locales.

**Écran réseau expérimental.** La qualification d’un autre PC comme périphérique local du même joueur reste à confirmer avec RSI. Dans l’attente, utilise le mode réseau uniquement avec la simulation. Le prototype peut aussi projeter les mesures du jeu si tu l’actives en cours de connexion. Une image contient des données lisibles. Les convertir en image ne constitue pas une autorisation de transfert.

1. Utilise exclusivement ton réseau privé de confiance et tes écrans personnels. N’ouvre pas de port sur le routeur. N’utilise pas de tunnel, de redirection Internet ou de réseau public. Le serveur est arrêté par défaut. Aucun partage par USB.
2. Sous **Écran réseau · Jauges par URL**, choisis l’IPv4 privée du PC puis **Activer le partage réseau**. Le navigateur reçoit une page HTTPS sur le port 2944. Le QR code contient seulement son adresse. Vérifie l’empreinte SHA-256 du certificat temporaire dans le navigateur avant toute saisie. Si elle diffère ou si tu ne peux pas la vérifier, ferme la page.
3. Saisis le code d’association à huit chiffres valable cinq minutes et une seule fois. Compare l’identifiant sur les deux écrans, puis confirme personnellement le bon écran sous deux minutes. Les invitations sont individuelles. Limite de huit écrans.
4. Seule l’image des six instruments est projetée, avec leur état de simulation ou de lecture seule. Elle peut révéler les deux niveaux de carburant, le boost, la vitesse, le cap et l’altitude. Un écran peut la photographier ou l’enregistrer. Le navigateur ne reçoit ni phrase de télémétrie, ni flux gRPC, ni commandes. Ne partage jamais ces images avec des tiers.
5. Révoque un écran ou arrête le partage dans Cockpit. Une coupure peut prendre un court délai à effacer l’image dans le navigateur. Ferme aussi les onglets. Après 15 minutes sans requête pour un écran autorisé, il doit être réassocié. Durée maximale du serveur de huit heures. Changer de source ou arrêter la connexion ferme le serveur.

## Données et suppression

Lira garde en mémoire les mesures courantes et jusqu’à deux minutes d’historique de carburant pour les instruments. Le réseau facultatif conserve en mémoire une image récente, les adresses locales des écrans, les identifiants, codes, jetons et certificats nécessaires à la session. Fermer Lira termine les sessions. Le navigateur peut garder l’adresse dans son historique. Efface ses données de site pour la supprimer.

Les dispositions, images choisies et préférences sont stockées localement. Le modèle de véhicule peut être conservé si tu l’associes à un profil. Dissocie-le ou supprime ce profil dans le Deck. Les exports de disposition omettent les images, mesures, commandes et associations de modèle. Vérifie tes libellés avant de partager un fichier. Pour effacer l’ensemble des données locales de Lira, ferme l’application et supprime son dossier de données utilisateur après sauvegarde des éléments à garder. Cela efface aussi tes conversations et réglages. Les sauvegardes et exports déjà créés sont à supprimer séparément.

## Assistance et confidentialité

Le point de contact public du projet est https://github.com/Anthanaab/LiraOS/issues pour les questions générales d’assistance ou de confidentialité. N’y publie aucune donnée personnelle, capture de session, adresse réseau, phrase, code, secret ou détail de sécurité. Le canal privé du responsable reste à confirmer avant diffusion. N’envoie aucun élément confidentiel en attendant.

## Références

- Conditions de développement RSI, notamment sections 1 à 5 — https://raw.githubusercontent.com/cig-oss/starcitizen-sdk/sc-5.0.4/LICENSES/LicenseRef-StarCitizen-Developer-Terms.txt
- Interface de télémétrie — https://developers.robertsspaceindustries.com/sc/sdk/5.0.0/telemetry/
- Règles de conduite — https://support.robertsspaceindustries.com/hc/en-us/articles/4409491235351-Rules-of-Conduct
