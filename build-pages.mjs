import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('./', import.meta.url);
const output = new URL('docs/', root);
await mkdir(output, { recursive: true });

const files = ['public/index.html', 'public/styles.css', 'public/app.mjs', 'public/scenes.mjs',
  'questions.mjs', 'previous-theory.mjs', 'assessment.mjs', 'pages-api.mjs'];

for (const file of files) {
  let contents = await readFile(new URL(file, root), 'utf8');
  const name = file.split('/').at(-1).replace(/\.mjs$/, '.js');
  if (file === 'public/app.mjs') {
    const transport = /^async function api\(path, body\) \{[\s\S]*?^\}\r?\n/m;
    if (!transport.test(contents)) throw new Error('Cannot locate the HTTP transport in public/app.mjs.');
    contents = "import { api, profileKey } from './pages-api.js';\n" +
      contents.replace(transport, '').replaceAll("'completion-name'", 'profileKey');
  }
  if (file === 'assessment.mjs') {
    contents += '\nexport { assessmentId, previousId, attemptView, validChoice, randomHex, totalQuestions };\n';
  }
  if (file === 'public/index.html') contents = contents.replace('src="app.mjs"', 'src="app.js"');
  if (file.endsWith('.mjs')) contents = contents.replace(/(from ['"]\.\/[^'"]+)\.mjs(['"])/g, '$1.js$2');
  await writeFile(new URL(name, output), contents);
}
await writeFile(new URL('.nojekyll', output), '');
