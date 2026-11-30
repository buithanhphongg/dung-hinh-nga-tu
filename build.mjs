import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('./', import.meta.url);
const mimeTypes = {
  'index.html': 'text/html',
  'styles.css': 'text/css',
  'app.mjs': 'text/javascript',
  'scenes.mjs': 'text/javascript',
};
const read = path => readFile(new URL(path, root), 'utf8');
const assets = Object.fromEntries(await Promise.all(Object.entries(mimeTypes).map(async ([file, type]) => [
  '/' + file,
  { type: type + '; charset=utf-8', body: await read('public/' + file) },
])));

const [questions, previousTheory, assessment, worker] = await Promise.all([
  read('questions.mjs'), read('previous-theory.mjs'), read('assessment.mjs'), read('worker.mjs'),
]);
const assessmentImports = /^import \{ questions \} from "\.\/questions\.mjs";\r?\nimport \{ previousTheory \} from "\.\/previous-theory\.mjs";\r?\n/;
const workerImports = /^import \{ assessment, ClientError, parsePlayer, playerCookie \} from "\.\/assessment\.mjs";\r?\nimport \{ assets \} from "\.\/web-assets\.mjs";\r?\n/;
if (!assessmentImports.test(assessment) || !workerImports.test(worker)) {
  throw new Error('Update the build when the Worker dependencies change.');
}

const target = new URL('dist/server/', root);
await mkdir(target, { recursive: true });
await writeFile(new URL('index.js', target), [
  questions,
  previousTheory,
  assessment.replace(assessmentImports, ''),
  'const assets = ' + JSON.stringify(assets) + ';',
  worker.replace(workerImports, ''),
].join('\n'));
