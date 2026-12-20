#!/usr/bin/env node
/**
 * Test des projets contre la vraie base.
 *
 *   node --env-file=.env.local scripts/projects-db-test.mjs
 *
 * Le script ne crée que des brouillons, invisibles du site même si un build
 * part pendant le test, et les supprime — même en cas d'échec. La mise sur le
 * site est vérifiée par ses refus.
 */
import { getPool } from '../api/_lib/db.js';
import {
  createProject,
  deleteProject,
  getProject,
  getProjectImage,
  listProjects,
  refusalForSite,
  updateProject,
  validateProjectInput,
} from '../api/_lib/projects-admin.js';
import { getFileInfo, saveFile } from '../api/_lib/files-admin.js';
import { readSiteFile } from '../src/lib/files.js';
import { listOnSite } from '../src/lib/projects.js';
import { closePool } from '../src/lib/db.js';

let passed = 0;
let failed = 0;
const created = [];
/** Jamais `cv` : le test ne doit pas toucher au vrai. */
const TEST_FILE = 'essai-a-supprimer';

function check(label, condition, detail = '') {
  if (condition) passed += 1;
  else failed += 1;
  console.log(`  ${condition ? '✓' : '✗'} ${label}${condition || !detail ? '' : ` — ${detail}`}`);
}

const create = async (input) => {
  const project = await createProject(validateProjectInput(input).values);
  created.push(project.id);
  return project;
};
const image = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 test')]);

try {
  console.log('\nProjets en base\n');
  const before = (await listOnSite()).map(({ card, rev }) => `${card.id}:${rev}`).join();

  const first = await create({ name: 'Essai à supprimer', tools: ['Node'], body: '# Long' });
  check('un projet naît brouillon', first.on_site === false);
  check('son ancre vient du nom', first.slug.startsWith('essai-a-supprimer'), first.slug);
  const second = await create({ name: 'Essai à supprimer' });
  check('deux projets de même nom ont deux ancres', second.slug !== first.slug);
  check('une ancre de la page est évitée', (await create({ name: 'Contact' })).slug !== 'contact');

  const renamed = await updateProject(first, validateProjectInput({ name: 'Essai renommé' }).values);
  check("l'ancre d'un brouillon suit son nom", renamed.slug.startsWith('essai-renomme'), renamed.slug);
  check('le texte long est conservé', renamed.body === '# Long');

  const pictured = await updateProject(renamed, validateProjectInput({ image: image.toString('base64'), image_top: 0.4 }).values);
  check("l'image est rendue à l'octet près", (await getProjectImage(first.id)).data.equals(image));
  check('la liste ne transporte pas l’image', !('image' in (await listProjects())[0]));
  check("l'empreinte est la même en liste et en détail",
    (await listProjects()).find((p) => p.id === first.id).rev === (await getProject(first.id)).rev);

  const refusal = await refusalForSite(pictured, { on_site: true });
  check('un projet incomplet est refusé sur le site', /une phrase courte, un lien/.test(refusal ?? ''), refusal);
  const bypass = await getPool()
    .query('update projects set on_site = true where id = $1', [first.id])
    .then(() => false, () => true);
  check('la base le refuse aussi', bypass);

  const after = (await listOnSite()).map(({ card, rev }) => `${card.id}:${rev}`).join();
  check('le site ne voit rien de tout cela', before === after);

  console.log('\nFichiers du site\n');
  const pdf = Buffer.from('%PDF-1.7 essai');
  check('un fichier jamais remplacé est absent', (await getFileInfo(TEST_FILE)) === null);
  const info = await saveFile(TEST_FILE, 'essai.pdf', pdf);
  check('le fichier est rendu à l’octet près', (await readSiteFile(TEST_FILE)).equals(pdf));
  check('sa taille est connue', Number(info.size) === pdf.length);
  const replaced = await saveFile(TEST_FILE, 'essai-2.pdf', Buffer.from('%PDF-1.7 autre'));
  check('un remplacement change l’empreinte', replaced.hash !== info.hash && replaced.name === 'essai-2.pdf');
} catch (error) {
  console.error(`\n✗ erreur : ${error.message}`);
  failed += 1;
} finally {
  for (const id of created) {
    if (!(await deleteProject(id).catch(() => false))) {
      failed += 1;
      console.error(`  ⚠ à supprimer à la main : delete from projects where id = ${id}`);
    }
  }
  await getPool().query('delete from site_files where key = $1', [TEST_FILE]);
  await getPool().end();
  await closePool();
}

console.log(`\n${passed} réussi(s), ${failed} échoué(s)\n`);
process.exit(failed > 0 ? 1 : 0);
