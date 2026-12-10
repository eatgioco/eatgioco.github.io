// O nome do produto vive SÓ aqui. É também o nome do projeto na Cloudflare Pages, de onde
// vem o endereço do site (https://{nome}.pages.dev) e o dos ensaios (https://*.{nome}.pages.dev).
// Usam-no o Worker das faturas (importa este ficheiro) e o Jarvis (copia-o no deploy).
export const PRODUCT_NAME = 'backhouse-os';
export const SITE_HOST = PRODUCT_NAME + '.pages.dev';
export const SITE_ORIGIN = 'https://' + SITE_HOST;

const PREVIEW_ORIGIN = new RegExp('^https://[a-z0-9-]+\\.' + SITE_HOST.replace(/\./g, '\\.') + '$');

// O site e os ensaios dos ramos (um só nível de subdomínio).
export function isSiteOrigin(origin) {
  return origin === SITE_ORIGIN || PREVIEW_ORIGIN.test(origin || '');
}
