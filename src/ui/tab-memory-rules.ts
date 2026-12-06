import {
  type NativeRuleItem,
  type NativeRulesInspection,
  type UIMemoryEntry,
  type UISuggestion,
  type UIState,
  esc,
  fmtBytes,
  fmtTok,
  renderTranslationBlock,
  setTranslationSource,
} from "./helpers";
import { hasEnglishContent } from "./i18n";
import { icon } from "./icons";

const PAGE_SIZE = 20;

function renderEntryCard(
  state: UIState,
  track: "key" | "memory" | "user" | "project" | "daily" | "key-archive" | "memory-archive" | "user-archive",
  e: UIMemoryEntry,
): string {
  const readonly = track.endsWith("-archive");
  const branchPills = (e.branches || [])
    .map((b) => `<span class="pill emerald">${icon("branch", 10)} ${esc(b)}</span>`)
    .join("");
  const canPromoteToGlobal = track === "key";
  const canDemoteToProject = track === "memory";
  const canExportRule = track === "key" || track === "memory" || track === "user";
  const tKey = `mem-entry:${track}:${e.id}`;
  setTranslationSource(tKey, e.body);

  return `
    <div class="card">
      <div class="card-header">
        <div class="row">
          <span class="pill mono">${esc(e.id)}</span>
          ${e.date ? `<span class="muted">${esc(e.date)}</span>` : ""}
          ${branchPills}
          ${e.summary ? `<strong>${esc(e.summary)}</strong>` : ""}
        </div>
        <div class="row">
          ${hasEnglishContent(e.body) ? `<button class="btn xs" data-act="translate-item" data-tkey="${esc(tKey)}">${icon("translate", 11)} 译中文</button>` : ""}
          ${track === "project" ? `<button class="btn xs primary" data-act="log-to-key" data-content="${esc(e.body)}" data-branches="${esc((e.gitBranches || []).join(","))}" title="提炼为长期有效的 KEY 规则">${icon("promote", 11)} 提炼到 KEY.md</button>` : ""}
          ${canPromoteToGlobal ? `<button class="btn xs" data-act="mem-promote-demote" data-from="key" data-id="${esc(e.id)}">${icon("promote", 11)} 升为全局</button>` : ""}
          ${canDemoteToProject ? `<button class="btn xs" data-act="mem-promote-demote" data-from="memory" data-id="${esc(e.id)}">${icon("demote", 11)} 转为项目</button>` : ""}
          ${
            canExportRule
              ? `<button class="btn xs" data-act="rule-export-mem" data-track="${esc(track)}" data-id="${esc(e.id)}" data-scope="${track === "key" ? "project" : "global"}" data-slug="${esc(e.summary || e.id)}" title="导出为 Antigravity 原生规则 .md 文件">${icon("rules", 11)} 导出为原生规则</button>`
              : ""
          }
          ${
            !readonly && (track === "key" || track === "memory" || track === "user")
              ? `<button class="btn xs" data-act="edit-entry-open" data-track="${esc(track)}" data-id="${esc(e.id)}" data-summary="${esc(e.summary || "")}" data-branches="${esc((e.branches || []).join(","))}" data-content="${esc(e.body)}">${icon("edit", 11)} 编辑</button>
                 <button class="btn xs" data-act="move-archive" data-track="${esc(track)}" data-id="${esc(e.id)}">归档</button>`
              : ""
          }
          <button class="btn xs danger" data-act="delete-entry" data-track="${esc(track)}" data-id="${esc(e.id)}">${icon("trash", 11)}</button>
        </div>
      </div>
      <div class="reply-prose" style="padding:7px 9px">${esc(e.body)}</div>
      ${renderTranslationBlock(state, tKey, true)}
    </div>
  `;
}

