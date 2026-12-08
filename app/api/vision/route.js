import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash";

const MAX_BYTES = 3 * 1024 * 1024; // 3 MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function badRequest(message) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function POST(req) {
  try {
    const { imageUrl, imageData, question } = await req.json();

    if (!question || question.trim().length < 3) {
      return badRequest("Write a question with at least 3 characters.");
    }
    if (!imageUrl && !imageData) {
      return badRequest("Add an image link or upload an image.");
    }

    let mimeType;
    let base64;

    if (imageData) {
      // Uploaded file, sent as a data URL: data:image/png;base64,XXXX
      const match = /^data:(image\/[a-z+.-]+);base64,(.+)$/i.exec(imageData);
      if (!match) return badRequest("The uploaded image could not be read.");
      mimeType = match[1].toLowerCase();
      base64 = match[2];
      if (Buffer.byteLength(base64, "base64") > MAX_BYTES) {
        return badRequest("Image is too large. The maximum size is 3 MB.");
      }
    } else {
      // Image link: download it on the server
      const imgRes = await fetch(imageUrl, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; ImageAnalyzer/1.0)" },
      });
      if (!imgRes.ok) {
        return badRequest("Could not download the image from that link.");
      }
      mimeType = (imgRes.headers.get("content-type") || "image/jpeg")
        .split(";")[0]
        .trim()
        .toLowerCase();
      const buffer = await imgRes.arrayBuffer();
      if (buffer.byteLength > MAX_BYTES) {
        return badRequest("Image is too large. The maximum size is 3 MB.");
      }
      base64 = Buffer.from(buffer).toString("base64");
    }

    if (!ALLOWED_TYPES.includes(mimeType)) {
      return badRequest("Use a JPG, PNG or WebP image.");
    }

    const response = await ai.models.generateContent({
      model: MODEL,
      contents: [
        { inlineData: { mimeType, data: base64 } },
        { text: question },
      ],
    });

    return NextResponse.json({ result: response.text });
  } catch (error) {
    console.error(error);
    if (error && error.status === 429) {
      return NextResponse.json(
        { error: "The free usage limit was reached. Wait a minute and try again." },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "Failed to analyze image" },
      { status: 500 }
    );
  }
}
