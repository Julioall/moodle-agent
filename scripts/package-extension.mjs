import { cp, mkdir } from "node:fs/promises";

const destination = new URL("../dist/extension/", import.meta.url);
await mkdir(destination, { recursive: true });
await cp(new URL("../apps/extension/", import.meta.url), destination, { recursive: true });
