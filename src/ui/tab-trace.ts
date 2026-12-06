import {
  type NativeRuleItem,
  type NativeRulesInspection,
  type SelectedTraceItem,
  type UIState,
  esc,
  fmtBytes,
  fmtDur,
  fmtTok,
  setTranslationSource,
  renderTranslationBlock,
  shortTime,
  timingBadgeText,
} from "./helpers";
import { hasEnglishContent, L } from "./i18n";
import { icon } from "./icons";

interface FlatSelectionNode {
  item: SelectedTraceItem;
  label: string;
}

function sameSelection(a: SelectedTraceItem | null, b: SelectedTraceItem): boolean {
  if (!a || a.kind !== b.kind) return false;
  if (a.kind === "init" && b.kind === "init") return true;
  if (a.kind === "turn" && b.kind === "turn") return a.turnIndex === b.turnIndex;
  if (a.kind === "ctx" && b.kind === "ctx") {
    return a.turnIndex === b.turnIndex && a.stepIndex === b.stepIndex;
  }
  if (a.kind === "model" && b.kind === "model") {
    return a.turnIndex === b.turnIndex && a.stepIndex === b.stepIndex;
  }
  if (a.kind === "tool" && b.kind === "tool") {
    return a.turnIndex === b.turnIndex && a.stepIndex === b.stepIndex && a.toolIdx === b.toolIdx;
  }
  return false;
}

function buildNavOrder(traj: any): FlatSelectionNode[] {
  const list: FlatSelectionNode[] = [{ item: { kind: "init" }, label: "初始上下文" }];
  for (const turn of traj?.turns || []) {
    list.push({ item: { kind: "turn", turnIndex: turn.turnIndex }, label: `第 ${turn.turnIndex} 轮` });
    const events = Array.isArray(turn.events) ? turn.events : [];
    const seenToolStep = new Map<number, number>();
    for (const ev of events) {
      if (ev.kind === "context") {
        list.push({
          item: { kind: "ctx", turnIndex: turn.turnIndex, stepIndex: ev.stepIndex },
          label: `注入 #${ev.stepIndex}`,
        });
      } else if (ev.kind === "model") {
        list.push({
          item: { kind: "model", turnIndex: turn.turnIndex, stepIndex: ev.stepIndex },
          label: `模型 #${ev.stepIndex}`,
        });
      } else if (ev.kind === "tool") {
        const idx = seenToolStep.get(ev.stepIndex) || 0;
        seenToolStep.set(ev.stepIndex, idx + 1);
        list.push({
          item: {
            kind: "tool",
            turnIndex: turn.turnIndex,
            stepIndex: ev.stepIndex,
            toolIdx: idx,
          },
          label: `工具 ${ev.tool?.toolName || ""}`,
        });
      }
    }
  }
  return list;
}

function renderRuleSummaryList(rules: NativeRuleItem[], scopeLabel: string, scopeColor: string): string {
  if (rules.length === 0) return `<div class="muted">${scopeLabel}: 暂无生效文件</div>`;
  return rules
    .map(
      (r) => `
      <div class="skill-row">
        <div class="row" style="justify-content:space-between">
          <div class="row">
            <span class="pill ${scopeColor}">${esc(scopeLabel)}</span>
            <strong class="mono" style="font-size:12px">${esc(r.relPath)}</strong>
            ${r.overFileCap ? `<span class="pill rose">超出 24KB 截断阈值</span>` : ""}
          </div>
          <div class="row">
            <span class="muted mono">${fmtBytes(r.sizeBytes)} · ~${fmtTok(r.estimatedTokens)} tok</span>
            ${
              r.editable
                ? `<button class="btn xs" data-act="rule-open-editor" data-scope="${esc(r.scope)}" data-path="${esc(r.filePath)}" data-name="${esc(r.name)}">${icon("edit", 11)} 编辑</button>`
                : ""
            }
          </div>
        </div>
        <div class="muted" style="font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(r.preview)}</div>
      </div>
    `,
    )
    .join("");
}

