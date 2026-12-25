# Tests E2E d'une application de notes de frais (Playwright, TypeScript)

Suite de tests de bout en bout sur une petite application de notes de frais, incluse dans le dépôt : un employé saisit une dépense, un manager l'approuve ou la refuse.

**25 scénarios, exécutés sur Chrome desktop et sur un écran mobile émulé (50 tests).**

## Lancer les tests

Prérequis : Node.js 20 ou plus.

```bash
npm ci
npx playwright install chromium
npm test
npm run report
```

Playwright démarre l'application tout seul. Pour l'ouvrir à la main : `npm start`, puis http://localhost:3000 (compte manager de démonstration : `manager@demo.ma` / `demo-manager`).

## Ce qui est testé

| Domaine | Exemples |
|---|---|
| Connexion | connexion, déconnexion, mauvais mot de passe, compte inconnu |
| Règles métier | montants limites (0,01 / 500 / 500,01 / 5000 / 5000,01 MAD), justificatif obligatoire au-delà de 500 MAD |
| Parcours à deux rôles | l'employé saisit, le manager décide, l'employé voit le résultat |
| Droits d'accès | un employé ne peut ni approuver une note, ni voir celles des autres |
| Robustesse | panne du serveur simulée, libellé contenant du HTML, libellé très long sur mobile |
| Accessibilité | contrôles automatiques WCAG A/AA avec axe |

## Choix techniques

- **Données isolées** : chaque test crée son propre employé, ce qui permet l'exécution en parallèle.
- **Connexion par l'API** dans les fixtures : le formulaire est testé une fois, les autres tests vont plus vite.
- **Page Object Model** : les sélecteurs sont regroupés dans `pages/`.
- **Sélecteurs par rôle et par libellé**, plus stables que des classes CSS.
- **Aucun `retry`** : un test instable doit être corrigé, pas masqué.
- **Trace et capture d'écran** conservées en cas d'échec.

## Limites

L'application est une démonstration : ses données restent en mémoire et ses mots de passe ne sont pas chiffrés. Les tests tournent uniquement sur Chromium. Les contrôles axe ne remplacent pas un audit d'accessibilité.
