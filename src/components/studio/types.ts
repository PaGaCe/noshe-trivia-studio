import type {
  CinemaClip,
  OrderingVideo,
  ParticipationMode,
  PresentationSettings,
  TestMechanicId,
} from "@/lib/domain";

export type Contest = {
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

export type TestParticipationMode = ParticipationMode | "";

export type Test = {
  id: number;
  firestoreId?: string;
  libraryId?: number;
  name: string;
  type: string;
  mechanicId?: TestMechanicId;
  icon: string;
  description: string;
  duration: string;
  points: number;
  content: string;
  solution: string;
  order?: number;
  mediaUrl?: string;
  mediaName?: string;
  mediaType?: string;
  whatNextPreviewUrl?: string;
  whatNextPreviewName?: string;
  whatNextPreviewType?: string;
  logoMysteryImageUrl?: string;
  logoMysteryImageName?: string;
  logoSolutionImageUrl?: string;
  logoSolutionImageName?: string;
  participationMode?: ParticipationMode;
  presentation?: PresentationSettings;
  orderingItems?: OrderingVideo[];
  cinemaItems?: CinemaClip[];
};

export type Template = {
  id: number;
  name: string;
  description: string;
  icon: string;
  tests: Test[];
};

export type DesignSettings = {
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  cardStyle: string;
  scoreboard: string;
  phaseLayouts: {
    introduction: string;
    test: string;
    solution: string;
  };
};

export type AmbienceSettings = {
  animations: boolean;
  transition: string;
  music: string;
  musicUrl: string;
  musicEnabled: boolean;
  soundEffects: boolean;
  volume: number;
  muted: boolean;
};

export type ParticipantSettings = {
  mode: string;
  allowTeamCreation: boolean;
  teamSize: string;
  requireName: boolean;
  showLeaderboard: boolean;
  allowLateJoin: boolean;
};

export type MediaAsset = {
  name: string;
  url: string;
  contentType: string;
};

export type LiveSession = {
  id: string;
  accessCode: string;
};
