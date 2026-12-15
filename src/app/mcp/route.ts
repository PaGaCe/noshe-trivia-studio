import { rpc, originAllowed, preflight } from "@/lib/mcp/transport";

export const maxDuration = 60;

export async function POST(req:Request) { return rpc(req); }
export function OPTIONS(req:Request) { return preflight(req); }
export function GET(req:Request) {
  try {
    if (originAllowed(req)) return new Response(null,{status:405,headers:{Allow:"POST"}});
  } catch { /* No issuer configured */ }
  return new Response(null,{status:403});
}
