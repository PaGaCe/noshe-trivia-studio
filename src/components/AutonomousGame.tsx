"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import type { User } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { QRCodeSVG } from "qrcode.react";
import { LaUnionInput } from "@/components/LaUnionInput";
import { AutonomousMediaClue } from "@/components/AutonomousMediaClue";
import { ConnectionBoard, ConnectionGrouping } from "@/components/ConnectionBoard";
import { LetterOrderInput } from "@/components/LetterOrderInput";
import { orderingLetters } from "@/lib/domain";
import { db, getSessionUser } from "@/lib/firebase";
import { contestRequest, speak } from "@/lib/contest-generator/client";
import { mechanics, type Game, type Resource } from "@/lib/contest-generator/model";

type Player = {
  player: { name: string; teamId: string } | null;
  captain: boolean;
  teams: { id: string; name: string }[];
  operator: boolean;
  now: number;
  sent: string[];
  roundIndex: number;
  clueIndex: number | null;
};

const button = "rounded-xl bg-[#E8BE50] px-4 py-2.5 font-black text-[#173F32] disabled:opacity-50";
const field = "w-full rounded-xl border border-[#C7D2C7] bg-[#F7F5E9] px-3 py-2 text-[#173F32]";
const titles = { waiting: "Sala de espera", welcome: "¡Que empiece el juego!", preview: "Fragmento de vídeo", intro: "En juego a continuación", play: "¡A jugar!", solution: "La solución", break: "Descansito", finished: "Clasificación final" };

function Board({ resource, elapsed }: { resource: Resource; elapsed: number }) {
  if (resource.kind === "audio") return <p className="text-xl">Escucha los pitidos en la TV.</p>;
  if (resource.kind === "video") {
    const frame = Math.floor((elapsed - 5500) / 550);
    const value = resource.elements[frame];
    return <div className="mx-auto grid h-48 max-w-lg place-items-center overflow-hidden rounded-3xl bg-[#102C24]" aria-label="Secuencia animada">
      {value === undefined ? <p>{frame < 0 ? "La secuencia empieza en unos segundos…" : "Secuencia terminada"}</p>
        : <div key={frame} className={value ? "h-20 w-20 animate-pulse rounded-full bg-[#E8BE50]" : "h-20 w-20 animate-pulse rounded-xl bg-[#91AFBC]"} />}
    </div>;
  }
  return <div className="mx-auto grid max-w-lg grid-cols-6 gap-2 rounded-3xl bg-[#102C24] p-4" aria-label="Tablero de formas">
    {resource.elements.map((value, index) => <div key={index} aria-label={value ? "Círculo amarillo" : "Cuadrado azul"}
      className={value ? "aspect-square rounded-full bg-[#E8BE50]" : "aspect-square rounded-xl bg-[#91AFBC]"} />)}
  </div>;
}

