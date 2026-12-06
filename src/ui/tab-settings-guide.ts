import {
  type UIState,
  esc,
  renderTranslationBlock,
  setTranslationSource,
} from "./helpers";
import { icon } from "./icons";

function renderGuideSubTab(state: UIState): string {
  const promptChips = [
    {
      label: "沉淀项目约定到 KEY.md",
      cmd: '请调用 memory(action="propose", target="key") 把我们刚才约定的构建、端口或排坑经验记下来。',
    },
    {
      label: "查看上次项目工作进度",
      cmd: "请查看当前项目的 PROJECT_LOG.md 与未完成待办，告诉我上次做到哪一步、接下来做什么。",
    },
    {
      label: "把当前流程保存成可复用 Skill",
      cmd: '请调用 skill_manage(action="create", targetScope="project") 把这套排障流程固化成可复用技能。',
    },
    {
      label: "登记跨会话项目待办",
      cmd: '请用 dtodo(action="add", track="project", quadrant="q1") 把下一步未完成任务记入项目待办。',
    },
  ];

  const guideModules = [
    {
      cls: "cyan",
      ico: "live" as const,
      title: "1. 实时会话 & 项目自动跟随",
      desc: "无论你点击历史闲置会话还是切换其他项目工作区，工作台通过宿主机窗口标题识别、焦点事件与轻量心跳轮询自动同步切换轨迹、KEY.md、项目流水、技能和待办，也可随时点击顶栏胶囊手动固定。",
    },
    {
      cls: "indigo",
      ico: "trace" as const,
      title: "2. 轨迹深度透视与一键中文翻译",
      desc: "采用主从双栏透视视图：顶部 Row 0 展示每轮底层注入的原生 Rules 与 20k Token 预算负载、隐藏系统提示与会话压缩摘要；各轮内部可展开查看模型思考链与工具耗时（优先采用 Hook / 原生时间戳），英文内容均支持一键翻译为中文。",
    },
    {
      cls: "amber",
      ico: "skills" as const,
      title: "3. 项目 ⇄ 全局双栏技能工坊",
      desc: "把当前项目 (.agents/skills) 与全局 (~/.gemini/config/skills) 并排呈现。可直接通过向导可视化新建多文件技能（含 scripts / references），在线编辑、启用禁用，一键升级成全局复用或把内置/插件技能 Fork 到当前项目修改定制。",
    },
    {
      cls: "emerald",
      ico: "memory" as const,
      title: "4. 零污染自动工作流水 ⇄ 原生 Rules 桥梁",
      desc: "Stop 钩子每轮结束自动追加 PROJECT_LOG.md 与按日日志，默认集中隔离存放，在开源仓库浏览与开发时零 git status 污染；同时支持一键导出任意 KEY.md 为原生 .agents/rules/*.md，或把旧规则迁入干净记忆。",
    },
    {
      cls: "rose",
      ico: "todos" as const,
      title: "5. 跨会话持久化四象限待办 (dtodo)",
      desc: "官方单轮步骤列表会在开启新会话后消失；dtodo 把待办严格挂载在“当前项目 / 全局工作 / 日常 / 生活”四条轨道下持久化追踪，下次打开项目依然自动带出排期与提醒。",
    },
  ];

  return `
    <div class="card">
      <div class="card-header">
        <strong>${icon("book", 15)} Memory Harness v0.4 · 原生增强伴侣工作台</strong>
        <span class="pill accent">不重复造轮子 · 专注 Antigravity 补齐缺失体验</span>
      </div>
      <div class="muted">本插件不接管文件 Diff、终端（建议直接使用原生 Overview / Orchestrator），而是补全 <strong>轨迹深层注入透视、英文一键翻译、可视化技能双向管理、无感项目流水账与跨会话待办</strong>。</div>
    </div>

    <div class="grid-2">
      ${guideModules
        .map(
          (m) => `
        <div class="guide-card">
          <div class="guide-ico ${m.cls}">${icon(m.ico, 17)}</div>
          <div style="display:flex;flex-direction:column;gap:4px">
            <strong style="font-size:13px">${esc(m.title)}</strong>
            <div class="muted" style="line-height:1.55">${esc(m.desc)}</div>
          </div>
        </div>
      `,
        )
        .join("")}
    </div>

    <div class="card">
      <div class="card-header">
        <strong>${icon("spark", 15)} 常用自然语言指令速查（点按发送或复制）</strong>
      </div>
      <div class="grid-2">
        ${promptChips
          .map(
            (c) => `
          <div class="cmd-chip">
            <div style="min-width:0">
              <div style="font-weight:600;font-size:12px">${esc(c.label)}</div>
              <div class="muted mono" style="font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.cmd)}</div>
            </div>
            <div class="row" style="flex-shrink:0">
              <button class="btn xs" data-act="copy-prompt-chip" data-text="${esc(c.cmd)}">${icon("copy", 11)}</button>
              ${state.canSendMessage ? `<button class="btn xs primary" data-act="send-prompt-chip" data-text="${esc(c.cmd)}">${icon("send", 11)} 发送</button>` : ""}
            </div>
          </div>
        `,
          )
          .join("")}
      </div>
    </div>
  `;
}

