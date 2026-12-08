import fs from 'fs';
import path from 'path';

const templateCache = new Map<string, string>();

interface ServeTemplateOptions {
  status?: number;
  baseDir?: 'templates' | 'public';
}

export function serveTemplate(
  relativePath: string,
  options: ServeTemplateOptions = {}
): Response {
  const { status = 200, baseDir = 'templates' } = options;
  const rootDir =
    baseDir === 'public'
      ? path.join(process.cwd(), 'public')
      : path.join(process.cwd(), 'src', 'templates');
  const filePath = path.join(rootDir, relativePath);
  const isProd = process.env.NODE_ENV === 'production';

  let html: string | undefined = isProd ? templateCache.get(filePath) : undefined;

  if (html === undefined) {
    if (!fs.existsSync(filePath)) {
      if (relativePath !== '404.html' || baseDir !== 'templates') {
        return serveTemplate('404.html', { status: 404, baseDir: 'templates' });
      }
      return new Response('404 - Page not found', {
        status: 404,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }

    html = fs.readFileSync(filePath, 'utf-8');
    if (isProd) {
      templateCache.set(filePath, html);
    }
  }

  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control':
        status === 200
          ? 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'
          : 'no-store',
    },
  });
}
