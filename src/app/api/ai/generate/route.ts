import { NextResponse } from "next/server";

type GenerateRequest = {
  mode?: "generate" | "review" | "mechanic" | "template";
  topic?: string;
  mechanic?: string;
  difficulty?: string;
  count?: number;
  content?: string;
};

function extractOutputText(payload: { output?: { content?: { text?: string }[] }[] }) {
  return (payload.output || [])
    .flatMap((item) => item.content || [])
    .map((content) => content.text || "")
    .filter(Boolean)
    .join("\n");
}

export async function POST(request: Request) {
  const authorization = request.headers.get("authorization");
  const firebaseApiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!authorization?.startsWith("Bearer ") || !firebaseApiKey) {
    return NextResponse.json({ error: "Debes iniciar sesión para usar el Laboratorio IA." }, { status: 401 });
  }

  try {
    const identityResponse = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${firebaseApiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: authorization.slice("Bearer ".length) }),
    });
    if (!identityResponse.ok) {
      return NextResponse.json({ error: "La sesión ya no es válida. Vuelve a iniciar sesión." }, { status: 401 });
    }
  } catch {
    return NextResponse.json({ error: "No se pudo validar la sesión del usuario." }, { status: 401 });
  }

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

  if (body.mode === "mechanic") {
    if (!topic || topic.length < 3) {
      return NextResponse.json({ error: "Escribe un tema de al menos 3 caracteres." }, { status: 400 });
    }
    const mechanicPrompt = `Inventa una mecánica original para un concurso de trivia en español.
Tema: ${topic}
Dificultad objetivo: ${difficulty}

Devuelve un diseño breve con estas secciones: Nombre, Idea central, Reglas, Cómo puntuar, Duración aproximada y Ejemplo de una ronda.
Debe poder jugarse en grupo con un presentador y ser clara, divertida y viable sin materiales especiales.`;
    return requestOpenAI(mechanicPrompt);
  }

  if (body.mode === "template") {
    if (!topic || topic.length < 3) {
      return NextResponse.json({ error: "Escribe un tema de al menos 3 caracteres." }, { status: 400 });
    }
    const templatePrompt = `Diseña una plantilla de concurso de trivia en español.
Tema: ${topic}
Dificultad objetivo: ${difficulty}

Devuelve un diseño breve con estas secciones: Nombre de la plantilla, Público y tono, Estructura de rondas, Duración total, Reglas generales, Criterios de puntuación y Ejemplo de una ronda.
Debe ser clara para un presentador y adaptable a grupos de distinto tamaño.`;
    return requestOpenAI(templatePrompt);
  }

  if (body.mode === "review") {
    const content = body.content?.trim();
    if (!content || content.length < 20) {
      return NextResponse.json({ error: "El borrador es demasiado corto para revisarlo." }, { status: 400 });
    }

    const reviewPrompt = `Revisa este borrador de preguntas de trivia en español antes de publicarlo.
Detecta: datos posiblemente incorrectos o no verificables, preguntas ambiguas, respuestas que admiten varias soluciones, duplicados y redacción mejorable.
Devuelve un informe breve con las secciones "Riesgos", "Cambios sugeridos" y "Veredicto". Si no detectas problemas, dilo explícitamente. No inventes verificaciones externas.

Borrador:
${content.slice(0, 12000)}`;

    return requestOpenAI(reviewPrompt);
  }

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

  return requestOpenAI(prompt);
}

async function requestOpenAI(prompt: string) {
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
      const providerMessage = payload.error?.message || "";
      if (/no credits|insufficient_quota|billing/i.test(providerMessage)) {
        return NextResponse.json(
          { error: "La cuenta de IA no tiene créditos disponibles. Añade saldo al proveedor o configura otro proveedor." },
          { status: 503 },
        );
      }
      if (response.status === 401) {
        return NextResponse.json(
          { error: "La clave del proveedor de IA no es válida. Revisa OPENAI_API_KEY." },
          { status: 503 },
        );
      }
      return NextResponse.json(
        { error: providerMessage || "El proveedor de IA rechazó la solicitud." },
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
