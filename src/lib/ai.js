
export async function callAI(prompt) {
  // Check if API key is configured
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is not configured");
  }

  // Set 30-second timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-20b",
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
        }),
        signal: controller.signal,
      }
    );

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));

      throw new Error(
        `Groq API error: ${res.status} ${res.statusText}. ${
          errorData.error?.message || ""
        }`
      );
    }

    const data = await res.json();

    if (!data.choices?.[0]?.message?.content) {
      throw new Error("Invalid response format from Groq API");
    }

    return data.choices[0].message.content;

  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(
        "Request timeout: Groq API took longer than 30 seconds."
      );
    }

    if (
      error.message?.includes("fetch failed") ||
      error.message?.includes("SocketError")
    ) {
      throw new Error(
        "Network error: Failed to connect to Groq API."
      );
    }

    throw error;

  } finally {
    clearTimeout(timeoutId);
  }
}

