import { serveTemplate } from '@/lib/serve-template';

const SLUG_MAP: Record<string, string> = {
  'a-new-economy-is-knocking': 'post-a-new-economy-is-knocking.html',
  'engineering-the-systems-of-abundance': 'post-engineering-the-systems-of-abundance.html',
  'turning-sci-fi-into-economic-fact': 'post-turning-sci-fi-into-economic-fact.html',
  'we-engineer-the-future-economy-in-the-real-world-not-in-theory':
    'post-we-engineer-the-future-economy-in-the-real-world-not-in-theory.html',
};

export function generateStaticParams() {
  return Object.keys(SLUG_MAP).map((slug) => ({ slug }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const templateName = SLUG_MAP[slug];

  if (!templateName) {
    return serveTemplate('404.html', { status: 404 });
  }

  return serveTemplate(templateName);
}
