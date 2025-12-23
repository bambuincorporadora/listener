import Redis from "ioredis";
import axios from "axios";

const redisConfig = {
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT,
  password: process.env.REDIS_PASSWORD
};

// conexão normal
const redis = new Redis(redisConfig);

// conexão dedicada ao pub/sub
const sub = new Redis(redisConfig);

// garante eventos
await sub.config("SET", "notify-keyspace-events", "Ex");

// escuta expiração
await sub.subscribe("__keyevent@0__:expired");

console.log("🔥 Redis listener ativo");

sub.on("message", async (_, key) => {
  try {
    if (!key.startsWith("reengage:timer:")) return;

    const [, , conversationId, step] = key.split(":");

    await axios.post(process.env.N8N_WEBHOOK_URL, {
      conversation_id: conversationId,
      step: Number(step),
      source: "redis-listener"
    });

    console.log("➡️ Evento enviado:", key);
  } catch (err) {
    console.error("❌ Erro ao enviar evento:", err.message);
  }
});
