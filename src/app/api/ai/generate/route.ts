import { NextResponse } from "next/server";

type GenerateRequest = {
  topic?: string;
  mechanic?: string;
  difficulty?: string;
  count?: number;
};

function extractOutputText(payload: { output?: { content?: { text?: string }[] }[] }) {
  return (payload.output || [])
    .flatMap((item) => item.content || [])
    .map((content) => content.text || "")
    .filter(Boolean)
    .join("\n");
}

export async function POST(request: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { error: "El Laboratorio IA necesita configurar OPENAI_API_KEY en el servidor." },
      { status: 503 },
    );
  }

  let body: GenerateRequest;
  try {
    body = (await request.json()) as GenerateRequest;
  } catch {
    return NextResponse.json({ error: "La solicitud no tiene un formato válido." }, { status: 400 });
  }

  const topic = body.topic?.trim();
  const mechanic = body.mechanic?.trim() || "Preguntas de respuesta libre";
  const difficulty = body.difficulty?.trim() || "Intermedia";
  const count = Math.min(10, Math.max(1, Number(body.count) || 5));

  if (!topic || topic.length < 3) {
    return NextResponse.json({ error: "Escribe un tema de al menos 3 caracteres." }, { status: 400 });
  }

  const prompt = `Crea un borrador de ${count} preguntas para un concurso de trivia en español.
Tema: ${topic}
Mecánica: ${mechanic}
Dificultad: ${difficulty}

Devuelve cada pregunta con este formato:
1. Pregunta
   Respuesta: ...
   Explicación: ...

Sé preciso, evita preguntas ambiguas y no inventes datos dudosos. Este resultado será revisado por una persona antes de usarse en una sesión.`;

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-5-mini",
        input: prompt,
        max_output_tokens: 2200,
      }),
    });

    const payload = (await response.json()) as { output?: { content?: { text?: string }[] }[]; error?: { message?: string } };
    if (!response.ok) {
      return NextResponse.json(
        { error: payload.error?.message || "El proveedor de IA rechazó la solicitud." },
        { status: 502 },
      );
    }

    const output = extractOutputText(payload);
    if (!output) {
      return NextResponse.json({ error: "La IA no devolvió contenido utilizable." }, { status: 502 });
    }

    return NextResponse.json({ output });
  } catch (error) {
    console.error("AI generation failed", error);
    return NextResponse.json({ error: "No se pudo contactar con el proveedor de IA." }, { status: 502 });
  }
}
