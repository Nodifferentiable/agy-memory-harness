import fs from "node:fs";
import path from "node:path";
import {
  atomicWriteTextSync,
  backupDriftedFileSync,
  nowDateTimeStr,
  readJsonSafeSync,
  todayDateStr,
  withLockSync,
} from "./fs-lock";
import { getProjectMemoryDir, resolveProjectIdentity } from "./git-utils";
import { randomHex8 } from "./memory-store";
import type {
  ProjectMeta,
  TodoItem,
  TodoQuadrant,
  TodoStatus,
  TodoTrack,
} from "./types";

const ENTRY_DELIMITER = "\n§\n";

const TODO_HEADER = `<!--
Memory Harness Todo Format (entries separated by § on its own line):
  [YYYY-MM-DD HH:MM] [id: 8hex] [q1|q2|q3|q4]? [due: YYYY-MM-DD]? [status: pending|doing|done|blocked|cancelled] [cat: ...]? [done: YYYY-MM-DD HH:MM]?
  <todo description>
-->
`;

const TIME_RE = /^\[(\d{4}-\d{2}-\d{2}(?:\s+\d{2}:\d{2})?)\]\s*/;
const ID_RE = /\[id:\s*([0-9a-f]{8})\]/i;
const QUAD_RE = /\[q([1-4])\]/i;
const DUE_RE = /\[due:\s*(\d{4}-\d{2}-\d{2})\]/i;
const STATUS_RE = /\[status:\s*(pending|doing|done|blocked|cancelled)\]/i;
const DONE_RE = /\[done:\s*(\d{4}-\d{2}-\d{2}(?:\s+\d{2}:\d{2})?)\]/i;
const CAT_RE = /\[cat:\s*([^\]]+)\]/i;
const ORIG_TRACK_RE = /\[from:\s*(project|work|life|daily)\]/i;

function stripTodoHeader(raw: string): string {
  const t = raw.trimStart();
  if (!t.startsWith("<!--")) return raw;
  const idx = t.indexOf("-->");
  return idx === -1 ? raw : t.slice(idx + 3).trimStart();
}

export function resolveTodoFilePath(
  track: TodoTrack | "todo-archive",
  dataDir: string,
  opts?: { workspacePath?: string | null; projectMeta?: ProjectMeta | null; date?: string | null },
): string {
  switch (track) {
    case "life":
      return path.join(dataDir, "global", "TODOS-life.md");
    case "work":
      return path.join(dataDir, "global", "TODOS-work.md");
    case "todo-archive":
      return path.join(dataDir, "global", "TODO-archive.md");
    case "daily": {
      const d = opts?.date?.trim() || todayDateStr();
      return path.join(dataDir, "daily", `${d}.todo.md`);
    }
    case "project": {
      const meta =
        opts?.projectMeta ||
        (opts?.workspacePath ? resolveProjectIdentity(opts.workspacePath, dataDir) : null);
      if (!meta) {
        return path.join(dataDir, "global", "TODOS-work.md");
      }
      return path.join(getProjectMemoryDir(meta, dataDir), "TODOS.md");
    }
  }
}

export function parseTodoEntry(
  rawBlock: string,
  track: TodoTrack | "todo-archive",
  filePath?: string,
): TodoItem | null {
  const raw = rawBlock.trim();
  if (!raw) return null;
  const nlIdx = raw.indexOf("\n");
  const firstLine = nlIdx === -1 ? raw : raw.slice(0, nlIdx);
  const body = nlIdx === -1 ? "" : raw.slice(nlIdx + 1).trim();

  const timeM = TIME_RE.exec(firstLine);
  const idM = ID_RE.exec(firstLine);
  const quadM = QUAD_RE.exec(firstLine);
  const dueM = DUE_RE.exec(firstLine);
  const statusM = STATUS_RE.exec(firstLine);
  const doneM = DONE_RE.exec(firstLine);
  const catM = CAT_RE.exec(firstLine);
  const origM = ORIG_TRACK_RE.exec(firstLine);

  const text = body || firstLine.replace(/^(\[[^\]]+\]\s*)+/, "").trim();
  if (!text && !idM) return null;

  return {
    id: idM?.[1]?.toLowerCase() || randomHex8(),
    track,
    time: timeM?.[1] || nowDateTimeStr(),
    quadrant: quadM?.[1] ? (`q${quadM[1]}` as TodoQuadrant) : null,
    due: dueM?.[1] || null,
    status: (statusM?.[1] as TodoStatus) || "pending",
    cat: catM?.[1]?.trim() || null,
    doneAt: doneM?.[1] || null,
    originalTrack: (origM?.[1] as TodoTrack | undefined) || null,
    text,
    raw,
    filePath,
  };
}