function renderPagedList(
  state: UIState,
  track: "key" | "memory" | "user" | "project" | "daily" | "key-archive" | "memory-archive" | "user-archive",
  items: UIMemoryEntry[],
): string {
  const q = state.memorySearch.trim().toLowerCase();
  const filtered = q
    ? items.filter(
        (e) =>
          e.body.toLowerCase().includes(q) ||
          (e.summary || "").toLowerCase().includes(q) ||
          e.id.toLowerCase().includes(q),
      )
    : items;

  const total = filtered.length;
  const maxPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, state.memoryPage), maxPage);
  const slice = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const pager =
    maxPage > 1
      ? `<div class="row" style="justify-content:center;padding:4px">
           <button class="btn xs" data-act="mem-page" data-page="${Math.max(1, page - 1)}">‹ 上一页</button>
           <span class="muted">第 ${page} / ${maxPage} 页（共 ${total} 条）</span>
           <button class="btn xs" data-act="mem-page" data-page="${Math.min(maxPage, page + 1)}">下一页 ›</button>
         </div>`
      : `<div class="muted" style="font-size:11px">共 ${total} 条记录</div>`;

  return `
    ${slice.length > 0 ? slice.map((e) => renderEntryCard(state, track, e)).join("") : `<div class="empty-state">暂无匹配条目</div>`}
    ${pager}
  `;
}

function renderRuleCard(state: UIState, r: NativeRuleItem): string {
  const rKey = `rule-item:${r.id}`;
  setTranslationSource(rKey, r.content);
  const scopePill =
    r.scope === "project"
      ? `<span class="pill emerald">当前项目工作区</span>`
      : r.scope === "global"
        ? `<span class="pill accent">全局规则</span>`
        : `<span class="pill indigo">${esc(r.pluginName || "插件规则")}</span>`;
  return `
    <div class="skill-row">
      <div class="row" style="justify-content:space-between">
        <div class="row">
          ${scopePill}
          <strong class="mono" style="font-size:12px">${esc(r.relPath)}</strong>
          ${r.overFileCap ? `<span class="pill rose">超出 24KB 单文件阈值</span>` : ""}
        </div>
        <span class="muted mono" style="font-size:11px">${fmtBytes(r.sizeBytes)} · ~${fmtTok(r.estimatedTokens)} tok</span>
      </div>
      <div class="muted" style="font-size:11.5px;white-space:pre-wrap;word-break:break-word">${esc(r.preview)}</div>
      <div class="row" style="gap:4px">
        ${hasEnglishContent(r.content) ? `<button class="btn xs" data-act="translate-item" data-tkey="${esc(rKey)}">${icon("translate", 11)} 译中文</button>` : ""}
        ${
          r.editable
            ? `<button class="btn xs" data-act="rule-open-editor" data-scope="${esc(r.scope)}" data-path="${esc(r.filePath)}" data-name="${esc(r.name)}">${icon("edit", 11)} 编辑</button>`
            : ""
        }
        ${
          r.kind === "rules_dir"
            ? `<button class="btn xs" data-act="rule-migrate" data-path="${esc(r.filePath)}" data-from="${esc(r.scope)}">${r.scope === "project" ? "↗ 复制到全局规则" : "↙ 复制到当前项目"}</button>`
            : ""
        }
        ${
          r.scope !== "plugin"
            ? `<button class="btn xs" data-act="rule-import-mem" data-path="${esc(r.filePath)}" data-track="${r.scope === "project" ? "key" : "memory"}">收入干净${r.scope === "project" ? "KEY.md" : "MEMORY.md"}</button>`
            : ""
        }
        ${
          r.deletable
            ? `<button class="btn xs danger" data-act="rule-delete" data-scope="${esc(r.scope)}" data-path="${esc(r.filePath)}">${icon("trash", 11)}</button>`
            : ""
        }
      </div>
      ${renderTranslationBlock(state, rKey, true)}
    </div>
  `;
}

