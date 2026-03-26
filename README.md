# SMS Bulk — Frontend React

Interface web pour la plateforme d'envoi SMS groupés.
React 18 / TypeScript / Tailwind CSS v3 / TanStack Query v5

## Stack
- React 18 + TypeScript + Vite
- Tailwind CSS v3 (design system custom)
- TanStack Query (data fetching + cache)
- React Router DOM v6
- React Hook Form + Zod
- Recharts (graphiques), Axios, Lucide React

## Démarrage rapide
```bash
npm install
cp .env.example .env   # VITE_API_URL=http://localhost:3000/api/v1
npm run dev            # → http://localhost:5173
```

## Pages
- **/** — Tableau de bord (KPIs, graphiques, campagnes récentes)
- **/clients** — CRUD + import Excel + export + search
- **/groups** — Gestion groupes avec color picker
- **/sms** — Composer et envoyer une campagne (3 modes)
- **/campaigns** — Liste + détail + rapport livraison CSV
- **/login**, **/register** — Authentification JWT

## Build production
```bash
npm run build   # → ./dist
```
