import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "2mb" }));

// Serve static frontend files (index.html, logo.svg)
app.use(express.static(path.join(__dirname, "public")));

// Health check
app.get("/api/health", (req, res) => {
  res.json({ ok: true, service: "AI SiteForge Backend", timestamp: new Date().toISOString() });
});

// BYOK AI Generation Proxy Endpoint (works with OpenAI-compatible or Gemini REST keys)
app.post("/api/generate", async (req, res) => {
  try {
    const { prompt, title, provider, apiKey, model, mcpPlugins } = req.body || {};
    if (!apiKey) {
      return res.status(400).json({ error: "API Key missing. Settings mein apni API key dalein." });
    }

    const systemInstruction = `You are an expert web developer. Generate a complete, single-file responsive HTML document using Tailwind CSS CDN (<script src="https://cdn.tailwindcss.com"></script>). Return ONLY valid HTML code without markdown fences. Active MCP plugins: ${JSON.stringify(mcpPlugins || {})}.`;
    const userPrompt = `Website Title: ${title || "My Website"}\nUser Request: ${prompt || "Modern dark landing page"}`;

    let generatedHtml = "";

    if ((provider || "").toLowerCase().includes("gemini")) {
      const geminiModel = model || "gemini-2.5-flash";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ parts: [{ text: userPrompt }] }]
        })
      });
      const data = await response.json();
      if (!response.ok) {
        return res.status(response.status).json({ error: data?.error?.message || "Gemini API error" });
      }
      generatedHtml = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    } else {
      // OpenAI-compatible endpoint (OpenAI, OpenRouter, Groq, Custom)
      const endpoint = (model && model.startsWith("http"))
        ? model
        : "https://api.openai.com/v1/chat/completions";
      const modelName = (model && !model.startsWith("http")) ? model : "gpt-4o-mini";

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: modelName,
          messages: [
            { role: "system", content: systemInstruction },
            { role: "user", content: userPrompt }
          ]
        })
      });
      const data = await response.json();
      if (!response.ok) {
        return res.status(response.status).json({ error: data?.error?.message || "Provider API error" });
      }
      generatedHtml = data?.choices?.[0]?.message?.content || "";
    }

    // Strip accidental markdown ```html wrappers
    generatedHtml = generatedHtml.replace(/^```html\s*/i, "").replace(/```\s*$/i, "").trim();
    return res.json({ html: generatedHtml });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server generation failed" });
  }
});

// MCP JSON-RPC Bridge Proxy (avoids browser CORS issues when calling remote MCP servers)
app.post("/api/mcp", async (req, res) => {
  try {
    const { serverUrl, method = "tools/list", params = {} } = req.body || {};
    if (!serverUrl) {
      return res.status(400).json({ error: "MCP Server URL required" });
    }

    const response = await fetch(serverUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: Date.now(),
        method,
        params
      })
    });

    const text = await response.text();
    let parsed;
    try { parsed = JSON.parse(text); } catch { parsed = { raw: text }; }
    return res.status(response.status).json(parsed);
  } catch (err) {
    return res.status(500).json({ error: err.message || "MCP proxy failed" });
  }
});

// Fallback to public/index.html
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const PORT = process.env.PORT || 3000;
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`AI SiteForge server running on http://localhost:${PORT}`);
  });
}

export default app;
