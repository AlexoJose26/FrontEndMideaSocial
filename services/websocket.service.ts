export function connectWS(onMessage: (data: any) => void) {
  const ws = new WebSocket("ws://localhost:3000/ws");

  ws.onopen = () => {
    console.log("🔌 WebSocket ligado");
  };

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onMessage(data);
    } catch (err) {
      console.error("Erro ao ler WS:", err);
    }
  };

  ws.onclose = () => {
    console.log("WebSocket desligado");
  };

  return ws;
}
