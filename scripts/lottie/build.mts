// Writes Ruko's Lottie animations to public/lottie/*.json.  Run: pnpm lottie
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { mascot } from "./mascot.mts";
import { heartbeat, holdMusic, sent } from "./ui.mts";

const out = join(import.meta.dirname, "../../public/lottie");
mkdirSync(out, { recursive: true });
const files: Record<string, object> = {
  "ruko-mascot.json": mascot(),
  "hold-music.json": holdMusic(),
  "sent.json": sent(),
  "heartbeat.json": heartbeat(),
};
for (const [name, data] of Object.entries(files)) {
  const json = JSON.stringify(data);
  writeFileSync(join(out, name), json);
  console.log(`${name}  ${(json.length / 1024).toFixed(1)} kB`);
}
