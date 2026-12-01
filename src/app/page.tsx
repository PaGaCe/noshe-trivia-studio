"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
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
  getDocs,
  query,
  setDoc,
  where,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import {
  Home,
  Library,
  Sparkles,
  LayoutTemplate,
  Image,
  Settings,
  Search,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Pencil,
  Clock,
  Users,
  Gamepad2,
  WandSparkles,
  Brain,
  FolderOpen,
  ChevronRight,
  X,
  Pin,
  Trophy,
} from "lucide-react";
import { auth, db } from "@/lib/firebase";
import { getDownloadURL, getMetadata, listAll, ref } from "firebase/storage";
import { storage } from "@/lib/firebase";
import type { ParticipationMode } from "@/lib/domain";
import { QRCodeSVG } from "qrcode.react";

type Contest = {
  id: number;
  firestoreId?: string;
  name: string;
  description: string;
  tests: number;
  status: string;
  category: string;
  color: string;
  icon: string;
};

const initialContests: Contest[] = [
  {
    id: 1,
    name: "Especial Navidad",
    description: "Una edición llena de sorpresas y espíritu navideño.",
    tests: 24,
    status: "Borrador",
    category: "Especial",
    color: "bg-[#E77D62]",
    icon: "🎄",
  },
  {
    id: 2,
    name: "Noche de cine",
    description: "Películas, bandas sonoras y personajes inolvidables.",
    tests: 30,
    status: "Publicado",
    category: "Cine",
    color: "bg-[#D9B65D]",
    icon: "🍿",
  },
  {
    id: 3,
    name: "Especial videojuegos",
    description: "Una competición para auténticos jugones.",
    tests: 18,
    status: "Borrador",
    category: "Videojuegos",
    color: "bg-[#829F91]",
    icon: "🎮",
  },
];

type TestParticipationMode = ParticipationMode | "";

type Test = {
  id: number;
  firestoreId?: string;
  name: string;
  type: string;
  icon: string;
  description: string;
  duration: string;
  content: string;
  solution: string;
  order?: number;
  mediaUrl?: string;
  mediaName?: string;
  mediaType?: string;
  participationMode?: ParticipationMode;
};

const testParticipationOptions: {
  value: TestParticipationMode;
  label: string;
  icon: string;
  description: string;
}[] = [
  {
    value: "",
    label: "Según el concurso",
    icon: "🔗",
    description: "Usa la modalidad general configurada en Participantes.",
  },
  {
    value: "team",
    label: "Por equipos",
    icon: "👥",
    description: "Los jugadores responden junto a su equipo.",
  },
  {
    value: "individual",
    label: "Individual",
    icon: "🙋",
    description: "Cada jugador responde por su cuenta.",
  },
  {
    value: "oral",
    label: "Oral / manual",
    icon: "🎤",
    description: "La prueba se resuelve oralmente sin respuesta en el móvil.",
  },
];

function participationModeLabel(mode: ParticipationMode | "") {
  return testParticipationOptions.find((option) => option.value === mode)?.label || "Según el concurso";
}

function readTestParticipationMode(value: unknown): TestParticipationMode {
  return value === "team" || value === "individual" || value === "oral"
    ? value
    : "";
}

const initialTests: Test[] = [
  {
    id: 1,
    name: "Tu logo me suena",
    type: "Imágenes",
    icon: "🏷️",
    description: "",
    duration: "5",
    content: "",
    solution: "",
  },
  {
    id: 2,
    name: "Tiene los ojos de la madre",
    type: "Fotografías",
    icon: "👶",
    description: "",
    duration: "5",
    content: "",
    solution: "",
  },
  {
    id: 3,
    name: "Adivina la película",
    type: "Emojis",
    icon: "🎬",
    description: "",
    duration: "5",
    content: "",
    solution: "",
  },
  {
    id: 4,
    name: "Reacción en cadena",
    type: "Palabras",
    icon: "🔗",
    description: "",
    duration: "5",
    content: "",
    solution: "",
  },
  {
    id: 5,
    name: "El orden de los factores",
    type: "Ordenar",
    icon: "📅",
    description: "",
    duration: "5",
    content: "",
    solution: "",
  },
];

const templates = [
  {
    id: 1,
    name: "Noche de trivia clásica",
    description: "Un recorrido equilibrado por cultura general, imágenes y palabras.",
    icon: "🎉",
    tests: [initialTests[0], initialTests[2], initialTests[3]],
  },
  {
    id: 2,
    name: "Cine y series",
    description: "Una sesión temática para cinéfilos con pistas visuales y emojis.",
    icon: "🎬",
    tests: [initialTests[2], { ...initialTests[0], name: "Banda sonora" }, { ...initialTests[4], name: "Ordena los estrenos" }],
  },
  {
    id: 3,
    name: "Reto por equipos",
    description: "Pruebas rápidas y variadas pensadas para competir en grupo.",
    icon: "🏆",
    tests: [initialTests[3], initialTests[4], { ...initialTests[1], name: "La respuesta más cercana" }],
  },
];

const navigation = [
  { label: "Inicio", icon: Home },
  { label: "Mis concursos", icon: FolderOpen },
  { label: "Biblioteca de pruebas", icon: Library },
  { label: "Laboratorio IA", icon: Sparkles },
  { label: "Plantillas", icon: LayoutTemplate },
  { label: "Recursos multimedia", icon: Image },
];

