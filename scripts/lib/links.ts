export interface LinkReport {
  /** Destino → anclas que se le piden. */
  targets: Map<string, Set<string>>;
  /** Anclas internas que no existen en su propia página. */
  broken: string[];
}

export const idsIn = (html: string): Set<string> => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]!));

export const missingAnchors = (html: string, anchors: Set<string>): string[] => {
  const found = idsIn(html);
  return [...anchors].filter((anchor) => !found.has(anchor));
};

/** Reúne los enlaces de varias páginas, para pedir cada destino una sola vez. */
export function collectLinks(pages: { file: string; html: string }[]): LinkReport {
  const targets: LinkReport['targets'] = new Map();
  const broken: string[] = [];
  for (const { file, html } of pages) {
    for (const [, url = ''] of html.matchAll(/(?:data-href|href|src)="([^"]+)"/g)) {
      const [page = '', anchor] = url.split('#');
      if (!page) {
        if (anchor && !idsIn(html).has(anchor)) broken.push(`${file}#${anchor}`);
        continue;
      }
      const anchors = targets.get(page) ?? new Set<string>();
      if (anchor) anchors.add(anchor);
      targets.set(page, anchors);
    }
  }
  return { targets, broken };
}
