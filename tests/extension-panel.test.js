import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("the packaged panel exposes only the laboratory transport and panel permissions", async () => {
  const root = new URL("../dist/extension/", import.meta.url);
  const manifest = JSON.parse(await readFile(new URL("manifest.json", root), "utf8"));
  assert.deepEqual(manifest.permissions, ["nativeMessaging", "sidePanel"]);
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.content_scripts, undefined);
  const html = await readFile(new URL(manifest.side_panel.default_path, root), "utf8");
  assert.match(html, /role="status"/);
  await readFile(new URL(manifest.background.service_worker, root));
});

function eventChannel() {
  const listeners = new Set();
  return {
    addListener: listener => listeners.add(listener),
    removeListener: listener => listeners.delete(listener),
    emit: value => [...listeners].forEach(listener => listener(value)),
    size: () => listeners.size,
  };
}

test("diagnostic reports success, disconnect and incompatible responses", async () => {
  let click;
  let send;
  let disconnects = 0;
  const button = {
    disabled: false,
    addEventListener: (event, handler) => {
      assert.equal(event, "click");
      click = handler;
    },
  };
  const status = { textContent: "" };
  const port = {
    onMessage: eventChannel(),
    onDisconnect: eventChannel(),
    disconnect: () => { disconnects += 1; },
    postMessage: message => {
      assert.deepEqual(message, { version: 1, type: "transport.probe" });
      queueMicrotask(send);
    },
  };
  globalThis.document = { querySelector: selector => selector === "#probe" ? button : status };
  globalThis.chrome = {
    runtime: {
      connectNative: name => {
        assert.equal(name, "org.moodle_agent.transport_probe");
        return port;
      },
    },
  };
  try {
    await import("../dist/extension/panel.js");
    send = () => port.onMessage.emit({ version: 1, type: "transport.ready" });
    const pending = click();
    assert.equal(button.disabled, true);
    await pending;
    assert.match(status.textContent, /respondeu/);
    send = () => port.onDisconnect.emit();
    await click();
    assert.match(status.textContent, /falhou/);
    send = () => port.onMessage.emit({ version: 2, type: "transport.ready" });
    await click();
    assert.match(status.textContent, /falhou/);
    assert.equal(button.disabled, false);
    assert.equal(disconnects, 3);
    assert.equal(port.onMessage.size(), 0);
    assert.equal(port.onDisconnect.size(), 0);
  } finally {
    delete globalThis.document;
    delete globalThis.chrome;
  }
});
