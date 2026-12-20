import mdx from '@astrojs/mdx';
import { defineConfig } from 'astro/config';

export default defineConfig({
  integrations: [mdx()],
  trailingSlash: 'always',
  // Los snippets se colorean con <Code>; el Markdown no lleva bloques de código.
  markdown: { syntaxHighlight: false },
  devToolbar: { enabled: false },
});