function renderConfigSubTab(state: UIState): string {
  const s = state.bootstrap?.settings || {};
  const toggleItem = (id: string, title: string, desc: string, checked: boolean) => `
    <label class="toggle-row">
      <div>
        <div style="font-weight:600;font-size:12.5px">${esc(title)}</div>
        <div class="muted" style="font-size:11.5px">${esc(desc)}</div>
      </div>
      <input type="checkbox" class="toggle-switch" id="${esc(id)}" ${checked ? "checked" : ""} />
    </label>
  `;

  return `
    <div class="card">
      <div class="card-header">
        <strong>${icon("memory", 15)} 记忆注入与无感日志策略</strong>
      </div>
      <div class="grid-2">
        ${toggleItem("cfg-auto-journal", "Stop 钩子自动记录工作流水", "每轮对话结束零消耗自动追加 PROJECT_LOG.md 与 daily 日志", Boolean(s.autoJournalEnabled))}
        ${toggleItem("cfg-inject-log", "首屏注入近期项目流水 & 前 5 条待办", "新开会话自动衔接最近 3 条工作日志，避免每次追问上次做到哪", Boolean(s.injectRecentProjectLog ?? true))}
        ${toggleItem("cfg-branch-filter", "KEY.md 按 Git 分支过滤注入", "切到 feature 分支时仅注入通用规则及当前分支相关记忆", Boolean(s.keyBranchFilter))}
        ${toggleItem("cfg-review-enabled", "每隔 N 轮提醒记忆/技能自我提炼", "到达设定轮数时提醒 AI 梳理可沉淀经验并送入待确认队列", Boolean(s.reviewEnabled))}
        ${toggleItem("cfg-direct-write", "允许模型跳过审核直写长期记忆", "关闭（推荐）= AI 提案先入待确认队列；开启 = 直接落盘 KEY/MEMORY", Boolean(s.directWriteMemory))}
      </div>
      <div class="row" style="margin-top:4px">
        <span class="muted">提炼间隔轮数：</span>
        <input class="input" type="number" id="cfg-review-interval" value="${Number(s.reviewInterval || 10)}" min="1" max="100" style="width:74px" />
        <span class="muted">首屏快照预算 (字节)：</span>
        <input class="input" type="number" id="cfg-snapshot-bytes" value="${Number(s.snapshotMaxBytes || 5500)}" min="1500" max="24000" step="500" style="width:90px" />
        <span class="muted">回合末提醒条：</span>
        <select class="select" id="cfg-badge-mode">
          <option value="event" ${s.inlineBadgeMode === "event" ? "selected" : ""}>事件触发（有待确认或到期时显示，推荐）</option>
          <option value="always" ${s.inlineBadgeMode === "always" ? "selected" : ""}>每轮展示</option>
          <option value="off" ${s.inlineBadgeMode === "off" ? "selected" : ""}>静默关闭</option>
        </select>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <strong>${icon("translate", 15)} 外观主题、语言与中文翻译通道</strong>
      </div>
      <div class="grid-2">
        <div class="row">
          <span class="muted" style="width:92px">界面主题外观</span>
          <select class="select grow" id="cfg-ui-theme">
            <option value="auto" ${state.uiTheme === "auto" ? "selected" : ""}>跟随宿主/系统自适应 (Auto)</option>
            <option value="light" ${state.uiTheme === "light" ? "selected" : ""}>纯净明亮 (Light)</option>
            <option value="dark" ${state.uiTheme === "dark" ? "selected" : ""}>深空沉稳 (Dark)</option>
          </select>
        </div>
        <div class="row">
          <span class="muted" style="width:92px">界面默认语言</span>
          <select class="select grow" id="cfg-ui-lang">
            <option value="zh" ${s.uiLang !== "en" ? "selected" : ""}>简体中文 (默认)</option>
            <option value="en" ${s.uiLang === "en" ? "selected" : ""}>English</option>
          </select>
        </div>
        <div class="row">
          <span class="muted" style="width:92px">自定义翻译模型</span>
          <input class="input grow" id="cfg-trans-model" placeholder="留空使用内置免密钥翻译 (如 gpt-4o-mini)" value="${esc(s.translationModel || "")}" />
        </div>
        <div class="row">
          <span class="muted" style="width:92px">API Endpoint</span>
          <input class="input grow" id="cfg-trans-endpoint" placeholder="留空使用内置免密钥接口；或填 https://.../v1" value="${esc(s.translationEndpoint || "")}" />
        </div>
        <div class="row">
          <span class="muted" style="width:92px">API Key (可选)</span>
          <input class="input grow" type="password" id="cfg-trans-apikey" placeholder="仅填写自定义 Endpoint 时需要" value="${esc(s.translationApiKey || "")}" />
        </div>
      </div>
      <div class="row" style="justify-content:flex-end;margin-top:4px">
        <button class="btn primary" data-act="save-settings">${icon("check", 14)} 保存并热更新配置</button>
      </div>
    </div>
  `;
}