function renderDetailInspector(
  state: UIState,
  traj: any,
  bs: any,
  navOrder: FlatSelectionNode[],
  selected: SelectedTraceItem,
): string {
  const curIdx = navOrder.findIndex((n) => sameSelection(selected, n.item));
  const hasPrev = curIdx > 0;
  const hasNext = curIdx >= 0 && curIdx < navOrder.length - 1;
  const curCid = String(bs.activeConvId || traj?.conversationId || "");
  const bookmarks: any[] = traj?.bookmarks || [];
  const isBm = (turnIdx: number, stepIdx: number) =>
    bookmarks.some((b) => b.turnIndex === turnIdx && b.stepIndex === stepIdx);

  const navBar = `
    <div class="card-header" style="padding-bottom:6px;border-bottom:1px solid var(--border-subtle)">
      <div class="row">
        <strong style="font-size:12.5px">${esc(navOrder[curIdx]?.label || "详情检查器")}</strong>
        <span class="pill">${curIdx + 1} / ${navOrder.length}</span>
      </div>
      <div class="row">
        <button class="btn xs" data-act="trace-nav-prev" ${hasPrev ? "" : "disabled"}>← 上一项</button>
        <button class="btn xs" data-act="trace-nav-next" ${hasNext ? "" : "disabled"}>下一项 →</button>
      </div>
    </div>
  `;

  if (selected.kind === "init") {
    const snap = traj?.initialContextSnapshot || {};
    const rules: NativeRulesInspection | null = bs.nativeRules || null;
    const budgetPct = rules ? Math.min(100, rules.budgetPct) : 0;
    const budgetCls = !rules
      ? "ok"
      : rules.overBudget
        ? "danger"
        : rules.budgetPct >= 75
          ? "warn"
          : "ok";
    const sub = state.inspectorSubTab || "detail";

    let bodyHtml = "";
    if (sub === "rules") {
      bodyHtml = rules
        ? `
        <div class="row" style="justify-content:space-between">
          <span class="muted">原生规则与指南聚合负载（官方推荐上限 20,000 tokens）</span>
          <span class="mono" style="font-size:12px">~${fmtTok(rules.totalEstimatedTokens)} / ${fmtTok(rules.budgetLimitTokens)} tok (${rules.budgetPct}%)</span>
        </div>
        <div class="budget-meter"><div class="budget-fill ${budgetCls}" style="width:${budgetPct}%"></div></div>
        <div style="display:flex;flex-direction:column;gap:6px;margin-top:4px">
          ${renderRuleSummaryList(rules.projectRules || [], "工作区规则", "emerald")}
          ${renderRuleSummaryList(rules.globalRules || [], "全局规则", "accent")}
          ${renderRuleSummaryList(rules.pluginRules || [], "已启用插件规则", "indigo")}
        </div>
      `
        : `<div class="empty-state">暂未检测到原生规则文件</div>`;
    } else if (sub === "tools") {
      const tools: string[] = snap.distinctTools || [];
      bodyHtml = `
        <div class="muted">本会话模型实际调用过的工具清单（共 ${tools.length} 个）：</div>
        <div class="row" style="gap:6px;margin-top:4px">
          ${tools.length > 0 ? tools.map((t) => `<span class="pill mono">${esc(t)}</span>`).join("") : `<span class="muted">暂无工具调用记录</span>`}
        </div>
      `;
    } else {
      const sysMsgs: any[] = snap.systemMessages || [];
      const notices: string[] = snap.userSettingsNotices || [];
      const sumText = String(snap.contextSummary || "");
      const metaText = String(snap.additionalMetadata || "");
      const sumKey = `init-sum:${curCid}`;
      if (sumText) setTranslationSource(sumKey, sumText);

      bodyHtml = `
        <div class="row" style="gap:6px">
          ${snap.firstModel ? `<span class="pill indigo">首个模型: ${esc(snap.firstModel)}</span>` : ""}
          ${snap.workspacePath ? `<span class="pill emerald mono">${esc(snap.workspacePath)}</span>` : ""}
          ${rules ? `<span class="pill ${rules.overBudget ? "rose" : "accent"}">规则预算 ${rules.budgetPct}%</span>` : ""}
        </div>
        ${
          notices.length > 0
            ? `<div class="card elevated"><strong style="font-size:12px">宿主用户设置注入 (&lt;user_settings&gt;)</strong><pre class="code-block">${esc(notices.join("\n"))}</pre></div>`
            : ""
        }
        ${
          metaText
            ? `<details><summary>环境与元数据 (WORKSPACE / OS / 时区)</summary><pre class="code-block" style="margin-top:6px">${esc(metaText)}</pre></details>`
            : ""
        }
        ${
          sumText
            ? `
            <div class="card elevated">
              <div class="card-header">
                <strong style="font-size:12px">压缩会话摘要 (&lt;CONTEXT_SUMMARY&gt;)</strong>
                ${hasEnglishContent(sumText) ? `<button class="btn xs" data-act="translate-item" data-tkey="${esc(sumKey)}">${icon("translate", 12)} 译为中文</button>` : ""}
              </div>
              <pre class="code-block">${esc(sumText)}</pre>
              ${renderTranslationBlock(state, sumKey, true)}
            </div>
          `
            : ""
        }
        <div style="display:flex;flex-direction:column;gap:6px">
          <strong style="font-size:12px">系统隐藏注入快照 (${sysMsgs.length} 条)</strong>
          ${
            sysMsgs.length > 0
              ? sysMsgs
                  .map((m) => {
                    const mKey = `sys:${curCid}:${m.stepIndex}`;
                    setTranslationSource(mKey, m.fullText || m.preview);
                    return `
                      <div class="skill-row">
                        <div class="row" style="justify-content:space-between">
                          <div class="row">
                            <span class="tag ctx">${esc(m.label)}</span>
                            <span class="muted mono">#${m.stepIndex}</span>
                          </div>
                          <div class="row">
                            ${hasEnglishContent(m.fullText || m.preview) ? `<button class="btn xs" data-act="translate-item" data-tkey="${esc(mKey)}">${icon("translate", 11)} 译中文</button>` : ""}
                            ${m.truncated ? `<button class="btn xs" data-act="step-full" data-step="${m.stepIndex}">全文</button>` : ""}
                          </div>
                        </div>
                        <pre class="code-block">${esc(m.fullText || m.preview)}</pre>
                        ${renderTranslationBlock(state, mKey, true)}
                      </div>
                    `;
                  })
                  .join("")
              : `<div class="muted">本会话首轮暂无捕获系统隐藏注入消息（可能已在上方 RULES / USER SETTINGS 中直接注入）</div>`
          }
        </div>
      `;
    }

    return `
      <div class="card">
        ${navBar}
        <div class="subtabs">
          <button class="subtab-btn ${sub === "detail" ? "active" : ""}" data-act="inspector-sub" data-sub="detail">系统与记忆</button>
          <button class="subtab-btn ${sub === "rules" ? "active" : ""}" data-act="inspector-sub" data-sub="rules">原生规则 & 20k (${(rules?.projectRules.length || 0) + (rules?.globalRules.length || 0)})</button>
          <button class="subtab-btn ${sub === "tools" ? "active" : ""}" data-act="inspector-sub" data-sub="tools">调用工具 (${(snap.distinctTools || []).length})</button>
        </div>
        ${bodyHtml}
      </div>
    `;
  }

  if (selected.kind === "turn") {
    const turn = (traj?.turns || []).find((t: any) => t.turnIndex === selected.turnIndex);
    if (!turn) return `<div class="card">${navBar}<div class="muted">未找到该轮次</div></div>`;
    const tKey = `turn-u:${curCid}:${turn.turnIndex}`;
    setTranslationSource(tKey, turn.userText || "");
    return `
      <div class="card">
        ${navBar}
        <div class="row" style="justify-content:space-between">
          <div class="row">
            <span class="tag user">用户输入 · 第 ${turn.turnIndex} 轮</span>
            <span class="muted">${esc(shortTime(turn.createdAt))}</span>
            ${turn.mediaCount ? `<span class="pill accent">附件 ×${turn.mediaCount}</span>` : ""}
          </div>
          <div class="row">
            <span class="pill">⏱️ ${fmtDur(turn.totalDurationMs)}</span>
            <span class="pill">${fmtTok(turn.totalTokens)} tok</span>
            <button class="btn xs" data-act="translate-turn" data-turn="${turn.turnIndex}">${icon("translate", 12)} 译本轮全部思考</button>
          </div>
        </div>
        <div class="reply-prose">${esc(turn.userText || "(空输入)")}</div>
        ${
          hasEnglishContent(turn.userText)
            ? `<div class="row"><button class="btn xs" data-act="translate-item" data-tkey="${esc(tKey)}">${icon("translate", 11)} 翻译用户输入</button></div>${renderTranslationBlock(state, tKey, true)}`
            : ""
        }
      </div>
    `;
  }

  if (selected.kind === "ctx") {
    const turn = (traj?.turns || []).find((t: any) => t.turnIndex === selected.turnIndex);
    const ev = (turn?.events || []).find((e: any) => e.kind === "context" && e.stepIndex === selected.stepIndex);
    if (!ev) return `<div class="card">${navBar}<div class="muted">未找到上下文注入步骤</div></div>`;
    const cKey = `ctx:${curCid}:${ev.stepIndex}`;
    setTranslationSource(cKey, ev.preview || "");
    return `
      <div class="card">
        ${navBar}
        <div class="row" style="justify-content:space-between">
          <span class="tag ctx">${esc(ev.label || "系统注入")} · #${ev.stepIndex}</span>
          <div class="row">
            ${hasEnglishContent(ev.preview) ? `<button class="btn xs" data-act="translate-item" data-tkey="${esc(cKey)}">${icon("translate", 11)} 译中文</button>` : ""}
            ${ev.truncated ? `<button class="btn xs" data-act="step-full" data-step="${ev.stepIndex}">读取完整原文</button>` : ""}
          </div>
        </div>
        <pre class="code-block">${esc(ev.preview)}</pre>
        ${renderTranslationBlock(state, cKey)}
      </div>
    `;
  }

  if (selected.kind === "model") {
    const turn = (traj?.turns || []).find((t: any) => t.turnIndex === selected.turnIndex);
    const ps = (turn?.plannerSteps || []).find((p: any) => p.stepIndex === selected.stepIndex);
    if (!ps) return `<div class="card">${navBar}<div class="muted">未找到模型推理步骤</div></div>`;
    const thinkKey = `think:${curCid}:${ps.stepIndex}`;
    const replyKey = `reply:${curCid}:${ps.stepIndex}`;
    if (ps.thinking) setTranslationSource(thinkKey, ps.thinking);
    if (ps.content) setTranslationSource(replyKey, ps.content);
    const srcText = timingBadgeText(ps.timingSource, state.uiLang);

    return `
      <div class="card">
        ${navBar}
        <div class="row" style="justify-content:space-between">
          <div class="row">
            <span class="tag assistant">模型推理 · #${ps.stepIndex}</span>
            <span class="pill indigo mono">${esc(ps.model || "model")}</span>
            ${srcText ? `<span class="pill" title="耗时数据来源">${esc(srcText)}</span>` : ""}
          </div>
          <div class="row">
            ${ps.durationMs ? `<span class="pill">⏱️ ${fmtDur(ps.durationMs)}</span>` : ""}
            ${ps.tokPerSec ? `<span class="pill emerald">${ps.tokPerSec} tok/s</span>` : ""}
            <span class="pill">${fmtTok(ps.inputTokens)} in / ${fmtTok(ps.outputTokens)} out</span>
          </div>
        </div>
        <div class="row">
          ${ps.thinking && hasEnglishContent(ps.thinking) ? `<button class="btn xs" data-act="translate-item" data-tkey="${esc(thinkKey)}">${icon("translate", 11)} 译思考</button>` : ""}
          ${ps.content && hasEnglishContent(ps.content) ? `<button class="btn xs" data-act="translate-item" data-tkey="${esc(replyKey)}">${icon("translate", 11)} 译回复</button>` : ""}
          ${ps.truncated ? `<button class="btn xs" data-act="step-full" data-step="${ps.stepIndex}">完整原文</button>` : ""}
          <button class="btn xs" data-act="toggle-bm" data-turn="${turn.turnIndex}" data-step="${ps.stepIndex}" data-title="第${turn.turnIndex}轮 模型#${ps.stepIndex}" data-preview="${esc((ps.content || ps.thinking || "").slice(0, 140))}">${icon("bookmark", 11)} ${isBm(turn.turnIndex, ps.stepIndex) ? "已收藏" : "收藏"}</button>
          <button class="btn xs" data-act="bm-to-mem" data-turn="${turn.turnIndex}" data-step="${ps.stepIndex}" data-title="第${turn.turnIndex}轮 结论" data-preview="${esc((ps.content || ps.thinking || "").slice(0, 320))}">${icon("memory", 11)} 沉淀入待确认记忆</button>
        </div>
        ${
          ps.thinking
            ? `<div><div class="muted" style="font-size:11.5px;margin-bottom:3px">${icon("brain", 12)} Thinking 思考链</div><pre class="code-block">${esc(ps.thinking)}</pre>${renderTranslationBlock(state, thinkKey, true)}</div>`
            : ""
        }
        ${
          ps.content
            ? `<div><div class="muted" style="font-size:11.5px;margin-bottom:3px">助手输出 Content</div><div class="reply-prose">${esc(ps.content)}</div>${renderTranslationBlock(state, replyKey)}</div>`
            : `<div class="muted">（此步骤直接发起了 ${(ps.tools || []).length} 次工具调用，无文本输出）</div>`
        }
      </div>
    `;
  }

  if (selected.kind === "tool") {
    const turn = (traj?.turns || []).find((t: any) => t.turnIndex === selected.turnIndex);
    const toolEvs = (turn?.events || []).filter((e: any) => e.kind === "tool" && e.stepIndex === selected.stepIndex);
    const ev = toolEvs[selected.toolIdx] || toolEvs[0];
    const t = ev?.tool;
    if (!t) return `<div class="card">${navBar}<div class="muted">未找到工具调用记录</div></div>`;
    const outKey = `tool-out:${curCid}:${t.stepIndex}:${selected.toolIdx}`;
    if (t.outputPreview) setTranslationSource(outKey, t.outputPreview);
    const srcText = timingBadgeText(t.timingSource, state.uiLang);

    return `
      <div class="card">
        ${navBar}
        <div class="row" style="justify-content:space-between">
          <div class="row">
            <span class="tag ${t.status === "error" ? "error" : "tool"}">工具调用 · #${t.stepIndex}</span>
            <strong class="mono">${esc(t.toolName)}</strong>
            ${t.friendlySummary ? `<span class="muted">· ${esc(t.friendlySummary)}</span>` : ""}
          </div>
          <div class="row">
            ${t.durationMs ? `<span class="pill">⏱️ ${fmtDur(t.durationMs)}</span>` : ""}
            ${srcText ? `<span class="pill">${esc(srcText)}</span>` : ""}
            <span class="pill ${t.status === "error" ? "rose" : "emerald"}">${esc(t.status)}</span>
          </div>
        </div>
        <div class="row">
          ${t.subagentConvId ? `<button class="btn primary xs" data-act="conv-drill" data-cid="${esc(t.subagentConvId)}">${icon("orbit", 12)} 下钻子代理轨迹 (${esc(t.subagentConvId.slice(0, 8))})</button>` : ""}
          ${t.outputPreview && hasEnglishContent(t.outputPreview) ? `<button class="btn xs" data-act="translate-item" data-tkey="${esc(outKey)}">${icon("translate", 11)} 译输出</button>` : ""}
          ${t.truncated ? `<button class="btn xs" data-act="step-full" data-step="${t.stepIndex}">完整原文</button>` : ""}
          <button class="btn xs" data-act="toggle-bm" data-turn="${turn.turnIndex}" data-step="${t.stepIndex}" data-title="${esc(t.toolName)}" data-preview="${esc(t.argsPreview || t.outputPreview)}">${icon("bookmark", 11)} ${isBm(turn.turnIndex, t.stepIndex) ? "已收藏" : "收藏"}</button>
        </div>
        ${
          t.argsPreview
            ? `<div><div class="muted" style="font-size:11.5px;margin-bottom:3px">请求参数 Arguments</div><pre class="code-block">${esc(t.argsPreview)}</pre></div>`
            : ""
        }
        ${
          t.outputPreview
            ? `<div><div class="muted" style="font-size:11.5px;margin-bottom:3px">返回结果 Output</div><pre class="code-block">${esc(t.outputPreview)}</pre>${renderTranslationBlock(state, outKey, true)}</div>`
            : ""
        }
      </div>
    `;
  }

  return `<div class="card">${navBar}</div>`;
}

