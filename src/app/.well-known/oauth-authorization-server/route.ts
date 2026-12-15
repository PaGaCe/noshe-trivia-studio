import { connection } from "next/server";
import { metadata } from "@/lib/mcp/oauth";

export async function GET() { await connection(); return metadata(false); }
