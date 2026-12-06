import {
  type UISkill,
  type UIState,
  esc,
  renderTranslationBlock,
  setTranslationSource,
} from "./helpers";
import { BUILTIN_SKILL_ZH_GLOSS, hasEnglishContent } from "./i18n";
import { icon } from "./icons";

function renderSkillRow(state: UIState, s: UISkill): string {
  const tKey = `skill-desc:${s.scope}:${s.dirPath}`;
  setTranslationSource(tKey, s.description || s.name);
  const zhGloss = !state.translations[tKey] && BUILTIN_SKILL_ZH_GLOSS[s.name]
    ? `<div class="muted" style="font-size:11.5px;color:var(--accent)">💡 ${esc(BUILTIN_SKILL_ZH_GLOSS[s.name])}</div>`
    : "";
  const isEditing = state.selectedSkillDir === s.dirPath;

  let actions = "";
  if (s.scope === "project" || s.scope === "global") {
    const oppLabel = s.scope === "project" ? "↗ 升为全局" : "↙ 下放项目";
    const copyOppLabel = s.scope === "project" ? "+ 同步到全局" : "+ 派生到项目";
    actions = `
      <button class="btn xs" data-act="skill-inspect" data-dir="${esc(s.dirPath)}" data-name="${esc(s.name)}" data-scope="${esc(s.scope)}">${icon("edit", 11)} 编辑</button>
      <button class="btn xs" data-act="skill-toggle" data-name="${esc(s.name)}" data-scope="${esc(s.scope)}" data-enable="${s.enabled ? "0" : "1"}">${s.enabled ? "禁用" : "启用"}</button>
      <button class="btn xs" data-act="skill-migrate" data-name="${esc(s.name)}" data-from="${esc(s.scope)}" data-move="1">${oppLabel}</button>
      <button class="btn xs" data-act="skill-migrate" data-name="${esc(s.name)}" data-from="${esc(s.scope)}" data-move="0">${copyOppLabel}</button>
      <button class="btn xs danger" data-act="skill-delete" data-name="${esc(s.name)}" data-scope="${esc(s.scope)}">${icon("trash", 11)}</button>
    `;
  } else {
    actions = `
      <button class="btn xs" data-act="skill-inspect" data-dir="${esc(s.dirPath)}" data-name="${esc(s.name)}" data-scope="${esc(s.scope)}">${icon("eye", 11)} 阅读 SKILL.md</button>
      <button class="btn xs primary" data-act="skill-fork" data-name="${esc(s.name)}" data-dir="${esc(s.dirPath)}" data-target="project">${icon("fork", 11)} 派生到当前项目</button>
      <button class="btn xs" data-act="skill-fork" data-name="${esc(s.name)}" data-dir="${esc(s.dirPath)}" data-target="global">${icon("globe", 11)} 派生到全局</button>
    `;
  }

  return `
    <div class="skill-row ${isEditing ? "active-edit" : ""}">
      <div class="row" style="justify-content:space-between">
        <div class="row">
          <strong class="mono" style="font-size:12.5px">${esc(s.name)}</strong>
          ${s.pluginName ? `<span class="pill indigo">${esc(s.pluginName)}</span>` : ""}
          <span class="pill ${s.enabled ? "emerald" : "rose"}">${s.enabled ? "已启用" : "已禁用"}</span>
        </div>
        <div class="row">
          ${hasEnglishContent(s.description) ? `<button class="btn xs" data-act="translate-item" data-tkey="${esc(tKey)}">${icon("translate", 11)} 译中文</button>` : ""}
        </div>
      </div>
      <div class="muted" style="font-size:12px">${esc(s.description || "(无说明)")}</div>
      ${zhGloss}
      ${renderTranslationBlock(state, tKey, true)}
      <div class="row" style="gap:4px">${actions}</div>
    </div>
  `;
}

