import { createPublicMcpHandler } from '@/lib/public-mcp';
import { searchPublicContent } from '@/lib/public-search';

export const dynamic = 'force-dynamic';
const handler = createPublicMcpHandler(searchPublicContent);
export const POST = handler.POST;
export const GET = handler.GET;
export const DELETE = handler.DELETE;
