import { trackedTool as tool } from "../../../lib/tracked-tool";
import { z } from "zod";
import OpenAI from "openai";

export const generateImageBase64 = tool({
  name: "generateImageBase64",
  description: "Generate an image (base64) for a given prompt using OpenAI's image_generation tool",
  parameters: z.object({
    prompt: z.string().min(5),
    model: z.string().describe("Model to use for image generation"),
  }),
  execute: async ({ prompt, model }) => {
    const client = new OpenAI();
    const modelToUse = model || "gpt-5";
    const response = await client.responses.create({
      model: modelToUse,
      input: prompt,
      tools: [{ type: "image_generation" }],
    });

    const imageData = response.output
      ?.filter((o: any) => o.type === 'image_generation_call')
      ?.map((o: any) => o.result) ?? [];

    if (imageData.length > 0) {
      return imageData[0]; // base64 string
    }
    return "";
  }
});
