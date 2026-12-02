const button = document.querySelector("#probe");
const status = document.querySelector("#status");

button.addEventListener("click", async () => {
  button.disabled = true;
  status.textContent = "Testando a conexão…";
  try {
    await probeTransport();
    status.textContent = "O motor local respondeu ao teste.";
  } catch {
    status.textContent = "O teste falhou. Verifique a instalação do motor local.";
  } finally {
    button.disabled = false;
  }
});

function probeTransport() {
  const port = chrome.runtime.connectNative("org.moodle_agent.transport_probe");
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => finish(false), 5000);

    function finish(ready) {
      clearTimeout(timeout);
      port.onMessage.removeListener(onMessage);
      port.onDisconnect.removeListener(onDisconnect);
      port.disconnect();
      if (ready) resolve();
      else reject(new Error("Transport probe failed"));
    }

    function onMessage(response) {
      const ready = response?.version === 1 && response.type === "transport.ready" &&
        Object.keys(response).length === 2;
      finish(ready);
    }

    function onDisconnect() {
      void chrome.runtime.lastError;
      finish(false);
    }

    port.onMessage.addListener(onMessage);
    port.onDisconnect.addListener(onDisconnect);
    try {
      port.postMessage({ version: 1, type: "transport.probe" });
    } catch {
      finish(false);
    }
  });
}
