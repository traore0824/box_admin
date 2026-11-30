// Traduction en langage clair des valeurs brutes renvoyées par Google
// Analytics (canaux, sources, événements…), pour une lecture non technique.

export type GAKind =
  | 'channel'
  | 'source'
  | 'medium'
  | 'event'
  | 'device'
  | 'platform'
  | 'country'
  | 'language'
  | 'screen'

const CHANNELS: Record<string, string> = {
  'Organic Search': 'Recherche Google (gratuit)',
  'Paid Search': 'Publicité Google',
  Direct: 'Accès direct (lien ou app ouverte)',
  'Organic Social': 'Réseaux sociaux (gratuit)',
  'Paid Social': 'Publicité sur les réseaux sociaux',
  Referral: 'Lien depuis un autre site',
  Email: 'E-mail',
  'Organic Video': 'Vidéo (YouTube…)',
  'Paid Video': 'Publicité vidéo',
  Display: 'Bannières publicitaires',
  'Cross-network': 'Publicité Google (multi-réseaux)',
  'Organic Shopping': 'Google Shopping',
  'Mobile Push Notifications': 'Notifications',
  SMS: 'SMS',
  Affiliates: 'Partenaires',
  Unassigned: 'Non identifié',
}

const SOURCES: Record<string, string> = {
  '(direct)': 'Accès direct',
  'google-play': 'Play Store',
  google: 'Google',
  'm.facebook.com': 'Facebook',
  'l.facebook.com': 'Facebook',
  'lm.facebook.com': 'Facebook',
  'facebook.com': 'Facebook',
  facebook: 'Facebook',
  fb: 'Facebook',
  'instagram.com': 'Instagram',
  'l.instagram.com': 'Instagram',
  ig: 'Instagram',
  'whatsapp.com': 'WhatsApp',
  'l.wl.co': 'WhatsApp',
  whatsapp: 'WhatsApp',
  'tiktok.com': 'TikTok',
  tiktok: 'TikTok',
  'youtube.com': 'YouTube',
  'linkedin.com': 'LinkedIn',
  'lnkd.in': 'LinkedIn',
  't.co': 'X (Twitter)',
  bing: 'Bing',
  boxbg: 'Lien de parrainage BOX',
  'apps.apple.com': 'App Store',
}

const MEDIUMS: Record<string, string> = {
  '(none)': '—',
  '(not set)': '—',
  organic: 'Gratuit',
  referral: 'Lien',
  cpc: 'Publicité',
  ppc: 'Publicité',
  paid: 'Publicité',
  social: 'Réseau social',
  email: 'E-mail',
  sms: 'SMS',
  push: 'Notification',
}

const EVENTS: Record<string, string> = {
  session_start: 'Visite commencée',
  first_visit: 'Première visite du site',
  first_open: "Première ouverture de l'app",
  page_view: 'Page vue',
  screen_view: 'Écran vu',
  user_engagement: 'Utilisation active',
  scroll: 'Lecture de la page (défilement)',
  click: 'Clic vers un autre site',
  login: 'Connexion',
  sign_up: 'Inscription',
  app_remove: "Désinstallation de l'app",
  app_update: "Mise à jour de l'app",
  app_clear_data: "Données de l'app effacées",
  app_exception: "Plantage de l'app",
  os_update: 'Mise à jour du téléphone',
  notification_receive: 'Notification reçue',
  notification_open: 'Notification ouverte',
  notification_dismiss: 'Notification ignorée',
  notification_foreground: 'Notification reçue (app ouverte)',
  form_start: 'Formulaire commencé',
  form_submit: 'Formulaire envoyé',
  view_search_results: 'Recherche effectuée',
  file_download: 'Téléchargement de fichier',
  video_start: 'Vidéo lancée',
  video_progress: 'Vidéo regardée en partie',
  video_complete: 'Vidéo regardée en entier',
  dynamic_link_first_open: 'Ouverture via un lien de partage',
  dynamic_link_app_open: 'App ouverte via un lien',
  in_app_purchase: 'Achat dans l’app',
  purchase: 'Achat',
}

const DEVICES: Record<string, string> = {
  mobile: 'Téléphone',
  desktop: 'Ordinateur',
  tablet: 'Tablette',
  smarttv: 'Télévision',
}

const PLATFORMS: Record<string, string> = {
  web: 'Site web',
  Android: 'App Android',
  iOS: 'App iPhone',
}

const COUNTRIES: Record<string, string> = {
  Benin: 'Bénin',
  Togo: 'Togo',
  Nigeria: 'Nigeria',
  Niger: 'Niger',
  'Burkina Faso': 'Burkina Faso',
  "Côte d’Ivoire": "Côte d'Ivoire",
  "Côte d'Ivoire": "Côte d'Ivoire",
  Senegal: 'Sénégal',
  Mali: 'Mali',
  Ghana: 'Ghana',
  Cameroon: 'Cameroun',
  Gabon: 'Gabon',
  Guinea: 'Guinée',
  Congo: 'Congo',
  'Congo - Kinshasa': 'RD Congo',
  'Congo - Brazzaville': 'Congo',
  Morocco: 'Maroc',
  Tunisia: 'Tunisie',
  Algeria: 'Algérie',
  France: 'France',
  Belgium: 'Belgique',
  Switzerland: 'Suisse',
  Germany: 'Allemagne',
  Spain: 'Espagne',
  Italy: 'Italie',
  Netherlands: 'Pays-Bas',
  Ireland: 'Irlande',
  'United Kingdom': 'Royaume-Uni',
  'United States': 'États-Unis',
  Canada: 'Canada',
  China: 'Chine',
  India: 'Inde',
  Singapore: 'Singapour',
  'United Arab Emirates': 'Émirats arabes unis',
}

const LANGUAGES: Record<string, string> = {
  French: 'Français',
  English: 'Anglais',
  Spanish: 'Espagnol',
  Portuguese: 'Portugais',
  German: 'Allemand',
  Arabic: 'Arabe',
  Chinese: 'Chinois',
  Italian: 'Italien',
}

const EMPTY = new Set(['(not set)', '(none)', '(other)', ''])

function fallback(s: string) {
  // « deposit_success » -> « Deposit success »
  const t = s.replace(/_/g, ' ').trim()
  return t ? t[0].toUpperCase() + t.slice(1) : s
}

/** Libellé lisible pour une valeur Google Analytics. */
export function humanize(value: unknown, kind?: GAKind): string {
  const s = value === null || value === undefined ? '' : String(value)
  if (EMPTY.has(s)) return s === '(other)' ? 'Autres' : 'Non identifié'
  switch (kind) {
    case 'channel':
      return CHANNELS[s] ?? s
    case 'source':
      return SOURCES[s] ?? SOURCES[s.replace(/^www\./, '')] ?? s.replace(/^www\./, '')
    case 'medium':
      return MEDIUMS[s] ?? s
    case 'event':
      return EVENTS[s] ?? fallback(s)
    case 'device':
      return DEVICES[s] ?? s
    case 'platform':
      return PLATFORMS[s] ?? s
    case 'country':
      return COUNTRIES[s] ?? s
    case 'language':
      return LANGUAGES[s] ?? s
    default:
      return s === '(direct)' ? 'Accès direct' : s
  }
}
