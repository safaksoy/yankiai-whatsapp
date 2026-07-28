require("dotenv").config();

module.exports = {
  port: process.env.PORT || 3000,

  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || "gpt-5.5"
  },

  greenApi: {
    instanceId: process.env.GREEN_INSTANCE_ID,
    token: process.env.GREEN_API_TOKEN
  }
};