export default function HomePage() {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState("Inicio");
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [contestsLoading, setContestsLoading] = useState(false);
  const [contests, setContests] = useState(initialContests);
  const [featuredId, setFeaturedId] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [editingContestName, setEditingContestName] = useState(initialContests[0].name);
  const [editingContestDescription, setEditingContestDescription] = useState(
    initialContests[0].description,
  );
  const [search, setSearch] = useState("");
  const [librarySearch, setLibrarySearch] = useState("");
  const [templateSearch, setTemplateSearch] = useState("");
  const [catalogActionBusy, setCatalogActionBusy] = useState(false);
  const [tests, setTests] = useState(initialTests);
  const [showTestModal, setShowTestModal] = useState(false);
  const [newTestName, setNewTestName] = useState("");
  const [editorTab, setEditorTab] = useState("Pruebas");
  const [designSettings, setDesignSettings] = useState({
    primaryColor: "#173F32",
    accentColor: "#E8BE50",
    backgroundColor: "#F6EEDC",
    cardStyle: "Redondeado",
    scoreboard: "Marcador compacto",
    phaseLayouts: {
      introduction: "Bienvenida",
      test: "Contenido destacado",
      solution: "Revelación",
    },
  });
  const [ambienceSettings, setAmbienceSettings] = useState({
    animations: true,
    transition: "Fundido suave",
    music: "Sin música seleccionada",
    musicUrl: "",
    musicEnabled: false,
    soundEffects: true,
    volume: 70,
    muted: false,
  });
  const [participantSettings, setParticipantSettings] = useState({
    mode: "Por equipos",
    allowTeamCreation: true,
    teamSize: "Sin límite",
    requireName: true,
    showLeaderboard: true,
    allowLateJoin: true,
  });
  const [liveSession, setLiveSession] = useState<{
    id: string;
    accessCode: string;
  } | null>(null);
  const [sessionBusy, setSessionBusy] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [selectedTestId, setSelectedTestId] = useState<number | null>(null);
  const [testTab, setTestTab] = useState("General");
  const [editingTestName, setEditingTestName] = useState("");
  const [editingTestType, setEditingTestType] = useState("");
  const [editingTestDescription, setEditingTestDescription] = useState("");
  const [editingTestDuration, setEditingTestDuration] = useState("5");
  const [editingTestContent, setEditingTestContent] = useState("");
  const [editingTestSolution, setEditingTestSolution] = useState("");
  const [editingTestParticipationMode, setEditingTestParticipationMode] =
    useState<TestParticipationMode>("");
  const [editingTestMediaUrl, setEditingTestMediaUrl] = useState("");
  const [editingTestMediaName, setEditingTestMediaName] = useState("");
  const [editingTestMediaType, setEditingTestMediaType] = useState("");
  const [mediaAssets, setMediaAssets] = useState<{ name: string; url: string; contentType: string }[]>([]);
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

  const selectedTest = tests.find((test) => test.id === selectedTestId);

  useEffect(() => onAuthStateChanged(auth, setAuthUser), []);

  useEffect(() => {
    if (!authUser) return;

    const user = authUser;
    let active = true;
    async function loadMediaAssets() {
      try {
        const entries = await listAll(ref(storage, `users/${user.uid}/media`));
        const assets = await Promise.all(
          entries.items.map(async (entry) => {
            const [url, metadata] = await Promise.all([
              getDownloadURL(entry),
              getMetadata(entry),
            ]);
            return {
              name: entry.name,
              url,
              contentType: metadata.contentType || "application/octet-stream",
            };
          }),
        );
        if (active) setMediaAssets(assets);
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

        if (!active || snapshot.empty) return;

        const savedContests: Contest[] = snapshot.docs.map((document, index) => {
          const data = document.data();

          return {
            id: Date.now() + index,
            firestoreId: document.id,
            name: data.name || "Nuevo concurso",
            description: data.description || "",
            tests: Array.isArray(data.testIds) ? data.testIds.length : 0,
            status: data.status === "published" ? "Publicado" : "Borrador",
            category: "Guardado en Firebase",
            color: "bg-[#9BB6A0]",
            icon: "🎉",
          };
        });

        setContests(savedContests);
        setFeaturedId(savedContests[0].id);
        setEditingContestName(savedContests[0].name);
        setEditingContestDescription(savedContests[0].description);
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

  async function saveTest() {
    if (!selectedTest) {
      setAuthError("Selecciona una prueba antes de guardarla.");
      return;
    }
    if (!editingTestName.trim()) {
      setAuthError("La prueba necesita un nombre.");
      return;
    }
    if (!editingTestDuration || Number(editingTestDuration) < 1) {
      setAuthError("La duración debe ser de al menos 1 minuto.");
      return;
    }

    const updatedTest: Test = {
      ...selectedTest,
      name: editingTestName.trim(),
      type: editingTestType.trim(),
      description: editingTestDescription.trim(),
      duration: editingTestDuration,
      content: editingTestContent,
      solution: editingTestSolution,
      mediaUrl: editingTestMediaUrl,
      mediaName: editingTestMediaName,
      mediaType: editingTestMediaType,
      participationMode: editingTestParticipationMode || undefined,
    };

    setTests((previous) =>
      previous.map((test) => (test.id === selectedTest.id ? updatedTest : test)),
    );

    if (!authUser || !featured?.firestoreId || !selectedTest.firestoreId) return;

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
          type: updatedTest.type,
          description: updatedTest.description,
          duration: updatedTest.duration,
          content: updatedTest.content,
          solution: updatedTest.solution,
          mediaUrl: updatedTest.mediaUrl || "",
          mediaName: updatedTest.mediaName || "",
          mediaType: updatedTest.mediaType || "",
          participationMode: editingTestParticipationMode,
          icon: updatedTest.icon,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    } catch (error) {
      console.error(error);
      setAuthError("No se pudo guardar la prueba en Firebase.");
    }
  }

  async function addTest() {
    if (!newTestName.trim()) {
      setAuthError("Escribe un nombre para la nueva prueba.");
      return;
    }

    const name = newTestName.trim();
    const order = tests.length;
    let firestoreId: string | undefined;

    if (authUser && featured?.firestoreId) {
      try {
        const document = await addDoc(
          collection(db, "contests", featured.firestoreId, "tests"),
          {
            name,
            type: "Nueva mecánica",
            icon: "🎯",
            description: "",
            duration: "5",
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
        type: "Nueva mecánica",
        icon: "🎯",
        description: "",
        duration: "5",
        content: "",
        solution: "",
        order,
      },
    ]);

    if (authUser && featured?.firestoreId) {
      await setDoc(
        doc(db, "contests", featured.firestoreId),
        { testCount: order + 1, updatedAt: serverTimestamp() },
        { merge: true },
      );
    }

    setNewTestName("");
    setShowTestModal(false);
  }

  async function deleteTest(id: number) {
    const testToDelete = tests.find((test) => test.id === id);
    setTests((previous) => previous.filter((test) => test.id !== id));

    if (!authUser || !featured?.firestoreId || !testToDelete?.firestoreId) return;

    try {
      await deleteDoc(
        doc(
          db,
          "contests",
          featured.firestoreId,
          "tests",
          testToDelete.firestoreId,
        ),
      );
      await setDoc(
        doc(db, "contests", featured.firestoreId),
        { testCount: Math.max(0, tests.length - 1), updatedAt: serverTimestamp() },
        { merge: true },
      );
    } catch (error) {
      console.error(error);
      setAuthError("No se pudo eliminar la prueba de Firebase.");
    }
  }

  async function moveTest(index: number, direction: number) {
    const newIndex = index + direction;

    if (newIndex < 0 || newIndex >= tests.length) return;

    const updated = [...tests];
    [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];

    setTests(updated);

    if (!authUser || !featured?.firestoreId) return;

    try {
      await Promise.all(
        updated
          .filter((test) => test.firestoreId)
          .map((test, testIndex) =>
            setDoc(
              doc(db, "contests", featured.firestoreId!, "tests", test.firestoreId!),
              { order: testIndex, updatedAt: serverTimestamp() },
              { merge: true },
            ),
          ),
      );
    } catch (error) {
      console.error(error);
      setAuthError("No se pudo reordenar las pruebas en Firebase.");
    }
  }

  const featured = contests.find((contest) => contest.id === featuredId);

  useEffect(() => {
    if (!authUser || !featured?.firestoreId) return;

    const contestId = featured.id;
    const firestoreContestId = featured.firestoreId;
    let active = true;

    async function loadTests() {
      try {
        const snapshot = await getDocs(
          collection(db, "contests", firestoreContestId, "tests"),
        );

        if (!active || snapshot.empty) return;

        const savedTests: Test[] = snapshot.docs
          .map((document, index) => {
            const data = document.data();

            return {
              id: Date.now() + index,
              firestoreId: document.id,
              name: data.name || "Nueva prueba",
              type: data.type || "Nueva mecánica",
              icon: data.icon || "🎯",
              description: data.description || "",
              duration: String(data.duration || "5"),
              content: data.content || "",
              solution: data.solution || "",
              mediaUrl: data.mediaUrl || "",
              mediaName: data.mediaName || "",
              mediaType: data.mediaType || "",
              participationMode: readTestParticipationMode(data.participationMode) || undefined,
              order: data.order ?? index,
            };
          })
          .sort((first, second) => first.order! - second.order!);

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
  }, [authUser, featured?.firestoreId, featured?.id]);

  useEffect(() => {
    if (!authUser || !featured?.firestoreId) return;

    let active = true;
    const firestoreContestId = featured.firestoreId;

    async function loadContestSettings() {
      try {
        const snapshot = await getDoc(doc(db, "contests", firestoreContestId));
        const settings = snapshot.data()?.settings;

        if (!active || !settings) return;

        if (settings.design) {
          setDesignSettings((previous) => ({
            ...previous,
            ...settings.design,
            phaseLayouts: {
              ...previous.phaseLayouts,
              ...settings.design.phaseLayouts,
            },
          }));
        }

        if (settings.ambience) {
          setAmbienceSettings((previous) => ({
            ...previous,
            ...settings.ambience,
          }));
        }

        if (settings.participants) {
          setParticipantSettings((previous) => ({
            ...previous,
            ...settings.participants,
          }));
        }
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

  const otherContests = contests.filter(
    (contest) =>
      contest.id !== featuredId &&
      contest.name.toLowerCase().includes(search.toLowerCase()),
  );

  function selectContest(contest: Contest) {
    setFeaturedId(contest.id);
    setEditingContestName(contest.name);
    setEditingContestDescription(contest.description);
  }

  async function saveContest() {
    if (!featured || !editingContestName.trim()) return;

    const name = editingContestName.trim();
    const description = editingContestDescription.trim();

    setContests((previous) =>
      previous.map((contest) =>
        contest.id === featured.id ? { ...contest, name, description } : contest,
      ),
    );

    if (!authUser || !featured.firestoreId) return;

    try {
      await setDoc(
        doc(db, "contests", featured.firestoreId),
        {
          name,
          description,
          settings: {
            design: designSettings,
            ambience: ambienceSettings,
            participants: participantSettings,
          },
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      setAuthError("");
    } catch (error) {
      console.error(error);
      setAuthError("No se pudo actualizar el concurso en Firebase.");
    }
  }

  async function createSession() {
    if (!authUser || !featured?.firestoreId) {
      setAuthError("Inicia sesión y guarda el concurso antes de abrir una sesión.");
      return;
    }

    setSessionBusy(true);
    setAuthError("");

    try {
      const randomValues = new Uint32Array(1);
      crypto.getRandomValues(randomValues);
      const accessCode = String((randomValues[0] % 900000) + 100000);
      const teamSize = participantSettings.teamSize.match(/\d+/);
      const session = await addDoc(collection(db, "sessions"), {
        contestId: featured.firestoreId,
        hostId: authUser.uid,
        accessCode,
        status: "waiting",
        activeTestId: null,
        activePhase: null,
        settings: {
          participationMode: participantSettings.mode === "Individual" ? "individual" : participantSettings.mode === "Oral / manual" ? "oral" : "team",
          allowTeamCreation: participantSettings.allowTeamCreation,
          requireName: participantSettings.requireName,
          allowLateJoin: participantSettings.allowLateJoin,
          showLeaderboard: participantSettings.showLeaderboard,
          showScoresOnTv: designSettings.scoreboard !== "Oculto",
          maxTeamSize: teamSize ? Number(teamSize[0]) : null,
          design: designSettings,
          ambience: {
            volume: ambienceSettings.volume,
            muted: ambienceSettings.muted,
            animations: ambienceSettings.animations,
            transition: ambienceSettings.transition,
            musicUrl: ambienceSettings.musicUrl,
            musicEnabled: ambienceSettings.musicEnabled,
            soundEffects: ambienceSettings.soundEffects,
          },
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setLiveSession({ id: session.id, accessCode });
    } catch (error) {
      console.error(error);
      setAuthError("No se pudo crear la sesión del concurso.");
    } finally {
      setSessionBusy(false);
    }
  }

  async function copySessionLink() {
    if (!liveSession) return;

    const joinLink = `${window.location.origin}/join?session=${liveSession.accessCode}`;
    await navigator.clipboard.writeText(joinLink);
    setLinkCopied(true);
    window.setTimeout(() => setLinkCopied(false), 1800);
  }

  async function deleteContest() {
    if (!featured) return;
    if (!window.confirm(`¿Eliminar «${featured.name}» y todas sus pruebas?`)) return;

    setAuthBusy(true);
    setAuthError("");

    try {
      if (authUser && featured.firestoreId) {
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
    if (!newName.trim()) return;
    if (!authUser) {
      setAuthError("Inicia sesión con Google para guardar un concurso.");
      return;
    }

    setAuthBusy(true);
    setAuthError("");

    try {
      const name = newName.trim();
      const description = "Tu próxima gran noche de trivia empieza aquí.";
      const document = await addDoc(collection(db, "contests"), {
        ownerId: authUser.uid,
        name,
        description,
        status: "draft",
        testIds: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const newContest: Contest = {
        id: Date.now(),
        firestoreId: document.id,
        name,
        description,
        tests: 0,
        status: "Borrador",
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
    const order = tests.length;
    const localId = Date.now();
    let firestoreId: string | undefined;

    if (authUser && featured.firestoreId) {
      try {
        const document = await addDoc(collection(db, "contests", featured.firestoreId, "tests"), {
          name,
          type: aiMechanic,
          icon: "✨",
          description: "Borrador generado con el Laboratorio IA. Revisar antes de usar.",
          duration: "5",
          content: aiOutput,
          solution: "",
          order,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        firestoreId = document.id;
        await setDoc(doc(db, "contests", featured.firestoreId), { testCount: order + 1, updatedAt: serverTimestamp() }, { merge: true });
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
      icon: "✨",
      description: "Borrador generado con el Laboratorio IA. Revisar antes de usar.",
      duration: "5",
      content: aiOutput,
      solution: "",
      order,
    }]);
    setSelectedTestId(localId);
    setEditingTestName(name);
    setEditingTestType(aiMechanic);
    setEditingTestDescription("Borrador generado con el Laboratorio IA. Revisar antes de usar.");
    setEditingTestDuration("5");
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
    const order = tests.length;
    const localId = Date.now();
    let firestoreId: string | undefined;

    if (authUser && featured.firestoreId) {
      try {
        const document = await addDoc(collection(db, "contests", featured.firestoreId, "tests"), {
          name,
          type: "Mecánica generada con IA",
          icon: "✨",
          description: "Propuesta generada con el Laboratorio IA. Revisar reglas antes de usar.",
          duration: "5",
          content: aiMechanicIdea,
          solution: "",
          order,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        firestoreId = document.id;
        await setDoc(doc(db, "contests", featured.firestoreId), { testCount: order + 1, updatedAt: serverTimestamp() }, { merge: true });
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
      icon: "✨",
      description: "Propuesta generada con el Laboratorio IA. Revisar reglas antes de usar.",
      duration: "5",
      content: aiMechanicIdea,
      solution: "",
      order,
    }]);
    setSelectedTestId(localId);
    setEditingTestName(name);
    setEditingTestType("Mecánica generada con IA");
    setEditingTestDescription("Propuesta generada con el Laboratorio IA. Revisar reglas antes de usar.");
    setEditingTestDuration("5");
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

    const orderStart = tests.length;
    const localTests = blocks.map((block, index) => {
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
        icon: "✨",
        description: explanation || "Pregunta generada con el Laboratorio IA. Revisar antes de usar.",
        duration: "5",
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
            icon: test.icon,
            description: test.description,
            duration: test.duration,
            content: test.content,
            solution: test.solution,
            order: test.order,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        batch.set(doc(db, "contests", featured.firestoreId), { testCount: orderStart + localTests.length, updatedAt: serverTimestamp() }, { merge: true });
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

    setCatalogActionBusy(true);

    const order = tests.length;
    const localId = test.id * 10000 + order;
    let firestoreId: string | undefined;
    if (authUser && featured.firestoreId) {
      try {
        const document = await addDoc(collection(db, "contests", featured.firestoreId, "tests"), {
          name: test.name,
          type: test.type,
          icon: test.icon,
          description: test.description,
          duration: test.duration,
          content: test.content,
          solution: test.solution,
          order,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        firestoreId = document.id;
        await setDoc(doc(db, "contests", featured.firestoreId), { testCount: order + 1, updatedAt: serverTimestamp() }, { merge: true });
      } catch (error) {
        console.error(error);
        setAuthError("No se pudo añadir la prueba de la biblioteca.");
        setCatalogActionBusy(false);
        return;
      }
    }

    setTests((previous) => [...previous, { ...test, id: localId, firestoreId, order }]);
    setAuthError("");
    setActiveSection("Editor de concurso");
    setCatalogActionBusy(false);
  }

  async function addTemplate(template: (typeof templates)[number]) {
    if (!featured) {
      setAuthError("Selecciona un concurso antes de usar una plantilla.");
      return;
    }

    setCatalogActionBusy(true);

    const orderStart = tests.length;
    const newTests = template.tests.map((test, index) => ({
      ...test,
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
            icon: test.icon,
            description: test.description,
            duration: test.duration,
            content: test.content,
            solution: test.solution,
            order: test.order,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        batch.set(doc(db, "contests", featured.firestoreId), { testCount: orderStart + newTests.length, updatedAt: serverTimestamp() }, { merge: true });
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
        {/* MENÚ LATERAL */}
        <aside className="hidden w-[255px] shrink-0 flex-col bg-[#173F32] px-5 py-7 text-[#F6EEDC] md:flex">
          <div className="mb-12">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E8BE50] text-2xl">
                🎉
              </div>
              <div>
                <p className="text-lg font-black leading-tight">¡Noshe de</p>
                <p className="text-lg font-black leading-tight text-[#E8BE50]">
                  Trivia!
                </p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#B9C9BD]">
                  Studio
                </p>
              </div>
            </div>
          </div>

          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#9BB6A0]">
            Espacio de trabajo
          </p>

          <nav className="flex flex-col gap-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.label;

              return (
                <button
                  key={item.label}
                  onClick={() =>
                    item.label === "Recursos multimedia"
                      ? router.push("/media")
                      : setActiveSection(item.label)
                  }
                  className={`flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${
                    active
                      ? "bg-[#F6EEDC] text-[#173F32]"
                      : "text-[#D7E1D8] hover:bg-white/10"
                  }`}
                >
                  <Icon size={18} />
                  {item.label}
                  {item.label === "Laboratorio IA" && (
                    <span className="ml-auto rounded-full bg-[#E8BE50] px-2 py-0.5 text-[9px] font-black text-[#173F32]">
                      IA
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-auto rounded-2xl border border-white/15 bg-white/5 p-4">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8BE50] text-[#173F32]">
              <Trophy size={19} />
            </div>
            <p className="text-sm font-bold">¡Que empiece el juego!</p>
            <p className="mt-1 text-xs leading-relaxed text-[#C2D0C5]">
              Tus mejores ideas pueden convertirse en grandes concursos.
            </p>
          </div>

          <button
            onClick={() => setActiveSection("Configuración")}
            className="mt-5 flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-[#D7E1D8] hover:bg-white/10"
          >
            <Settings size={18} />
            Configuración
          </button>
        </aside>

        {/* CONTENIDO PRINCIPAL */}
        <section className="min-w-0 flex-1">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#173F32]/10 px-5 py-5 md:px-10">
            <div>
              <p className="text-xs font-semibold text-[#829487]">
                ¡NOSHE DE TRIVIA! / STUDIO
              </p>
              <h1 className="mt-1 text-xl font-black md:text-2xl">
                {activeSection}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-2 rounded-xl border border-[#173F32]/10 bg-white/60 px-3 py-2 sm:flex">
                <Search size={16} className="text-[#829487]" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar concursos..."
                  className="w-36 bg-transparent text-sm outline-none placeholder:text-[#9AA69C]"
                />
              </div>
              {authUser ? (
                <button
                  onClick={signOutFromStudio}
                  disabled={authBusy}
                  title="Cerrar sesión"
                  className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[#E8BE50] text-sm font-black disabled:opacity-50"
                >
                  {authUser.photoURL ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={authUser.photoURL}
                      alt={authUser.displayName || "Usuario"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (authUser.displayName || authUser.email || "NT")
                      .slice(0, 2)
                      .toUpperCase()
                  )}
                </button>
              ) : (
                <button
                  onClick={signInWithGoogle}
                  disabled={authBusy}
                  className="rounded-xl bg-[#E8BE50] px-4 py-2.5 text-xs font-black text-[#173F32] disabled:opacity-50"
                >
                  {authBusy ? "Conectando..." : "Entrar con Google"}
                </button>
              )}
            </div>
          </header>

          <nav
            aria-label="Navegación principal móvil"
            className="flex gap-2 overflow-x-auto border-b border-[#173F32]/10 px-5 py-3 md:hidden"
          >
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  onClick={() =>
                    item.label === "Recursos multimedia"
                      ? router.push("/media")
                      : setActiveSection(item.label)
                  }
                  aria-current={activeSection === item.label ? "page" : undefined}
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold ${
                    activeSection === item.label
                      ? "bg-[#173F32] text-white"
                      : "bg-white/60 text-[#718176]"
                  }`}
                >
                  <Icon size={15} />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {authError && (
            <div role="alert" className="border-b border-[#C76D5B]/20 bg-[#FBE5DF] px-5 py-3 text-center text-xs font-bold text-[#9B4E3D] md:px-10">
              {authError}
            </div>
          )}
          {contestsLoading && (
            <div role="status" className="border-b border-[#173F32]/10 bg-[#DCE9DF] px-5 py-3 text-center text-xs font-bold text-[#37664B] md:px-10">
              Cargando tus concursos guardados...
            </div>
          )}

          <div className="mx-auto max-w-[1450px] px-5 py-7 md:px-10 md:py-10">
            {activeSection === "Inicio" ? (
              <>
                {/* BIENVENIDA */}
                <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="mb-2 text-sm font-semibold text-[#829487]">
                      TU CENTRO DE OPERACIONES
                    </p>
                    <h2 className="text-3xl font-black tracking-tight md:text-4xl">
                      ¡A jugar se ha dicho!
                    </h2>
                    <p className="mt-2 text-sm text-[#718176]">
                      Prepara tu próxima noche de preguntas, retos y diversión.
                    </p>
                  </div>
                  <button
                    onClick={() => setShowModal(true)}
                    className="flex items-center gap-2 rounded-xl bg-[#173F32] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#173F32]/10 transition hover:-translate-y-0.5 hover:bg-[#245642]"
                  >
                    <Plus size={18} />
                    Crear concurso
                  </button>
                </div>

                {/* CONCURSO DESTACADO */}
                {featured && (
                  <div className="relative mb-10 overflow-hidden rounded-[28px] bg-[#173F32] text-[#F6EEDC] shadow-xl shadow-[#173F32]/10">
                    <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full border-[35px] border-white/5" />
                    <div className="pointer-events-none absolute -bottom-28 right-48 h-64 w-64 rounded-full bg-[#E8BE50]/10 blur-2xl" />

                    <div className="relative grid md:grid-cols-[1.4fr_0.8fr]">
                      <div className="p-7 md:p-10">
                        <div className="mb-7 flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#E8BE50] px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#173F32]">
                            ★ Concurso destacado
                          </span>
                          <span className="rounded-full border border-white/20 px-3 py-1 text-[10px] font-semibold text-[#D6E1D8]">
                            {featured.status}
                          </span>
                        </div>

                        <p className="text-sm font-semibold text-[#B9C9BD]">
                          TU PRÓXIMA GRAN NOCHE
                        </p>
                        <h3 className="mt-2 max-w-xl text-4xl font-black leading-tight md:text-5xl">
                          {featured.name}
                        </h3>
                        <p className="mt-4 max-w-md text-sm leading-relaxed text-[#D6E1D8]">
                          {featured.description}
                        </p>

                        <div className="mt-7 flex flex-wrap gap-5 text-xs font-semibold text-[#D6E1D8]">
                          <span className="flex items-center gap-2">
                            <Gamepad2 size={16} className="text-[#E8BE50]" />
                            {featured.tests} pruebas
                          </span>
                          <span className="flex items-center gap-2">
                            <Clock size={16} className="text-[#E8BE50]" />
                            Último proyecto
                          </span>
                        </div>

                        <div className="mt-8 flex flex-wrap gap-3">
                          <button
                            onClick={() =>
                              setActiveSection("Editor de concurso")
                            }
                            className="flex items-center gap-2 rounded-xl bg-[#E8BE50] px-5 py-3 text-sm font-black text-[#173F32] transition hover:bg-[#F1D27B]"
                          >
                            <Pencil size={16} />
                            Continuar editando
                          </button>
                        </div>
                      </div>

                      <div className="flex min-h-[220px] items-center justify-center p-8 md:min-h-full">
                        <div className="relative flex h-48 w-48 rotate-[-5deg] items-center justify-center rounded-[42px] border border-white/20 bg-[#E8BE50] text-8xl shadow-2xl shadow-black/20 md:h-56 md:w-56">
                          {featured.icon}
                          <span className="absolute -right-5 -top-5 flex h-16 w-16 rotate-12 items-center justify-center rounded-full bg-[#E77D62] text-3xl shadow-lg">
                            ✨
                          </span>
                          <span className="absolute -bottom-5 -left-5 flex h-14 w-14 -rotate-12 items-center justify-center rounded-2xl bg-[#9BB6A0] text-3xl shadow-lg">
                            🎯
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* CONCURSOS RECIENTES */}
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-black">Tus concursos</h3>
                    <p className="mt-1 text-sm text-[#829487]">
                      Todas tus ideas, listas para convertirse en juego.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveSection("Mis concursos")}
                    className="flex items-center gap-1 text-sm font-bold text-[#557665] hover:text-[#173F32]"
                  >
                    Ver todos <ChevronRight size={16} />
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {otherContests.map((contest) => (
                    <article
                      key={contest.id}
                      className="group overflow-hidden rounded-2xl border border-[#173F32]/10 bg-white/75 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-[#173F32]/10"
                    >
                      <div
                        className={`relative flex h-36 items-center justify-center ${contest.color}`}
                      >
                        <span className="text-7xl transition duration-300 group-hover:scale-110">
                          {contest.icon}
                        </span>
                        <span className="absolute left-4 top-4 rounded-full bg-white/85 px-3 py-1 text-[10px] font-black text-[#173F32]">
                          {contest.category}
                        </span>
                        <button
                          onClick={() => selectContest(contest)}
                          title="Destacar concurso"
                          className="absolute right-3 top-3 rounded-full bg-white/80 p-2 text-[#173F32] opacity-0 transition hover:bg-white group-hover:opacity-100"
                        >
                          <Pin size={16} />
                        </button>
                      </div>

                      <div className="p-5">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-black">{contest.name}</h4>
                          <button
                            onClick={() => {
                              selectContest(contest);
                              setActiveSection("Editor de concurso");
                            }}
                            aria-label={`Abrir ${contest.name}`}
                            title="Abrir concurso"
                            className="rounded-lg p-1 text-[#829487] hover:bg-[#F6EEDC] hover:text-[#173F32]"
                          >
                            <ChevronRight size={19} />
                          </button>
                        </div>
                        <p className="mt-2 min-h-10 text-xs leading-relaxed text-[#829487]">
                          {contest.description}
                        </p>
                        <div className="mt-4 flex items-center justify-between border-t border-[#173F32]/10 pt-4">
                          <span className="text-xs font-semibold text-[#718176]">
                            {contest.tests} pruebas
                          </span>
                          <span
                            className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                              contest.status === "Publicado"
                                ? "bg-[#DCE9DF] text-[#37664B]"
                                : "bg-[#F7EBCB] text-[#96732D]"
                            }`}
                          >
                            {contest.status}
                          </span>
                        </div>
                      </div>
                    </article>
                  ))}

                  <button
                    onClick={() => setShowModal(true)}
                    className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#A9B8AA] bg-white/30 p-6 text-center transition hover:border-[#173F32] hover:bg-white/60"
                  >
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8BE50] text-[#173F32]">
                      <Plus size={27} />
                    </div>
                    <span className="font-black">Crear otro concurso</span>
                    <span className="mt-2 text-xs text-[#829487]">
                      Empieza una nueva aventura.
                    </span>
                  </button>
                </div>

                {/* ACCESOS RÁPIDOS */}
                <div className="mt-12">
                  <h3 className="text-xl font-black">
                    ¿Qué vamos a preparar hoy?
                  </h3>
                  <p className="mt-1 text-sm text-[#829487]">
                    Herramientas rápidas para poner en marcha tus ideas.
                  </p>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    <button
                      onClick={() => setActiveSection("Laboratorio IA")}
                      className="flex items-center gap-4 rounded-2xl bg-[#E8BE50] p-5 text-left transition hover:-translate-y-1 hover:shadow-lg"
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/50">
                        <WandSparkles size={24} />
                      </div>
                      <div>
                        <p className="font-black">Inventar una prueba</p>
                        <p className="mt-1 text-xs text-[#5D573C]">
                          Crear una mecánica desde una idea.
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => setActiveSection("Laboratorio IA")}
                      className="flex items-center gap-4 rounded-2xl bg-[#E77D62] p-5 text-left text-white transition hover:-translate-y-1 hover:shadow-lg"
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/20">
                        <Brain size={24} />
                      </div>
                      <div>
                        <p className="font-black">Generar preguntas</p>
                        <p className="mt-1 text-xs text-white/80">
                          Crear contenido con ayuda de IA.
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => setActiveSection("Plantillas")}
                      className="flex items-center gap-4 rounded-2xl bg-[#9BB6A0] p-5 text-left transition hover:-translate-y-1 hover:shadow-lg sm:col-span-2 xl:col-span-1"
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/40">
                        <LayoutTemplate size={24} />
                      </div>
                      <div>
                        <p className="font-black">Ver plantillas</p>
                        <p className="mt-1 text-xs text-[#405B49]">
                          Usar una estructura reutilizable.
                        </p>
                      </div>
                    </button>
                  </div>
                </div>
              </>
            ) : activeSection === "Editor de concurso" ? (
              <div className="space-y-7">
                {/* CABECERA DEL EDITOR */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <button
                      onClick={() => setActiveSection("Inicio")}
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

                  <div className="flex gap-2">
                    <span className="rounded-xl bg-[#DCE9DF] px-4 py-3 text-xs font-bold text-[#37664B]">
                      Borrador
                    </span>
                    <button
                      onClick={createSession}
                      disabled={sessionBusy || !featured?.firestoreId}
                      className="rounded-xl bg-[#E8BE50] px-4 py-3 text-sm font-black text-[#173F32] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {sessionBusy ? "Abriendo..." : "Abrir sesión"}
                    </button>
                    <button
                      onClick={async () => {
                        await saveContest();
                        setActiveSection("Inicio");
                      }}
                      className="rounded-xl bg-[#173F32] px-5 py-3 text-sm font-bold text-white"
                    >
                      Guardar y salir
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
                        Sesión abierta · esperando participantes
                      </p>
                      <p className="mt-1 text-sm text-[#D7E1D8]">
                        Comparte este código para que puedan unirse.
                      </p>
                      <button
                        onClick={copySessionLink}
                        className="mt-3 rounded-lg border border-white/20 px-3 py-2 text-xs font-bold hover:bg-white/10"
                      >
                        {linkCopied ? "Enlace copiado" : "Copiar enlace de acceso"}
                      </button>
                    </div>
                    <div className="rounded-xl bg-[#E8BE50] px-5 py-3 text-2xl font-black tracking-[0.2em] text-[#173F32]">
                      {liveSession.accessCode}
                    </div>
                    <div className="flex gap-2">
                      <Link href="/host" className="rounded-xl border border-white/20 px-3 py-2 text-xs font-bold hover:bg-white/10">
                        Abrir Host
                      </Link>
                      <Link href="/tv" className="rounded-xl border border-white/20 px-3 py-2 text-xs font-bold hover:bg-white/10">
                        Abrir TV
                      </Link>
                    </div>
                  </div>
                )}

                <div className="rounded-2xl bg-white/70 p-6">
                  <div className="grid gap-4 md:grid-cols-[1fr_1.4fr_auto] md:items-end">
                    <label className="block">
                      <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#829487]">
                        Nombre del concurso
                      </span>
                      <input
                        value={editingContestName}
                        onChange={(event) => setEditingContestName(event.target.value)}
                        className="w-full rounded-xl border border-[#173F32]/15 bg-white px-4 py-3 text-sm font-bold outline-none focus:border-[#173F32]"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#829487]">
                        Descripción
                      </span>
                      <input
                        value={editingContestDescription}
                        onChange={(event) => setEditingContestDescription(event.target.value)}
                        className="w-full rounded-xl border border-[#173F32]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#173F32]"
                      />
                    </label>
                    <div className="flex gap-2">
                      <button
                        onClick={saveContest}
                        disabled={!editingContestName.trim() || authBusy}
                        className="rounded-xl bg-[#E8BE50] px-4 py-3 text-sm font-black text-[#173F32] disabled:opacity-40"
                      >
                        Guardar
                      </button>
                      <button
                        onClick={deleteContest}
                        disabled={authBusy}
                        className="rounded-xl border border-[#C76D5B]/30 px-4 py-3 text-sm font-bold text-[#9B4E3D] hover:bg-[#FBE5DF] disabled:opacity-40"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                </div>

                {/* PESTAÑAS */}
                <div className="flex flex-wrap gap-2 border-b border-[#173F32]/10 pb-4">
                  {[
                    { name: "Pruebas", icon: Library },
                    { name: "Diseño", icon: Image },
                    { name: "Ambientación", icon: Sparkles },
                    { name: "Participantes", icon: Users },
                  ].map((tab) => {
                    const Icon = tab.icon;

                    return (
                      <button
                        key={tab.name}
                        onClick={() => setEditorTab(tab.name)}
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

                {/* CONTENIDO: PRUEBAS */}
                {editorTab === "Pruebas" && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-xl font-black">
                          Pruebas del concurso
                        </h3>
                        <p className="mt-1 text-sm text-[#829487]">
                          {tests.length} pruebas · Organiza el orden de juego.
                        </p>
                      </div>

                      <button
                        onClick={() => setShowTestModal(!showTestModal)}
                        className="flex items-center gap-2 rounded-xl bg-[#E8BE50] px-5 py-3 text-sm font-black text-[#173F32] hover:bg-[#F1D27B]"
                      >
                        <Plus size={18} />
                        Añadir prueba
                      </button>
                    </div>

                    {/* FORMULARIO NUEVA PRUEBA */}
                    {showTestModal && (
                      <div className="rounded-2xl border border-[#E8BE50] bg-white/80 p-5">
                        <h4 className="font-black">Nueva prueba</h4>

                        <p className="mb-3 mt-1 text-xs text-[#829487]">
                          Primero vamos a darle un nombre. Después podremos
                          configurar su mecánica y contenido.
                        </p>

                        <input
                          autoFocus
                          value={newTestName}
                          onChange={(event) =>
                            setNewTestName(event.target.value)
                          }
                          onKeyDown={(event) => {
                            if (event.key === "Enter") addTest();
                          }}
                          placeholder="Ej. Adivina la canción..."
                          className="w-full rounded-xl border border-[#173F32]/15 bg-[#F6EEDC] px-4 py-3 text-sm outline-none focus:border-[#173F32]"
                        />

                        <div className="mt-4 flex gap-2">
                          <button
                            onClick={() => setShowTestModal(false)}
                            className="rounded-xl border border-[#173F32]/15 px-4 py-2 text-sm font-bold"
                          >
                            Cancelar
                          </button>

                          <button
                            onClick={addTest}
                            disabled={!newTestName.trim()}
                            className="rounded-xl bg-[#173F32] px-4 py-2 text-sm font-bold text-white disabled:opacity-40"
                          >
                            Crear prueba
                          </button>
                        </div>
                      </div>
                    )}

                    {/* LISTA DE PRUEBAS */}
                    <div className="space-y-3">
                      {tests.map((test, index) => (
                        <article
                          key={test.id}
                          className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#173F32]/10 bg-white/80 p-4 transition hover:shadow-md"
                        >
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F6EEDC] text-xl">
                            {test.icon}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-black uppercase tracking-wider text-[#829487]">
                              PRUEBA {String(index + 1).padStart(2, "0")}
                            </p>

                            <h4 className="mt-1 font-black">{test.name}</h4>

                            <p className="mt-1 text-xs text-[#829487]">
                              {test.type}
                              {test.participationMode
                                ? ` · ${participationModeLabel(test.participationMode)}`
                                : ""}
                            </p>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => moveTest(index, -1)}
                              disabled={index === 0}
                              title="Mover arriba"
                              className="rounded-lg p-2 text-[#718176] hover:bg-[#F6EEDC] disabled:opacity-20"
                            >
                              <ArrowUp size={17} />
                            </button>

                            <button
                              onClick={() => moveTest(index, 1)}
                              disabled={index === tests.length - 1}
                              title="Mover abajo"
                              className="rounded-lg p-2 text-[#718176] hover:bg-[#F6EEDC] disabled:opacity-20"
                            >
                              <ArrowDown size={17} />
                            </button>

                            <button
                              onClick={() => deleteTest(test.id)}
                              title="Eliminar prueba"
                              className="rounded-lg p-2 text-[#C76D5B] hover:bg-[#FBE5DF]"
                            >
                              <Trash2 size={17} />
                            </button>

                            <button
                              onClick={() => {
                                setSelectedTestId(test.id);
                                setEditingTestName(test.name);
                                setEditingTestType(test.type);
                                setEditingTestDescription(test.description);
                                setEditingTestDuration(test.duration);
                                setEditingTestContent(test.content);
                                setEditingTestSolution(test.solution);
                                setEditingTestParticipationMode(test.participationMode || "");
                                setEditingTestMediaUrl(test.mediaUrl || "");
                                setEditingTestMediaName(test.mediaName || "");
                                setEditingTestMediaType(test.mediaType || "");
                                setTestTab("General");
                                setActiveSection("Editor de prueba");
                              }}
                              className="ml-1 rounded-lg bg-[#173F32] px-4 py-2 text-xs font-bold text-white hover:bg-[#245642]"
                            >
                              Editar
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>

                    {tests.length === 0 && (
                      <div className="rounded-2xl border-2 border-dashed border-[#A9B8AA] p-12 text-center">
                        <span className="text-4xl">🎯</span>
                        <p className="mt-3 font-black">
                          ¡Todavía no hay pruebas!
                        </p>
                        <p className="mt-1 text-sm text-[#829487]">
                          Añade tu primera prueba para empezar.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* DISEÑO */}
                {editorTab === "Diseño" && (
                  <div className="space-y-5">
                    <div>
                      <h3 className="text-xl font-black">
                        Diseño del concurso
                      </h3>
                      <p className="mt-1 text-sm text-[#829487]">
                        Define la apariencia de la presentación y comprueba el
                        resultado al momento.
                      </p>
                    </div>

                    <div className="grid gap-5 xl:grid-cols-[1fr_0.9fr]">
                      <div className="space-y-5">
                        <div className="rounded-2xl bg-white/70 p-6">
                          <h4 className="font-black">Paleta de color</h4>
                          <p className="mt-1 text-xs text-[#829487]">
                            Elige los colores que usarán la TV y las tarjetas
                            del concurso.
                          </p>

                          <div className="mt-5 grid gap-3 sm:grid-cols-3">
                            {[
                              { label: "Verde noche", value: "#173F32" },
                              { label: "Amarillo fiesta", value: "#E8BE50" },
                              { label: "Crema", value: "#F6EEDC" },
                              { label: "Coral", value: "#E77D62" },
                              { label: "Salvia", value: "#9BB6A0" },
                              { label: "Azul noche", value: "#263B55" },
                            ].map((color) => (
                              <button
                                key={color.value}
                                onClick={() =>
                                  setDesignSettings((previous) => ({
                                    ...previous,
                                    primaryColor: color.value,
                                  }))
                                }
                                className={`flex items-center gap-2 rounded-xl border p-2 text-left text-xs font-bold transition ${
                                  designSettings.primaryColor === color.value
                                    ? "border-[#173F32] ring-2 ring-[#E8BE50]"
                                    : "border-[#173F32]/10 hover:border-[#173F32]/30"
                                }`}
                              >
                                <span
                                  className="h-7 w-7 rounded-lg"
                                  style={{ backgroundColor: color.value }}
                                />
                                {color.label}
                              </button>
                            ))}
                          </div>

                          <label className="mt-5 block text-xs font-bold text-[#718176]">
                            Fondo de presentación
                          </label>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {["#F6EEDC", "#FFFFFF", "#DCE9DF", "#FBE5DF"].map(
                              (color) => (
                                <button
                                  key={color}
                                  aria-label={`Elegir fondo ${color}`}
                                  onClick={() =>
                                    setDesignSettings((previous) => ({
                                      ...previous,
                                      backgroundColor: color,
                                    }))
                                  }
                                  className={`h-9 w-9 rounded-full border-2 transition ${
                                    designSettings.backgroundColor === color
                                      ? "border-[#173F32] ring-2 ring-[#E8BE50]"
                                      : "border-white"
                                  }`}
                                  style={{ backgroundColor: color }}
                                />
                              ),
                            )}
                          </div>

                          <label className="mt-5 block text-xs font-bold text-[#718176]">
                            Color de acento
                          </label>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {["#E8BE50", "#E77D62", "#9BB6A0", "#DCE9DF", "#263B55"].map(
                              (color) => (
                                <button
                                  key={color}
                                  aria-label={`Elegir acento ${color}`}
                                  onClick={() =>
                                    setDesignSettings((previous) => ({
                                      ...previous,
                                      accentColor: color,
                                    }))
                                  }
                                  className={`h-9 w-9 rounded-full border-2 transition ${
                                    designSettings.accentColor === color
                                      ? "border-[#173F32] ring-2 ring-[#E8BE50]"
                                      : "border-white"
                                  }`}
                                  style={{ backgroundColor: color }}
                                />
                              ),
                            )}
                          </div>
                        </div>

                        <div className="rounded-2xl bg-white/70 p-6">
                          <h4 className="font-black">Estilo de las tarjetas</h4>
                          <div className="mt-4 grid gap-3 sm:grid-cols-3">
                            {["Redondeado", "Cápsula", "Cartel"].map(
                              (style) => (
                                <button
                                  key={style}
                                  onClick={() =>
                                    setDesignSettings((previous) => ({
                                      ...previous,
                                      cardStyle: style,
                                    }))
                                  }
                                  className={`rounded-xl border px-3 py-4 text-sm font-bold transition ${
                                    designSettings.cardStyle === style
                                      ? "border-[#173F32] bg-[#173F32] text-white"
                                      : "border-[#173F32]/10 bg-white/60 hover:bg-white"
                                  }`}
                                >
                                  {style}
                                </button>
                              ),
                            )}
                          </div>
                        </div>

                        <div className="rounded-2xl bg-white/70 p-6">
                          <h4 className="font-black">Marcador en pantalla</h4>
                          <div className="mt-4 grid gap-3 sm:grid-cols-3">
                            {[
                              "Marcador compacto",
                              "Clasificación completa",
                              "Oculto",
                            ].map((option) => (
                              <button
                                key={option}
                                onClick={() =>
                                  setDesignSettings((previous) => ({
                                    ...previous,
                                    scoreboard: option,
                                  }))
                                }
                                className={`rounded-xl border px-3 py-4 text-sm font-bold transition ${
                                  designSettings.scoreboard === option
                                    ? "border-[#173F32] bg-[#173F32] text-white"
                                    : "border-[#173F32]/10 bg-white/60 hover:bg-white"
                                }`}
                              >
                                {option}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-5">
                        <div
                          className="overflow-hidden rounded-3xl p-5 shadow-lg"
                          style={{
                            backgroundColor: designSettings.backgroundColor,
                          }}
                        >
                          <div
                            className="rounded-2xl p-5 text-white"
                            style={{
                              backgroundColor: designSettings.primaryColor,
                            }}
                          >
                            <p className="text-[10px] font-black uppercase tracking-widest opacity-70">
                              Vista previa · TV
                            </p>
                            <h4 className="mt-3 text-2xl font-black">
                              Noche de cine
                            </h4>
                            <p className="mt-1 text-sm text-white/75">
                              ¿Qué película se esconde detrás de estas pistas?
                            </p>
                            <div
                              className="mt-6 rounded-2xl p-5 text-center text-[#173F32]"
                              style={{
                                backgroundColor: designSettings.accentColor,
                                borderRadius:
                                  designSettings.cardStyle === "Cápsula"
                                    ? "999px"
                                    : designSettings.cardStyle === "Cartel"
                                      ? "8px"
                                      : "16px",
                              }}
                            >
                              <span className="text-4xl">🎬 🍿 ✨</span>
                              <p className="mt-3 text-sm font-black">
                                FASE: PRUEBA
                              </p>
                            </div>
                            {designSettings.scoreboard !== "Oculto" && (
                              <div className="mt-4 flex items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-xs font-bold">
                                <span>{designSettings.scoreboard}</span>
                                <span>Equipo Sol · 120 pts</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="rounded-2xl bg-white/70 p-6">
                          <h4 className="font-black">Diseño por fases</h4>
                          <p className="mt-1 text-xs text-[#829487]">
                            Cada fase puede tener una personalidad diferente.
                          </p>
                          <div className="mt-4 space-y-3">
                            {[
                              ["introduction", "Introducción"],
                              ["test", "Prueba"],
                              ["solution", "Solución"],
                            ].map(([key, label]) => (
                              <label
                                key={key}
                                className="flex items-center justify-between gap-3 text-sm font-bold"
                              >
                                {label}
                                <select
                                  value={
                                    designSettings.phaseLayouts[
                                      key as keyof typeof designSettings.phaseLayouts
                                    ]
                                  }
                                  onChange={(event) =>
                                    setDesignSettings((previous) => ({
                                      ...previous,
                                      phaseLayouts: {
                                        ...previous.phaseLayouts,
                                        [key]: event.target.value,
                                      },
                                    }))
                                  }
                                  className="rounded-lg border border-[#173F32]/15 bg-white px-3 py-2 text-xs font-bold"
                                >
                                  <option>Bienvenida</option>
                                  <option>Contenido destacado</option>
                                  <option>Revelación</option>
                                  <option>Minimalista</option>
                                </select>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* AMBIENTACIÓN */}
                {editorTab === "Ambientación" && (
                  <div className="space-y-5">
                    <div>
                      <h3 className="text-xl font-black">
                        Ambientación audiovisual
                      </h3>
                      <p className="mt-1 text-sm text-[#829487]">
                        Decide cómo sonará y se moverá tu concurso durante la
                        presentación.
                      </p>
                    </div>

                    <div className="grid gap-5 lg:grid-cols-[1fr_0.8fr]">
                      <div className="space-y-5">
                        <div className="rounded-2xl bg-white/70 p-6">
                          <div className="flex items-center justify-between gap-4">
                            <div>
                              <h4 className="font-black">Animaciones</h4>
                              <p className="mt-1 text-xs text-[#829487]">
                                Da vida a las entradas y cambios de fase en la
                                TV.
                              </p>
                            </div>
                            <button
                              role="switch"
                              aria-checked={ambienceSettings.animations}
                              onClick={() =>
                                setAmbienceSettings((previous) => ({
                                  ...previous,
                                  animations: !previous.animations,
                                }))
                              }
                              className={`relative h-7 w-12 rounded-full transition ${
                                ambienceSettings.animations
                                  ? "bg-[#173F32]"
                                  : "bg-[#A9B8AA]"
                              }`}
                            >
                              <span
                                className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                                  ambienceSettings.animations
                                    ? "left-6"
                                    : "left-1"
                                }`}
                              />
                            </button>
                          </div>

                          <label className="mt-5 block text-xs font-bold text-[#718176]">
                            Transición entre fases
                          </label>
                          <select
                            value={ambienceSettings.transition}
                            onChange={(event) =>
                              setAmbienceSettings((previous) => ({
                                ...previous,
                                transition: event.target.value,
                              }))
                            }
                            disabled={!ambienceSettings.animations}
                            className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <option>Fundido suave</option>
                            <option>Deslizamiento lateral</option>
                            <option>Rebote divertido</option>
                            <option>Sin transición</option>
                          </select>
                        </div>

                        <div className="rounded-2xl bg-white/70 p-6">
                          <h4 className="font-black">Música de fondo</h4>
                          <p className="mt-1 text-xs text-[#829487]">
                            Elige un audio de tu biblioteca multimedia o sube uno
                            nuevo desde Recursos multimedia.
                          </p>

                          <div className="mt-4 flex flex-wrap items-center gap-3">
                            <select
                              value={ambienceSettings.musicUrl}
                              onChange={(event) =>
                                setAmbienceSettings((previous) => {
                                  const asset = mediaAssets.find((item) => item.url === event.target.value);
                                  return {
                                    ...previous,
                                    music: asset?.name || "Sin música seleccionada",
                                    musicUrl: asset?.url || "",
                                    musicEnabled: Boolean(asset),
                                  };
                                })
                              }
                              className="min-w-0 flex-1 rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm font-bold"
                            >
                              <option value="">Sin música seleccionada</option>
                              {mediaAssets.filter((asset) => asset.contentType.startsWith("audio/")).map((asset) => (
                                <option key={asset.url} value={asset.url}>{asset.name}</option>
                              ))}
                            </select>
                            {mediaAssets.every((asset) => !asset.contentType.startsWith("audio/")) && (
                              <button type="button" onClick={() => router.push("/media")} className="text-xs font-bold text-[#173F32] underline">
                                Subir audio
                              </button>
                            )}
                            <button
                              onClick={() =>
                                setAmbienceSettings((previous) => ({
                                  ...previous,
                                  musicEnabled: !previous.musicEnabled,
                                }))
                              }
                              disabled={
                                !ambienceSettings.musicUrl
                              }
                              className="rounded-xl bg-[#E8BE50] px-4 py-3 text-sm font-black text-[#173F32] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {ambienceSettings.musicEnabled
                                ? "En pausa"
                                : "Activar"}
                            </button>
                          </div>
                        </div>

                        <div className="rounded-2xl bg-white/70 p-6">
                          <div className="flex items-center justify-between gap-4">
                            <div>
                              <h4 className="font-black">Efectos de sonido</h4>
                              <p className="mt-1 text-xs text-[#829487]">
                                Sonidos para respuestas, avisos y revelaciones.
                              </p>
                            </div>
                            <button
                              role="switch"
                              aria-checked={ambienceSettings.soundEffects}
                              onClick={() =>
                                setAmbienceSettings((previous) => ({
                                  ...previous,
                                  soundEffects: !previous.soundEffects,
                                }))
                              }
                              className={`relative h-7 w-12 rounded-full transition ${
                                ambienceSettings.soundEffects
                                  ? "bg-[#173F32]"
                                  : "bg-[#A9B8AA]"
                              }`}
                            >
                              <span
                                className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                                  ambienceSettings.soundEffects
                                    ? "left-6"
                                    : "left-1"
                                }`}
                              />
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-5">
                        <div className="rounded-2xl bg-[#173F32] p-6 text-[#F6EEDC]">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <p className="text-[10px] font-black uppercase tracking-widest text-[#9BB6A0]">
                                Estado de la ambientación
                              </p>
                              <h4 className="mt-2 text-2xl font-black">
                                {ambienceSettings.muted
                                  ? "Todo en silencio"
                                  : "Lista para jugar"}
                              </h4>
                            </div>
                            <span className="text-3xl">
                              {ambienceSettings.muted ? "🔇" : "🎶"}
                            </span>
                          </div>

                          <div className="mt-6 rounded-2xl bg-white/10 p-4">
                            <div className="flex items-center justify-between text-sm font-bold">
                              <span>Volumen general</span>
                              <span>
                                {ambienceSettings.muted
                                  ? 0
                                  : ambienceSettings.volume}
                                %
                              </span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={ambienceSettings.volume}
                              onChange={(event) =>
                                setAmbienceSettings((previous) => ({
                                  ...previous,
                                  volume: Number(event.target.value),
                                  muted: false,
                                }))
                              }
                              disabled={ambienceSettings.muted}
                              className="mt-4 w-full accent-[#E8BE50] disabled:opacity-50"
                            />
                            <button
                              onClick={() =>
                                setAmbienceSettings((previous) => ({
                                  ...previous,
                                  muted: !previous.muted,
                                }))
                              }
                              className="mt-4 rounded-xl border border-white/20 px-4 py-2 text-xs font-bold hover:bg-white/10"
                            >
                              {ambienceSettings.muted
                                ? "Activar sonido"
                                : "Silenciar todo"}
                            </button>
                          </div>
                        </div>

                        <div className="rounded-2xl bg-white/70 p-6">
                          <h4 className="font-black">
                            Resumen de reproducción
                          </h4>
                          <div className="mt-4 space-y-3 text-sm">
                            <p className="flex justify-between gap-3">
                              <span className="text-[#829487]">
                                Animaciones
                              </span>
                              <strong>
                                {ambienceSettings.animations
                                  ? "Activadas"
                                  : "Desactivadas"}
                              </strong>
                            </p>
                            <p className="flex justify-between gap-3">
                              <span className="text-[#829487]">Transición</span>
                              <strong className="text-right">
                                {ambienceSettings.transition}
                              </strong>
                            </p>
                            <p className="flex justify-between gap-3">
                              <span className="text-[#829487]">Música</span>
                              <strong className="text-right">
                                {ambienceSettings.music}
                              </strong>
                            </p>
                            <p className="flex justify-between gap-3">
                              <span className="text-[#829487]">Efectos</span>
                              <strong>
                                {ambienceSettings.soundEffects
                                  ? "Activados"
                                  : "Desactivados"}
                              </strong>
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* PARTICIPANTES */}
                {editorTab === "Participantes" && (
                  <div className="space-y-5">
                    <div>
                      <h3 className="text-xl font-black">
                        Participación y equipos
                      </h3>
                      <p className="mt-1 text-sm text-[#829487]">
                        Decide cómo entrarán los jugadores y cómo verán la
                        clasificación.
                      </p>
                    </div>

                    <div className="grid gap-5 lg:grid-cols-[1fr_0.8fr]">
                      <div className="space-y-5">
                        <div className="rounded-2xl bg-white/70 p-6">
                          <h4 className="font-black">
                            Modalidad de participación
                          </h4>
                          <p className="mt-1 text-xs text-[#829487]">
                            Es la modalidad por defecto de la sesión. Cada
                            prueba puede elegir la suya en su editor y combinar
                            modalidades dentro del mismo concurso.
                          </p>
                          <div className="mt-5 grid gap-3 sm:grid-cols-3">
                            {["Por equipos", "Individual", "Oral / manual"].map(
                              (mode) => (
                                <button
                                  key={mode}
                                  onClick={() =>
                                    setParticipantSettings((previous) => ({
                                      ...previous,
                                      mode,
                                      allowTeamCreation: mode === "Por equipos",
                                    }))
                                  }
                                  className={`rounded-2xl border p-4 text-left transition ${
                                    participantSettings.mode === mode
                                      ? "border-[#173F32] bg-[#173F32] text-white"
                                      : "border-[#173F32]/10 bg-white/60 hover:bg-white"
                                  }`}
                                >
                                  <span className="text-2xl">
                                    {mode === "Por equipos"
                                      ? "👥"
                                      : mode === "Individual"
                                        ? "🙋"
                                        : "🎤"}
                                  </span>
                                  <span className="mt-3 block text-sm font-black">
                                    {mode}
                                  </span>
                                </button>
                              ),
                            )}
                          </div>
                        </div>

                        <div className="rounded-2xl bg-white/70 p-6">
                          <h4 className="font-black">
                            Configuración de acceso
                          </h4>
                          <div className="mt-4 space-y-4">
                            {[
                              [
                                "requireName",
                                "Pedir nombre al entrar",
                                "Los participantes se identifican antes de jugar.",
                              ],
                              [
                                "allowLateJoin",
                                "Permitir incorporaciones tardías",
                                "Los jugadores podrán unirse con la sesión ya empezada.",
                              ],
                            ].map(([key, label, description]) => {
                              const settingKey = key as
                                | "requireName"
                                | "allowLateJoin";
                              return (
                                <label
                                  key={key}
                                  className="flex cursor-pointer items-start justify-between gap-4"
                                >
                                  <span>
                                    <span className="block text-sm font-bold">
                                      {label}
                                    </span>
                                    <span className="mt-1 block text-xs text-[#829487]">
                                      {description}
                                    </span>
                                  </span>
                                  <input
                                    type="checkbox"
                                    checked={participantSettings[settingKey]}
                                    onChange={(event) =>
                                      setParticipantSettings((previous) => ({
                                        ...previous,
                                        [settingKey]: event.target.checked,
                                      }))
                                    }
                                    className="mt-1 h-5 w-5 accent-[#173F32]"
                                  />
                                </label>
                              );
                            })}
                          </div>
                        </div>

                        {participantSettings.mode === "Por equipos" && (
                          <div className="rounded-2xl bg-white/70 p-6">
                            <div className="flex flex-wrap items-center justify-between gap-4">
                              <div>
                                <h4 className="font-black">
                                  Tamaño de los equipos
                                </h4>
                                <p className="mt-1 text-xs text-[#829487]">
                                  Esta preferencia se aplicará cuando creemos
                                  una sesión.
                                </p>
                              </div>
                              <select
                                value={participantSettings.teamSize}
                                onChange={(event) =>
                                  setParticipantSettings((previous) => ({
                                    ...previous,
                                    teamSize: event.target.value,
                                  }))
                                }
                                className="rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm font-bold"
                              >
                                <option>Sin límite</option>
                                <option>2 personas</option>
                                <option>3 personas</option>
                                <option>4 personas</option>
                                <option>5 personas</option>
                              </select>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="space-y-5">
                        <div className="rounded-2xl bg-[#173F32] p-6 text-[#F6EEDC]">
                          <p className="text-[10px] font-black uppercase tracking-widest text-[#9BB6A0]">
                            Modalidad por defecto
                          </p>
                          <h4 className="mt-2 text-2xl font-black">
                            {participantSettings.mode}
                          </h4>
                          <div className="mt-6 space-y-3 rounded-2xl bg-white/10 p-4 text-sm">
                            <p className="flex justify-between gap-3">
                              <span className="text-[#B9C9BD]">
                                Identificación
                              </span>
                              <strong>
                                {participantSettings.requireName
                                  ? "Nombre"
                                  : "Opcional"}
                              </strong>
                            </p>
                            {participantSettings.mode === "Por equipos" && (
                              <p className="flex justify-between gap-3">
                                <span className="text-[#B9C9BD]">Equipos</span>
                                <strong>{participantSettings.teamSize}</strong>
                              </p>
                            )}
                            <p className="flex justify-between gap-3">
                              <span className="text-[#B9C9BD]">
                                Unirse tarde
                              </span>
                              <strong>
                                {participantSettings.allowLateJoin
                                  ? "Permitido"
                                  : "Cerrado"}
                              </strong>
                            </p>
                          </div>
                        </div>

                        <div className="rounded-2xl bg-white/70 p-6">
                          <label className="flex cursor-pointer items-start justify-between gap-4">
                            <span>
                              <span className="block font-black">
                                Mostrar clasificación
                              </span>
                              <span className="mt-1 block text-xs text-[#829487]">
                                Los jugadores podrán consultar el marcador
                                durante el concurso.
                              </span>
                            </span>
                            <input
                              type="checkbox"
                              checked={participantSettings.showLeaderboard}
                              onChange={(event) =>
                                setParticipantSettings((previous) => ({
                                  ...previous,
                                  showLeaderboard: event.target.checked,
                                }))
                              }
                              className="mt-1 h-5 w-5 accent-[#173F32]"
                            />
                          </label>
                          <div className="mt-5 rounded-xl border border-dashed border-[#A9B8AA] bg-[#F6EEDC]/60 p-4 text-xs leading-relaxed text-[#718176]">
                            <strong className="text-[#173F32]">Sesiones:</strong>{" "}
                            abre una sesión desde la cabecera del editor para
                            generar el código de acceso y el QR. Los jugadores
                            entran desde <strong>/join</strong> y el presentador
                            controla el directo desde <strong>/host</strong>.
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* OTRAS PESTAÑAS */}
                {editorTab !== "Pruebas" &&
                  editorTab !== "Diseño" &&
                  editorTab !== "Ambientación" &&
                  editorTab !== "Participantes" && (
                    <div className="rounded-3xl border border-[#173F32]/10 bg-white/60 p-10 text-center">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8BE50]">
                        <Sparkles size={30} />
                      </div>

                      <h3 className="mt-5 text-2xl font-black">{editorTab}</h3>

                      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#829487]">
                        Aquí configuraremos {editorTab.toLowerCase()} de tu
                        concurso. Estamos preparando esta sección para que
                        puedas personalizar cada detalle.
                      </p>

                      <span className="mt-5 inline-block rounded-full bg-[#F7EBCB] px-4 py-2 text-xs font-bold text-[#96732D]">
                        Próximamente
                      </span>
                    </div>
                  )}
              </div>
            ) : activeSection === "Editor de prueba" ? (
              <div className="space-y-6">
                <button
                  onClick={() => setActiveSection("Editor de concurso")}
                  className="text-sm font-bold text-[#829487] hover:text-[#173F32]"
                >
                  ← Volver a las pruebas
                </button>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#829487]">
                      EDITOR DE PRUEBA
                    </p>
                    <h2 className="mt-1 text-3xl font-black">
                      {selectedTest?.name || "Nueva prueba"}
                    </h2>
                  </div>

                  <button
                    onClick={() => {
                      saveTest();
                      setActiveSection("Editor de concurso");
                    }}
                    className="rounded-xl bg-[#173F32] px-5 py-3 text-sm font-bold text-white"
                  >
                    Guardar cambios
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 border-b border-[#173F32]/10 pb-4">
                  {["General", "Contenido", "Presentación", "Ambientación"].map(
                    (tab) => (
                      <button
                        key={tab}
                        onClick={() => setTestTab(tab)}
                        className={`rounded-xl px-4 py-3 text-sm font-bold ${
                          testTab === tab
                            ? "bg-[#173F32] text-white"
                            : "bg-white/60 text-[#718176]"
                        }`}
                      >
                        {tab}
                      </button>
                    ),
                  )}
                </div>

                {testTab === "General" && (
                  <div className="space-y-4 rounded-2xl bg-white/70 p-6">
                    <div>
                      <label className="mb-2 block text-sm font-bold">
                        Nombre de la prueba
                      </label>
                      <input
                        value={editingTestName}
                        onChange={(e) => setEditingTestName(e.target.value)}
                        className="w-full rounded-xl border p-3 text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-bold">
                        Tipo de mecánica
                      </label>
                      <input
                        value={editingTestType}
                        onChange={(e) => setEditingTestType(e.target.value)}
                        placeholder="Ej. Emojis, ordenar, imágenes..."
                        className="w-full rounded-xl border p-3 text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-bold">
                        Instrucciones
                      </label>
                      <textarea
                        value={editingTestDescription}
                        onChange={(e) =>
                          setEditingTestDescription(e.target.value)
                        }
                        placeholder="Explica cómo se juega esta prueba..."
                        className="min-h-28 w-full rounded-xl border p-3 text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-bold">
                        Duración (minutos)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={editingTestDuration}
                        onChange={(e) => setEditingTestDuration(e.target.value)}
                        className="w-full rounded-xl border p-3 text-sm"
                      />
                    </div>

                    <div className="rounded-2xl border border-[#173F32]/10 bg-[#F6EEDC]/50 p-4">
                      <p className="text-sm font-bold">
                        Modalidad de participación
                      </p>
                      <p className="mt-1 text-xs text-[#829487]">
                        Esta prueba puede usar su propia modalidad. Si eliges
                        «Según el concurso», se aplicará la configuración
                        general de Participantes.
                      </p>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {testParticipationOptions.map((option) => (
                          <button
                            key={option.value || "inherit"}
                            type="button"
                            onClick={() =>
                              setEditingTestParticipationMode(option.value)
                            }
                            className={`rounded-xl border p-3 text-left transition ${
                              editingTestParticipationMode === option.value
                                ? "border-[#173F32] bg-[#173F32] text-white"
                                : "border-[#173F32]/10 bg-white/70 hover:bg-white"
                            }`}
                          >
                            <span className="text-xl">{option.icon}</span>
                            <span className="mt-2 block text-sm font-black">
                              {option.label}
                            </span>
                            <span
                              className={`mt-1 block text-xs leading-relaxed ${
                                editingTestParticipationMode === option.value
                                  ? "text-[#D7E1D8]"
                                  : "text-[#829487]"
                              }`}
                            >
                              {option.description}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {testTab === "Contenido" && (
                  <div className="space-y-4 rounded-2xl bg-white/70 p-6">
                    <div>
                      <label className="mb-2 block text-sm font-bold">
                        Pregunta o contenido
                      </label>
                      <textarea
                        value={editingTestContent}
                        onChange={(e) => setEditingTestContent(e.target.value)}
                        placeholder="Escribe aquí el contenido de la prueba..."
                        className="min-h-40 w-full rounded-xl border p-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-bold">
                        Solución
                      </label>
                      <textarea
                        value={editingTestSolution}
                        onChange={(e) => setEditingTestSolution(e.target.value)}
                        placeholder="Escribe aquí la respuesta correcta..."
                        className="min-h-28 w-full rounded-xl border p-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-bold">
                        Recurso multimedia
                      </label>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTestMediaUrl("");
                            setEditingTestMediaName("");
                            setEditingTestMediaType("");
                          }}
                          className={`flex items-center gap-3 rounded-2xl border bg-white p-3 text-left transition hover:border-[#E8BE50] ${
                            editingTestMediaUrl === ""
                              ? "border-[#173F32] ring-2 ring-[#E8BE50]/60"
                              : "border-[#173F32]/15"
                          }`}
                        >
                          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#F1EBDD] text-2xl">
                            ✕
                          </span>
                          <span className="min-w-0">
                            <span className="block font-bold">Sin recurso</span>
                            <span className="mt-1 block text-xs text-[#829487]">Solo texto</span>
                          </span>
                        </button>
                        {mediaAssets.map((asset) => {
                          const isSelected = editingTestMediaUrl === asset.url;
                          const isImage = asset.contentType.startsWith("image/");
                          const isAudio = asset.contentType.startsWith("audio/");

                          return (
                            <button
                              type="button"
                              key={asset.url}
                              onClick={() => {
                                setEditingTestMediaUrl(asset.url);
                                setEditingTestMediaName(asset.name);
                                setEditingTestMediaType(asset.contentType);
                              }}
                              className={`relative flex items-center gap-3 rounded-2xl border bg-white p-3 text-left transition hover:border-[#E8BE50] ${
                                isSelected
                                  ? "border-[#173F32] ring-2 ring-[#E8BE50]/60"
                                  : "border-[#173F32]/15"
                              }`}
                            >
                              <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F1EBDD] text-2xl">
                                {isImage ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={asset.url} alt="" className="h-full w-full object-cover" />
                                ) : (
                                  <span aria-hidden="true">{isAudio ? "🎵" : "🎬"}</span>
                                )}
                              </span>
                              <span className="min-w-0 pr-5">
                                <span className="block truncate font-bold" title={asset.name}>{asset.name}</span>
                                <span className="mt-1 block text-xs text-[#829487]">
                                  {isImage ? "Imagen" : isAudio ? "Audio" : "Vídeo"}
                                </span>
                              </span>
                              {isSelected && (
                                <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#173F32] text-xs font-black text-white">
                                  ✓
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                      {mediaAssets.length === 0 && (
                        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-[#F1EBDD] px-3 py-2 text-xs text-[#829487]">
                          <span>Sube recursos desde la Biblioteca multimedia para poder seleccionarlos aquí.</span>
                          <button type="button" onClick={() => router.push("/media")} className="shrink-0 font-bold text-[#173F32] underline">
                            Abrir biblioteca
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {testTab === "Presentación" && (
                  <div className="grid gap-4 md:grid-cols-3">
                    {["1. Introducción", "2. Prueba", "3. Solución"].map(
                      (phase) => (
                        <div
                          key={phase}
                          className="rounded-2xl bg-white/70 p-6"
                        >
                          <span className="text-2xl">🎬</span>
                          <h3 className="mt-3 font-black">{phase}</h3>
                          <p className="mt-2 text-xs text-[#829487]">
                            Aquí configuraremos el contenido visual de esta
                            fase.
                          </p>
                        </div>
                      ),
                    )}
                  </div>
                )}

                {testTab === "Ambientación" && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {[
                      "Animaciones",
                      "Música",
                      "Efectos de sonido",
                      "Fondos y vídeos",
                    ].map((item) => (
                      <div key={item} className="rounded-2xl bg-white/70 p-6">
                        <span className="text-2xl">✨</span>
                        <h3 className="mt-3 font-black">{item}</h3>
                        <p className="mt-2 text-xs text-[#829487]">
                          Próximamente podrás personalizar este apartado.
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : activeSection === "Laboratorio IA" ? (
              <div className="space-y-6">
                <div className="rounded-3xl bg-[#173F32] p-7 text-[#F6EEDC] md:p-9">
                  <div className="flex items-start gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#E8BE50] text-[#173F32]">
                      <Sparkles size={28} />
                    </div>
                    <div>
                      <p className="text-xs font-black uppercase tracking-widest text-[#9BB6A0]">Laboratorio IA</p>
                      <h2 className="mt-2 text-3xl font-black">Inventa una prueba</h2>
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#D7E1D8]">
                        Genera un borrador para revisar. La IA propone contenido, pero la decisión final siempre es del presentador.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
                  <section className="rounded-3xl bg-white/80 p-6">
                    <h3 className="text-xl font-black">Define la idea</h3>
                    <label className="mt-5 block text-sm font-bold">
                      Tema
                      <textarea
                        value={aiTopic}
                        onChange={(event) => setAiTopic(event.target.value)}
                        placeholder="Ej. Cine español de los años 90"
                        className="mt-2 min-h-28 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm outline-none focus:border-[#173F32]"
                      />
                    </label>
                    <label className="mt-4 block text-sm font-bold">
                      Mecánica
                      <select value={aiMechanic} onChange={(event) => setAiMechanic(event.target.value)} className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm">
                        <option>Preguntas de respuesta libre</option>
                        <option>Verdadero o falso</option>
                        <option>Elección múltiple</option>
                        <option>Ordenar elementos</option>
                      </select>
                    </label>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <label className="text-sm font-bold">
                        Dificultad
                        <select value={aiDifficulty} onChange={(event) => setAiDifficulty(event.target.value)} className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm">
                          <option>Fácil</option>
                          <option>Intermedia</option>
                          <option>Difícil</option>
                        </select>
                      </label>
                      <label className="text-sm font-bold">
                        Preguntas
                        <select value={aiCount} onChange={(event) => setAiCount(event.target.value)} className="mt-2 w-full rounded-xl border border-[#173F32]/15 bg-white px-3 py-3 text-sm">
                          {[3, 5, 8, 10].map((count) => <option key={count} value={count}>{count}</option>)}
                        </select>
                      </label>
                    </div>
                    <button type="button" onClick={generateAiDraft} disabled={aiBusy || aiTopic.trim().length < 3} className="mt-6 w-full rounded-xl bg-[#E8BE50] px-5 py-3 text-sm font-black text-[#173F32] disabled:cursor-not-allowed disabled:opacity-40">
                      {aiBusy ? "Generando borrador..." : "Generar borrador"}
                    </button>
                    <button type="button" onClick={inventAiMechanic} disabled={aiMechanicBusy || aiTopic.trim().length < 3} className="mt-3 w-full rounded-xl border border-[#173F32]/15 px-5 py-3 text-sm font-black text-[#173F32] disabled:cursor-not-allowed disabled:opacity-40">
                      {aiMechanicBusy ? "Inventando mecánica..." : "Inventar mecánica"}
                    </button>
                    <button type="button" onClick={generateAiTemplate} disabled={aiTemplateBusy || aiTopic.trim().length < 3} className="mt-3 w-full rounded-xl border border-[#173F32]/15 px-5 py-3 text-sm font-black text-[#173F32] disabled:cursor-not-allowed disabled:opacity-40">
                      {aiTemplateBusy ? "Diseñando plantilla..." : "Diseñar plantilla"}
                    </button>
                    <p className="mt-3 text-xs leading-relaxed text-[#829487]">Necesita `OPENAI_API_KEY` configurada en las variables de entorno del servidor.</p>
                    {aiMechanicIdea && <div className="mt-5 rounded-2xl bg-[#F6EEDC] p-4 text-sm leading-relaxed whitespace-pre-wrap"><p className="mb-2 text-xs font-black uppercase tracking-wider text-[#96732D]">Mecánica propuesta</p>{aiMechanicIdea}<button type="button" onClick={saveAiMechanicAsTest} disabled={!featured} className="mt-4 rounded-xl bg-[#173F32] px-4 py-2 text-xs font-black text-white disabled:opacity-40">Usar en una prueba</button></div>}
                    {aiTemplate && <div className="mt-5 rounded-2xl bg-[#EEF3F0] p-4 text-sm leading-relaxed whitespace-pre-wrap"><p className="mb-2 text-xs font-black uppercase tracking-wider text-[#37664B]">Plantilla propuesta</p>{aiTemplate}</div>}
                  </section>

                  <section className="rounded-3xl bg-white/80 p-6">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-xl font-black">Borrador para revisar</h3>
                        <p className="mt-1 text-xs text-[#829487]">No se guardará automáticamente en tu concurso.</p>
                      </div>
                      <Brain size={24} className="text-[#E77D62]" />
                    </div>
                    {aiError && <p role="alert" className="mt-5 rounded-xl bg-[#FBE5DF] p-4 text-sm font-bold text-[#9B4E3D]">{aiError}</p>}
                    {aiOutput ? (
                      <>
                        <textarea value={aiOutput} onChange={(event) => setAiOutput(event.target.value)} aria-label="Borrador generado por IA" className="mt-5 min-h-80 w-full resize-y rounded-2xl bg-[#F6EEDC] p-5 text-sm leading-relaxed outline-none focus:ring-2 focus:ring-[#E8BE50]" />
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          <button type="button" onClick={copyAiDraft} className="rounded-xl bg-[#173F32] px-4 py-2 text-xs font-black text-white">Copiar borrador</button>
                          <button type="button" onClick={reviewAiDraft} disabled={aiReviewBusy} className="rounded-xl border border-[#173F32]/15 px-4 py-2 text-xs font-black text-[#173F32] disabled:opacity-40">{aiReviewBusy ? "Revisando..." : "Revisar calidad"}</button>
                          <button type="button" onClick={saveAiDraftAsTest} disabled={!featured} className="rounded-xl bg-[#E8BE50] px-4 py-2 text-xs font-black text-[#173F32] disabled:cursor-not-allowed disabled:opacity-40">Usar en una prueba</button>
                          <button type="button" onClick={saveAiQuestionsAsTests} disabled={!featured} className="rounded-xl border border-[#E8BE50] px-4 py-2 text-xs font-black text-[#96732D] disabled:opacity-40">Separar preguntas</button>
                          {aiMessage && <span role="status" className="text-xs font-bold text-[#37664B]">{aiMessage}</span>}
                        </div>
                        {aiReview && <div className="mt-4 rounded-2xl border border-[#E8BE50]/60 bg-[#FFF8E6] p-5 text-sm leading-relaxed whitespace-pre-wrap"><p className="mb-2 text-xs font-black uppercase tracking-wider text-[#96732D]">Informe de revisión</p>{aiReview}</div>}
                      </>
                    ) : (
                      <div className="mt-5 flex min-h-64 items-center justify-center rounded-2xl border border-dashed border-[#173F32]/15 bg-[#F6EEDC] p-6 text-center text-sm text-[#829487]">Configura un tema y genera un borrador para empezar.</div>
                    )}
                  </section>
                </div>
              </div>
            ) : activeSection === "Mis concursos" ? (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest text-[#829487]">Tu espacio de trabajo</p>
                    <h2 className="mt-2 text-3xl font-black">Mis concursos</h2>
                    <p className="mt-2 text-sm text-[#718176]">Busca, abre y continúa editando tus concursos guardados.</p>
                  </div>
                  <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar concursos..." className="w-full rounded-xl border border-[#173F32]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#173F32] sm:w-64" />
                </div>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {contests.filter((contest) => `${contest.name} ${contest.description} ${contest.category}`.toLowerCase().includes(search.toLowerCase())).map((contest) => (
                    <button type="button" key={contest.id} onClick={() => { selectContest(contest); setActiveSection("Editor de concurso"); }} className="group rounded-3xl bg-white/80 p-5 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                      <div className={`flex h-24 items-center justify-between rounded-2xl ${contest.color} px-5 text-4xl`}>
                        <span>{contest.icon}</span>
                        <span className="rounded-full bg-white/60 px-3 py-1 text-[10px] font-black text-[#37664B]">{contest.category}</span>
                      </div>
                      <h3 className="mt-5 text-lg font-black group-hover:text-[#557665]">{contest.name}</h3>
                      <p className="mt-2 min-h-10 text-sm leading-relaxed text-[#718176]">{contest.description}</p>
                      <div className="mt-4 flex items-center justify-between border-t border-[#173F32]/10 pt-4 text-xs font-bold">
                        <span className="text-[#829487]">{contest.tests} pruebas</span>
                        <span className={contest.status === "Publicado" ? "text-[#37664B]" : "text-[#96732D]"}>{contest.status}</span>
                      </div>
                    </button>
                  ))}
                </div>
                {contests.filter((contest) => `${contest.name} ${contest.description} ${contest.category}`.toLowerCase().includes(search.toLowerCase())).length === 0 && (
                  <div className="rounded-3xl border border-dashed border-[#A9B8AA] bg-white/50 p-10 text-center text-sm text-[#829487]">No hay concursos que coincidan con la búsqueda.</div>
                )}
              </div>
            ) : activeSection === "Biblioteca de pruebas" ? (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest text-[#829487]">Colección de mecánicas</p>
                    <h2 className="mt-2 text-3xl font-black">Biblioteca de pruebas</h2>
                    <p className="mt-2 max-w-2xl text-sm text-[#718176]">Añade una prueba de ejemplo a tu concurso y personalízala después desde el editor.</p>
                  </div>
                  <input value={librarySearch} onChange={(event) => setLibrarySearch(event.target.value)} placeholder="Buscar pruebas..." className="w-full rounded-xl border border-[#173F32]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#173F32] sm:w-64" />
                </div>
                {!featured && <p className="rounded-2xl bg-[#F7EBCB] p-4 text-sm font-bold text-[#6F5A20]">Selecciona un concurso desde “Mis concursos” para poder añadir pruebas.</p>}
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {initialTests.filter((test) => `${test.name} ${test.type} ${test.description}`.toLowerCase().includes(librarySearch.toLowerCase())).map((test) => (
                    <article key={test.id} className="flex flex-col rounded-3xl bg-white/80 p-5 shadow-sm">
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-3xl">{test.icon}</span>
                        <span className="rounded-full bg-[#DCE9DF] px-2 py-1 text-[10px] font-black text-[#37664B]">{test.type}</span>
                      </div>
                      <h3 className="mt-5 text-lg font-black">{test.name}</h3>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-[#718176]">{test.description}</p>
                      <button type="button" onClick={() => addLibraryTest(test)} disabled={!featured || catalogActionBusy} className="mt-5 rounded-xl bg-[#173F32] px-4 py-3 text-xs font-black text-white disabled:cursor-not-allowed disabled:opacity-40">{catalogActionBusy ? "Añadiendo..." : "Añadir al concurso"}</button>
                    </article>
                  ))}
                </div>
              </div>
            ) : activeSection === "Plantillas" ? (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest text-[#829487]">Conjuntos listos para empezar</p>
                    <h2 className="mt-2 text-3xl font-black">Plantillas</h2>
                    <p className="mt-2 max-w-2xl text-sm text-[#718176]">Añade una estructura completa de pruebas y personalízala después en tu concurso.</p>
                  </div>
                  <input value={templateSearch} onChange={(event) => setTemplateSearch(event.target.value)} placeholder="Buscar plantillas..." className="w-full rounded-xl border border-[#173F32]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#173F32] sm:w-64" />
                </div>
                {!featured && <p className="rounded-2xl bg-[#F7EBCB] p-4 text-sm font-bold text-[#6F5A20]">Selecciona un concurso antes de usar una plantilla.</p>}
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {templates.filter((template) => `${template.name} ${template.description}`.toLowerCase().includes(templateSearch.toLowerCase())).map((template) => (
                    <article key={template.id} className="flex flex-col rounded-3xl bg-white/80 p-6 shadow-sm">
                      <span className="text-4xl">{template.icon}</span>
                      <h3 className="mt-5 text-xl font-black">{template.name}</h3>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-[#718176]">{template.description}</p>
                      <p className="mt-4 text-xs font-bold text-[#829487]">{template.tests.length} pruebas incluidas</p>
                      <button type="button" onClick={() => addTemplate(template)} disabled={!featured || catalogActionBusy} className="mt-5 rounded-xl bg-[#E8BE50] px-4 py-3 text-xs font-black text-[#173F32] disabled:cursor-not-allowed disabled:opacity-40">{catalogActionBusy ? "Añadiendo..." : "Usar plantilla"}</button>
                    </article>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex min-h-[55vh] flex-col items-center justify-center rounded-3xl border border-[#173F32]/10 bg-white/50 p-8 text-center">
                <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-[#E8BE50]">
                  <Sparkles size={36} />
                </div>
                <h2 className="text-2xl font-black">{activeSection}</h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-[#829487]">
                  Esta sección formará parte de tu Studio. Estamos construyendo
                  sus herramientas paso a paso.
                </p>
                <button
                  onClick={() => setActiveSection("Inicio")}
                  className="mt-6 rounded-xl bg-[#173F32] px-5 py-3 text-sm font-bold text-white hover:bg-[#245642]"
                >
                  Volver al inicio
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* VENTANA PARA CREAR CONCURSO */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102D24]/65 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-[#F6EEDC] p-7 shadow-2xl">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <span className="text-3xl">🎉</span>
                <h2 className="mt-3 text-2xl font-black">¡Nuevo concurso!</h2>
                <p className="mt-1 text-sm text-[#829487]">
                  Vamos a ponerle nombre a esta aventura.
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="rounded-xl p-2 hover:bg-black/5"
                aria-label="Cerrar"
              >
                <X size={20} />
              </button>
            </div>

            <label className="mb-2 block text-sm font-bold">
              Nombre del concurso
            </label>
            <input
              autoFocus
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") createContest();
              }}
              placeholder="Ej. La noche de los cracks..."
              className="w-full rounded-xl border border-[#173F32]/15 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#173F32]"
            />

            <div className="mt-7 flex gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 rounded-xl border border-[#173F32]/15 px-4 py-3 text-sm font-bold hover:bg-white"
              >
                Cancelar
              </button>
              <button
                onClick={createContest}
                disabled={!newName.trim()}
                className="flex-1 rounded-xl bg-[#173F32] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#245642] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Crear concurso
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
