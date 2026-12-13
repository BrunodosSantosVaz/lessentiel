import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const require = createRequire(join(root, 'package.json'));
const { chromium } = require('playwright');
const extension = join(root, 'entrega', 'lessentiel-v0.1.1-universal');
const zip = await readFile(extension + '.zip');
assert.equal(createHash('sha256').update(zip).digest('hex'), 'c3884823e976df48f05f68125be3d04ec5796ee4e8b1cda4b9f49313e56083b9');
const manifest = JSON.parse(await readFile(join(extension, 'manifest.json'), 'utf8'));
assert.equal(manifest.version, '0.1.1');
assert.equal(manifest.name, 'L’Essentiel');
if (process.argv.includes('--verificar')) {
  console.log('Pacote estável 0.1.1 e Playwright encontrados. Capturas exigem a execução do navegador.');
  process.exit(0);
}

let desktop = join(homedir(), 'Área de trabalho');
try {
  const config = await readFile(join(homedir(), '.config', 'user-dirs.dirs'), 'utf8');
  const configured = config.match(/^XDG_DESKTOP_DIR="([^"]+)"/m)?.[1];
  if (configured) desktop = configured.replace('$HOME', homedir());
} catch { /* Use the local Portuguese desktop name when no XDG file exists. */ }
const output = join(desktop, 'L-Essentiel — Chrome Web Store');
await mkdir(output, { recursive: true });
await cp(join(here, 'materiais'), output, { recursive: true });
for (const folder of ['01-capturas-localizadas/pt-BR', '02-capturas-globais']) {
  await mkdir(join(output, folder), { recursive: true });
}

const text = {
  'pt-BR': {
    title: 'A arte de ler com calma',
    intro: 'Uma boa leitura começa quando encontramos espaço para prestar atenção. Entre notícias, documentos e ideias, vale a pena escolher um ritmo que permita compreender o texto e aproveitar o caminho.',
    headings: ['Um espaço para suas ideias', 'Encontre o seu ritmo', 'Os detalhes que importam', 'Leitura no seu tempo'],
    paragraphs: [
      'A leitura é uma conversa silenciosa. Cada parágrafo acrescenta uma perspectiva, desperta uma pergunta ou aproxima uma ideia de outra. Quando a apresentação é confortável, sobra mais atenção para aquilo que realmente queremos entender.',
      'Uma fonte agradável, margens equilibradas e um espaçamento generoso ajudam a acompanhar textos longos. Pequenos ajustes fazem diferença: o importante é encontrar uma combinação que respeite seus olhos e sua maneira de ler.',
      'Não existe uma velocidade certa para todos os textos. Algumas páginas convidam à descoberta rápida; outras pedem uma pausa. Voltar a uma seção, consultar o índice e reler uma passagem também fazem parte da experiência.',
      'Uma citação merece respirar. Uma lista organiza os próximos passos. Os títulos apresentam o mapa das ideias. Preservar essa estrutura ajuda a compreender o conteúdo, com uma apresentação que deixa cada elemento cumprir seu papel.',
      'Ler com calma não exige abandonar a tecnologia. Podemos escolher ferramentas que diminuam as distrações e devolvam o controle ao leitor. A intenção é simples: abrir um texto, ajustar o ambiente e ficar com o essencial.'
    ],
    quote: 'Prestar atenção também é uma forma de escolher o que merece o nosso tempo.',
    list: ['Escolha uma apresentação confortável.', 'Explore os títulos e encontre seu ponto de partida.', 'Leia no ritmo que fizer sentido para você.']
  },
  en: {
    title: 'The art of reading slowly',
    intro: 'A good reading experience starts with room to pay attention. Between articles, documents and ideas, it helps to choose a pace that lets us understand the text and enjoy the journey.',
    headings: ['Make room for your ideas', 'Find your own pace', 'The details that matter', 'Reading on your terms'],
    paragraphs: [
      'Reading is a quiet conversation. Each paragraph offers a perspective, raises a question or connects one idea with another. A comfortable presentation leaves more attention for the things we actually want to understand.',
      'A pleasant typeface, balanced margins and generous spacing make long articles easier to follow. Small adjustments can make a difference. Find a combination that respects your eyes and the way you like to read.',
      'There is no single right speed for every text. Some pages invite a quick discovery; others deserve a pause. Returning to a section, checking the contents and reading a passage again are all part of the experience.',
      'A quotation deserves room to breathe. A list can organise the next steps. Headings provide a map of the ideas. Preserving that structure helps the reader understand the content and gives each element a clear purpose.',
      'Reading slowly does not mean leaving technology behind. We can choose tools that reduce distractions and put readers in control. The intention is simple: open a text, adjust the setting and keep what matters.'
    ],
    quote: 'Paying attention is also a way of choosing what deserves our time.',
    list: ['Choose a comfortable presentation.', 'Explore the headings and find your starting point.', 'Read at a pace that makes sense for you.']
  }
};
function article(locale) {
  const t = text[locale];
  return `<article><h1>${t.title}</h1><p>${t.intro}</p><h2>${t.headings[0]}</h2><p>${t.paragraphs[0]}</p><h3>${t.headings[1]}</h3><p>${t.paragraphs[1]}</p><blockquote><p>${t.quote}</p></blockquote><h2>${t.headings[2]}</h2><p>${t.paragraphs[2]}</p><ul>${t.list.map(item => `<li>${item}</li>`).join('')}</ul><h2>${t.headings[3]}</h2><p>${t.paragraphs[3]}</p><p>${t.paragraphs[4]}</p></article>`;
}
function jpegSize(buffer) {
  assert.equal(buffer.readUInt16BE(0), 0xffd8);
  let offset = 2;
  while (offset < buffer.length) {
    assert.equal(buffer[offset], 0xff);
    const marker = buffer[offset + 1];
    const length = buffer.readUInt16BE(offset + 2);
    if ([0xc0, 0xc1, 0xc2].includes(marker)) {
      return { bits: buffer[offset + 4], height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7), channels: buffer[offset + 9] };
    }
    offset += length + 2;
  }
  throw new Error('Dimensões JPEG não encontradas.');
}

