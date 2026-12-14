import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";

type Content =
  | { type: "input_text"; text: string }
  | { type: "input_image"; image_url: string; detail: "auto" };

export async function askJson<T>(
  system: string,
  content: Content[],
  name: string,
  schema: Record<string, unknown>,
): Promise<T> {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: system,
      input: [{ role: "user", content }],
      text: { format: { type: "json_schema", name, schema, strict: true } },
    });
    let out = "";
    for await (const ev of stream) {
      if (ev.type === "response.output_text.delta") out += ev.delta;
    }
    return JSON.parse(out) as T;
  } catch (e) {
    if (e instanceof GatewayError) {
      console.error("AI error", e.code, e.ids);
      if (e.httpStatus === 429) throw new Error("Слишком много запросов, попробуйте чуть позже");
      if (e.httpStatus === 402) throw new Error("Закончились кредиты ИИ");
    } else console.error(e);
    throw new Error("Не удалось получить ответ ИИ");
  }
}