export function renderTraceTab(state: UIState): string {
  const bs = state.bootstrap;
  if (!bs) return `<div class="empty-state">${L(state.uiLang, "正在装载会话轨迹...", "Loading trajectory...")}</div>`;

  const traj = bs.trajectory;
  if (!traj) {
    return `
      <div class="card empty-state">
        <strong>${icon("trace", 16)} ${L(state.uiLang, "当前会话尚无可读轨迹", "No trajectory found for current session")}</strong>
        <div class="muted" style="margin-top:6px">
          ${L(state.uiLang, "请切换到已产生对话的会话（工作区：", "Switch to an active conversation (Workspace: ")}${esc(bs.activeWorkspacePath || "未识别")}${L(state.uiLang, "），或点击顶栏会话胶囊选择历史会话。", ").")}
        </div>
      </div>
    `;
  }

  const navOrder = buildNavOrder(traj);
  let selected: SelectedTraceItem = state.selectedTraceItem || { kind: "init" };
  if (!navOrder.some((n) => sameSelection(selected, n.item))) {
    selected = { kind: "init" };
  }

  const turns: any[] = traj.turns || [];
  const q = state.traceSearch.trim().toLowerCase();
  const filteredTurns = q
    ? turns.filter((t) => JSON.stringify(t).toLowerCase().includes(q))
    : turns;

  const span = Math.max(traj.timelineSpanMs || 1, 1);
  const swimLanes: Array<"input" | "model" | "tool"> = ["input", "model", "tool"];
  const laneLabels = { input: "输入", model: "模型", tool: "工具" };
  const swimHtml = swimLanes
    .map((lane) => {
      const blocks = (traj.swimlanes || [])
        .filter((s: any) => s.lane === lane)
        .map((s: any) => {
          const leftPct = Math.min(98, (s.offsetMs / span) * 100);
          const wPct = Math.max(1.2, Math.min(100 - leftPct, (s.durationMs / span) * 100));
          const cls = s.status === "error" ? "error" : lane;
          const act = lane === "input" ? "select-trace-turn" : lane === "model" ? "select-trace-model" : "select-trace-tool";
          return `<div class="swim-block ${cls}" style="left:${leftPct.toFixed(2)}%;width:${wPct.toFixed(2)}%" data-act="${act}" data-turn="${s.turnIndex}" data-step="${s.stepIndex}" data-tidx="0" title="${esc(s.label)} · ${fmtDur(s.durationMs)}"></div>`;
        })
        .join("");
      return `<div class="swimlane-row"><div class="swimlane-label">${laneLabels[lane]}</div><div class="swimlane-track">${blocks}</div></div>`;
    })
    .join("");

  const rules: NativeRulesInspection | null = bs.nativeRules || null;
  const initSelected = selected.kind === "init";
  const snap = traj.initialContextSnapshot || {};

  const turnListHtml = filteredTurns
    .map((turn, idx) => {
      const defaultOpen = idx === filteredTurns.length - 1 || Boolean(q);
      const isExpanded =
        state.expandedTurns[turn.turnIndex] !== undefined
          ? state.expandedTurns[turn.turnIndex]
          : defaultOpen;
      const events: any[] = turn.events || [];
      const seenToolStep = new Map<number, number>();
      const stepsHtml = isExpanded
        ? `<div class="turn-steps-list">
            ${events
              .map((ev) => {
                if (ev.kind === "context") {
                  const sel = sameSelection(selected, {
                    kind: "ctx",
                    turnIndex: turn.turnIndex,
                    stepIndex: ev.stepIndex,
                  });
                  return `
                    <button class="trace-step-item ${sel ? "selected" : ""}" data-act="select-trace-ctx" data-turn="${turn.turnIndex}" data-step="${ev.stepIndex}">
                      <span class="row" style="gap:5px;min-width:0"><span class="tag ctx">注入</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(ev.label)}</span></span>
                      <span class="muted mono">#${ev.stepIndex}</span>
                    </button>
                  `;
                }
                if (ev.kind === "model") {
                  const sel = sameSelection(selected, {
                    kind: "model",
                    turnIndex: turn.turnIndex,
                    stepIndex: ev.stepIndex,
                  });
                  return `
                    <button class="trace-step-item ${sel ? "selected" : ""}" data-act="select-trace-model" data-turn="${turn.turnIndex}" data-step="${ev.stepIndex}">
                      <span class="row" style="gap:5px;min-width:0"><span class="tag assistant">模型</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(ev.phaseLabel || "推理")}</span></span>
                      <span class="muted mono">${ev.step?.durationMs ? fmtDur(ev.step.durationMs) : `#${ev.stepIndex}`}</span>
                    </button>
                  `;
                }
                const toolIdx = seenToolStep.get(ev.stepIndex) || 0;
                seenToolStep.set(ev.stepIndex, toolIdx + 1);
                const t = ev.tool;
                const sel = sameSelection(selected, {
                  kind: "tool",
                  turnIndex: turn.turnIndex,
                  stepIndex: ev.stepIndex,
                  toolIdx,
                });
                return `
                  <button class="trace-step-item ${sel ? "selected" : ""}" data-act="select-trace-tool" data-turn="${turn.turnIndex}" data-step="${ev.stepIndex}" data-tidx="${toolIdx}">
                    <span class="row" style="gap:5px;min-width:0"><span class="tag ${t?.status === "error" ? "error" : "tool"}">工具</span><strong class="mono" style="font-size:11.5px">${esc(t?.toolName || "tool")}</strong><span class="muted" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t?.friendlySummary || "")}</span></span>
                    <span class="muted mono">${t?.durationMs ? fmtDur(t.durationMs) : `#${ev.stepIndex}`}</span>
                  </button>
                `;
              })
              .join("")}
          </div>`
        : "";

      const turnSelected = sameSelection(selected, { kind: "turn", turnIndex: turn.turnIndex });
      return `
        <div class="turn-accordion">
          <div class="turn-head ${turnSelected ? "selected" : ""}" data-act="toggle-turn" data-turn="${turn.turnIndex}">
            <div style="min-width:0;flex:1">
              <div class="row" style="gap:6px">
                <span class="pill accent">#${turn.turnIndex}</span>
                <span class="muted">${esc(shortTime(turn.createdAt))}</span>
                ${turn.mediaCount ? `<span class="pill">图×${turn.mediaCount}</span>` : ""}
              </div>
              <div style="font-size:12.2px;font-weight:550;margin-top:3px;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">${esc(turn.userText || "(空用户输入)")}</div>
            </div>
            <div style="text-align:right;flex-shrink:0">
              <div class="muted mono" style="font-size:11px">${fmtDur(turn.totalDurationMs)}</div>
              <div class="muted" style="font-size:10.5px">${(turn.plannerSteps || []).length} 步 · ${isExpanded ? "▾" : "▸"}</div>
            </div>
          </div>
          ${stepsHtml}
        </div>
      `;
    })
    .join("");

  return `
    ${
      state.convStack.length > 0
        ? `<div class="card elevated"><div class="card-header"><span class="pill indigo">${icon("orbit", 12)} 正在查看子代理内部轨迹 (${esc(traj.conversationId?.slice(0, 8))})</span><button class="btn sm" data-act="conv-back">← 返回上层会话</button></div></div>`
        : ""
    }

    <div class="grid-kpi">
      <div class="kpi-tile sky"><div class="kpi-label">${icon("live", 12)} 总耗时</div><div class="kpi-val">${fmtDur(traj.totalDurationMs)}</div></div>
      <div class="kpi-tile indigo"><div class="kpi-label">${icon("spark", 12)} 缓存命中</div><div class="kpi-val">${Math.round(Number(traj.avgCacheHitRate || 0) * 100)}%</div></div>
      <div class="kpi-tile amber"><div class="kpi-label">${icon("brain", 12)} Token (读缓存)</div><div class="kpi-val">${fmtTok(traj.totalInputTokens)} <span class="muted" style="font-size:11px">(${fmtTok(traj.totalCacheReadTokens)})</span></div></div>
      <div class="kpi-tile emerald"><div class="kpi-label">${icon("terminal", 12)} 轮次 · 工具</div><div class="kpi-val">${traj.turnCount} / ${traj.toolCallCount}</div></div>
    </div>

    <div class="swimlane-box">
      <div class="card-header">
        <span style="font-size:12px;font-weight:600">${icon("trace", 13)} 三泳道时序 (${fmtDur(traj.timelineSpanMs)})</span>
        <div class="row">
          <input class="input" id="trace-search-input" placeholder="过滤轮次、思考、工具..." value="${esc(state.traceSearch)}" style="width:190px;padding:3.5px 8px" />
          <button class="btn xs" data-act="trace-expand-all">全部展开</button>
          <button class="btn xs" data-act="trace-collapse-all">全部折叠</button>
        </div>
      </div>
      ${swimHtml}
    </div>

    <div class="trace-workspace">
      <div class="trace-list-col">
        <button class="init-snapshot-row ${initSelected ? "selected" : ""}" data-act="select-trace-init">
          <div class="row" style="justify-content:space-between;width:100%">
            <span class="row" style="gap:5px">${icon("sliders", 13)} <strong>会话初始注入全景快照</strong></span>
            ${rules ? `<span class="pill ${rules.overBudget ? "rose" : "accent"}">${rules.budgetPct}% 规则预算</span>` : ""}
          </div>
          <div class="muted" style="font-size:11.5px">
            系统注入 ${(snap.systemMessages || []).length} 条 · 原生规则 ${(rules?.projectRules.length || 0) + (rules?.globalRules.length || 0)} 份 · 工具 ${(snap.distinctTools || []).length} 个
          </div>
        </button>
        ${turnListHtml || `<div class="empty-state">无匹配轮次</div>`}
      </div>
      <div class="trace-detail-col">
        ${renderDetailInspector(state, traj, bs, navOrder, selected)}
      </div>
    </div>
  `;
}
