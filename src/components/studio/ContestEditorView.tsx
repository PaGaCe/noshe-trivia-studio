import type { Dispatch, SetStateAction } from "react";
import Link from "next/link";
import { Copy, Image, Library, Sparkles, Users } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { AmbienceTab } from "./AmbienceTab";
import { DesignTab } from "./DesignTab";
import { ParticipantsTab } from "./ParticipantsTab";
import { TestsTab } from "./TestsTab";
import { PilotTab } from "./PilotTab";
import { ContestOpeningPreview } from "./ContestOpeningPreview";
import type { ContestStatus, PilotSettings } from "@/lib/domain";
import { CONTEST_STATUS_LABELS, readContestStatus } from "@/lib/contest-opening";
import type {
  AmbienceSettings,
  Contest,
  DesignSettings,
  LiveSession,
  MediaAsset,
  UploadMedia,
  ParticipantSettings,
  Test,
} from "./types";

type ContestEditorViewProps = {
  featured?: Contest;
  generationNotice: string;
  liveSession: LiveSession | null;
  linkCopied: boolean;
  sessionBusy: boolean;
  authBusy: boolean;
  saving: boolean;
  testAdding: boolean;
  catalogActionBusy: boolean;
  deletingTestId: number | null;
  cloningTestId: number | null;
  clonedTestId?: number;
  editingContestName: string;
  editingContestSubtitle: string;
  editingContestStatus: ContestStatus;
  editorTab: string;
  tests: Test[];
  pilotSettings: PilotSettings;
  onPilotSettingsChange: (value: PilotSettings) => void;
  librarySearch: string;
  showNewTestForm: boolean;
  newTestName: string;
  designSettings: DesignSettings;
  ambienceSettings: AmbienceSettings;
  participantSettings: ParticipantSettings;
  mediaAssets: MediaAsset[];
  onUploadMedia: UploadMedia;
  uploadingMedia: boolean;
  onBackHome: () => void;
  onEditingContestNameChange: (value: string) => void;
  onEditingContestSubtitleChange: (value: string) => void;
  onEditingContestStatusChange: (value: ContestStatus) => void;
  onEditorTabChange: (tab: string) => void;
  onToggleNewTestForm: () => void;
  onLibrarySearchChange: (value: string) => void;
  onAddLibraryTest: (test: Test) => void;
  onNewTestNameChange: (value: string) => void;
  onAddTest: () => void;
  onDeleteTest: (id: number) => void;
  onCloneTest: (test: Test) => void;
  onMoveTest: (index: number, direction: number) => void;
  onEditTest: (test: Test) => void;
  onDesignSettingsChange: Dispatch<SetStateAction<DesignSettings>>;
  onAmbienceSettingsChange: Dispatch<SetStateAction<AmbienceSettings>>;
  onParticipantSettingsChange: Dispatch<
    SetStateAction<ParticipantSettings>
  >;
  onCreateSession: () => void;
  onCopySessionLink: () => void;
  settingsReady: boolean;
  liveLookSaved?: number;
  onSaveLook: () => void;
  onSaveContest: () => void;
  onSaveAndExit: () => void;
  onCloneContest: () => void;
  onDeleteContest: () => void;
};

