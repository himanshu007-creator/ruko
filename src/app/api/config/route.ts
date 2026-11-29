import { capabilities } from "@/server/config";

/** Tells the browser which features have keys. Missing keys use browser fallbacks. */
export function GET() {
  return Response.json(capabilities());
}