export function serializeTodoItem(item: {
  id: string;
  time: string;
  quadrant?: TodoQuadrant | null;
  due?: string | null;
  status?: TodoStatus;
  cat?: string | null;
  doneAt?: string | null;
  originalTrack?: TodoTrack | null;
  text: string;
}): string {
  const tags: string[] = [`[${item.time}]`, `[id: ${item.id}]`];
  if (item.originalTrack) tags.push(`[from: ${item.originalTrack}]`);
  if (item.quadrant) tags.push(`[${item.quadrant}]`);
  if (item.due) tags.push(`[due: ${item.due}]`);
  tags.push(`[status: ${item.status || "pending"}]`);
  if (item.cat && item.cat.trim()) tags.push(`[cat: ${item.cat.trim()}]`);
  if (item.doneAt) tags.push(`[done: ${item.doneAt}]`);
  return `${tags.join(" ")}\n${item.text.trim()}`;
}

export function readTodoFile(
  filePath: string,
  track: TodoTrack | "todo-archive" = "work",
): TodoItem[] {
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, "utf8");
  const stripped = stripTodoHeader(raw).trim();
  if (!stripped) return [];
  const blocks = stripped
    .split(/\r?\n§\r?\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  const items: TodoItem[] = [];
  for (const b of blocks) {
    const parsed = parseTodoEntry(b, track, filePath);
    if (parsed) items.push(parsed);
  }
  return items;
}

export function readTodosFromTrack(
  track: TodoTrack | "todo-archive",
  dataDir: string,
  opts?: { workspacePath?: string | null; projectMeta?: ProjectMeta | null; date?: string | null },
): { filePath: string; items: TodoItem[] } {
  const filePath = resolveTodoFilePath(track, dataDir, opts);
  return { filePath, items: readTodoFile(filePath, track) };
}

function writeTodosToFile(filePath: string, items: TodoItem[]): void {
  if (items.length === 0) {
    atomicWriteTextSync(filePath, TODO_HEADER);
    return;
  }
  const serialized = items.map((item) => serializeTodoItem(item)).join(ENTRY_DELIMITER) + "\n";
  atomicWriteTextSync(filePath, `${TODO_HEADER}${serialized}`);
}

export function addTodoItem(
  track: TodoTrack | "todo-archive",
  dataDir: string,
  input: {
    text: string;
    quadrant?: TodoQuadrant | null;
    due?: string | null;
    cat?: string | null;
    status?: TodoStatus;
    originalTrack?: TodoTrack | null;
    workspacePath?: string | null;
    projectMeta?: ProjectMeta | null;
    date?: string | null;
    id?: string;
    time?: string;
  },
): TodoItem {
  const cleanText = input.text.trim();
  if (!cleanText) throw new Error("Todo text cannot be empty");
  const filePath = resolveTodoFilePath(track, dataDir, input);

  return withLockSync(path.dirname(filePath), () => {
    const { items } = readTodosFromTrack(track, dataDir, input);
    const id = input.id || randomHex8();
    const time = input.time || nowDateTimeStr();
    const status: TodoStatus = input.status || "pending";
    const doneAt = status === "done" ? nowDateTimeStr() : null;
    const raw = serializeTodoItem({
      id,
      time,
      quadrant: input.quadrant || null,
      due: input.due || null,
      status,
      cat: input.cat || null,
      doneAt,
      originalTrack: input.originalTrack || null,
      text: cleanText,
    });
    const item: TodoItem = {
      id,
      track,
      time,
      quadrant: input.quadrant || null,
      due: input.due || null,
      status,
      cat: input.cat || null,
      doneAt,
      originalTrack: input.originalTrack || null,
      text: cleanText,
      raw,
      filePath,
    };
    items.push(item);
    writeTodosToFile(filePath, items);
    return item;
  });
}

