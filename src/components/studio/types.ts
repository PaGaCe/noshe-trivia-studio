import type {
  CinemaClip,
  ContestStatus,
  OrderingVideo,
  ParticipationMode,
  PresentationSettings,
  TestMechanicId,
} from "@/lib/domain";

export type Contest = {
  surprise?: boolean;
  createdOn?: string;
  id: number;
  firestoreId?: string;
  name: string;
  subtitle: string;
  tests: number;
  status: ContestStatus;
  category: string;
  color: string;
  icon: string;
};

export type TestParticipationMode = ParticipationMode | "";

export type Test = {
  id: number;
  firestoreId?: string;
  libraryId?: number;
  mechanicTitle?: string;
  name: string;
  type: string;
  mechanicId?: TestMechanicId;
  icon: string;
  description: string;
  duration: string;
  points: number;
  topTenScoringVersion?: 2;
  numericScoringVersion?: 2;
  potatoRulesVersion?: 2;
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
  participationMode?: ParticipationMode | "inherit";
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

export type { AmbienceSettings, DesignSettings } from "@/lib/contest-look";

export type ParticipantSettings = {
  mode: string;
  allowTeamCreation: boolean;
  teamSize: string;
  requireName: boolean;
  showLeaderboard: boolean;
  allowLateJoin: boolean;
};

export type { MediaAsset, UploadMedia } from "@/lib/studio-media";

export type LiveSession = {
  id: string;
  contestId: string;
  accessCode: string;
  status: "live" | "waiting";
};