export function renderMemoryRulesTab(state: UIState): string {
  const bs = state.bootstrap;
  if (!bs) return `<div class="empty-state">加载中...</div>`;

  const proj = bs.activeProject;
  const mem = bs.memories || {};
  const nativeRules: NativeRulesInspection | null = bs.nativeRules || null;
  const suggestions: UISuggestion[] = (bs.suggestions || []).filter((s: UISuggestion) => s.kind === "memory");
  const curProjId = proj?.id || "";

  const isStorageWorkspace = proj?.storageMode === "workspace";
  const nextStorage = isStorageWorkspace ? "central" : "workspace";

  let bodyHtml = "";
  if (state.memorySubTab === "suggestions") {
    const filteredSugs = suggestions.filter((s) => {
      if (state.sugScopeFilter === "project") return s.target === "key" && (!s.projectId || s.projectId === curProjId);
      if (state.sugScopeFilter === "global") return s.target === "memory" || s.target === "user";
      if (state.sugScopeFilter === "other") return Boolean(s.projectId && s.projectId !== curProjId && s.target === "key");
      return s.target === "memory" || s.target === "user" || !s.projectId || s.projectId === curProjId;
    });

    bodyHtml = `
      <div class="card">
        <div class="card-header">
          <div class="row">
            <button class="branch-chip ${state.sugScopeFilter === "relevant" ? "active" : ""}" data-act="sug-scope-filter" data-scope="relevant">当前相关 (${suggestions.filter((s) => s.target === "memory" || s.target === "user" || !s.projectId || s.projectId === curProjId).length})</button>
            <button class="branch-chip ${state.sugScopeFilter === "project" ? "active" : ""}" data-act="sug-scope-filter" data-scope="project">仅本仓库 KEY</button>
            <button class="branch-chip ${state.sugScopeFilter === "global" ? "active" : ""}" data-act="sug-scope-filter" data-scope="global">全局共用</button>
            <button class="branch-chip ${state.sugScopeFilter === "other" ? "active" : ""}" data-act="sug-scope-filter" data-scope="other">其他项目</button>
          </div>
          ${
            filteredSugs.length > 0
              ? `<div class="row">
                  <button class="btn xs success" data-act="sug-batch-approve">全部采纳 (${filteredSugs.length})</button>
                  <button class="btn xs danger" data-act="sug-batch-reject">全部拒绝</button>
                </div>`
              : ""
          }
        </div>
        <div class="muted">AI 建议先入此处审核；采纳后支持写入干净记忆（不污染 git status）或直接导出为原生 <code>.agents/rules/*.md</code>。</div>
      </div>
      ${
        filteredSugs.length > 0
          ? filteredSugs
              .map(
                (s) => `
          <div class="card">
            <div class="card-header">
              <div class="row">
                <span class="pill accent">${esc(s.target)}</span>
                ${s.projectName ? `<span class="pill emerald">${esc(s.projectName)}</span>` : `<span class="pill">全局</span>`}
                <span class="muted">频次 ×${s.count}</span>
              </div>
              <div class="row">
                <select class="select" id="sug-target-${esc(s.id)}">
                  <option value="key" ${s.target === "key" ? "selected" : ""}>当前项目 KEY.md</option>
                  <option value="memory" ${s.target === "memory" ? "selected" : ""}>全局公知 MEMORY.md</option>
                  <option value="user" ${s.target === "user" ? "selected" : ""}>开发者偏好 USER.md</option>
                </select>
                <button class="btn xs success" data-act="sug-approve" data-id="${esc(s.id)}">${icon("check", 11)} 采纳</button>
                <button class="btn xs" data-act="sug-approve-rule" data-id="${esc(s.id)}" data-scope="${s.target === "key" ? "project" : "global"}" title="直接写为原生规则文件">${icon("rules", 11)} 存为原生规则</button>
                <button class="btn xs" data-act="sug-archive" data-id="${esc(s.id)}">归档</button>
                <button class="btn xs danger" data-act="sug-reject" data-id="${esc(s.id)}">拒绝</button>
              </div>
            </div>
            <textarea class="textarea" id="sug-text-${esc(s.id)}">${esc(s.content)}</textarea>
            ${s.reason ? `<div class="muted">依据：${esc(s.reason)}</div>` : ""}
          </div>
        `,
              )
              .join("")
          : `<div class="empty-state">当前过滤条件无待确认记忆建议</div>`
      }
    `;
  } else if (state.memorySubTab === "project_log") {
    const items: UIMemoryEntry[] = mem.project || [];
    bodyHtml = `
      <div class="card">
        <div class="card-header">
          <strong>${icon("journal", 14)} 项目无感工作流水 (PROJECT_LOG.md)</strong>
          <div class="row">
            <input class="input" id="mem-search-input" placeholder="过滤日志..." value="${esc(state.memorySearch)}" style="width:170px;padding:3.5px 8px" />
            <button class="btn xs" data-act="mem-view-mode" data-mode="${state.memoryViewMode === "pretty" ? "raw" : "pretty"}">${state.memoryViewMode === "pretty" ? "源码模式" : "卡片模式"}</button>
          </div>
        </div>
        <div class="muted">Stop 钩子会在每轮对话结束后自动增量追加本轮改动与进展；遇到长期有效的约定可一键“提炼到 KEY.md”。</div>
      </div>
      ${state.memoryViewMode === "raw" ? `<pre class="code-block" style="max-height:540px">${esc(mem.rawFiles?.project || "(空)")}</pre>` : renderPagedList(state, "project", items)}
    `;
  } else if (state.memorySubTab === "key") {
    const branches: string[] = bs.gitBranches || [];
    const items: UIMemoryEntry[] = mem.key || [];
    const filteredByBranch =
      state.selectedKeyBranches.length > 0
        ? items.filter(
            (e) =>
              !e.branches ||
              e.branches.length === 0 ||
              e.branches.some((b) => state.selectedKeyBranches.includes(b)),
          )
        : items;

    bodyHtml = `
      <div class="card">
        <div class="card-header">
          <strong>${icon("folder", 14)} 当前项目关键记忆 (KEY.md · 与仓库隔离)</strong>
          <div class="row">
            <input class="input" id="mem-search-input" placeholder="搜索 KEY..." value="${esc(state.memorySearch)}" style="width:160px;padding:3.5px 8px" />
            <button class="btn xs" data-act="mem-view-mode" data-mode="${state.memoryViewMode === "pretty" ? "raw" : "pretty"}">${state.memoryViewMode === "pretty" ? "源码" : "卡片"}</button>
          </div>
        </div>
        ${
          branches.length > 0
            ? `<div class="row">
                <span class="muted">按 Git 分支过滤：</span>
                <button class="branch-chip ${state.selectedKeyBranches.length === 0 ? "active" : ""}" data-act="toggle-key-branch" data-branch="">全部分支</button>
                ${branches.map((b) => `<button class="branch-chip ${state.selectedKeyBranches.includes(b) ? "active" : ""}" data-act="toggle-key-branch" data-branch="${esc(b)}">${icon("branch", 10)} ${esc(b)}</button>`).join("")}
              </div>`
            : ""
        }
        <div class="row">
          <input class="input grow" id="add-key-content" placeholder="手写新增一条当前项目关键架构/端口/规范记忆..." />
          <input class="input" id="add-key-summary" placeholder="摘要（可选）" style="width:160px" />
          <button class="btn primary sm" data-act="add-entry" data-track="key">写入 KEY</button>
        </div>
      </div>
      ${state.memoryViewMode === "raw" ? `<pre class="code-block" style="max-height:540px">${esc(mem.rawFiles?.key || "(空)")}</pre>` : renderPagedList(state, "key", filteredByBranch)}
    `;
  } else if (state.memorySubTab === "rules") {
    const budgetCls = !nativeRules
      ? "ok"
      : nativeRules.overBudget
        ? "danger"
        : nativeRules.budgetPct >= 75
          ? "warn"
          : "ok";
    bodyHtml = `
      <div class="card">
        <div class="card-header">
          <strong>${icon("rules", 15)} 原生 Rules 桥梁与 20k Token 预算仪表</strong>
          <div class="row">
            <button class="btn sm primary" data-act="rule-open-editor" data-scope="project">${icon("plus", 12)} 新建工作区规则</button>
            <button class="btn sm" data-act="rule-open-editor" data-scope="global">${icon("plus", 12)} 新建全局规则</button>
          </div>
        </div>
        ${
          nativeRules
            ? `<div class="row" style="justify-content:space-between">
                 <span class="muted">Antigravity 每次对话首屏将直接加载以下工作区与全局规则（单文件上限 24KB，建议总和 &lt; 20,000 tokens）</span>
                 <strong class="mono" style="font-size:12px">~${fmtTok(nativeRules.totalEstimatedTokens)} / 20k tok (${nativeRules.budgetPct}%)</strong>
               </div>
               <div class="budget-meter"><div class="budget-fill ${budgetCls}" style="width:${Math.min(100, nativeRules.budgetPct)}%"></div></div>`
            : `<div class="muted">未能读取原生规则目录</div>`
        }
      </div>
      ${
        nativeRules
          ? `<div class="skills-dual-grid">
               <div class="skills-col col-project">
                 <div class="card-header">
                   <strong>工作区规则 (AGENTS.md & .agents/rules/)</strong>
                   <span class="pill emerald">${nativeRules.projectRules.length}</span>
                 </div>
                 ${nativeRules.projectRules.map((r) => renderRuleCard(state, r)).join("") || `<div class="empty-state">当前工作区尚无原生规则；可在 KEY.md 点击“导出为原生规则”生成</div>`}
               </div>
               <div class="skills-col col-global">
                 <div class="card-header">
                   <strong>全局 & 插件规则 (~/.gemini/config/rules/)</strong>
                   <span class="pill accent">${nativeRules.globalRules.length + nativeRules.pluginRules.length}</span>
                 </div>
                 ${nativeRules.globalRules.map((r) => renderRuleCard(state, r)).join("")}
                 ${nativeRules.pluginRules.map((r) => renderRuleCard(state, r)).join("")}
                 ${nativeRules.globalRules.length + nativeRules.pluginRules.length === 0 ? `<div class="empty-state">暂无全局/插件规则</div>` : ""}
               </div>
             </div>`
          : ""
      }
    `;
  } else if (state.memorySubTab === "global") {
    bodyHtml = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <strong>${icon("globe", 14)} 全局长期公知 MEMORY.md (${(mem.memory || []).length})</strong>
          </div>
          <div class="row">
            <input class="input grow" id="add-memory-content" placeholder="写入跨仓库通用的工具链/环境/规范..." />
            <input class="input" id="add-memory-summary" placeholder="摘要" style="width:120px" />
            <button class="btn primary sm" data-act="add-entry" data-track="memory">写入</button>
          </div>
          ${renderPagedList(state, "memory", mem.memory || [])}
        </div>
        <div class="card">
          <div class="card-header">
            <strong>${icon("user", 14)} 开发者画像偏好 USER.md (${(mem.user || []).length})</strong>
          </div>
          <div class="row">
            <input class="input grow" id="add-user-content" placeholder="写入个人语言/代码/评审习惯..." />
            <input class="input" id="add-user-summary" placeholder="摘要" style="width:120px" />
            <button class="btn primary sm" data-act="add-entry" data-track="user">写入</button>
          </div>
          ${renderPagedList(state, "user", mem.user || [])}
        </div>
      </div>
    `;
  } else if (state.memorySubTab === "daily_archive") {
    const dates: string[] = mem.dailyDates || [];
    bodyHtml = `
      <div class="card">
        <div class="card-header">
          <strong>${icon("calendar", 14)} 按日流水日志 (${esc(mem.selectedDailyDate || "")})</strong>
          <select class="select" id="daily-date-select">
            ${dates.map((d) => `<option value="${esc(d)}" ${d === mem.selectedDailyDate ? "selected" : ""}>${esc(d)}</option>`).join("")}
          </select>
        </div>
        ${renderPagedList(state, "daily", mem.daily || [])}
      </div>
      <div class="card">
        <div class="card-header"><strong>${icon("archive", 14)} 冷存归档库</strong></div>
        <details><summary>KEY-archive.md (${(mem.keyArchive || []).length})</summary><div style="margin-top:6px">${renderPagedList(state, "key-archive", mem.keyArchive || [])}</div></details>
        <details><summary>MEMORY-archive.md (${(mem.memoryArchive || []).length})</summary><div style="margin-top:6px">${renderPagedList(state, "memory-archive", mem.memoryArchive || [])}</div></details>
        <details><summary>USER-archive.md (${(mem.userArchive || []).length})</summary><div style="margin-top:6px">${renderPagedList(state, "user-archive", mem.userArchive || [])}</div></details>
      </div>
    `;
  } else {
    const syncStatus = bs.gitSyncStatus || {};
    bodyHtml = `
      <div class="card">
        <div class="card-header"><strong>${icon("sync", 14)} 项目记忆 Git 同步</strong></div>
        <div class="muted">支持集中存储目录一键 <code>git pull / commit / push</code>，无需在业务仓库污染 <code>git status</code>。</div>
        <div class="row">
          <input class="input grow" id="sync-remote-url" placeholder="远端 Git 仓库 URL..." value="${esc(syncStatus.remoteUrl || "")}" />
          <button class="btn sm" data-act="git-sync" data-push="0">仅拉取 Commit</button>
          <button class="btn sm primary" data-act="git-sync" data-push="1">提交并推送 Push</button>
        </div>
        ${state.lastSyncMessage ? `<div class="pill accent">${esc(state.lastSyncMessage)}</div>` : ""}
      </div>
    `;
  }

  return `
    <div class="card">
      <div class="card-header">
        <div class="row">
          ${icon("folder", 15)}
          <strong>${esc(proj?.name || "未绑定项目")}</strong>
          ${bs.currentBranch ? `<span class="pill emerald">${icon("branch", 11)} ${esc(bs.currentBranch)}</span>` : ""}
          <span class="pill ${isStorageWorkspace ? "amber" : "accent"}">${isStorageWorkspace ? "仓库内存储 (.agents/memory)" : "集中隔离存储（零 Git 污染）"}</span>
        </div>
        <div class="row">
          ${proj ? `<button class="btn xs" data-act="toggle-proj-storage" data-mode="${nextStorage}">切换为${isStorageWorkspace ? "集中零污染" : "仓库内(.agents)"}存储</button>` : ""}
        </div>
      </div>
      <div class="scope-matrix">
        <div class="scope-card user"><span class="muted">USER.md 画像</span><strong class="mono">${(mem.user || []).length} 条</strong></div>
        <div class="scope-card global"><span class="muted">MEMORY.md 全局公知</span><strong class="mono">${(mem.memory || []).length} 条</strong></div>
        <div class="scope-card project"><span class="muted">KEY.md & 日志</span><strong class="mono">${(mem.key || []).length} 关键 · ${(mem.project || []).length} 日志</strong></div>
      </div>
      <div class="subtabs">
        <button class="subtab-btn ${state.memorySubTab === "suggestions" ? "active" : ""}" data-act="mem-sub" data-sub="suggestions">待确认建议 ${suggestions.length > 0 ? `<span class="badge-count">${suggestions.length}</span>` : ""}</button>
        <button class="subtab-btn ${state.memorySubTab === "project_log" ? "active" : ""}" data-act="mem-sub" data-sub="project_log">项目流水 (${(mem.project || []).length})</button>
        <button class="subtab-btn ${state.memorySubTab === "key" ? "active" : ""}" data-act="mem-sub" data-sub="key">关键记忆 KEY.md (${(mem.key || []).length})</button>
        <button class="subtab-btn ${state.memorySubTab === "rules" ? "active" : ""}" data-act="mem-sub" data-sub="rules">原生规则 (.agents/rules)</button>
        <button class="subtab-btn ${state.memorySubTab === "global" ? "active" : ""}" data-act="mem-sub" data-sub="global">全局 MEMORY & USER</button>
        <button class="subtab-btn ${state.memorySubTab === "daily_archive" ? "active" : ""}" data-act="mem-sub" data-sub="daily_archive">日志 & 归档</button>
        <button class="subtab-btn ${state.memorySubTab === "sync" ? "active" : ""}" data-act="mem-sub" data-sub="sync">跨机同步</button>
      </div>
    </div>
    ${bodyHtml}
  `;
}
