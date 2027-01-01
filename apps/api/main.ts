import { createApp } from "./app";
const { api, engine } = await createApp({
  file: ".systemlab/history.db",
  url: process.env.SYSTEMLAB_DATABASE_URL,
});
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => {
    engine.current?.controller.abort("Server shutting down");
    void api.close();
  });
await api.listen({ host: "127.0.0.1", port: 4000 });
console.log("SystemLab API http://127.0.0.1:4000/v1");
