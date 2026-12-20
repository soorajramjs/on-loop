import { indiaChart } from '@/lib/chart';

export async function GET() {
  return Response.json(await indiaChart());
}
