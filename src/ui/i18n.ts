export type Lang = "zh" | "en";

export function L(lang: Lang, zh: string, en: string): string {
  return lang === "en" ? en : zh;
}

/**
 * Returns true when text contains enough English prose to make a Chinese translation button useful.
 */
export function hasEnglishContent(text: string | null | undefined): boolean {
  if (!text) return false;
  const asciiLetters = (text.match(/[A-Za-z]/g) || []).length;
  const cjkChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  return asciiLetters >= 18 && asciiLetters > cjkChars * 1.4;
}

/**
 * Offline fast Chinese glosses for common built-in / plugin skills.
 * Full SKILL.md translation is available on demand via app_translate_text.
 */
export const BUILTIN_SKILL_ZH_GLOSS: Record<string, string> = {
  "memory-harness": "管理五轨项目隔离/全局记忆、待确认进化队列、原生规则、跨会话待办与本会话轨迹透视工作台。",
  "agy-customizations": "Antigravity 定制系统完整参考（Skills、Rules、Plugins、Hooks 与 MCP Server 的优先级与发现机制）。",
  "antigravity_guide": "Google Antigravity IDE / CLI / Python SDK 与自定义配置的官方速查手册。",
  "run-workflow": "使用 run_workflow 编写 Python 并发流水线脚本（agent / parallel / pipeline / phase）的多代理编排指南。",
  "conversations": "通过本地 HTTP+JSON 接口列出、重命名、归档、置顶或启动 Antigravity 会话。",
  "plugin": "管理或打包 Antigravity 插件（捆绑 Skills、Agents、Rules、Hooks 与 MCP）。",
  "automation": "交互式设计与创建定时后台自动化巡检或提醒任务（/automation）。",
  "generative_ui": "在对话中或独立产物内渲染交互式 HTML 图表、数据可视化与教学面板。",
  "mcp-app-development": "开发、主题化并打包支持独立交互式 UI 面板的 Antigravity MCP App 插件。",
  "ui-plugin-navigation": "发现与当前任务匹配的侧边栏插件面板并在对话中展示一键打开标签。",
  "context-monitor": "打开或查询实时上下文窗口占用、Prompt Cache 命中率、累计 Token 与生成速度面板。",
  "cua-desktop": "5 级脚本优先、零截图 UIA 查询优先的 Windows / macOS / Linux 桌面与已登录浏览器自动化。",
  "github": "零明文令牌代理管理 GitHub 仓库、Issue、PR、Release、Actions 与四级安全护栏。",
  "workspace-memory": "审计与同步多插件工作区索引及 WORKSPACE_MEMORY.md 全量台账，并通过脚本一致性检查。",
  "ssh-servers": "安全连接与操作实验室 GPU 服务器及公网 VPS 主机的标准 SSH 路由与作业检查手册。",
  "deep-research": "通过并发子代理进行广度调研、多角度分析与深度交叉验证的研究工作流。",
};
