// URL du backend : définie par VITE_API_BASE_URL (.env local ou variables
// d'environnement Vercel). Sans valeur, on reste sur la production.
export const API_BASE_URL: string = (
  import.meta.env.VITE_API_BASE_URL || "https://box.babilonbg.net"
).replace(/\/+$/, "")
