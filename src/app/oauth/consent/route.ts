import { consent } from "@/lib/mcp/oauth";

export function POST(request:Request) { return consent(request); }