function renderInlineSkillEditor(state: UIState): string {
  if (!state.selectedSkillDir) return "";
  const isReadonly = state.selectedSkillScope === "builtin" || state.selectedSkillScope === "plugin";
  const fileKey = `skill-file:${state.selectedSkillDir}:${state.selectedSkillFileRel}`;
  setTranslationSource(fileKey, state.selectedSkillFileContent || "");

  return `
    <div class="card elevated" style="border:1px solid var(--accent);padding:12px 14px 14px;overflow:visible">
      <div class="card-header">
        <div class="row">
          ${icon("code", 15)}
          <strong class="mono">${esc(state.selectedSkillName || "Skill")}</strong>
          <span class="pill ${isReadonly ? "indigo" : "emerald"}">${isReadonly ? "只读预览（可 Fork 后编辑）" : "多文件直编"}</span>
          <span class="muted mono" style="font-size:11px">${esc(state.selectedSkillDir)}</span>
        </div>
        <div class="row">
          <button class="btn xs" data-act="translate-item" data-tkey="${esc(fileKey)}">${icon("translate", 12)} 翻译当前文件</button>
          <button class="btn xs" data-act="skill-close-editor">${icon("x", 12)} 关闭</button>
        </div>
      </div>
      <div class="row" style="justify-content:space-between">
        <div class="row">
          <span class="muted">当前文件：</span>
          <select class="select" id="skill-file-select">
            ${(state.selectedSkillFiles || ["SKILL.md"])
              .map((f) => `<option value="${esc(f)}" ${f === state.selectedSkillFileRel ? "selected" : ""}>${esc(f)}</option>`)
              .join("")}
          </select>
          ${
            !isReadonly && state.selectedSkillFileRel !== "SKILL.md"
              ? `<button class="btn xs danger" data-act="skill-del-subfile">${icon("trash", 11)} 删除此子文件</button>`
              : ""
          }
        </div>
        ${
          !isReadonly
            ? `<div class="row">
                <input class="input" id="skill-new-subfile-name" placeholder="scripts/run.py 或 references/guide.md" style="width:270px;max-width:100%;padding:3.5px 8px" />
                <button class="btn xs" data-act="skill-add-subfile">${icon("plus", 11)} 新建子文件</button>
              </div>`
            : ""
        }
      </div>
      <textarea class="textarea mono" id="skill-file-editor" style="min-height:170px;max-height:320px" ${isReadonly ? "readonly" : ""}>${esc(state.selectedSkillFileContent)}</textarea>
      ${renderTranslationBlock(state, fileKey)}
      ${
        !isReadonly
          ? `<div class="row" style="justify-content:flex-end;padding-top:2px"><button class="btn primary sm" data-act="skill-save-file">${icon("check", 13)} 保存 ${esc(state.selectedSkillFileRel)}</button></div>`
          : ""
      }
    </div>
  `;
}

