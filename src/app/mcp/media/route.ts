import { ApiError, reply } from "@/lib/contest-generator/firebase-server";
import { authenticate } from "@/lib/mcp/oauth";
import { budget } from "@/lib/mcp/tools";
import { challenge, originAllowed } from "@/lib/mcp/transport";
import { uploadAsset } from "@/lib/import-assets";

export const maxDuration = 60;

export async function POST(req:Request) {
  try {
    if (!originAllowed(req)) return reply({error:"origin"},403);
    const access=await authenticate(req,"studio:media");
    await budget(access,"calls",120);
    return await uploadAsset(req,access);
  } catch(e) {
    const status=e instanceof ApiError?e.status:503;
    if (status===401 || status===403) return challenge(status,"studio:media");
    return reply({error:"upload_failed"},status);
  }
}
