export type MemoryTrack = "user" | "memory" | "key" | "project" | "daily";
export type ArchiveTrack = "user-archive" | "memory-archive" | "key-archive" | "todo-archive";
export type TodoTrack = "project" | "work" | "life" | "daily";
export type TodoQuadrant = "q1" | "q2" | "q3" | "q4";
export type TodoStatus = "pending" | "doing" | "done" | "blocked" | "cancelled";

export type ProjectStorageMode = "central" | "workspace";

export type UiLang = "zh" | "en";
export type UiTheme = "auto" | "light" | "dark";
export type InlineBadgeMode = "event" | "always" | "off";

export interface HarnessSettings {
  autoJournalEnabled: boolean;
  reviewEnabled: boolean;
  reviewInterval: number;
  keyBranchFilter: boolean;
  snapshotMaxBytes: number;
  inlineBadgeMode: InlineBadgeMode;
  directWriteMemory: boolean;
  gitSyncEnabled: boolean;
  injectRecentProjectLog: boolean;
  uiLang: UiLang;
  uiTheme: UiTheme;
  translationEndpoint: string;
  translationApiKey: string;
  translationModel: string;
}

export interface ActiveSessionInfo {
  conversationId: string;
  workspacePath: string;
  projectId: string;
  projectName: string;
  title?: string;
  isRunning: boolean;
  lsAddress?: string;
  csrfToken?: string;
  updatedAt: number;
}

export interface ProjectMeta {
  id: string;
  name: string;
  path: string;
  storageMode: ProjectStorageMode;
  sharedRemoteUrl?: string;
  gitSyncEnabled?: boolean;
  lastSeenAt: string;
}

export interface ParsedMemoryEntry {
  id: string;
  date: string | null;
  gitBranches: string[];
  projectLabel: string | null;
  branches: string[] | null;
  summary: string | null;
  body: string;
  raw: string;
}

export type SuggestionTarget =
  | "user"
  | "memory"
  | "key"
  | "todo-project"
  | "todo-work"
  | "todo-life"
  | "todo-daily";

export interface SuggestionItem {
  id: string;
  kind: "memory" | "todo";
  target: SuggestionTarget;
  content: string;
  summary?: string;
  branches?: string[] | null;
  quadrant?: TodoQuadrant | null;
  due?: string | null;
  cat?: string | null;
  projectId?: string | null;
  projectName?: string | null;
  workspacePath?: string | null;
  reason?: string;
  count: number;
  createdAt: string;
  updatedAt: string;
}

export interface TodoItem {
  id: string;
  track: TodoTrack | "todo-archive";
  time: string;
  quadrant: TodoQuadrant | null;
  due: string | null;
  status: TodoStatus;
  cat: string | null;
  doneAt: string | null;
  originalTrack?: TodoTrack | null;
  text: string;
  raw: string;
  filePath?: string;
}

export type SkillScope = "project" | "global" | "plugin" | "builtin" | "pending";

export interface SkillRecord {
  name: string;
  description: string;
  scope: SkillScope;
  enabled: boolean;
  editable: boolean;
  migratable: boolean;
  pluginName?: string;
  dirPath: string;
  skillFile: string;
  targetScope?: "project" | "global";
  projectPath?: string;
  reason?: string;
  createdAt?: string;
}

export interface BookmarkItem {
  id: string;
  conversationId: string;
  turnIndex: number;
  stepIndex: number;
  title: string;
  preview: string;
  note?: string;
  createdAt: string;
}

export interface SessionState {
  conversationId: string;
  workspacePath: string;
  projectId: string;
  projectName: string;
  title?: string;
  snapshotRevision: number;
  snapshotBranch: string | null;
  injectedEntryIds: string[];
  lastHookDeltaRevision: number;
  lastBranchNotified: string | null;
  turnsSinceReview: number;
  lastTurnReviewedAtStep: number;
  lastJournaledTurnIdx: number;
  lastInlineBadgeStep: number;
  readSkills: string[];
  updatedAt: number;
}

export interface StateMeta {
  globalRevision: number;
  projectRevisions: Record<string, number>;
  updatedAt: string;
}
