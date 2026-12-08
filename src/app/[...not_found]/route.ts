import { serveTemplate } from '@/lib/serve-template';

export async function GET() {
  return serveTemplate('404.html', { status: 404 });
}