export function ContestEditorView({
  featured,
  generationNotice,
  liveSession,
  linkCopied,
  sessionBusy,
  authBusy,
  saving,
  testAdding,
  catalogActionBusy,
  deletingTestId,
  cloningTestId,
  clonedTestId,
  editingContestName,
  editingContestSubtitle,
  editingContestStatus,
  editorTab,
  tests,
  pilotSettings,
  onPilotSettingsChange,
  librarySearch,
  showNewTestForm,
  newTestName,
  designSettings,
  ambienceSettings,
  participantSettings,
  mediaAssets,
  onUploadMedia,
  uploadingMedia,
  onBackHome,
  onEditingContestNameChange,
  onEditingContestSubtitleChange,
  onEditingContestStatusChange,
  onEditorTabChange,
  onToggleNewTestForm,
  onLibrarySearchChange,
  onAddLibraryTest,
  onNewTestNameChange,
  onAddTest,
  onDeleteTest,
  onCloneTest,
  onMoveTest,
  onEditTest,
  onDesignSettingsChange,
  onAmbienceSettingsChange,
  onParticipantSettingsChange,
  onCreateSession,
  onCopySessionLink,
  settingsReady,
  liveLookSaved,
  onSaveLook,
  onSaveContest,
  onSaveAndExit,
  onCloneContest,
  onDeleteContest,
}: ContestEditorViewProps) {
  return (
    <div className="space-y-7">
      {generationNotice && <p role="status" className="rounded-xl bg-[#F7E5AB] p-3 text-sm text-[#173F32]">{generationNotice}</p>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            onClick={onBackHome}
            className="mb-3 text-sm font-bold text-[#829487] hover:text-[#173F32]"
          >
            ← Volver al inicio
          </button>

          <p className="text-xs font-bold uppercase tracking-widest text-[#829487]">
            EDITOR DE CONCURSO
          </p>

          <h2 className="mt-1 text-3xl font-black">
            {featured?.name || "Nuevo concurso"}
          </h2>

          <p className="mt-2 text-sm text-[#829487]">
            Organiza tu noche de trivia a tu manera.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onCloneContest}
            disabled={authBusy || sessionBusy || saving || uploadingMedia || !featured?.firestoreId}
            className="inline-flex items-center gap-2 rounded-xl border border-[#173F32]/20 px-4 py-3 text-sm font-bold text-[#173F32] hover:bg-white disabled:opacity-40"
          >
            <Copy size={16} aria-hidden="true" /> Clonar concurso
          </button>
          <button
            type="button"
            onClick={onCreateSession}
            disabled={sessionBusy || authBusy || saving || uploadingMedia || !settingsReady || !featured?.firestoreId}
            className="rounded-xl bg-[#E8BE50] px-4 py-3 text-sm font-black text-[#173F32] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {sessionBusy ? "Abriendo..." : liveSession ? "Abrir sesión nueva" : "Abrir sesión"}
          </button>
          <button
            onClick={onSaveAndExit}
            disabled={saving || uploadingMedia || sessionBusy || !settingsReady}
            className="rounded-xl bg-[#173F32] px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saving ? "Guardando..." : "Guardar y salir"}
          </button>
        </div>
      </div>

      {liveSession && (
        <div className="flex flex-wrap items-center gap-5 rounded-2xl bg-[#173F32] px-6 py-4 text-[#F6EEDC]">
          <div className="rounded-xl bg-white p-2">
            <QRCodeSVG
              value={`${window.location.origin}/join?session=${liveSession.accessCode}`}
              size={104}
              bgColor="#FFFFFF"
              fgColor="#173F32"
              level="M"
            />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-[#9BB6A0]">
              {liveSession.status === "live" ? "Sesión en directo" : "Sesión abierta · esperando participantes"}
            </p>
            <p className="mt-1 text-sm text-[#D7E1D8]">
              Comparte este código para que puedan unirse.
            </p>
            <button
              onClick={onCopySessionLink}
              className="mt-3 rounded-lg border border-white/20 px-3 py-2 text-xs font-bold hover:bg-white/10"
            >
              {linkCopied ? "Enlace copiado" : "Copiar enlace de acceso"}
            </button>
          </div>
          <div className="rounded-xl bg-[#E8BE50] px-5 py-3 text-2xl font-black tracking-[0.2em] text-[#173F32]">
            {liveSession.accessCode}
          </div>
          <div className="flex gap-2">
            <Link
              href={`/host?session=${liveSession.accessCode}`}
              className="rounded-xl border border-white/20 px-3 py-2 text-xs font-bold hover:bg-white/10"
            >
              Abrir Host
            </Link>
            <Link
              href={`/tv?session=${liveSession.accessCode}`}
              className="rounded-xl border border-white/20 px-3 py-2 text-xs font-bold hover:bg-white/10"
            >
              Abrir TV
            </Link>
          </div>
        </div>
      )}

      <div className="rounded-2xl bg-white/70 p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1.2fr_auto_auto] lg:items-end">
          <label className="block">
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#829487]">
              Nombre del concurso
            </span>
            <input
              value={editingContestName}
              onChange={(event) =>
                onEditingContestNameChange(event.target.value)
              }
              className="w-full rounded-xl border border-[#173F32]/15 bg-white px-4 py-3 text-sm font-bold outline-none focus:border-[#173F32]"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#829487]">
              Subtítulo
            </span>
            <input
              value={editingContestSubtitle}
              onChange={(event) =>
                onEditingContestSubtitleChange(event.target.value)
              }
              placeholder="Ej. Edición de Año Nuevo"
              className="w-full rounded-xl border border-[#173F32]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#173F32]"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#829487]">Color del subtítulo</span>
            <span className="flex h-[46px] items-center gap-2 rounded-xl border border-[#173F32]/15 bg-white px-2 text-sm font-bold">
              <input type="color" value={designSettings.subtitleColor}
                onChange={(event) => {
                  const subtitleColor = event.target.value;
                  onDesignSettingsChange((current) => ({ ...current, subtitleColor }));
                }}
                disabled={!settingsReady || saving}
                className="h-8 w-10 cursor-pointer" />
              <span aria-hidden="true">{designSettings.subtitleColor.toUpperCase()}</span>
            </span>
          </label>
          <label className="block">
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#829487]">Estado del concurso</span>
            <select value={editingContestStatus} onChange={(event) => onEditingContestStatusChange(readContestStatus(event.target.value))}
              className="h-[46px] w-full rounded-xl border border-[#173F32]/15 bg-white px-4 text-sm font-bold">
              {editingContestStatus === "archived" && <option value="archived" disabled>{CONTEST_STATUS_LABELS.archived}</option>}
              <option value="draft">{CONTEST_STATUS_LABELS.draft}</option>
              <option value="published">{CONTEST_STATUS_LABELS.published}</option>
            </select>
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
            <button
              onClick={onSaveContest}
              disabled={!editingContestName.trim() || authBusy || saving || uploadingMedia || sessionBusy || !settingsReady}
              className="rounded-xl bg-[#E8BE50] px-4 py-3 text-sm font-black text-[#173F32] disabled:opacity-40"
            >
              {saving ? "Guardando..." : "Guardar"}
            </button>
            <button
              onClick={onDeleteContest}
              disabled={authBusy}
              className="rounded-xl border border-[#C76D5B]/30 px-4 py-3 text-sm font-bold text-[#9B4E3D] hover:bg-[#FBE5DF] disabled:opacity-40"
            >
              Eliminar
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#173F32]/10 pb-4">
        {[
          { name: "Pruebas", icon: Library },
          { name: "Apertura", icon: Sparkles },
          { name: "Prueba piloto", icon: Sparkles },
          { name: "Diseño", icon: Image },
          { name: "Ambientación", icon: Sparkles },
          { name: "Participantes", icon: Users },
        ].map((tab) => {
          const Icon = tab.icon;

          return (
            <button
              key={tab.name}
              onClick={() => onEditorTabChange(tab.name)}
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition ${
                editorTab === tab.name
                  ? "bg-[#173F32] text-white"
                  : "bg-white/60 text-[#718176] hover:bg-white"
              }`}
            >
              <Icon size={17} />
              {tab.name}
            </button>
          );
        })}
      </div>

      {editorTab === "Prueba piloto" && <PilotTab value={pilotSettings} onChange={onPilotSettingsChange} />}
      {settingsReady && editorTab === "Apertura" && (
        <ContestOpeningPreview title={editingContestName} subtitle={editingContestSubtitle} testCount={tests.length}
          design={designSettings} ambience={ambienceSettings} onDesignChange={onDesignSettingsChange} />
      )}
      {editorTab === "Pruebas" && (
        <TestsTab
          featured={featured}
          tests={tests}
          adding={testAdding}
          catalogActionBusy={catalogActionBusy}
          deletingTestId={deletingTestId}
          cloningTestId={cloningTestId}
          clonedTestId={clonedTestId}
          librarySearch={librarySearch}
          showNewTestForm={showNewTestForm}
          newTestName={newTestName}
          onToggleNewTestForm={onToggleNewTestForm}
          onLibrarySearchChange={onLibrarySearchChange}
          onAddLibraryTest={onAddLibraryTest}
          onNewTestNameChange={onNewTestNameChange}
          onAddTest={onAddTest}
          onDeleteTest={onDeleteTest}
          onCloneTest={onCloneTest}
          onMoveTest={onMoveTest}
          onEditTest={onEditTest}
        />
      )}

      {(editorTab === "Diseño" || editorTab === "Ambientación" || editorTab === "Apertura") && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#DCE9DF] px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-bold">{editorTab === "Apertura" ? "Apertura del concurso" : editorTab === "Diseño" ? "Diseño del concurso" : "Animación y sonido"}</p>
            <p role="status" className="text-xs text-[#50665A]">
              {!settingsReady ? "Cargando los ajustes del concurso…" :
                liveLookSaved === undefined ? "Al guardar, los cambios se aplican también a las sesiones abiertas." :
                liveLookSaved === 0 ? "Cambios guardados para la próxima sesión." : "Cambios guardados y aplicados en directo."}
            </p>
          </div>
          <button type="button" onClick={onSaveLook} disabled={saving || uploadingMedia || sessionBusy || authBusy || !settingsReady || !featured?.firestoreId}
            className="rounded-xl bg-[#173F32] px-4 py-2 text-sm font-bold text-white disabled:opacity-40">
            {saving ? "Guardando…" : editorTab === "Apertura" ? "Guardar apertura" : "Guardar apariencia"}
          </button>
        </div>
      )}
      {settingsReady && editorTab === "Diseño" && (
        <DesignTab
          designSettings={designSettings}
          ambience={ambienceSettings}
          tests={tests}
          onDesignSettingsChange={onDesignSettingsChange}
        />
      )}

      {settingsReady && editorTab === "Ambientación" && (
        <AmbienceTab
          ambienceSettings={ambienceSettings}
          designSettings={designSettings}
          tests={tests}
          onAmbienceSettingsChange={onAmbienceSettingsChange}
          mediaAssets={mediaAssets}
          onUploadMedia={onUploadMedia}
        />
      )}

      {editorTab === "Participantes" && (
        <ParticipantsTab
          participantSettings={participantSettings}
          onParticipantSettingsChange={onParticipantSettingsChange}
        />
      )}

      {editorTab !== "Pruebas" &&
        editorTab !== "Apertura" &&
        editorTab !== "Prueba piloto" &&
        editorTab !== "Diseño" &&
        editorTab !== "Ambientación" &&
        editorTab !== "Participantes" && (
          <div className="rounded-3xl border border-[#173F32]/10 bg-white/60 p-10 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8BE50]">
              <Sparkles size={30} />
            </div>

            <h3 className="mt-5 text-2xl font-black">{editorTab}</h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#829487]">
              Aquí configuraremos {editorTab.toLowerCase()} de tu concurso.
              Estamos preparando esta sección para que puedas personalizar cada
              detalle.
            </p>

            <span className="mt-5 inline-block rounded-full bg-[#F7EBCB] px-4 py-2 text-xs font-bold text-[#96732D]">
              Próximamente
            </span>
          </div>
        )}
    </div>
  );
}