function listAllDailyTodoFiles(dataDir: string): Array<{ date: string; filePath: string }> {
  const dir = path.join(dataDir, "daily");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.todo\.md$/.test(f))
    .map((f) => ({ date: f.slice(0, 10), filePath: path.join(dir, f) }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

function allSearchableTodoFiles(
  dataDir: string,
  opts?: { workspacePath?: string | null; projectMeta?: ProjectMeta | null },
): Array<{ track: TodoTrack | "todo-archive"; filePath: string }> {
  const list: Array<{ track: TodoTrack | "todo-archive"; filePath: string }> = [
    { track: "life", filePath: resolveTodoFilePath("life", dataDir) },
    { track: "work", filePath: resolveTodoFilePath("work", dataDir) },
    { track: "todo-archive", filePath: resolveTodoFilePath("todo-archive", dataDir) },
  ];
  if (opts?.workspacePath || opts?.projectMeta) {
    list.push({ track: "project", filePath: resolveTodoFilePath("project", dataDir, opts) });
  }
  const index = readJsonSafeSync<{ projects?: Record<string, ProjectMeta> }>(
    path.join(dataDir, "projects_index.json"),
    {},
  );
  for (const pm of Object.values(index.projects || {})) {
    const p = resolveTodoFilePath("project", dataDir, { projectMeta: pm });
    if (!list.some((x) => x.filePath === p)) {
      list.push({ track: "project", filePath: p });
    }
  }
  for (const df of listAllDailyTodoFiles(dataDir)) {
    list.push({ track: "daily", filePath: df.filePath });
  }
  return list;
}

export function updateTodoById(
  dataDir: string,
  id: string,
  patch: {
    status?: TodoStatus;
    text?: string;
    quadrant?: TodoQuadrant | null;
    due?: string | null;
    cat?: string | null;
  },
  opts?: { workspacePath?: string | null; projectMeta?: ProjectMeta | null },
): { ok: boolean; item?: TodoItem; message: string } {
  const files = allSearchableTodoFiles(dataDir, opts);
  for (const entry of files) {
    if (!fs.existsSync(entry.filePath)) continue;
    const result = withLockSync(path.dirname(entry.filePath), () => {
      const raw = fs.readFileSync(entry.filePath, "utf8");
      const stripped = stripTodoHeader(raw).trim();
      const blocks = stripped ? stripped.split(/\r?\n§\r?\n/).map((b) => b.trim()).filter(Boolean) : [];
      if (stripped && blocks.length === 0) {
        backupDriftedFileSync(entry.filePath);
        return null;
      }
      const items = blocks
        .map((b) => parseTodoEntry(b, entry.track, entry.filePath))
        .filter((x): x is TodoItem => Boolean(x));
      const idx = items.findIndex((i) => i.id === id);
      if (idx === -1) return null;

      const cur = items[idx]!;
      const nextStatus = patch.status !== undefined ? patch.status : cur.status;
      const doneAt =
        nextStatus === "done"
          ? cur.doneAt || nowDateTimeStr()
          : patch.status !== undefined
            ? null
            : cur.doneAt;

      const updated: TodoItem = {
        ...cur,
        status: nextStatus,
        text: patch.text !== undefined ? patch.text.trim() : cur.text,
        quadrant: patch.quadrant !== undefined ? patch.quadrant : cur.quadrant,
        due: patch.due !== undefined ? patch.due : cur.due,
        cat: patch.cat !== undefined ? patch.cat : cur.cat,
        doneAt,
      };
      updated.raw = serializeTodoItem(updated);
      items[idx] = updated;
      writeTodosToFile(entry.filePath, items);
      return updated;
    });

    if (result) {
      return { ok: true, item: result, message: `Updated todo ${id}` };
    }
  }
  return { ok: false, message: `Todo ${id} not found` };
}

export function removeTodoById(
  dataDir: string,
  id: string,
  opts?: { workspacePath?: string | null; projectMeta?: ProjectMeta | null },
): { ok: boolean; message: string } {
  const files = allSearchableTodoFiles(dataDir, opts);
  for (const entry of files) {
    if (!fs.existsSync(entry.filePath)) continue;
    const removed = withLockSync(path.dirname(entry.filePath), () => {
      const raw = fs.readFileSync(entry.filePath, "utf8");
      const stripped = stripTodoHeader(raw).trim();
      const blocks = stripped ? stripped.split(/\r?\n§\r?\n/).map((b) => b.trim()).filter(Boolean) : [];
      const items = blocks
        .map((b) => parseTodoEntry(b, entry.track, entry.filePath))
        .filter((x): x is TodoItem => Boolean(x));
      const next = items.filter((i) => i.id !== id);
      if (next.length === items.length) return false;
      writeTodosToFile(entry.filePath, next);
      return true;
    });
    if (removed) return { ok: true, message: `Removed todo ${id}` };
  }
  return { ok: false, message: `Todo ${id} not found` };
}

export function listSmartTodos(
  dataDir: string,
  opts?: {
    workspacePath?: string | null;
    projectMeta?: ProjectMeta | null;
    all?: boolean;
    track?: TodoTrack | "todo-archive";
    status?: TodoStatus;
    quadrant?: TodoQuadrant;
    limit?: number;
  },
): TodoItem[] {
  const today = todayDateStr();
  const collected: TodoItem[] = [];

  if (opts?.track) {
    collected.push(...readTodosFromTrack(opts.track, dataDir, opts).items);
  } else {
    collected.push(...readTodosFromTrack("daily", dataDir, { date: today }).items);
    if (opts?.workspacePath || opts?.projectMeta) {
      collected.push(...readTodosFromTrack("project", dataDir, opts).items);
    }
    collected.push(...readTodosFromTrack("work", dataDir).items);
    collected.push(...readTodosFromTrack("life", dataDir).items);
  }

  let items = collected;
  if (opts?.status) {
    items = items.filter((i) => i.status === opts.status);
  } else if (!opts?.all) {
    items = items.filter((i) => i.status === "pending" || i.status === "doing" || i.status === "blocked");
    // Smart narrow focus: overdue, due today, current project, or global Q1/Q2
    items = items.filter((i) => {
      const isOverdueOrToday = i.due && i.due <= today;
      const isProjectOrDaily = i.track === "project" || i.track === "daily";
      const isImportant = i.quadrant === "q1" || i.quadrant === "q2";
      return Boolean(isOverdueOrToday || isProjectOrDaily || isImportant);
    });
  }

  if (opts?.quadrant) {
    items = items.filter((i) => i.quadrant === opts.quadrant);
  }

  // Sort: overdue first, then due today, then Q1->Q4, then project/daily
  const score = (item: TodoItem): number => {
    let s = 0;
    if (item.due && item.due < today) s -= 1000;
    else if (item.due === today) s -= 500;
    if (item.status === "doing") s -= 120;
    if (item.quadrant === "q1") s -= 80;
    else if (item.quadrant === "q2") s -= 60;
    else if (item.quadrant === "q3") s -= 30;
    if (item.track === "project") s -= 20;
    return s;
  };
  items.sort((a, b) => score(a) - score(b));

  const limit = opts?.limit ?? (opts?.all ? 200 : 8);
  return limit > 0 ? items.slice(0, limit) : items;
}

export function listAllTodosForUI(
  dataDir: string,
  opts?: { workspacePath?: string | null; projectMeta?: ProjectMeta | null },
): {
  project: TodoItem[];
  work: TodoItem[];
  life: TodoItem[];
  daily: TodoItem[];
  archive: TodoItem[];
  dueTodayCount: number;
} {
  const today = todayDateStr();
  const project =
    opts?.workspacePath || opts?.projectMeta
      ? readTodosFromTrack("project", dataDir, opts).items
      : [];
  const work = readTodosFromTrack("work", dataDir).items;
  const life = readTodosFromTrack("life", dataDir).items;
  const daily = readTodosFromTrack("daily", dataDir, { date: today }).items;
  const archive = readTodosFromTrack("todo-archive", dataDir).items;

  const active = [...project, ...work, ...life, ...daily].filter(
    (t) => t.status === "pending" || t.status === "doing" || t.status === "blocked",
  );
  const dueTodayCount = active.filter((t) => t.due && t.due <= today).length;

  return { project, work, life, daily, archive, dueTodayCount };
}
