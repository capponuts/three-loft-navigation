# Se déplacer dans un loft Three.js

Dans mon loft 3D, un clic au sol indique où le personnage doit marcher. Si une table coupe le trajet, le personnage doit en faire le tour. Ce module TypeScript extrait de la scène calcule les étapes du déplacement sans charger de modèle 3D.

## Le trajet autour d’une table

```text
          A ─────────── B
         ╱ ┌──────────┐  ╲
 Départ ●  │  Table   │   ● Arrivée
           └──────────┘
```

[Le calcul](navigation.ts) travaille sur le plan XZ. Il ramène d’abord le clic dans la pièce puis cherche une position libre à proximité si le clic tombe dans un meuble. Si le chemin direct est bloqué, il relie les coins visibles et utilise l’algorithme de Dijkstra pour choisir un trajet court sur ce graphe.

La fonction `routeAround` renvoie les points à parcourir, destination comprise. Un tableau vide indique qu’aucun trajet n’a été trouvé. Les obstacles sont des rectangles alignés sur les axes. Pour un personnage large, prévoir sa marge dans les dimensions des obstacles.

## Reproduire les quatre scénarios

Avec npm et Bun installés, lancer `npm ci` puis `npm test`. [Les tests](navigation.test.ts) couvrent le trajet direct, le détour, le clic dans un meuble et le cas d’un mur infranchissable. Aucun navigateur requis.
