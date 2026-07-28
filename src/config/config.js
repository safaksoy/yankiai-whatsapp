require("dotenv").config();

const config = {
  app: {
    name: "YankıAI",
    version: "2.0.0",
    environment: process.env.NODE_ENV || "development"
  },

  server: {
    port: process.env.PORT || 3000
  },

  ai: {
    provider: process.env.AI_PROVIDER || "openai",

    apiKey: process.env.OPENAI_API_KEY,

    // Şimdilik Chat Completions kullanıyoruz.
    // Daha sonra Responses API'ye geçtiğimizde sadece burası değişecek.
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",

    temperature: Number(process.env.OPENAI_TEMPERATURE) || 0.7,

    maxTokens: Number(process.env.OPENAI_MAX_TOKENS) || 250
  },

  greenApi: {
    instanceId: process.env.GREEN_INSTANCE_ID,
    token: process.env.GREEN_API_TOKEN
  },

  privacy: {
    anonymizeLogs: true,
    detectPersonalData: true
  },

  logging: {
    level: process.env.LOG_LEVEL || "info"
  }
};

module.exports = config;