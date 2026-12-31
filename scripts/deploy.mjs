// publishes dist to Cloudflare Pages. The account is fixed here so another sign-in on the same PC cannot publish it
import { spawnSync } from "node:child_process";

const env = { ...process.env, CLOUDFLARE_ACCOUNT_ID: "a95300ec8e263ffef6a12eeb8dca6b8f" };
const { status } = spawnSync(process.execPath, ["node_modules/wrangler/bin/wrangler.js", "pages", "deploy", "--branch", "main", "--commit-dirty=true"], { stdio: "inherit", env });
process.exit(status ?? 1);