export function AutonomousGame() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const view = params.get("vista");
  const isTv = view === "tv";
  const isControl = view === "mando";
  const valid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id);
  const api = "/api/autonomo?id=" + id;
  const [user, setUser] = useState<User | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [identity, setIdentity] = useState<Player | null>(null);
  const [now, setNow] = useState(0);
  const [offset, setOffset] = useState(0);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [teamName, setTeamName] = useState("");
  const [teamId, setTeamId] = useState("");
  const clueIndex = game?.visual?.clue ?? null;
  const [draft, setDraft] = useState<{ index: number; clueIndex: number | null; answer: string }>({ index: -1, clueIndex: null, answer: "" });
  const answer = draft.index === game?.index && draft.clueIndex === clueIndex ? draft.answer : "";
  const setAnswer = (value: string) => setDraft({ index: game?.index ?? -1, clueIndex, answer: value });
  const [answered, setAnswered] = useState<{ index: number; clueIndex: number | null; count: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [sound, setSound] = useState(false);
  const [muted, setMuted] = useState(false);
  const [subtitles, setSubtitles] = useState<boolean | null>(null);
  const [origin, setOrigin] = useState("");
  const context = useRef<AudioContext | null>(null);
  const speakingUntil = useRef(0);
  const warning = useRef("");
  const sendingTick = useRef(false);
  const playedMedia = useRef("");
  const [mediaReplay, setMediaReplay] = useState<{ index: number; started: number } | null>(null);
  const voiceKey = useRef("");
  const refresh = useCallback((current: User) => {
    const started = Date.now();
    return contestRequest<Player>(current, api).then(data => {
      setOffset(data.now - (started + Date.now()) / 2);
      setIdentity(data);
    });
  }, [api]);

  useEffect(() => {
    if (!valid) return;
    let active = true;
    getSessionUser().then(current => {
      if (active) { setUser(current); setOrigin(window.location.origin); }
    }).catch(() => { if (active) setMessage("No se pudo iniciar sesión para esta partida."); });
    return () => { active = false; };
  }, [valid]);

  useEffect(() => {
    if (!user || !valid) return;
    void refresh(user).catch(error => setMessage(error.message));
    return onSnapshot(doc(db, "autonomousDisplays", id), snapshot => {
      if (snapshot.exists()) setGame(snapshot.data() as Game);
      else if (!snapshot.metadata.fromCache) {
        setGame(null);
        if (isTv && "speechSynthesis" in window) speechSynthesis.cancel();
        setMessage("No se encontró la partida.");
      }
    }, () => setMessage("No se pudo sincronizar la partida."));
  }, [user, valid, id, refresh, isTv]);

  const teamCount = game?.standings.length;
  const waiting = game?.phase === "waiting";
  useEffect(() => {
    if (!isTv && !isControl && waiting && user) void refresh(user).catch(error => setMessage(error.message));
  }, [isTv, isControl, waiting, teamCount, user, refresh]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => {
      window.clearInterval(timer);
      if (isTv && "speechSynthesis" in window) speechSynthesis.cancel();
      void context.current?.close().catch(() => undefined);
    };
  }, [isTv]);

  const revision = game?.revision;
  const phase = game?.phase;
  const index = game?.index;
  const narration = game?.narration;
  const recording = game?.recording;
  const video = game?.video;
  const voice = game?.voice;
  const paused = game?.pausedMs != null;
  const deadline = game?.deadline ?? 0;
  const remaining = game ? Math.max(0, game.pausedMs ?? game.deadline - now - offset) : 0;
  const readAloud = useCallback((text: string) => {
    if (!voice?.voice || !sound || muted || !isTv) return;
    speakingUntil.current = Date.now() + 24_000;
    speak(text, voice, () => { speakingUntil.current = 0; });
  }, [voice, sound, muted, isTv]);

  useEffect(() => {
    if (!isTv || !sound || muted || !narration || !now || (phase === "play" && recording) || voiceKey.current === phase + ":" + index + ":" + clueIndex) return;
    if (paused) return;
    voiceKey.current = phase + ":" + index + ":" + clueIndex;
    if (phase === "finished" || deadline - Date.now() - offset > 3000) readAloud(narration);
  }, [isTv, sound, muted, narration, phase, index, clueIndex, now, offset, deadline, paused, recording, readAloud]);

  useEffect(() => {
    if (!isTv || (!paused && !muted)) return;
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    speakingUntil.current = 0;
  }, [paused, muted, isTv]);

  useEffect(() => {
    if (!user || !valid || paused || !now || remaining > 0 || !deadline || revision === undefined) return;
    if (phase === "waiting" || phase === "finished" || (!isTv && !isControl)) return;
    if ((phase === "intro" || phase === "welcome") && (speakingUntil.current > now || (!isTv && now + offset < deadline + 25_000))) return;
    if (sendingTick.current) return;
    sendingTick.current = true;
    void contestRequest(user, api, { action: "tick", revision }).catch(error => {
      setMessage(error.message);
    }).finally(() => {
      window.setTimeout(() => { sendingTick.current = false; }, 1200);
    });
  }, [user, valid, paused, now, remaining, deadline, revision, phase, isTv, isControl, offset, api]);

  const resource = game?.round?.resource;
  const elapsed = game?.phase === "play" ? Math.max(0, (game.pausedAt ?? now + offset) - (game.startedAt ?? now)) : 0;
  useEffect(() => {
    const audio = context.current;
    if (!audio || !isTv || !sound) return;
    if (paused || muted) void audio.suspend().catch(() => undefined);
    else void audio.resume().catch(() => undefined);
  }, [paused, muted, isTv, sound]);

  const mediaElapsed = mediaReplay && mediaReplay.index === index && !paused ? now - mediaReplay.started : elapsed;
  useEffect(() => {
    const audio = context.current;
    if (!audio || !isTv || !sound || muted || paused || phase !== "play" || resource?.kind !== "audio" || mediaElapsed < 5500 || mediaElapsed > 6800) return;
    const key = String(index) + ":" + (mediaReplay?.index === index ? mediaReplay?.started ?? "" : "");
    if (playedMedia.current === key) return;
    playedMedia.current = key;
    resource.elements.forEach((value, i) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + 0.1 + i * 0.55;
      oscillator.frequency.value = value ? 920 : 435;
      gain.gain.setValueAtTime(0.13, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.21);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.23);
    });
  }, [isTv, sound, muted, paused, phase, resource, mediaElapsed, index, mediaReplay]);

  useEffect(() => {
    if (phase !== "play" || recording || index === undefined || remaining > 10_000 || remaining < 8_500 || warning.current === index + ":" + clueIndex || paused || !isTv) return;
    warning.current = index + ":" + clueIndex;
    readAloud("¡Diez segundos!");
  }, [phase, index, clueIndex, remaining, paused, isTv, recording, readAloud]);

  async function act(action: string, extra: Record<string, unknown> = {}) {
    if (!user || busy) return;
    setBusy(true);
    setMessage("");
    try {
      await contestRequest(user, api, { action, revision, ...extra, ...(action === "answer" && clueIndex !== null ? { clueIndex } : {}) });
      if (action === "join") await refresh(user);
      if (action === "answer" && index !== undefined) {
        setAnswered({ index, clueIndex, count: Number(extra.attempt) + 1 });
        setAnswer("");
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : "Ha ocurrido un error."); }
    finally { setBusy(false); }
  }

  async function enableSound() {
    try {
      if ("AudioContext" in window) {
        context.current ??= new AudioContext();
        await context.current.resume();
      }
      if ("speechSynthesis" in window) speechSynthesis.resume();
      setSound(true);
    } catch { setMessage("El navegador no pudo activar el sonido."); }
  }

  if (!valid) return <p className="p-6">Abre el enlace o escanea el QR de la partida.</p>;
  if (!game) return <p className="p-6" role="status">{message || "Conectando con la partida…"}</p>;
  const playLink = origin + "/autonomo?id=" + id;
  const control = isControl && identity?.operator;
  const playerCanSubmit = !isTv && !isControl && identity?.player && game.phase === "play"
    && (game.participation === "individual" || identity.captain);
  const canAnswer = playerCanSubmit && !paused && remaining > 0;
  const count = Math.max(
    answered?.index === game.index && answered.clueIndex === clueIndex ? answered.count : 0,
    identity?.roundIndex === game.index && identity.clueIndex === clueIndex ? identity.sent.length : 0,
  );
  const limit = game.mechanic === "secret_code" ? 5 : 1;
  const showGrouping = Boolean(game.round?.connections && playerCanSubmit && count === 0);
  return <main className={`min-h-screen bg-[#173F32] text-[#F7F5E9] ${isTv ? "p-6 sm:p-10" : "p-4 sm:p-6"}`}>
    <div className={`mx-auto space-y-5 ${isTv ? "max-w-6xl text-center" : "max-w-xl"}`}>
      <header className="space-y-2"><p className="font-black text-[#E8BE50]">¡Noshe de Trivia!</p>
        <h1 className={isTv ? "text-5xl font-black sm:text-7xl" : "text-3xl font-black"}>{game.name}</h1>
        <p className="font-bold">{titles[game.phase]}{game.index >= 0 && game.phase !== "finished" ? ` · Prueba ${game.index + 1} de ${game.total}` : ""}</p>
      </header>
      {message && <p role="status" className="rounded-xl bg-[#F7E5AB] p-3 text-[#173F32]">{message}</p>}
      {isTv && <div className="flex flex-wrap justify-center gap-2">
        {!sound ? <button className={button} onClick={() => void enableSound()}>Activar sonido de la TV</button>
          : <button className={button} onClick={() => setMuted(value => !value)}>{muted ? "Recuperar voz y audio" : "Silenciar TV"}</button>}
        <button className={button} onClick={() => setSubtitles(!(subtitles ?? game.voice.subtitles))}>{(subtitles ?? game.voice.subtitles) ? "Ocultar subtítulos" : "Mostrar subtítulos"}</button>
        {sound && !muted && narration && !recording && <button className={button} onClick={() => readAloud(narration)}>Repetir narración</button>}
        {game.phase === "play" && resource && resource.kind !== "image" && !paused &&
          <button className={button} disabled={remaining < 7000 + resource.elements.length * 550}
            onClick={() => setMediaReplay({ index: game.index, started: Date.now() - 5300 })}>Repetir secuencia</button>}
      </div>}
      {control && <div className="grid gap-3 rounded-3xl bg-[#102C24] p-4">
        <div className="flex flex-wrap gap-2">
          <a className={button} href={playLink + "&vista=tv"} target="_blank" rel="noreferrer">Abrir TV</a>
          <a className={button} href={playLink} target="_blank" rel="noreferrer">Participar</a>
        </div>
        <div className="flex flex-wrap gap-2">
          {waiting ? <button className={button} disabled={busy || !game.standings.length} onClick={() => void act("start")}>Iniciar concurso</button> : game.phase !== "finished" && <>
            <button className={button} disabled={busy} onClick={() => void act(paused ? "continue" : "pause")}>{paused ? "Continuar" : "Pausar"}</button>
            {game.phase === "play" && <button className={button} disabled={busy || paused} onClick={() => void act("extend")}>Añadir 15 s</button>}
            <button className={button} disabled={busy} onClick={() => void act("skip")}>Saltar fase o prueba</button>
            <button className={button} disabled={busy} onClick={() => { if (confirm("¿Quieres finalizar el concurso?")) void act("finish"); }}>Finalizar</button>
          </>}
        </div>
      </div>}
      {isControl && identity && !identity.operator && <p>Entra con la cuenta del organizador para utilizar el mando.</p>}
      {waiting && isTv && origin && <div className="mx-auto w-fit space-y-3 rounded-3xl bg-[#F7F5E9] p-6 text-[#173F32]">
        <p className="font-black">Escanea para unirte</p><QRCodeSVG value={playLink} size={192} />
      </div>}
      {!isTv && !isControl && identity && !identity.player && (waiting ? <form className="space-y-3 rounded-3xl bg-[#102C24] p-4" onSubmit={event => {
        event.preventDefault(); void act("join", { name, teamId, teamName });
      }}>
        <label className="block">Tu nombre<input className={field} required maxLength={40} value={name} onChange={event => setName(event.target.value)} /></label>
        <label className="block">Equipo<select className={field} value={teamId} onChange={event => setTeamId(event.target.value)}>
          <option value="">Crear equipo</option>{identity.teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
        </select></label>
        {!teamId && <label className="block">Nombre del equipo<input className={field} required maxLength={40} value={teamName} onChange={event => setTeamName(event.target.value)} /></label>}
        <button className={button} disabled={busy}>Unirme a la partida</button>
      </form> : <p>La partida ya ha empezado.</p>)}
      {!isTv && !isControl && identity?.player && <p>{identity.player.name} · {identity.teams.find(team => team.id === identity.player?.teamId)?.name}</p>}
      {game.mechanic && <p className="font-black text-[#E8BE50]">{mechanics[game.mechanic]}</p>}
      {(game.phase === "preview" || game.phase === "play" || game.phase === "break" || paused) && <p className="text-4xl font-black tabular-nums">{paused ? "En pausa" : `${Math.ceil(remaining / 1000)} s`}</p>}
      {video && isTv && user && <AutonomousMediaClue key={game.index + ":" + video.segment} user={user}
        path={api + "&video=" + video.segment + "&round=" + game.index}
        video={{ width: video.width, height: video.height, label: video.segment === "preview" ? "Fragmento" : "Desenlace" }}
        autoStart={game.phase !== "play"} enabled paused={paused} remaining={remaining} ended={remaining === 0}
        durationMs={video.durationMs} buttonClass={button} />}
      {!isTv && !isControl && game.phase === "preview" && <p>Mira el fragmento en la TV. Las opciones aparecen después.</p>}
      {!isControl && game.round && <section className="space-y-3 rounded-3xl border border-white/15 p-5">
        <h2 className={isTv ? "text-3xl font-black sm:text-5xl" : "text-2xl font-black"}>{game.round.question}</h2>
        {game.visual && <figure className="mx-auto max-w-xl">
          <Image unoptimized key={game.visual.url} src={game.visual.url} height={320} width={480}
            alt={clueIndex === null ? game.solution ?? "Ilustración revelada" : `Pista visual ${clueIndex + 1} de 2`}
            className="mx-auto h-auto max-h-[45vh] w-full rounded-2xl object-contain" />
          {clueIndex !== null && <figcaption className="mt-2 font-bold">
            Pista {clueIndex + 1} de 2 · {game.visual.points} {game.visual.points === 1 ? "punto" : "puntos"} si aciertas
          </figcaption>}
        </figure>}
        {game.photo && <figure className="mx-auto max-w-3xl">
          <Image unoptimized src={game.photo.url} width={game.photo.width} height={game.photo.height}
            alt={game.phase === "solution" ? game.solution ?? "Fotografía revelada" : "Fotografía de la prueba"}
            className="mx-auto h-auto max-h-[50vh] w-full rounded-2xl object-contain" />
        </figure>}
        {recording && (isTv && user
          ? <AutonomousMediaClue key={game.index} user={user} path={api + "&clip=" + game.index} autoStart
              enabled={sound} paused={paused || muted} remaining={remaining} ended={remaining === 0}
              durationMs={recording.durationMs} buttonClass={button} />
          : <p>Escucha la pista en la TV.</p>)}
        {game.round.clues && <ol className="inline-block list-decimal space-y-1 pl-6 text-left">{game.round.clues.map((clue, i) => <li key={i}>{clue}</li>)}</ol>}
        {game.phase === "play" && resource && (isTv || resource.kind === "image" ? <Board resource={resource} elapsed={mediaElapsed} /> : <p>Sigue la secuencia en la TV.</p>)}
        {game.round.connections && !showGrouping && <ConnectionBoard board={game.round.connections} groups={game.connectionGroups} />}
        {game.round.matching && <div className="grid grid-cols-2 gap-3 text-left">
          {[game.round.matching.letters, game.round.matching.numbers].map((column, i) => <ul key={i} className="space-y-2">
            {Object.entries(column).map(([label, text]) => <li key={label} className="rounded-lg bg-[#102C24] p-2"><strong>{label}</strong> · {text}</li>)}
          </ul>)}
        </div>}
        {game.round.ordering && <ul className="flex flex-wrap justify-center gap-2">
          {Object.entries(game.round.ordering).map(([label, text]) => <li className="rounded-lg bg-[#102C24] p-2" key={label}><strong>{label}</strong> · {text}</li>)}
        </ul>}
        {game.round.options && <div className="grid grid-cols-2 gap-3">{Object.entries(game.round.options).map(([letter, text]) =>
          <button key={letter} className="rounded-xl bg-[#F7F5E9] p-3 font-black text-[#173F32] enabled:hover:bg-[#E8BE50]" disabled={!canAnswer || count >= limit || busy}
            onClick={() => void act("answer", { value: letter, attempt: String(count) })}>{letter} · {text}</button>
        )}</div>}
        {(canAnswer || showGrouping) && !game.round.options && count < limit && <form className="space-y-2" onSubmit={event => {
          event.preventDefault(); if (!canAnswer) return;
          void act("answer", { value: answer || (game.round?.ordering ? orderingLetters.join("-") : ""), attempt: String(count) });
        }}>
          {game.round.connections ? <ConnectionGrouping key={game.index} board={game.round.connections}
              disabled={!canAnswer || busy} buttonClass={button} onChange={setAnswer} />
            : game.round.matching ? <LaUnionInput value={answer} disabled={busy} onChange={setAnswer} />
            : game.round.ordering ? <LetterOrderInput key={game.index} value={answer} disabled={busy} onOrderChange={setAnswer} />
            : game.mechanic === "top_ten" ? <label className="block">
              <span className="mb-1 block">Escribe hasta diez respuestas, una por línea</span>
              <textarea aria-label="Respuestas del Top 10" className={field} rows={6} maxLength={1200} required
                value={answer} onChange={event => setAnswer(event.target.value)} />
            </label>
            : <input key={game.index + ":" + clueIndex} aria-label="Tu respuesta" className={field} inputMode={game.mechanic === "secret_code" ? "numeric" : game.mechanic === "number" ? "decimal" : "text"}
              value={answer} maxLength={game.mechanic === "number" || game.mechanic === "secret_code" ? 32 : 120} onChange={event => setAnswer(event.target.value)} required />}
          <button className={button} disabled={busy || !canAnswer || (showGrouping && !answer)}>Enviar</button>
        </form>}
        {!isTv && game.phase === "play" && count > 0 && <p role="status">Respuesta registrada{limit > 1 ? ` · ${count}/${limit} intentos` : ""}.</p>}
        {!isTv && game.phase === "play" && game.participation === "team" && identity?.player && !identity.captain && <p>Responde el capitán del equipo.</p>}
        {game.phase === "solution" && <div className="space-y-3">
          {!game.connectionGroups && <p className="text-xl font-black text-[#E8BE50]">{game.solution} · {game.explanation}</p>}
          {game.connectionResults && <ul aria-label="Resultados de La conexión oculta" className="space-y-1">
            {game.connectionResults.map(result => <li key={result.name}>{result.name} · {result.detail} · {result.points} puntos</li>)}
          </ul>}
          {game.source && <p className="text-sm">
            <a className="underline underline-offset-4" href={game.source.url} target="_blank" rel="noreferrer">{game.source.name}</a>
            {game.source.referenceDate && ` · Edición ${game.source.referenceDate}`}
            {game.source.author && ` · ${game.source.author}`}
            {game.source.license && <> · <a className="underline underline-offset-4" href={game.source.license.url}
              target="_blank" rel="noreferrer">{game.source.license.name}</a></>}
          </p>}
          {game.topTenResults && <ul aria-label="Resultados del Top 10" className="space-y-1">
            {game.topTenResults.map(result => <li key={result.name}>{result.name} · {result.hits} de 10 · {result.points} puntos</li>)}
          </ul>}
        </div>}
      </section>}
      {isTv && (subtitles ?? game.voice.subtitles) && narration && (game.phase !== "play" || game.visual) && <p className="mx-auto max-w-3xl rounded-xl bg-[#102C24] p-4 text-xl">{narration}</p>}
      {game.standings.length > 0 && <section className="rounded-3xl bg-[#102C24] p-4 text-left">
        <h2 className="mb-2 text-xl font-black">Marcador</h2>
        <ul className={isTv ? "grid gap-x-8 gap-y-2 sm:grid-cols-2" : "space-y-2"}>
          {game.standings.map(team => <li key={team.name} className="flex justify-between gap-3"><span>{team.name}</span><strong>{team.points} puntos</strong></li>)}
        </ul>
      </section>}
    </div>
  </main>;
}
