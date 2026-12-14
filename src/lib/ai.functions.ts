import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { askJson } from "./ai.server";

const item = {
  type: "object",
  additionalProperties: false,
  required: ["name", "grams", "kcal", "protein", "fat", "carbs"],
  properties: {
    name: { type: "string" },
    grams: { type: "number" },
    kcal: { type: "number" },
    protein: { type: "number" },
    fat: { type: "number" },
    carbs: { type: "number" },
  },
};

export type FoodItem = { name: string; grams: number; kcal: number; protein: number; fat: number; carbs: number };

export const analyzeFood = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        text: z.string().max(2000),
        image: z.string().max(8_000_000).startsWith("data:image/").optional(),
      })
      .refine((v) => v.text.trim() || v.image, "Пусто")
      .parse(d),
  )
  .handler(async ({ data }) => {
    const content: Parameters<typeof askJson>[1] = [
      { type: "input_text", text: data.text.trim() || "Определи еду на фото." },
    ];
    if (data.image) content.push({ type: "input_image", image_url: data.image, detail: "auto" });
    return askJson<{ items: FoodItem[] }>(
      "Ты нутрициолог. Определи каждое блюдо/продукт из описания или фото, оцени вес порции в граммах и посчитай калории и БЖУ (граммы) для этой порции. Названия на русском. Если еды нет — верни пустой список.",
      content,
      "food",
      { type: "object", additionalProperties: false, required: ["items"], properties: { items: { type: "array", items: item } } },
    );
  });

export type MealIdea = { title: string; description: string; kcal: number; protein: number; fat: number; carbs: number; ingredients: string[] };

export const suggestMeals = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        kcal: z.number().min(50).max(10000),
        meals: z.number().int().min(1).max(8),
        ingredients: z.string().max(1000),
        left: z.object({ protein: z.number(), fat: z.number(), carbs: z.number() }),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const text = `Нужно ${data.meals} приём(а) пищи суммарно на ~${Math.round(data.kcal)} ккал. Оставшиеся БЖУ на день: белки ${Math.round(data.left.protein)} г, жиры ${Math.round(data.left.fat)} г, углеводы ${Math.round(data.left.carbs)} г. ${data.ingredients.trim() ? "Есть ингредиенты: " + data.ingredients : "Ингредиенты на твой выбор, простые и доступные."}`;
    return askJson<{ ideas: MealIdea[] }>(
      "Ты нутрициолог. Предложи варианты приёмов пищи: для каждого приёма дай один вариант (если приём один — дай 3 разных варианта на выбор). Калории каждого варианта распредели так, чтобы сумма приёмов была близка к заданной. Пиши на русском, кратко.",
      [{ type: "input_text", text }],
      "ideas",
      {
        type: "object",
        additionalProperties: false,
        required: ["ideas"],
        properties: {
          ideas: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["title", "description", "kcal", "protein", "fat", "carbs", "ingredients"],
              properties: {
                title: { type: "string" },
                description: { type: "string" },
                kcal: { type: "number" },
                protein: { type: "number" },
                fat: { type: "number" },
                carbs: { type: "number" },
                ingredients: { type: "array", items: { type: "string" } },
              },
            },
          },
        },
      },
    );
  });