function renderBackupSubTab(state: UIState): string {
  const bs = state.bootstrap || {};
  const globalDir = bs.memories?.globalDir || "";
  const projDir = bs.memories?.projectMemoryDir || "";
  const testSampleKey = "about-trans-test";
  setTranslationSource(
    testSampleKey,
    "Memory Harness keeps per-project KEY memory strictly isolated while bridging seamlessly with native Antigravity rules.",
  );

  return `
    <div class="card">
      <div class="card-header">
        <strong>${icon("download", 15)} 导出全部记忆与待办 (JSON 便携备份)</strong>
        <button class="btn primary sm" data-act="export-backup">${icon("download", 13)} 立即导出备份</button>
      </div>
      <div class="muted">将全局 USER/MEMORY、所有项目的 KEY/日志及四轨待办打包导出为 JSON，便于换机迁移。</div>
      <div class="row">
        <input class="input grow" id="backup-export-path" placeholder="留空将默认导出至 plugin_data/backups/memory-harness-backup-YYYY-MM-DD.json" />
      </div>
      ${state.lastBackupReport ? `<div class="pill emerald">${esc(state.lastBackupReport)}</div>` : ""}
    </div>

    <div class="card">
      <div class="card-header">
        <strong>${icon("upload", 15)} 从备份包或 Markdown 记忆目录导入还原</strong>
        <button class="btn primary sm" data-act="import-backup">${icon("upload", 13)} 执行导入（自动去重）</button>
      </div>
      <div class="muted">兼容本插件 JSON 备份及任意 <code>§</code> 分隔记忆目录（自动识别 USER/MEMORY/KEY/TODO 并执行 Bigram-Jaccard 查重）。</div>
      <div class="row">
        <input class="input grow" id="backup-import-path" placeholder="输入备份 JSON 文件或记忆目录绝对路径..." />
      </div>
    </div>

    <div class="card elevated">
      <div class="card-header">
        <strong>${icon("orbit", 15)} Antigravity Memory Harness · v${esc(bs.version || "0.4.0")}</strong>
        <span class="pill accent">Zero-Dependency ESM · MCP Apps</span>
      </div>
      <div class="muted">
        <strong>数据根目录：</strong><code>${esc(bs.dataDir || "")}</code><br/>
        ${globalDir ? `<strong>全局记忆目录：</strong><code>${esc(globalDir)}</code> <button class="btn xs" data-act="open-file" data-path="${esc(globalDir + "/MEMORY.md")}">打开 MEMORY.md</button><br/>` : ""}
        ${projDir ? `<strong>当前项目记忆：</strong><code>${esc(projDir)}</code> <button class="btn xs" data-act="open-file" data-path="${esc(projDir + "/KEY.md")}">打开 KEY.md</button>` : ""}
      </div>
      <div class="row">
        <button class="btn sm" data-act="translate-item" data-tkey="${testSampleKey}">${icon("translate", 12)} 测试一键翻译链路</button>
      </div>
      ${renderTranslationBlock(state, testSampleKey, true)}
    </div>
  `;
}

export function renderSettingsTab(state: UIState): string {
  return `
    <div class="card">
      <div class="subtabs">
        <button class="subtab-btn ${state.settingsSubTab === "guide" ? "active" : ""}" data-act="settings-sub" data-sub="guide">${icon("book", 13)} 使用指南</button>
        <button class="subtab-btn ${state.settingsSubTab === "config" ? "active" : ""}" data-act="settings-sub" data-sub="config">${icon("sliders", 13)} 参数、外观与翻译</button>
        <button class="subtab-btn ${state.settingsSubTab === "backup" ? "active" : ""}" data-act="settings-sub" data-sub="backup">${icon("archive", 13)} 备份与环境详情</button>
      </div>
    </div>
    ${
      state.settingsSubTab === "guide"
        ? renderGuideSubTab(state)
        : state.settingsSubTab === "config"
          ? renderConfigSubTab(state)
          : renderBackupSubTab(state)
    }
  `;
}
