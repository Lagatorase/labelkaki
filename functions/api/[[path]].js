// Cloudflare Pages sends every /api/ address here
import { api } from "../../worker/index.js";

export async function onRequest({ request, env }) {
  try { return await api(request, env); } catch (error) { console.error(error); return new Response(null, { status: 500 }); }
}
