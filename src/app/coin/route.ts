import { serveTemplate } from '@/lib/serve-template';

export const dynamic = 'force-static';

export async function GET() {
  return serveTemplate('coin.html', { baseDir: 'public' });
}