export function renderSkillsTab(state: UIState): string {
  const bs = state.bootstrap;
  if (!bs) return `<div class="empty-state">加载中...</div>`;

  const allSkills: UISkill[] = bs.skills || [];
  const q = state.skillSearch.trim().toLowerCase();
  const match = (s: UISkill) =>
    !q ||
    s.name.toLowerCase().includes(q) ||
    (s.description || "").toLowerCase().includes(q) ||
    (s.pluginName || "").toLowerCase().includes(q);

  const projectSkills = allSkills.filter((s) => s.scope === "project" && match(s));
  const globalSkills = allSkills.filter((s) => s.scope === "global" && match(s));
  const ecoSkills = allSkills.filter(
    (s) => (s.scope === "builtin" || s.scope === "plugin") && match(s),
  );
  const pendingSkills = allSkills.filter((s) => s.scope === "pending");

  let bodyHtml = "";
  if (state.skillSubTab === "pending") {
    bodyHtml =
      pendingSkills.length > 0
        ? pendingSkills
            .map(
              (s) => `
          <div class="card">
            <div class="card-header">
              <div class="row">
                <span class="pill amber">待审批提炼</span>
                <strong class="mono">${esc(s.name)}</strong>
                <span class="muted">建议归属：${s.targetScope === "project" ? "当前项目" : "全局"}</span>
              </div>
              <div class="row">
                <button class="btn xs" data-act="skill-inspect" data-dir="${esc(s.dirPath)}" data-name="${esc(s.name)}" data-scope="global">${icon("eye", 11)} 查看内容</button>
                <button class="btn xs success" data-act="skill-approve" data-name="${esc(s.name)}" data-scope="project">采纳 → 项目</button>
                <button class="btn xs primary" data-act="skill-approve" data-name="${esc(s.name)}" data-scope="global">采纳 → 全局</button>
                <button class="btn xs danger" data-act="skill-reject" data-name="${esc(s.name)}">丢弃</button>
              </div>
            </div>
            <div class="muted">${esc(s.description)}</div>
          </div>
        `,
            )
            .join("")
        : `<div class="empty-state">暂无待确认技能提炼</div>`;
  } else if (state.skillSubTab === "ecosystem") {
    bodyHtml = `
      <div class="muted">下方展示 Antigravity 内置技能及当前在宿主机 <code>config.json</code> 中保持启用的插件技能（已禁用插件已自动过滤）。任意只读技能均可一键 Fork 到当前项目或全局进行个性化中文改造：</div>
      <div class="grid-2">
        ${ecoSkills.map((s) => renderSkillRow(state, s)).join("") || `<div class="empty-state">暂无匹配的扩展技能</div>`}
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="skills-dual-grid">
        <div class="skills-col col-project">
          <div class="card-header">
            <div class="row">
              ${icon("folder", 15)}
              <strong>当前项目专属 (.agents/skills)</strong>
              <span class="pill emerald">${projectSkills.length}</span>
            </div>
            <button class="btn xs primary" data-act="skill-open-create" data-scope="project">${icon("plus", 12)} 新建项目技能</button>
          </div>
          <div class="muted mono" style="font-size:11px;overflow:hidden;text-overflow:ellipsis">${esc(bs.activeWorkspacePath || "当前未绑定本地工作区")}</div>
          ${
            projectSkills.length > 0
              ? projectSkills.map((s) => renderSkillRow(state, s)).join("")
              : `<div class="empty-state">此项目下暂无自定义技能，可从右侧全局技能“派生”或点击上方新建</div>`
          }
        </div>

        <div class="skills-col col-global">
          <div class="card-header">
            <div class="row">
              ${icon("globe", 15)}
              <strong>全局共用 (~/.gemini/config/skills)</strong>
              <span class="pill accent">${globalSkills.length}</span>
            </div>
            <button class="btn xs primary" data-act="skill-open-create" data-scope="global">${icon("plus", 12)} 新建全局技能</button>
          </div>
          <div class="muted mono" style="font-size:11px">跨所有项目、所有会话自动生效</div>
          ${
            globalSkills.length > 0
              ? globalSkills.map((s) => renderSkillRow(state, s)).join("")
              : `<div class="empty-state">暂无全局个人技能，可将左栏成熟的项目技能“↗ 升为全局”</div>`
          }
        </div>
      </div>
    `;
  }

  return `
    <div class="card">
      <div class="card-header">
        <div class="subtabs">
          <button class="subtab-btn ${state.skillSubTab === "dual" ? "active" : ""}" data-act="skill-sub" data-sub="dual">项目 ⇄ 全局双栏工坊</button>
          <button class="subtab-btn ${state.skillSubTab === "ecosystem" ? "active" : ""}" data-act="skill-sub" data-sub="ecosystem">内置 & 已启用插件 (${ecoSkills.length})</button>
          <button class="subtab-btn ${state.skillSubTab === "pending" ? "active" : ""}" data-act="skill-sub" data-sub="pending">待确认提炼 ${pendingSkills.length > 0 ? `<span class="badge-count">${pendingSkills.length}</span>` : ""}</button>
        </div>
        <div class="row">
          <input class="input" id="skill-search-input" placeholder="搜索技能名称或描述..." value="${esc(state.skillSearch)}" style="width:170px;padding:4px 8px" />
          <button class="btn sm" data-act="translate-skills-page">${icon("translate", 12)} 译英文说明</button>
          ${state.canSendMessage ? `<button class="btn sm" data-act="distill-skill-prompt">${icon("spark", 12)} AI 提炼本轮技能</button>` : ""}
        </div>
      </div>
    </div>
    ${renderInlineSkillEditor(state)}
    ${bodyHtml}
  `;
}