const profile = await mkdtemp(join(tmpdir(), 'lessentiel-capturas-'));
let context;
try {
  context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium', headless: true,
    viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1,
    locale: 'pt-BR', colorScheme: 'light',
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`]
  });
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
  // Extension URL.origin may be null in URL implementations: retain protocol and host.
  const extensionURL = new URL(worker.url());
  const baseURL = `${extensionURL.protocol}//${extensionURL.host}`;
  const page = await context.newPage();
  const save = async (folder, name) => {
    const path = join(output, folder, name + '.jpg');
    const bytes = await page.screenshot({ path, type: 'jpeg', quality: 96, fullPage: false, animations: 'disabled' });
    assert.deepEqual(jpegSize(bytes), { bits: 8, height: 800, width: 1280, channels: 3 });
    console.log('Criada:', path);
  };
  for (const locale of ['pt-BR', 'en']) {
    const folder = locale === 'pt-BR' ? '01-capturas-localizadas/pt-BR' : '02-capturas-globais';
    for (const [theme, name] of [['light', '01-leitura-e-indice'], ['sepia', '02-tema-sepia'], ['dark', '03-tema-escuro']]) {
      await worker.evaluate(async ({ locale, theme }) => {
        await chrome.storage.local.set({ automaticLocalFiles: false, readerPreferences: { language: locale, theme, font: 'Literata', fontSize: 20, width: 760, widthMode: 'custom', widthPercent: 100, lineHeight: 1.65, alignment: 'left', speed: 3, showImages: false } });
      }, { locale, theme });
      await page.goto(`${baseURL}/pdf.html`);
      await page.locator('#open-pdf').waitFor();
      // Original fictional article, rendered with the unmodified released reader bundle.
      // Extension-origin demonstration avoids requesting access to a real website or private file.
      await page.evaluate(({ html, title, locale }) => {
        document.title = title;
        document.documentElement.lang = locale;
        document.body.innerHTML = html;
      }, { html: article(locale), title: text[locale].title, locale });
      await page.addScriptTag({ url: `${baseURL}/content-scripts/reader.js` });
      const host = page.locator('[data-leitor-limpo-host]');
      await host.locator('article').waitFor({ timeout: 15000 });
      await page.waitForFunction(() => document.querySelector('[data-leitor-limpo-host]')?.dataset.fonts === 'ready');
      if (theme === 'light') {
        await page.getByRole('button', { name: locale === 'en' ? 'Contents' : 'Índice', exact: true }).click();
        await host.locator('nav').waitFor();
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(500);
      await save(folder, name);
    }
    await page.goto(`${baseURL}/options.html`);
    await page.locator('#app-version').filter({ hasText: '0.1.1' }).waitFor();
    await page.waitForTimeout(400);
    await save(folder, '04-preferencias');
  }
  console.log('\nArquivos prontos na Área de Trabalho:\n' + output);
} finally {
  await context?.close();
  await rm(profile, { recursive: true, force: true });
}
