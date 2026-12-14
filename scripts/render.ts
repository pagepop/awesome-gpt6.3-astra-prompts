import { LOCALES, categoryUrl, topicUrl, validateData, type Locale, type PublicCase, type PublicData } from './catalog.ts';
import { COPY, LANGUAGES } from './copy.ts';

export function readmeName(locale: Locale): string { return locale === 'en-US' ? 'README.md' : `README_${locale}.md`; }
export function trackedUrl(canonical: string, locale: Locale, placement: string): string {
  const url = new URL(canonical);
  url.searchParams.set('utm_source', 'github');
  url.searchParams.set('utm_medium', 'referral');
  url.searchParams.set('utm_campaign', 'awesome-gpt63-astra-prompts');
  url.searchParams.set('utm_content', `${placement}-${locale}`);
  return url.href;
}
function html(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
function md(text: string): string { return text.replaceAll('\\', '\\\\').replaceAll('|', '\\|').replaceAll('[', '\\[').replaceAll(']', '\\]').replaceAll('\n', ' '); }
export function destination(entry: PublicCase, locale: Locale, placement: string): string {
  return entry.sourceOnly ? entry.source.url : trackedUrl(entry.locales[locale].detailUrl, locale, placement);
}
function card(entry: PublicCase, locale: Locale): string {
  const text = entry.locales[locale];
  const copy = COPY[locale];
  return `<td width="50%" valign="top">\n<a href="${html(destination(entry, locale, 'cover'))}"><img src="${html(entry.coverUrl)}" alt="${html(text.title)}" width="440"></a>\n<p><strong><a href="${html(destination(entry, locale, 'title'))}">${html(text.title)}</a></strong></p>\n<p>${html(text.description)}</p>\n<p><a href="prompts/${entry.slug}.md">${html(copy.prompt)}</a> · ${html(entry.source.authorName)} · <a href="${html(entry.source.url)}">${html(copy.source)}</a></p>\n</td>`;
}
function readme(data: PublicData, locale: Locale): string {
  const copy = COPY[locale];
  const languages = LOCALES.map(key => key === locale ? `**${LANGUAGES[key]}**` : `[${LANGUAGES[key]}](${readmeName(key)})`).join(' · ');
  const top = data.cases.slice(0, 6);
  const rows = Array.from({ length: Math.ceil(top.length / 2) }, (_, row) => `<tr>\n${top.slice(row * 2, row * 2 + 2).map(entry => card(entry, locale)).join('\n')}\n</tr>`).join('\n');
  const index = data.cases.map((entry, index) => {
    const text = entry.locales[locale];
    return `| ${index + 1} | [${md(text.title)}](prompts/${entry.slug}.md) | [${copy.preview}](${destination(entry, locale, 'index')}) | ${md(entry.source.authorName)} · [${copy.source}](${entry.source.url}) |`;
  }).join('\n');
  return `<!-- Generated from data/cases.json. Run npm run generate after editing the public data. -->\n\n# ${copy.title}\n\n${languages}\n\n${copy.intro}\n\n${data.cases.some(entry => !entry.sourceOnly) ? `**[${copy.browse}](${trackedUrl(topicUrl(locale), locale, 'topic')})** · ` : ''}[${copy.videos}](${trackedUrl(categoryUrl(locale), locale, 'category')})\n\n${copy.credit}\n\n## ${copy.highlights}\n\n${copy.click}\n\n<table>\n${rows}\n</table>\n\n## ${copy.index}\n\n| # | ${copy.example} | ${copy.preview} | ${copy.author} / ${copy.source} |\n| --- | --- | --- | --- |\n${index}\n\n## ${copy.use}\n\n${copy.steps}\n\n## ${copy.contribute}\n\n${copy.submit}\n\n[${copy.more}](https://github.com/pagepop/awesome-ai-prompts-and-use-cases)\n\n${copy.rights}\n\n${copy.node}\n`;
}
function promptDocument(entry: PublicCase, source = 'cases'): string {
  const longestBackticks = Math.max(0, ...Array.from(entry.prompt.matchAll(/`+/g), match => match[0].length));
  const fence = '`'.repeat(Math.max(3, longestBackticks + 1));
  const links = entry.sourceOnly ? LOCALES.map(locale => `- [${LANGUAGES[locale]}](../${readmeName(locale)})`).join('\n') : LOCALES.map(locale => `- [${LANGUAGES[locale]}](${trackedUrl(entry.locales[locale].detailUrl, locale, 'prompt')})`).join('\n');
  const promptHeading = entry.promptKind === 'pagepop-recreation'
    ? '## Recreate in PagePop'
    : '## Original English prompt\n\nThe source prompt below is preserved verbatim, including any follow-up instructions.';
  const authorLabel = entry.promptKind === 'pagepop-recreation' ? 'Original creator' : 'Original author';
  return `<!-- Generated from data/${source}.json. -->\n\n# ${entry.title}\n\n${entry.description}\n\n[![${md(entry.title)}](${entry.coverUrl})](${destination(entry, 'en-US', 'prompt-cover')})\n\n[Watch](${destination(entry, 'en-US', 'prompt-preview')})\n\n${authorLabel}: ${md(entry.source.authorName)} · [Original source](${entry.source.url})\n\n${promptHeading}\n\n${fence}text\n${entry.prompt}\n${fence}\n\n## ${entry.sourceOnly ? 'Collection indexes by language' : 'Languages'}\n\n${links}\n\n[All examples](../README.md) · [Rights and attribution](../RIGHTS.md)\n\nThis is a community example credited to its original author. Third-party prompts and media retain their original rights.\n`;
}
export function renderFiles(input: PublicData, references?: PublicData): Map<string, string> {
  const data = validateData(input);
  const files = new Map<string, string>();
  for (const locale of LOCALES) files.set(readmeName(locale), readme(data, locale));
  for (const entry of data.cases) files.set(`prompts/${entry.slug}.md`, promptDocument(entry));
  if (references) {
    for (const entry of validateData(references).cases) {
      const name = 'prompts/' + entry.slug + '.md';
      if (!entry.sourceOnly || files.has(name)) throw new Error('Invalid or duplicate reference project: ' + entry.slug);
      files.set(name, promptDocument(entry, 'reference-projects'));
    }
  }
  return files;
}
