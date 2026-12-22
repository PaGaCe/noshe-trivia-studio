"use client";

import { surpriseCommand } from "@/lib/surprise-client";

import { startTransition, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  where,
  serverTimestamp,
  writeBatch,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { ContestGeneratorView } from "@/components/studio/ContestGeneratorView";
import { generatorSection } from "@/lib/contest-generator/model";
import { AiLabView } from "@/components/studio/AiLabView";
import { ComingSoonView } from "@/components/studio/ComingSoonView";
import { ContestEditorView } from "@/components/studio/ContestEditorView";
import { ContestsView } from "@/components/studio/ContestsView";
import {
  initialContests,
  initialTests,
  isCatalogTestInContest,
  readMechanicTitle,
  readTestName,
  readTestParticipationMode,
} from "@/components/studio/data";
import { HomeView } from "@/components/studio/HomeView";
import { LibraryView } from "@/components/studio/LibraryView";
import { NewContestModal } from "@/components/studio/NewContestModal";
import { StudioSidebar } from "@/components/studio/StudioSidebar";
import { StudioTopbar } from "@/components/studio/StudioTopbar";
import { TemplatesView } from "@/components/studio/TemplatesView";
import { TestEditorView } from "@/components/studio/TestEditorView";
import type {
  Contest,
  LiveSession,
  MediaAsset,
  Template,
  Test,
  TestParticipationMode,
} from "@/components/studio/types";
import { DEFAULT_AMBIENCE, DEFAULT_DESIGN, readAmbienceSettings, readDesignSettings } from "@/lib/contest-look";
import { readContestStatus, readContestSubtitle } from "@/lib/contest-opening";
import { auth, db } from "@/lib/firebase";
import { listStudioMedia, uploadStudioMedia, type UploadMedia } from "@/lib/studio-media";
import { defaultRoundDuration, readDurationSeconds, readTopTenDescription, roundParticipation, storeDurationFromSeconds, TOP_TEN_FULL_POINTS } from "@/lib/rounds";
import {
  isAltoElLapizTest,
  isCinemaTest,
  defaultImageGuessPrompt,
  emptyOrderingItems,
  emptyCinemaItems,
  isImageGuessTest,
  isOrderingTest,
  isWhatNextTest,
  readOrderingItems,
  readCinemaItems,
  readTestMechanicId,
  readPresentationSettings,
  readTestPresentation,
  readPilotSettings,
  readTestPoints,
  readTimestampMillis,
  TEST_MECHANICS,
} from "@/lib/domain";
import type {
  CinemaClip,
  OrderingVideo,
  TestMechanicId,
} from "@/lib/domain";

const defaultParticipantSettings = {
  mode: "Por equipos", allowTeamCreation: true, teamSize: "Sin límite",
  requireName: true, showLeaderboard: true, allowLateJoin: true,
};

function hostSessions(hostId: string) {
  return query(collection(db, "sessions"), where("hostId", "==", hostId));
}

function isOpenContestSession(data: { contestId?: unknown; status?: unknown; roomStatus?: unknown; surprise?: unknown }, contestId: string) {
  const status = data.surprise === true ? data.roomStatus : data.status;
  return data.contestId === contestId && (status === "waiting" || status === "live");
}

function readSavedTest(document: QueryDocumentSnapshot, id: number, fallbackOrder: number): Test {
  const data = document.data();
  const name = readTestName(data.name || "Nueva prueba");
  const mechanicTitle = readMechanicTitle(data.mechanicTitle, name, data.libraryId);
  const mechanicId = readTestMechanicId(data.mechanicId, mechanicTitle);

  return {
    id,
    firestoreId: document.id,
    name,
    mechanicTitle,
    type: data.type || "Nueva mecánica",
    mechanicId,
    icon: data.icon || "🎯",
    description: mechanicId === "top_ten" ? readTopTenDescription(data.description || "") : data.description || "",
    duration: data.duration == null ? "" : String(data.duration),
    points: mechanicId === "top_ten" ? (data.topTenScoringVersion === 2 ? 3 : TOP_TEN_FULL_POINTS) : readTestPoints(data.points, mechanicId === "drawing_telephone" ? 0 : 1),
    ...(data.topTenScoringVersion === 2 ? { topTenScoringVersion: 2 as const } : {}),
    ...(data.numericScoringVersion === 2 ? { numericScoringVersion: 2 as const } : {}),
    ...(data.potatoRulesVersion === 2 ? { potatoRulesVersion: 2 as const } : {}),
    content: data.content || "",
    solution: data.solution || "",
    mediaUrl: data.mediaUrl || "",
    mediaName: data.mediaName || "",
    mediaType: data.mediaType || "",
    whatNextPreviewUrl: data.whatNextPreviewUrl || "",
    whatNextPreviewName: data.whatNextPreviewName || "",
    whatNextPreviewType: data.whatNextPreviewType || "",
    logoMysteryImageUrl: data.logoMysteryImageUrl || "",
    logoMysteryImageName: data.logoMysteryImageName || "",
    logoSolutionImageUrl: data.logoSolutionImageUrl || "",
    logoSolutionImageName: data.logoSolutionImageName || "",
    participationMode: data.participationMode === "inherit" ? "inherit" : readTestParticipationMode(data.participationMode) || undefined,
    presentation: readTestPresentation(data.presentation, mechanicTitle, mechanicId),
    libraryId: typeof data.libraryId === "number" ? data.libraryId : undefined,
    ...(isOrderingTest(mechanicTitle, mechanicId) ? { orderingItems: readOrderingItems(data.orderingItems) } : {}),
    ...(isCinemaTest(mechanicTitle) ? { cinemaItems: readCinemaItems(data.cinemaItems) } : {}),
    order: typeof data.order === "number" && Number.isFinite(data.order) ? data.order : fallbackOrder,
  };
}

function nextTestOrder(tests: Test[]) {
  return tests.reduce((next, test, index) => Math.max(next, (test.order ?? index) + 1), tests.length);
}

export default function HomePage() {
  const [activeSection, setActiveSection] = useState("Inicio");
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [contestSaving, setContestSaving] = useState(false);
  const [testSaving, setTestSaving] = useState(false);
  const [testAdding, setTestAdding] = useState(false);
  const [deletingTestId, setDeletingTestId] = useState<number | null>(null);
  const [cloningTestId, setCloningTestId] = useState<number | null>(null);
  const [clonedTest, setClonedTest] = useState<{ contestId: number; testId: number } | null>(null);
  const [contestsLoading, setContestsLoading] = useState(false);
  const [contests, setContests] = useState(initialContests);
  const [featuredId, setFeaturedId] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [editingContestName, setEditingContestName] = useState(initialContests[0].name);
  const [editingContestSubtitle, setEditingContestSubtitle] = useState(initialContests[0].subtitle);
  const [editingContestStatus, setEditingContestStatus] = useState(initialContests[0].status);
  const [search, setSearch] = useState("");
  const [librarySearch, setLibrarySearch] = useState("");
  const [templateSearch, setTemplateSearch] = useState("");
  const [catalogActionBusy, setCatalogActionBusy] = useState(false);
  const [tests, setTests] = useState(initialTests);
  const [showTestModal, setShowTestModal] = useState(false);
  const [newTestName, setNewTestName] = useState("");
  const [editorTab, setEditorTab] = useState("Pruebas");
  const [designSettings, setDesignSettings] = useState(DEFAULT_DESIGN);
  const [ambienceSettings, setAmbienceSettings] = useState(DEFAULT_AMBIENCE);
  const [participantSettings, setParticipantSettings] = useState(defaultParticipantSettings);
  const [openSession, setOpenSession] = useState<LiveSession | null>(null);
  const [settingsLoadedFor, setSettingsLoadedFor] = useState("");
  const [savedLook, setSavedLook] = useState<{ contestId: string; design: typeof DEFAULT_DESIGN; ambience: typeof DEFAULT_AMBIENCE; sessions: number } | null>(null);
  const [sessionBusy, setSessionBusy] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [selectedTestId, setSelectedTestId] = useState<number | null>(null);
  const [testTab, setTestTab] = useState("General");
  const [editingTestName, setEditingTestName] = useState("");
  const [editingTestType, setEditingTestType] = useState("");
  const [editingTestMechanicId, setEditingTestMechanicId] =
    useState<TestMechanicId>("short_answer");
  const [editingTestDescription, setEditingTestDescription] = useState("");
  const [editingTestDuration, setEditingTestDuration] = useState("");
  const [editingTestPoints, setEditingTestPoints] = useState("1");
  const [editingTestContent, setEditingTestContent] = useState("");
  const [editingTestSolution, setEditingTestSolution] = useState("");
  const [editingTestParticipationMode, setEditingTestParticipationMode] =
    useState<TestParticipationMode>("");
  const [editingPresentation, setEditingPresentation] = useState(() => readPresentationSettings(null));
  const [pilotSettings, setPilotSettings] = useState(() => readPilotSettings(null));
  const [editingTestMediaUrl, setEditingTestMediaUrl] = useState("");
  const [editingTestMediaName, setEditingTestMediaName] = useState("");
  const [editingTestMediaType, setEditingTestMediaType] = useState("");
  const [editingWhatNextPreviewUrl, setEditingWhatNextPreviewUrl] = useState("");
  const [editingWhatNextPreviewName, setEditingWhatNextPreviewName] = useState("");
  const [editingWhatNextPreviewType, setEditingWhatNextPreviewType] = useState("");
  const [editingLogoMysteryImageUrl, setEditingLogoMysteryImageUrl] = useState("");
  const [editingLogoMysteryImageName, setEditingLogoMysteryImageName] = useState("");
  const [editingLogoSolutionImageUrl, setEditingLogoSolutionImageUrl] = useState("");
  const [editingLogoSolutionImageName, setEditingLogoSolutionImageName] = useState("");
  const [editingOrderingItems, setEditingOrderingItems] =
    useState<OrderingVideo[]>(emptyOrderingItems);
  const [editingCinemaItems, setEditingCinemaItems] =
    useState<CinemaClip[]>(emptyCinemaItems);
  const [mediaLibrary, setMediaLibrary] = useState<{ owner: string; assets: MediaAsset[] } | null>(null);
  const [mediaUploads, setMediaUploads] = useState(0);
  const [aiTopic, setAiTopic] = useState("");
  const [aiMechanic, setAiMechanic] = useState("Preguntas de respuesta libre");
  const [aiDifficulty, setAiDifficulty] = useState("Intermedia");
  const [aiCount, setAiCount] = useState("5");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiOutput, setAiOutput] = useState("");
  const [aiMessage, setAiMessage] = useState("");
  const [aiReview, setAiReview] = useState("");
  const [aiReviewBusy, setAiReviewBusy] = useState(false);
  const [aiMechanicIdea, setAiMechanicIdea] = useState("");
  const [aiMechanicBusy, setAiMechanicBusy] = useState(false);
  const [aiTemplate, setAiTemplate] = useState("");
  const [aiTemplateBusy, setAiTemplateBusy] = useState(false);

  const selectedTestIndex = tests.findIndex((test) => test.id === selectedTestId);
  const selectedTest = tests[selectedTestIndex];
  const mediaAssets = mediaLibrary && mediaLibrary.owner === authUser?.uid ? mediaLibrary.assets : [];

  useEffect(() => onAuthStateChanged(auth, setAuthUser), []);

  useEffect(() => {
    if (!authUser) return;

    const user = authUser;
    let active = true;
    async function loadMediaAssets() {
      try {
        const assets = await listStudioMedia(user.uid);
        if (active) {
          setMediaLibrary((current) => {
            const uploaded = current?.owner === user.uid ? current.assets : [];
            return { owner: user.uid, assets: [...new Map([...assets, ...uploaded].map((asset) => [asset.url, asset])).values()] };
          });
        }
      } catch (error) {
        console.error(error);
      }
    }

    loadMediaAssets();
    return () => {
      active = false;
    };
  }, [authUser]);

  useEffect(() => {
    if (!authUser) return;

    const user = authUser;
    let active = true;

    async function loadContests() {
      setContestsLoading(true);
      try {
        const contestsQuery = query(
          collection(db, "contests"),
          where("ownerId", "==", user.uid),
        );
        const snapshot = await getDocs(contestsQuery);

        if (!active) return;

        if (snapshot.empty) {
          setContests([]);
          setFeaturedId(0);
          setEditingContestName("");
          setEditingContestSubtitle("");
          setEditingContestStatus("draft");
          setTests([]);
          return;
        }

        const savedContests: Contest[] = snapshot.docs.map((document, index) => {
          const data = document.data();

          return {
            id: Date.now() + index,
            firestoreId: document.id,
            surprise: data.surprise === true,
            createdOn: data.createdAt?.toDate?.().toLocaleDateString("es-ES"),
            name: data.name || "Nuevo concurso",
            subtitle: readContestSubtitle(data.subtitle, data.description),
            tests: typeof data.testCount === "number" ? data.testCount : Array.isArray(data.testIds) ? data.testIds.length : 0,
            status: readContestStatus(data.status),
            category: "Guardado en Firebase",
            color: "bg-[#9BB6A0]",
            icon: "🎉",
          };
        });

        setContests(savedContests);
        setFeaturedId(savedContests[0].id);
        setEditingContestName(savedContests[0].name);
        setEditingContestSubtitle(savedContests[0].subtitle);
        setEditingContestStatus(savedContests[0].status);
      } catch (error) {
        console.error(error);
        setAuthError("No se pudieron cargar tus concursos guardados.");
      } finally {
        setContestsLoading(false);
      }
    }

    loadContests();

    return () => {
      active = false;
    };
  }, [authUser]);

  async function signInWithGoogle() {
    setAuthBusy(true);
    setAuthError("");

    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (error) {
      console.error(error);
      setAuthError("No se pudo iniciar sesión con Google.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function signOutFromStudio() {
    setAuthBusy(true);
    setAuthError("");

    try {
      await signOut(auth);
    } catch (error) {
      console.error(error);
      setAuthError("No se pudo cerrar la sesión.");
    } finally {
      setAuthBusy(false);
    }
  }

  const uploadMedia: UploadMedia = async (file, kind, onProgress) => {
    const user = auth.currentUser;
    if (!user || user.uid !== authUser?.uid) throw new Error("Inicia sesión con Google para subir archivos.");
    if (testSaving || contestSaving) throw new Error("Espera a que terminen de guardarse los cambios.");

    setMediaUploads((current) => current + 1);
    try {
      const asset = await uploadStudioMedia(user.uid, file, kind, onProgress);
      if (auth.currentUser?.uid !== user.uid) throw new Error("La sesión de Google ha cambiado.");
      setMediaLibrary((current) => ({
        owner: user.uid,
        assets: [...(current?.owner === user.uid ? current.assets : []), asset],
      }));
      return asset;
    } finally {
      setMediaUploads((current) => current - 1);
    }
  };

  async function saveTest(): Promise<boolean> {
    if (testSaving || mediaUploads > 0) return false;

    setAuthError("");

    if (!selectedTest) {
      setAuthError("Selecciona una prueba antes de guardarla.");
      return false;
    }

    const storedDuration = storeDurationFromSeconds(editingTestDuration);
    const points = Number(editingTestPoints);

    if (!editingTestName.trim()) {
      setAuthError("La prueba necesita un nombre.");
      return false;
    }
    if (storedDuration === null) {
      setAuthError("Introduce una duración de al menos 1 segundo, usa 0 o deja el campo vacío.");
      return false;
    }
    if (!Number.isSafeInteger(points) || points < (editingTestMechanicId === "drawing_telephone" ? 0 : 1)) {
      setAuthError(editingTestMechanicId === "drawing_telephone" ? "Introduce 0 o un número entero de puntos." : "El valor de la prueba debe ser un número entero de al menos 1 punto.");
      return false;
    }

    if (!authUser || !featured?.firestoreId) {
      setAuthError("Inicia sesión y abre un concurso guardado antes de guardar la prueba.");
      return false;
    }

    if (!selectedTest.firestoreId) {
      setAuthError("Esta prueba todavía no está vinculada a un concurso guardado.");
      return false;
    }

    const mechanicTitle = readMechanicTitle(selectedTest.mechanicTitle, selectedTest.name, selectedTest.libraryId);
    const updatedTest: Test = {
      ...selectedTest,
      mechanicTitle,
      name: editingTestName.trim(),
      type: editingTestType.trim(),
      mechanicId: editingTestMechanicId,
      description: editingTestDescription.trim(),
      duration: editingTestMechanicId === "last_standing" ? (storedDuration === "0" ? "" : storedDuration) : editingTestMechanicId === "drawing_telephone" ? "" : storedDuration || (editingTestMechanicId !== "top_ten" && defaultRoundDuration(editingTestMechanicId) ? "0" : ""),
      points,
      content: editingTestContent,
      solution: editingTestMechanicId === "drawing_telephone" || editingTestMechanicId === "last_standing" ? "" : editingTestSolution,
      mediaUrl:
        isOrderingTest(mechanicTitle, editingTestMechanicId) ||
        isAltoElLapizTest(mechanicTitle) ||
        isCinemaTest(mechanicTitle)
          ? ""
          : editingTestMediaUrl,
      mediaName:
        isOrderingTest(mechanicTitle, editingTestMechanicId) ||
        isAltoElLapizTest(mechanicTitle) ||
        isCinemaTest(mechanicTitle)
          ? ""
          : editingTestMediaName,
      mediaType:
        isOrderingTest(mechanicTitle, editingTestMechanicId) ||
        isAltoElLapizTest(mechanicTitle) ||
        isCinemaTest(mechanicTitle)
          ? ""
          : editingTestMediaType,
      whatNextPreviewUrl: isWhatNextTest(mechanicTitle)
        ? editingWhatNextPreviewUrl
        : "",
      whatNextPreviewName: isWhatNextTest(mechanicTitle)
        ? editingWhatNextPreviewName
        : "",
      whatNextPreviewType: isWhatNextTest(mechanicTitle)
        ? editingWhatNextPreviewType
        : "",
      logoMysteryImageUrl: editingLogoMysteryImageUrl,
      logoMysteryImageName: editingLogoMysteryImageName,
      logoSolutionImageUrl: editingLogoSolutionImageUrl,
      logoSolutionImageName: editingLogoSolutionImageName,
      participationMode: editingTestMechanicId === "last_standing" ? "oral" : editingTestMechanicId === "drawing_telephone" ? "individual" : editingTestParticipationMode || "inherit",
      presentation: editingPresentation,
      ...(isOrderingTest(mechanicTitle, editingTestMechanicId)
        ? { orderingItems: editingOrderingItems }
        : {}),
      ...(isCinemaTest(mechanicTitle)
        ? { cinemaItems: editingCinemaItems }
        : {}),
    };

    setTestSaving(true);

    try {
      await setDoc(
        doc(
          db,
          "contests",
          featured.firestoreId,
          "tests",
          selectedTest.firestoreId,
        ),
        {
          name: updatedTest.name,
          mechanicTitle,
          type: updatedTest.type,
          mechanicId: updatedTest.mechanicId,
          description: updatedTest.description,
          duration: updatedTest.duration,
          points: updatedTest.points,
          ...(updatedTest.topTenScoringVersion === 2 ? { topTenScoringVersion: 2 } : {}),
          ...(updatedTest.numericScoringVersion === 2 ? { numericScoringVersion: 2 } : {}),
          ...(updatedTest.potatoRulesVersion === 2 ? { potatoRulesVersion: 2 } : {}),
          content: updatedTest.content,
          solution: updatedTest.solution,
          mediaUrl: updatedTest.mediaUrl || "",
          mediaName: updatedTest.mediaName || "",
          mediaType: updatedTest.mediaType || "",
          whatNextPreviewUrl: updatedTest.whatNextPreviewUrl || "",
          whatNextPreviewName: updatedTest.whatNextPreviewName || "",
          whatNextPreviewType: updatedTest.whatNextPreviewType || "",
          logoMysteryImageUrl: updatedTest.logoMysteryImageUrl || "",
          logoMysteryImageName: updatedTest.logoMysteryImageName || "",
          logoSolutionImageUrl: updatedTest.logoSolutionImageUrl || "",
          logoSolutionImageName: updatedTest.logoSolutionImageName || "",
          participationMode: updatedTest.participationMode || "",
          presentation: updatedTest.presentation,
          ...(updatedTest.orderingItems
            ? { orderingItems: updatedTest.orderingItems }
            : {}),
          ...(updatedTest.cinemaItems
            ? { cinemaItems: updatedTest.cinemaItems }
            : {}),
          icon: updatedTest.icon,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );

      setTests((previous) =>
        previous.map((test) => (test.id === selectedTest.id ? updatedTest : test)),
      );
      return true;
    } catch (error) {
      console.error(error);
      setAuthError("No se pudo guardar la prueba en Firebase.");
      return false;
    } finally {
      setTestSaving(false);
    }
  }

  async function addTest() {
    if (testAdding) return;

    setAuthError("");

    if (!newTestName.trim()) {
      setAuthError("Escribe un nombre para la nueva prueba.");
      return;
    }

    const name = newTestName.trim();
    const order = nextTestOrder(tests);
    let firestoreId: string | undefined;

    setTestAdding(true);

    try {
      if (authUser && featured?.firestoreId) {
        try {
          const document = await addDoc(
            collection(db, "contests", featured.firestoreId, "tests"),
            {
              name,
              type: "Respuesta corta",
              mechanicId: "short_answer",
              icon: "🎯",
              description: "",
              duration: "",
              points: 1,
              content: "",
              solution: "",
              order,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
          );
          firestoreId = document.id;
        } catch (error) {
          console.error(error);
          setAuthError("No se pudo guardar la nueva prueba en Firebase.");
          return;
        }
      }

      setTests((previous) => [
        ...previous,
        {
          id: Date.now(),
          firestoreId,
          name,
          type: "Respuesta corta",
          mechanicId: "short_answer",
          icon: "🎯",
          description: "",
          duration: "",
          points: 1,
          content: "",
          solution: "",
          order,
        },
      ]);

      if (authUser && featured?.firestoreId) {
        try {
          await setDoc(
            doc(db, "contests", featured.firestoreId),
            { testCount: tests.length + 1, updatedAt: serverTimestamp() },
            { merge: true },
          );
        } catch (error) {
          console.error(error);
          setAuthError("La prueba se creó, pero no se pudo actualizar el contador del concurso.");
        }
      }

      setNewTestName("");
      setShowTestModal(false);
    } finally {
      setTestAdding(false);
    }
  }

  async function deleteTest(id: number) {
    if (deletingTestId !== null) return;

    const testToDelete = tests.find((test) => test.id === id);

    if (!testToDelete) return;
    if (!window.confirm(`¿Eliminar la prueba «${testToDelete.name}»?`)) return;

    setAuthError("");
    setDeletingTestId(id);

    try {
      if (authUser && featured?.firestoreId && testToDelete.firestoreId) {
        await deleteDoc(
          doc(
            db,
            "contests",
            featured.firestoreId,
            "tests",
            testToDelete.firestoreId,
          ),
        );

        try {
          await setDoc(
            doc(db, "contests", featured.firestoreId),
            { testCount: Math.max(0, tests.length - 1), updatedAt: serverTimestamp() },
            { merge: true },
          );
        } catch (error) {
          console.error(error);
          setAuthError("La prueba se eliminó, pero no se pudo actualizar el contador del concurso.");
        }
      }

      setTests((previous) => previous.filter((test) => test.id !== id));
    } catch (error) {
      console.error(error);
      setAuthError("No se pudo eliminar la prueba de Firebase.");
    } finally {
      setDeletingTestId(null);
    }
  }

  async function moveTest(index: number, direction: number) {
    const newIndex = index + direction;

    if (newIndex < 0 || newIndex >= tests.length) return;

    const updated = [...tests];
    [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];

    const ordered = updated.map((test, order) => ({ ...test, order }));
    setTests(ordered);

    const contestId = featured?.firestoreId;
    if (!authUser || !contestId) return;

    try {
      const batch = writeBatch(db);
      for (const test of ordered) {
        if (test.firestoreId) {
          batch.update(doc(db, "contests", contestId, "tests", test.firestoreId), { order: test.order, updatedAt: serverTimestamp() });
        }
      }
      await batch.commit();
    } catch (error) {
      console.error(error);
      setTests((current) => current === ordered ? tests : current);
      setAuthError("No se pudo reordenar las pruebas en Firebase.");
    }
  }

  async function cloneTest(test: Test) {
    if (!featured || cloningTestId !== null || testAdding || deletingTestId !== null || catalogActionBusy) return;

    const contestId = featured.id;
    const sourceId = test.firestoreId;
    const cloneId = tests.reduce((id, item) => Math.max(id, item.id + 1), test.id + 1);
    setAuthError("");
    setClonedTest(null);
    setCloningTestId(test.id);

    try {
      let copy: Test;
      let total: number;
      if (featured.firestoreId) {
        if (!authUser || !sourceId) throw new Error("La prueba debe estar guardada para poder clonarla.");
        const contestRef = doc(db, "contests", featured.firestoreId);
        const testCollection = collection(contestRef, "tests");
        const cloneRef = doc(testCollection);
        const result = await runTransaction(db, async (transaction) => {
          // Updating the contest serializes clones. Retries read the latest list and append after it.
          const contest = await transaction.get(contestRef);
          const source = await transaction.get(doc(testCollection, sourceId));
          if (!contest.exists() || !source.exists()) throw new Error("La prueba ya no está disponible.");

          const snapshot = await getDocsFromServer(testCollection);
          const order = snapshot.docs.reduce((highest, item) => {
            const value = item.get("order");
            return typeof value === "number" && Number.isFinite(value) ? Math.max(highest, value) : highest;
          }, snapshot.size - 1) + 1;
          const testCount = snapshot.size + 1;
          transaction.set(cloneRef, {
            ...source.data(),
            order,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          transaction.update(contestRef, { testCount, updatedAt: serverTimestamp() });
          return { copy: { ...readSavedTest(source, cloneId, order), firestoreId: cloneRef.id, order }, testCount };
        });
        copy = result.copy;
        total = result.testCount;
      } else {
        copy = { ...structuredClone(test), id: cloneId, order: nextTestOrder(tests) };
        total = tests.length + 1;
      }

      setTests((previous) => previous.some((item) => item.id === test.id && item.firestoreId === sourceId)
        ? [...previous, copy]
        : previous);
      setContests((previous) => previous.map((contest) => contest.id === contestId ? { ...contest, tests: total } : contest));
      setClonedTest({ contestId, testId: copy.id });
    } catch (error) {
      console.error(error);
      setAuthError("No se pudo clonar la prueba. Vuelve a abrir el concurso e inténtalo de nuevo.");
    } finally {
      setCloningTestId(null);
    }
  }

  const featured = contests.find((contest) => contest.id === featuredId);
  const activeContestId = featured?.firestoreId;
  const liveSession = openSession && openSession.contestId === activeContestId ? openSession : null;
  const settingsReady = !activeContestId || settingsLoadedFor === activeContestId;
  const lookJustSaved = savedLook && savedLook.contestId === activeContestId &&
    savedLook.design === designSettings && savedLook.ambience === ambienceSettings ? savedLook : null;

  useEffect(() => {
    if (!authUser || !featured?.firestoreId) return;

    if (featured.surprise) {
      startTransition(() => setTests([]));
      return;
    }
    const contestId = featured.id;
    const firestoreContestId = featured.firestoreId;
    let active = true;

    async function loadTests() {
      setTests([]);

      try {
        const snapshot = await getDocs(
          collection(db, "contests", firestoreContestId, "tests"),
        );

        if (!active) return;

        if (snapshot.empty) {
          setContests((previous) =>
            previous.map((item) =>
              item.id === contestId ? { ...item, tests: 0 } : item,
            ),
          );
          return;
        }

        const localIdStart = Date.now();
        const savedTests = snapshot.docs
          .map((document, index) => readSavedTest(document, localIdStart + index, index))
          .sort((first, second) => first.order! - second.order! || (first.firestoreId || "").localeCompare(second.firestoreId || ""));

        setTests(savedTests);
        setContests((previous) =>
          previous.map((item) =>
            item.id === contestId
              ? { ...item, tests: savedTests.length }
              : item,
          ),
        );
      } catch (error) {
        console.error(error);
        setAuthError("No se pudieron cargar las pruebas guardadas.");
      }
    }

    loadTests();

    return () => {
      active = false;
    };
  }, [authUser, featured?.firestoreId, featured?.id, featured?.surprise]);

  useEffect(() => {
    if (!authUser || !featured?.firestoreId) return;

    let active = true;
    const firestoreContestId = featured.firestoreId;

    async function loadContestSettings() {
      try {
        const snapshot = await getDoc(doc(db, "contests", firestoreContestId));
        const settings = snapshot.data()?.settings;

        if (!active) return;
        const pilot = readPilotSettings(settings?.pilot);
        setPilotSettings({ ...pilot, duration: readDurationSeconds(pilot.duration) });
        setDesignSettings(readDesignSettings(settings?.design));
        setAmbienceSettings(readAmbienceSettings(settings?.ambience));
        setParticipantSettings({ ...defaultParticipantSettings, ...settings?.participants });
        setSettingsLoadedFor(firestoreContestId);
      } catch (error) {
        console.error(error);
        setAuthError("No se pudo cargar la configuración del concurso.");
      }
    }

    loadContestSettings();

    return () => {
      active = false;
    };
  }, [authUser, featured?.firestoreId]);

  useEffect(() => {
    if (!authUser || !activeContestId) return;
    return onSnapshot(hostSessions(authUser.uid), (snapshot) => {
      const current = snapshot.docs.filter((session) => isOpenContestSession(session.data(), activeContestId)).sort((first, second) =>
        Number(second.data().status === "live") - Number(first.data().status === "live") ||
        readTimestampMillis(second.data().createdAt) - readTimestampMillis(first.data().createdAt))[0];
      setOpenSession(current ? { id: current.id, contestId: activeContestId, accessCode: current.data().accessCode, status: current.data().surprise ? current.data().roomStatus : current.data().status } : null);
    }, (failure) => {
      console.error(failure);
      setAuthError("No se pudo consultar la sesión abierta de este concurso.");
    });
  }, [authUser, activeContestId]);

  const otherContests = contests.filter(
    (contest) =>
      contest.id !== featuredId &&
      contest.name.toLowerCase().includes(search.toLowerCase()),
  );

  function selectContest(contest: Contest) {
    if (contest.id !== featuredId) {
      setSettingsLoadedFor("");
      setDesignSettings(DEFAULT_DESIGN);
      setAmbienceSettings(DEFAULT_AMBIENCE);
      setParticipantSettings(defaultParticipantSettings);
    }
    setFeaturedId(contest.id);
    setEditingContestName(contest.name);
    setEditingContestSubtitle(contest.subtitle);
    setEditingContestStatus(contest.status);
  }

  function openContest(contest: Contest) {
    selectContest(contest);
    setActiveSection("Editor de concurso");
  }

  function editTest(test: Test) {
    const mechanicTitle = readMechanicTitle(test.mechanicTitle, test.name, test.libraryId);
    const mechanicId = readTestMechanicId(test.mechanicId, mechanicTitle);
    setSelectedTestId(test.id);
    setEditingTestName(test.name);
    setEditingTestMechanicId(mechanicId);
    setEditingTestType(
      mechanicId === "custom"
        ? test.type
        : TEST_MECHANICS.find((mechanic) => mechanic.id === mechanicId)?.label ||
            test.type,
    );
    setEditingTestDescription(test.description);
    const defaultDuration = defaultRoundDuration(mechanicId);
    setEditingTestDuration(readDurationSeconds(test.duration) || (defaultDuration ? String(defaultDuration / 1000) : ""));
    setEditingTestPoints(String(test.points));
    setEditingTestContent(
      isImageGuessTest(mechanicTitle, mechanicId) && !test.content.trim()
        ? defaultImageGuessPrompt(mechanicTitle, mechanicId)
        : test.content,
    );
    setEditingTestSolution(test.solution);
    setEditingTestParticipationMode(roundParticipation(mechanicId, test.participationMode));
    setEditingPresentation(readTestPresentation(test.presentation, mechanicTitle, mechanicId));
    setEditingTestMediaUrl(test.mediaUrl || "");
    setEditingTestMediaName(test.mediaName || "");
    setEditingTestMediaType(test.mediaType || "");
    setEditingWhatNextPreviewUrl(test.whatNextPreviewUrl || "");
    setEditingWhatNextPreviewName(test.whatNextPreviewName || "");
    setEditingWhatNextPreviewType(test.whatNextPreviewType || "");
    setEditingLogoMysteryImageUrl(test.logoMysteryImageUrl || "");
    setEditingLogoMysteryImageName(test.logoMysteryImageName || "");
    setEditingLogoSolutionImageUrl(test.logoSolutionImageUrl || "");
    setEditingLogoSolutionImageName(test.logoSolutionImageName || "");
    setEditingOrderingItems(readOrderingItems(test.orderingItems));
    setEditingCinemaItems(readCinemaItems(test.cinemaItems));
    setTestTab("General");
    setActiveSection("Editor de prueba");
  }

  function selectTestMedia(asset: MediaAsset | null) {
    setEditingTestMediaUrl(asset?.url || "");
    setEditingTestMediaName(asset?.name || "");
    setEditingTestMediaType(asset?.contentType || "");
  }

  function selectWhatNextPreview(asset: MediaAsset | null) {
    setEditingWhatNextPreviewUrl(asset?.url || "");
    setEditingWhatNextPreviewName(asset?.name || "");
    setEditingWhatNextPreviewType(asset?.contentType || "");
  }

  function selectLogoMysteryImage(asset: MediaAsset | null) {
    setEditingLogoMysteryImageUrl(asset?.url || "");
    setEditingLogoMysteryImageName(asset?.name || "");
  }

  function selectLogoSolutionImage(asset: MediaAsset | null) {
    setEditingLogoSolutionImageUrl(asset?.url || "");
    setEditingLogoSolutionImageName(asset?.name || "");
  }

  function updateOrderingItems(items: OrderingVideo[]) {
    setEditingOrderingItems(items);
  }

  function updateCinemaItems(items: CinemaClip[]) {
    setEditingCinemaItems(items);
  }

  async function saveTestAndExit() {
    const saved = await saveTest();
    if (saved) setActiveSection("Editor de concurso");
  }

  async function saveContest(appearanceOnly = false): Promise<boolean> {
    if (contestSaving || sessionBusy || mediaUploads > 0 || !settingsReady) return false;

    setAuthError("");
    const pilotDuration = appearanceOnly ? "" : storeDurationFromSeconds(pilotSettings.duration);
    if (pilotDuration === null) {
      setAuthError("Introduce una duración de al menos 1 segundo para la piloto, usa 0 o deja el campo vacío.");
      return false;
    }
    if (!appearanceOnly && (!pilotSettings.question.trim() || Object.values(pilotSettings.answers).some((answer) => !answer.trim()))) {
      setAuthError("Completa la pregunta y las cuatro opciones de la prueba piloto antes de guardar.");
      return false;
    }

    if (!featured) {
      setAuthError("Selecciona un concurso antes de guardarlo.");
      return false;
    }

    const name = editingContestName.trim();
    const subtitle = editingContestSubtitle.trim();
    const status = editingContestStatus;

    if (!appearanceOnly && !name) {
      setAuthError("El concurso necesita un nombre.");
      return false;
    }

    if (!authUser || !featured.firestoreId) {
      setAuthError("Inicia sesión con Google para guardar el concurso.");
      return false;
    }

    setContestSaving(true);

    try {
      const contestId = featured.firestoreId;
      const contestRef = doc(db, "contests", contestId);
      const sessions = await getDocsFromServer(hostSessions(authUser.uid));
      const openSessions = sessions.docs.filter((session) => isOpenContestSession(session.data(), contestId));
      const sessionCount = await runTransaction(db, async (transaction) => {
        const [contestSnapshot, ...openSnapshots] = await Promise.all([
          transaction.get(contestRef), ...openSessions.map((session) => transaction.get(session.ref)),
        ]);
        if (!contestSnapshot.exists()) throw new Error("El concurso ya no está disponible.");
        const active = openSnapshots.filter((session) => {
          const data = session.data();
          return data?.contestId === contestId && data.hostId === authUser.uid && ["live", "waiting"].includes(data.status);
        });
        transaction.update(contestRef, {
          "settings.design": designSettings, "settings.ambience": ambienceSettings, updatedAt: serverTimestamp(),
          ...(!appearanceOnly ? { name, subtitle, status, "settings.participants": participantSettings, "settings.pilot": { ...pilotSettings, duration: pilotDuration } } : {}),
        });
        for (const session of active) {
          transaction.update(session.ref, {
            "settings.design": designSettings, "settings.ambience": ambienceSettings,
            "settings.showScoresOnTv": designSettings.scoreboard !== "Oculto",
            ...(!appearanceOnly ? { contestName: name, contestSubtitle: subtitle } : {}),
          });
        }
        return active.length;
      });

      setSavedLook({ contestId, design: designSettings, ambience: ambienceSettings, sessions: sessionCount });
      if (!appearanceOnly) setContests((previous) =>
        previous.map((contest) => contest.id === featured.id ? { ...contest, name, subtitle, status } : contest),
      );
      return true;
    } catch (error) {
      console.error(error);
      setAuthError("No se pudo actualizar el concurso en Firebase.");
      return false;
    } finally {
      setContestSaving(false);
    }
  }

  async function createSession() {
    if (contestSaving || sessionBusy || mediaUploads > 0 || !settingsReady) return;

    if (!authUser || !featured?.firestoreId) {
      setAuthError("Inicia sesión y guarda el concurso antes de abrir una sesión.");
      return;
    }

    setSessionBusy(true);
    setAuthError("");

    try {
      const contestId = featured.firestoreId;
      if (featured.surprise) {
        const {id,accessCode} = await surpriseCommand({action:"open",contestId});
        setOpenSession({id,accessCode,contestId,status:"waiting"});
        return;
      }
      const sessionList = await getDocsFromServer(hostSessions(authUser.uid));
      const openSessions = sessionList.docs.filter((session) => isOpenContestSession(session.data(), contestId));
      if (openSessions.length && !window.confirm("¿Cerrar la sesión anterior y abrir una nueva con equipos y marcador desde cero?")) return;

      const usedCodes = new Set(sessionList.docs.map((session) => session.data().accessCode));
      const randomValues = new Uint32Array(1);
      let accessCode: string;
      do {
        crypto.getRandomValues(randomValues);
        accessCode = String((randomValues[0] % 900000) + 100000);
      } while (usedCodes.has(accessCode));

      const teamSize = participantSettings.teamSize.match(/\d+/);
      const sessionRef = doc(collection(db, "sessions"));
      const contestRef = doc(db, "contests", contestId);
      const sessionData = {
        contestId: featured.firestoreId,
        contestName: featured.name,
        contestSubtitle: featured.subtitle,
        hostId: authUser.uid,
        accessCode,
        status: "waiting",
        openingScreen: "lobby",
        showJoinQr: true,
        pilotCompleted: false,
        activeTestId: null,
        activePhase: null,
        testProgress: null,
        intermissionNextTestId: null,
        intermissionShown: false,
        orderingPlaybackIndex: 0,
        orderingPlaybackStartedAt: 0,
        settings: {
          participationMode: participantSettings.mode === "Individual" ? "individual" : participantSettings.mode === "Oral / manual" ? "oral" : "team",
          allowTeamCreation: participantSettings.allowTeamCreation,
          requireName: participantSettings.requireName,
          allowLateJoin: participantSettings.allowLateJoin,
          showLeaderboard: participantSettings.showLeaderboard,
          showScoresOnTv: designSettings.scoreboard !== "Oculto",
          maxTeamSize: teamSize ? Number(teamSize[0]) : null,
          design: designSettings,
          ambience: ambienceSettings,
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await runTransaction(db, async (transaction) => {
        const contest = await transaction.get(contestRef);
        if (!contest.exists() || contest.data().ownerId !== authUser.uid) throw new Error("El concurso ya no está disponible.");
        const latestSessionId = contest.data().latestSessionId;
        if (typeof latestSessionId === "string" && !sessionList.docs.some((session) => session.id === latestSessionId)) {
          throw new Error("Ya se abrió otra sesión de este concurso. Revisa la sesión más reciente.");
        }

        const current = await Promise.all(openSessions.map((session) => transaction.get(session.ref)));
        for (const session of current) {
          const data = session.data();
          if (data?.hostId === authUser.uid && isOpenContestSession(data, contestId)) {
            transaction.update(session.ref, { status: "finished", showJoinQr: false, updatedAt: serverTimestamp() });
          }
        }
        transaction.set(sessionRef, sessionData);
        transaction.update(contestRef, { latestSessionId: sessionRef.id });
      });

      setLinkCopied(false);
      setOpenSession({ id: sessionRef.id, contestId, accessCode, status: "waiting" });
    } catch (error) {
      console.error(error);
      setAuthError(error instanceof Error && error.message.startsWith("Ya se abrió") ? error.message : "No se pudo crear la sesión del concurso.");
    } finally {
      setSessionBusy(false);
    }
  }

  async function copySessionLink() {
    if (!liveSession) return;

    const joinLink = `${window.location.origin}/join?session=${liveSession.accessCode}`;

    try {
      await navigator.clipboard.writeText(joinLink);
      setAuthError("");
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 1800);
    } catch (error) {
      console.error(error);
      setAuthError("No se pudo copiar el enlace. Cópialo manualmente desde la barra del navegador.");
    }
  }

  async function cloneContest(original: Contest) {
    if (original.surprise || !authUser || !original.firestoreId || authBusy || contestSaving || sessionBusy || mediaUploads > 0) return;
    setAuthBusy(true);
    setAuthError("");

    try {
      const sourceRef = doc(db, "contests", original.firestoreId);
      const [source, testsSnapshot] = await Promise.all([
        getDocFromServer(sourceRef),
        getDocsFromServer(collection(sourceRef, "tests")),
      ]);
      const sourceData = source.data();
      if (!sourceData || sourceData.ownerId !== authUser.uid) throw new Error("El concurso original ya no está disponible.");

      const copyRef = doc(collection(db, "contests"));
      const name = `${sourceData.name || original.name} (copia)`;
      const subtitle = readContestSubtitle(sourceData.subtitle, sourceData.description);
      const batch = writeBatch(db);
      batch.set(copyRef, {
        ownerId: authUser.uid,
        name,
        subtitle,
        status: "draft",
        settings: sourceData.settings ?? {},
        testCount: testsSnapshot.size,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const orderedTests = testsSnapshot.docs.map((test, index) => {
        const order: unknown = test.data().order;
        return { test, order: typeof order === "number" && Number.isFinite(order) ? order : index };
      }).sort((first, second) => first.order - second.order || first.test.id.localeCompare(second.test.id));
      for (const [order, { test }] of orderedTests.entries()) {
        batch.set(doc(collection(copyRef, "tests")), {
          ...test.data(),
          order,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();

      const copy: Contest = {
        ...original, id: Date.now(), firestoreId: copyRef.id, name, subtitle, status: "draft", tests: testsSnapshot.size,
      };
      setContests((previous) => [copy, ...previous]);
      setEditorTab("Pruebas");
      openContest(copy);
    } catch (error) {
      console.error(error);
      setAuthError("No se pudo clonar el concurso.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function deleteContest() {
    if (!featured) return;
    if (!window.confirm(`¿Eliminar «${featured.name}» y todas sus pruebas?`)) return;

    setAuthBusy(true);
    setAuthError("");

    try {
      if (authUser && featured.firestoreId && featured.surprise) {
        await surpriseCommand({action:"delete",contestId:featured.firestoreId});
      } else if (authUser && featured.firestoreId) {
        const testsSnapshot = await getDocs(
          collection(db, "contests", featured.firestoreId, "tests"),
        );
        const batch = writeBatch(db);

        testsSnapshot.docs.forEach((testDocument) => {
          batch.delete(testDocument.ref);
        });
        batch.delete(doc(db, "contests", featured.firestoreId));
        await batch.commit();
      }

      const remaining = contests.filter((contest) => contest.id !== featured.id);
      setContests(remaining);
      setFeaturedId(remaining[0]?.id ?? 0);
      setActiveSection("Inicio");
    } catch (error) {
      console.error(error);
      setAuthError("No se pudo eliminar el concurso de Firebase.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function createContest() {
    if (authBusy) return;

    setAuthError("");

    if (!newName.trim()) {
      setAuthError("Escribe un nombre para el nuevo concurso.");
      return;
    }

    if (!authUser) {
      setAuthError("Inicia sesión con Google para guardar un concurso.");
      return;
    }

    setAuthBusy(true);

    try {
      const name = newName.trim();
      const document = await addDoc(collection(db, "contests"), {
        ownerId: authUser.uid,
        name,
        subtitle: "",
        status: "draft",
        testIds: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const newContest: Contest = {
        id: Date.now(),
        firestoreId: document.id,
        name,
        subtitle: "",
        tests: 0,
        status: "draft",
        category: "Guardado en Firebase",
        color: "bg-[#9BB6A0]",
        icon: "🎉",
      };

      setContests((previous) => [newContest, ...previous]);
      selectContest(newContest);
      setNewName("");
      setShowModal(false);
      setActiveSection("Editor de concurso");
    } catch (error) {
      console.error(error);
      setAuthError("No se pudo guardar el concurso en Firebase.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function generateAiDraft() {
    if (!aiTopic.trim()) return;

    setAiBusy(true);
    setAiError("");
    setAiMessage("");
    setAiReview("");
    setAiOutput("");
    try {
      const token = await authUser?.getIdToken();
      if (!token) throw new Error("Inicia sesión con Google para usar el Laboratorio IA.");
      const response = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          topic: aiTopic,
          mechanic: aiMechanic,
          difficulty: aiDifficulty,
          count: Number(aiCount),
        }),
      });
      const payload = (await response.json()) as { output?: string; error?: string };
      if (!response.ok) throw new Error(payload.error || "No se pudo generar el borrador.");
      setAiOutput(payload.output || "");
    } catch (error) {
      setAiError(error instanceof Error ? error.message : "No se pudo generar el borrador.");
    } finally {
      setAiBusy(false);
    }
  }

  async function copyAiDraft() {
    if (!aiOutput) return;
    try {
      await navigator.clipboard.writeText(aiOutput);
      setAiMessage("Borrador copiado al portapapeles.");
    } catch {
      setAiMessage("No se pudo copiar automáticamente. Selecciona el texto y cópialo manualmente.");
    }
  }

  async function reviewAiDraft() {
    if (!aiOutput) return;
    setAiReviewBusy(true);
    setAiError("");
    try {
      const token = await authUser?.getIdToken();
      if (!token) throw new Error("Inicia sesión con Google para usar el Laboratorio IA.");
      const response = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ mode: "review", content: aiOutput }),
      });
      const payload = (await response.json()) as { output?: string; error?: string };
      if (!response.ok) throw new Error(payload.error || "No se pudo revisar el borrador.");
      setAiReview(payload.output || "");
    } catch (error) {
      setAiError(error instanceof Error ? error.message : "No se pudo revisar el borrador.");
    } finally {
      setAiReviewBusy(false);
    }
  }

  async function inventAiMechanic() {
    if (!aiTopic.trim()) return;
    setAiMechanicBusy(true);
    setAiError("");
    try {
      const token = await authUser?.getIdToken();
      if (!token) throw new Error("Inicia sesión con Google para usar el Laboratorio IA.");
      const response = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ mode: "mechanic", topic: aiTopic, difficulty: aiDifficulty }),
      });
      const payload = (await response.json()) as { output?: string; error?: string };
      if (!response.ok) throw new Error(payload.error || "No se pudo inventar la mecánica.");
      setAiMechanicIdea(payload.output || "");
    } catch (error) {
      setAiError(error instanceof Error ? error.message : "No se pudo inventar la mecánica.");
    } finally {
      setAiMechanicBusy(false);
    }
  }

  async function generateAiTemplate() {
    if (!aiTopic.trim()) return;
    setAiTemplateBusy(true);
    setAiError("");
    try {
      const token = await authUser?.getIdToken();
      if (!token) throw new Error("Inicia sesión con Google para usar el Laboratorio IA.");
      const response = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ mode: "template", topic: aiTopic, difficulty: aiDifficulty }),
      });
      const payload = (await response.json()) as { output?: string; error?: string };
      if (!response.ok) throw new Error(payload.error || "No se pudo generar la plantilla.");
      setAiTemplate(payload.output || "");
    } catch (error) {
      setAiError(error instanceof Error ? error.message : "No se pudo generar la plantilla.");
    } finally {
      setAiTemplateBusy(false);
    }
  }

  async function saveAiDraftAsTest() {
    if (!aiOutput || !featured) return;

    const name = `Borrador IA: ${aiTopic.trim().slice(0, 50)}${aiTopic.trim().length > 50 ? "…" : ""}`;
    const order = nextTestOrder(tests);
    const localId = Date.now();
    let firestoreId: string | undefined;

    if (authUser && featured.firestoreId) {
      try {
        const document = await addDoc(collection(db, "contests", featured.firestoreId, "tests"), {
          name,
          type: aiMechanic,
          mechanicId: "short_answer",
          icon: "✨",
          description: "Borrador generado con el Laboratorio IA. Revisar antes de usar.",
          duration: "",
          points: 1,
          content: aiOutput,
          solution: "",
          order,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        firestoreId = document.id;
        await setDoc(doc(db, "contests", featured.firestoreId), { testCount: tests.length + 1, updatedAt: serverTimestamp() }, { merge: true });
      } catch (error) {
        console.error(error);
        setAiError("No se pudo guardar el borrador como prueba.");
        return;
      }
    }

    setTests((previous) => [...previous, {
      id: localId,
      firestoreId,
      name,
      type: aiMechanic,
      mechanicId: "short_answer",
      icon: "✨",
      description: "Borrador generado con el Laboratorio IA. Revisar antes de usar.",
      duration: "",
      points: 1,
      content: aiOutput,
      solution: "",
      order,
    }]);
    setSelectedTestId(localId);
    setEditingTestName(name);
    setEditingTestType(aiMechanic);
    setEditingTestMechanicId("short_answer");
    setEditingTestDescription("Borrador generado con el Laboratorio IA. Revisar antes de usar.");
    setEditingTestDuration("");
    setEditingTestPoints("1");
    setEditingTestContent(aiOutput);
    setEditingTestSolution("");
    setEditingTestParticipationMode("");
    setEditingTestMediaUrl("");
    setEditingTestMediaName("");
    setEditingTestMediaType("");
    setTestTab("Contenido");
    setActiveSection("Editor de prueba");
  }

  async function saveAiMechanicAsTest() {
    if (!aiMechanicIdea || !featured) return;
    const name = `Mecánica IA: ${aiTopic.trim().slice(0, 50)}${aiTopic.trim().length > 50 ? "…" : ""}`;
    const order = nextTestOrder(tests);
    const localId = Date.now();
    let firestoreId: string | undefined;

    if (authUser && featured.firestoreId) {
      try {
        const document = await addDoc(collection(db, "contests", featured.firestoreId, "tests"), {
          name,
          type: "Mecánica generada con IA",
          mechanicId: "custom",
          icon: "✨",
          description: "Propuesta generada con el Laboratorio IA. Revisar reglas antes de usar.",
          duration: "",
          points: 1,
          content: aiMechanicIdea,
          solution: "",
          order,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        firestoreId = document.id;
        await setDoc(doc(db, "contests", featured.firestoreId), { testCount: tests.length + 1, updatedAt: serverTimestamp() }, { merge: true });
      } catch (error) {
        console.error(error);
        setAiError("No se pudo guardar la mecánica como prueba.");
        return;
      }
    }

    setTests((previous) => [...previous, {
      id: localId,
      firestoreId,
      name,
      type: "Mecánica generada con IA",
      mechanicId: "custom",
      icon: "✨",
      description: "Propuesta generada con el Laboratorio IA. Revisar reglas antes de usar.",
      duration: "",
      points: 1,
      content: aiMechanicIdea,
      solution: "",
      order,
    }]);
    setSelectedTestId(localId);
    setEditingTestName(name);
    setEditingTestType("Mecánica generada con IA");
    setEditingTestMechanicId("custom");
    setEditingTestDescription("Propuesta generada con el Laboratorio IA. Revisar reglas antes de usar.");
    setEditingTestDuration("");
    setEditingTestPoints("1");
    setEditingTestContent(aiMechanicIdea);
    setEditingTestSolution("");
    setEditingTestParticipationMode("");
    setEditingTestMediaUrl("");
    setEditingTestMediaName("");
    setEditingTestMediaType("");
    setTestTab("Contenido");
    setActiveSection("Editor de prueba");
  }

  async function saveAiQuestionsAsTests() {
    const blocks = aiOutput
      .split(/\n(?=\s*\d+[.)]\s)/)
      .map((block) => block.trim())
      .filter(Boolean);
    if (blocks.length < 2 || !featured) {
      setAiMessage("Necesito al menos dos preguntas numeradas y un concurso seleccionado.");
      return;
    }

    const orderStart = nextTestOrder(tests);
    const localTests: Test[] = blocks.map((block, index) => {
      const withoutNumber = block.replace(/^\s*\d+[.)]\s*/, "");
      const answerMatch = withoutNumber.match(/\n\s*Respuesta:\s*([\s\S]*?)(?=\n\s*Explicación:|$)/i);
      const explanationMatch = withoutNumber.match(/\n\s*Explicación:\s*([\s\S]*)$/i);
      const content = withoutNumber.split(/\n\s*Respuesta:/i)[0].trim();
      const solution = answerMatch?.[1]?.trim() || "";
      const explanation = explanationMatch?.[1]?.trim();
      const id = Date.now() + index;
      return {
        id,
        name: `${aiTopic.trim().slice(0, 42)} · ${index + 1}`,
        type: aiMechanic,
        mechanicId: "short_answer",
        icon: "✨",
        description: explanation || "Pregunta generada con el Laboratorio IA. Revisar antes de usar.",
        duration: "",
        points: 1,
        content,
        solution,
        order: orderStart + index,
        firestoreId: undefined as string | undefined,
      };
    });

    if (authUser && featured.firestoreId) {
      try {
        const batch = writeBatch(db);
        localTests.forEach((test) => {
          const testRef = doc(collection(db, "contests", featured.firestoreId!, "tests"));
          test.firestoreId = testRef.id;
          batch.set(testRef, {
            name: test.name,
            type: test.type,
            mechanicId: readTestMechanicId(test.mechanicId, test.name),
            icon: test.icon,
            description: test.description,
            duration: test.duration,
            points: test.points,
            content: test.content,
            solution: test.solution,
            order: test.order,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        batch.set(doc(db, "contests", featured.firestoreId), { testCount: tests.length + localTests.length, updatedAt: serverTimestamp() }, { merge: true });
        await batch.commit();
      } catch (error) {
        console.error(error);
        setAiError("No se pudieron guardar las preguntas separadas.");
        return;
      }
    }

    setTests((previous) => [...previous, ...localTests]);
    setAiMessage(`${localTests.length} preguntas añadidas al concurso.`);
  }

  async function addLibraryTest(test: Test) {
    if (!featured) {
      setAuthError("Selecciona un concurso antes de añadir una prueba.");
      return;
    }

    if (isCatalogTestInContest(test, tests)) {
      setAuthError("Esta prueba ya está incluida en el concurso.");
      return;
    }

    setCatalogActionBusy(true);

    const order = nextTestOrder(tests);
    const localId = test.id * 10000 + order;
    const mechanicId = readTestMechanicId(test.mechanicId, test.name);
    const presentation = readTestPresentation(test.presentation, test.name, mechanicId);
    let firestoreId: string | undefined;
    if (authUser && featured.firestoreId) {
      try {
        const document = await addDoc(collection(db, "contests", featured.firestoreId, "tests"), {
          name: test.name,
          type: test.type,
          mechanicId: readTestMechanicId(test.mechanicId, test.name),
          icon: test.icon,
          description: test.description,
          duration: test.duration,
          points: test.points,
          ...(test.topTenScoringVersion === 2 ? { topTenScoringVersion: 2 } : {}),
          ...(test.numericScoringVersion === 2 ? { numericScoringVersion: 2 } : {}),
          ...(test.potatoRulesVersion === 2 ? { potatoRulesVersion: 2 } : {}),
          content: test.content,
          solution: test.solution,
          participationMode: test.participationMode || "",
          mechanicTitle: test.name,
          presentation,
          libraryId: test.libraryId ?? test.id,
          order,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        firestoreId = document.id;
        await setDoc(doc(db, "contests", featured.firestoreId), { testCount: tests.length + 1, updatedAt: serverTimestamp() }, { merge: true });
      } catch (error) {
        console.error(error);
        setAuthError("No se pudo añadir la prueba de la biblioteca.");
        setCatalogActionBusy(false);
        return;
      }
    }

    setTests((previous) => [
      ...previous,
      {
        ...test,
        id: localId,
        mechanicId,
        mechanicTitle: test.name,
        presentation,
        libraryId: test.libraryId ?? test.id,
        firestoreId,
        order,
      },
    ]);
    setAuthError("");
    setCatalogActionBusy(false);
  }

  async function addTemplate(template: Template) {
    if (!featured) {
      setAuthError("Selecciona un concurso antes de usar una plantilla.");
      return;
    }

    setCatalogActionBusy(true);

    const orderStart = nextTestOrder(tests);
    const newTests = template.tests.map((test, index) => ({
      ...test,
      mechanicTitle: test.mechanicTitle ?? test.name,
      presentation: readTestPresentation(test.presentation, test.mechanicTitle ?? test.name, test.mechanicId),
      id: template.id * 100000 + orderStart + index,
      order: orderStart + index,
      firestoreId: undefined as string | undefined,
    }));

    if (authUser && featured.firestoreId) {
      try {
        const batch = writeBatch(db);
        newTests.forEach((test) => {
          const testRef = doc(collection(db, "contests", featured.firestoreId!, "tests"));
          test.firestoreId = testRef.id;
          batch.set(testRef, {
            name: test.name,
            type: test.type,
            mechanicTitle: test.mechanicTitle,
            presentation: test.presentation,
            icon: test.icon,
            description: test.description,
            duration: test.duration,
            points: test.points,
            ...(test.topTenScoringVersion === 2 ? { topTenScoringVersion: 2 } : {}),
            ...(test.numericScoringVersion === 2 ? { numericScoringVersion: 2 } : {}),
            ...(test.potatoRulesVersion === 2 ? { potatoRulesVersion: 2 } : {}),
            content: test.content,
            solution: test.solution,
            order: test.order,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        batch.set(doc(db, "contests", featured.firestoreId), { testCount: tests.length + newTests.length, updatedAt: serverTimestamp() }, { merge: true });
        await batch.commit();
      } catch (error) {
        console.error(error);
        setAuthError("No se pudo añadir la plantilla al concurso.");
        setCatalogActionBusy(false);
        return;
      }
    }

    setTests((previous) => [...previous, ...newTests]);
    setAuthError("");
    setActiveSection("Editor de concurso");
    setCatalogActionBusy(false);
  }

  return (
    <main className="min-h-screen bg-[#F6EEDC] text-[#173F32]">
      <div className="flex min-h-screen">
        <StudioSidebar
          activeSection={activeSection}
          onSelectSection={setActiveSection}
        />

        <section className="min-w-0 flex-1">
          <StudioTopbar
            activeSection={activeSection}
            search={search}
            authUser={authUser}
            authBusy={authBusy}
            onSearchChange={setSearch}
            onSignIn={signInWithGoogle}
            onSignOut={signOutFromStudio}
            onSelectSection={setActiveSection}
          />

          {authError && (
            <div
              role="alert"
              className="border-b border-[#C76D5B]/20 bg-[#FBE5DF] px-5 py-3 text-center text-xs font-bold text-[#9B4E3D] md:px-10"
            >
              {authError}
            </div>
          )}

          {contestsLoading && (
            <div
              role="status"
              className="border-b border-[#173F32]/10 bg-[#DCE9DF] px-5 py-3 text-center text-xs font-bold text-[#37664B] md:px-10"
            >
              Cargando tus concursos guardados...
            </div>
          )}

          <div className="mx-auto max-w-[1450px] px-5 py-7 md:px-10 md:py-10">
            {activeSection === "Inicio" ? (
              <HomeView
                featured={featured}
                otherContests={otherContests}
                onCreateContest={() => setShowModal(true)}
                onOpenEditor={() => setActiveSection("Editor de concurso")}
                onOpenContests={() => setActiveSection("Mis concursos")}
                onSelectContest={selectContest}
                onOpenContest={openContest}
                onOpenAi={() => setActiveSection("Laboratorio IA")}
                onOpenTemplates={() => setActiveSection("Plantillas")}
              />
            ) : featured?.surprise && (activeSection === "Editor de concurso" || activeSection === "Editor de prueba") ? (
              <section className="rounded-3xl bg-white/80 p-8 text-[#173F32]">
                <h2 className="text-3xl font-black">{featured.name}</h2>
                <p className="my-4">{featured.tests} pruebas y piloto · {featured.createdOn} · {liveSession ? liveSession.status === "live" ? "En directo" : "En espera" : "Sin sesión abierta"}</p>
                <p>Las preguntas se descubren al iniciar cada prueba desde el Presentador.</p>
                <div className="mt-6 flex flex-wrap gap-4">
                  {liveSession ? <a className="rounded-xl bg-[#E8BE50] px-4 py-3 font-bold" href={"/host?session="+liveSession.accessCode}>Abrir Presentador sorpresa</a>
                    : <button className="rounded-xl bg-[#E8BE50] px-4 py-3 font-bold" disabled={!settingsReady || sessionBusy} onClick={createSession}>Abrir sesión</button>}
                  <button onClick={deleteContest} disabled={authBusy || !!liveSession}>Eliminar concurso</button>
                  <button onClick={() => setActiveSection("Mis concursos")}>Volver a Mis concursos</button>
                </div>
              </section>
            ) : activeSection === "Editor de concurso" ? (
              <ContestEditorView
                featured={featured}
                liveSession={liveSession}
                linkCopied={linkCopied}
                sessionBusy={sessionBusy}
                authBusy={authBusy}
                saving={contestSaving}
                editingContestName={editingContestName}
                editingContestSubtitle={editingContestSubtitle}
                editingContestStatus={editingContestStatus}
                editorTab={editorTab}
                tests={tests}
                pilotSettings={pilotSettings}
                onPilotSettingsChange={setPilotSettings}
                librarySearch={librarySearch}
                catalogActionBusy={catalogActionBusy}
                showNewTestForm={showTestModal}
                newTestName={newTestName}
                designSettings={designSettings}
                ambienceSettings={ambienceSettings}
                participantSettings={participantSettings}
                mediaAssets={mediaAssets}
                onUploadMedia={uploadMedia}
                uploadingMedia={mediaUploads > 0}
                onBackHome={() => setActiveSection("Inicio")}
                onEditingContestNameChange={setEditingContestName}
                onEditingContestSubtitleChange={setEditingContestSubtitle}
                onEditingContestStatusChange={setEditingContestStatus}
                onEditorTabChange={setEditorTab}
                onToggleNewTestForm={() =>
                  setShowTestModal((visible) => !visible)
                }
                onLibrarySearchChange={setLibrarySearch}
                onAddLibraryTest={addLibraryTest}
                onNewTestNameChange={setNewTestName}
                testAdding={testAdding}
                deletingTestId={deletingTestId}
                cloningTestId={cloningTestId}
                clonedTestId={clonedTest?.contestId === featured?.id ? clonedTest?.testId : undefined}
                onAddTest={addTest}
                onDeleteTest={deleteTest}
                onCloneTest={cloneTest}
                onMoveTest={moveTest}
                onEditTest={editTest}
                onDesignSettingsChange={setDesignSettings}
                onAmbienceSettingsChange={setAmbienceSettings}
                onParticipantSettingsChange={setParticipantSettings}
                onCreateSession={createSession}
                onCopySessionLink={copySessionLink}
                settingsReady={settingsReady}
                liveLookSaved={lookJustSaved?.sessions}
                onSaveLook={() => void saveContest(true)}
                onSaveContest={() => void saveContest()}
                onSaveAndExit={async () => {
                  const saved = await saveContest();
                  if (saved) setActiveSection("Inicio");
                }}
                onCloneContest={() => { if (featured) void cloneContest(featured); }}
                onDeleteContest={deleteContest}
              />
            ) : activeSection === "Editor de prueba" ? (
              <TestEditorView                key={selectedTest?.id}
                selectedTest={selectedTest}
                testNumber={selectedTestIndex + 1}
                saving={testSaving}
                uploadingMedia={mediaUploads > 0}
                testTab={testTab}
                editingTestName={editingTestName}
                editingTestMechanicId={editingTestMechanicId}
                editingTestDescription={editingTestDescription}
                editingTestDuration={editingTestDuration}
                editingTestPoints={editingTestPoints}
                editingTestContent={editingTestContent}
                editingTestSolution={editingTestSolution}
                editingTestParticipationMode={editingTestParticipationMode}
                editingPresentation={editingPresentation}
                presentationAccentColor={designSettings.accentColor}
                presentationContestColor={designSettings.primaryColor}
                presentationMotionEnabled={ambienceSettings.animations}
                onEditingPresentationChange={setEditingPresentation}
                editingTestMediaUrl={editingTestMediaUrl}
                editingTestMediaName={editingTestMediaName}
                editingTestMediaType={editingTestMediaType}
                editingWhatNextPreviewUrl={editingWhatNextPreviewUrl}
                editingWhatNextPreviewName={editingWhatNextPreviewName}
                editingLogoMysteryImageUrl={editingLogoMysteryImageUrl}
                editingLogoMysteryImageName={editingLogoMysteryImageName}
                editingLogoSolutionImageUrl={editingLogoSolutionImageUrl}
                editingLogoSolutionImageName={editingLogoSolutionImageName}
                editingOrderingItems={editingOrderingItems}
                editingCinemaItems={editingCinemaItems}
                mediaAssets={mediaAssets}
                onTestTabChange={setTestTab}
                onEditingTestNameChange={setEditingTestName}
                onEditingTestMechanicIdChange={(mechanicId) => {
                  setEditingTestMechanicId(mechanicId);
                  const mechanic = TEST_MECHANICS.find(
                    (entry) => entry.id === mechanicId,
                  );
                  if (mechanic) setEditingTestType(mechanic.label);
                }}
                onEditingTestDescriptionChange={setEditingTestDescription}
                onEditingTestDurationChange={setEditingTestDuration}
                onEditingTestPointsChange={setEditingTestPoints}
                onEditingTestContentChange={setEditingTestContent}
                onEditingTestSolutionChange={setEditingTestSolution}
                onEditingTestParticipationModeChange={
                  setEditingTestParticipationMode
                }
                onEditingTestMediaChange={selectTestMedia}
                onEditingWhatNextPreviewChange={selectWhatNextPreview}
                onEditingLogoMysteryImageChange={selectLogoMysteryImage}
                onEditingLogoSolutionImageChange={selectLogoSolutionImage}
                onEditingOrderingItemsChange={updateOrderingItems}
                onEditingCinemaItemsChange={updateCinemaItems}
                onUploadMedia={uploadMedia}
                onBack={() => setActiveSection("Editor de concurso")}
                onDiscard={() => { if (selectedTest && window.confirm("¿Descartar todos los cambios de esta prueba desde la última vez que la guardaste?")) editTest(selectedTest); }}
                onSave={saveTestAndExit}
              />
            ) : activeSection === generatorSection ? (
              <ContestGeneratorView key={authUser?.uid} user={authUser} />
            ) : activeSection === "Laboratorio IA" ? (
              <AiLabView
                featured={featured?.surprise ? undefined : featured}
                aiTopic={aiTopic}
                aiMechanic={aiMechanic}
                aiDifficulty={aiDifficulty}
                aiCount={aiCount}
                aiOutput={aiOutput}
                aiMechanicIdea={aiMechanicIdea}
                aiTemplate={aiTemplate}
                aiError={aiError}
                aiMessage={aiMessage}
                aiReview={aiReview}
                aiBusy={aiBusy}
                aiMechanicBusy={aiMechanicBusy}
                aiTemplateBusy={aiTemplateBusy}
                aiReviewBusy={aiReviewBusy}
                onTopicChange={setAiTopic}
                onMechanicChange={setAiMechanic}
                onDifficultyChange={setAiDifficulty}
                onCountChange={setAiCount}
                onOutputChange={setAiOutput}
                onGenerateDraft={generateAiDraft}
                onInventMechanic={inventAiMechanic}
                onGenerateTemplate={generateAiTemplate}
                onCopyDraft={copyAiDraft}
                onReviewDraft={reviewAiDraft}
                onSaveDraftAsTest={saveAiDraftAsTest}
                onSaveMechanicAsTest={saveAiMechanicAsTest}
                onSaveQuestionsAsTests={saveAiQuestionsAsTests}
              />
            ) : activeSection === "Mis concursos" ? (
              <ContestsView
                contests={contests}
                search={search}
                onSearchChange={setSearch}
                onOpenContest={openContest}
                onCloneContest={cloneContest}
                cloningDisabled={!authUser || authBusy || contestSaving || sessionBusy || mediaUploads > 0}
              />
            ) : activeSection === "Biblioteca de pruebas" ? (
              <LibraryView
                featured={featured?.surprise ? undefined : featured}
                contestTests={tests}
                librarySearch={librarySearch}
                catalogActionBusy={catalogActionBusy}
                onSearchChange={setLibrarySearch}
                onAddTest={addLibraryTest}
              />
            ) : activeSection === "Plantillas" ? (
              <TemplatesView
                featured={featured?.surprise ? undefined : featured}
                templateSearch={templateSearch}
                catalogActionBusy={catalogActionBusy}
                onSearchChange={setTemplateSearch}
                onAddTemplate={addTemplate}
              />
            ) : (
              <ComingSoonView
                title={activeSection}
                onBackHome={() => setActiveSection("Inicio")}
              />
            )}
          </div>
        </section>
      </div>

      {showModal && (
        <NewContestModal
          newName={newName}
          busy={authBusy}
          onNameChange={setNewName}
          onClose={() => setShowModal(false)}
          onCreate={createContest}
        />
      )}
    </main>
  );
}
