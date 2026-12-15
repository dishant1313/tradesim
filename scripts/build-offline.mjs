import { writeFile } from 'node:fs/promises';
import { build } from 'vite';

// Bundle the presentation and simulator together so file:// needs no server or fonts.
const { output } = await build({
  logLevel: 'error',
  build: {
    write: false,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: {
      input: 'src/main.tsx',
      output: { inlineDynamicImports: true },
    },
  },
});
const script = output.find(item => item.type === 'chunk');
const css = output.find(item => item.type === 'asset' && item.fileName.endsWith('.css'));
if (!script || !css || output.length !== 2) throw new Error('Expected one script and one stylesheet');
const html = `<!doctype html>
<html lang="en" class="dark" data-present>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TradeSim · Equity purchase case study</title>
  <style>${css.source}</style>
</head>
<body class="antialiased">
  <div id="root"></div>
  <script type="module">${script.code.replace(/<\/script/gi, '<\\/script')}</script>
</body></html>`;
await writeFile('TradeSim-Classroom.html', html);
console.log('Created TradeSim-Classroom.html');
