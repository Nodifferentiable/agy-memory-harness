import { type UITodo, type UIState, esc } from "./helpers";
import { icon } from "./icons";

const QUAD_META: Array<{ id: "q1" | "q2" | "q3" | "q4"; title: string; badge: string }> = [
  { id: "q1", title: "重要且紧急 (Q1)", badge: "rose" },
  { id: "q2", title: "重要不紧急 (Q2)", badge: "emerald" },
  { id: "q3", title: "不重要但紧急 (Q3)", badge: "amber" },
  { id: "q4", title: "规划观察 (Q4)", badge: "accent" },
];

function renderTodoItem(t: UITodo, archived = false): string {
  const statusMap: Record<string, string> = {
    pending: "待办",
    doing: "进行中",
    done: "已完成",
    blocked: "受阻",
    cancelled: "已取消",
  };
  return `
    <div class="skill-row">
      <div class="row" style="justify-content:space-between">
        <div class="row">
          <span class="pill mono">${esc(t.id)}</span>
          ${t.due ? `<span class="pill amber">截止 ${esc(t.due)}</span>` : ""}
          ${t.originalTrack ? `<span class="pill">${esc(t.originalTrack)}</span>` : ""}
        </div>
        <div class="row">
          ${
            !archived
              ? `<select class="select" data-act="todo-status" data-id="${esc(t.id)}" style="padding:2px 6px;font-size:11px">
                  ${Object.entries(statusMap)
                    .map(([k, v]) => `<option value="${k}" ${t.status === k ? "selected" : ""}>${v}</option>`)
                    .join("")}
                </select>`
              : `<span class="pill emerald">${t.doneAt ? `完成于 ${esc(t.doneAt)}` : "已归档"}</span>`
          }
          <button class="btn xs danger" data-act="todo-del" data-id="${esc(t.id)}">${icon("trash", 11)}</button>
        </div>
      </div>
      <div style="font-size:12.4px">${esc(t.text)}</div>
    </div>
  `;
}

export function renderTodosTab(state: UIState): string {
  const bs = state.bootstrap;
  if (!bs) return `<div class="empty-state">加载中...</div>`;

  const todosObj = bs.todos || {};
  const list: UITodo[] = todosObj[state.todoTrack] || [];
  const counts = {
    project: (todosObj.project || []).length,
    work: (todosObj.work || []).length,
    life: (todosObj.life || []).length,
    daily: (todosObj.daily || []).length,
    archive: (todosObj.archive || []).length,
  };

  let bodyHtml = "";
  if (state.todoView === "quadrant" && state.todoTrack !== "archive") {
    bodyHtml = `
      <div class="grid-quad">
        ${QUAD_META.map((q) => {
          const items = list.filter((t) => (t.quadrant || "q2") === q.id);
          return `
            <div class="card">
              <div class="card-header">
                <strong style="font-size:12.5px">${esc(q.title)}</strong>
                <span class="pill ${q.badge}">${items.length}</span>
              </div>
              ${items.length > 0 ? items.map((t) => renderTodoItem(t)).join("") : `<div class="muted">暂无</div>`}
            </div>
          `;
        }).join("")}
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="card">
        ${list.length > 0 ? list.map((t) => renderTodoItem(t, state.todoTrack === "archive")).join("") : `<div class="empty-state">当前轨道暂无待办</div>`}
      </div>
    `;
  }

  return `
    <div class="card">
      <div class="card-header">
        <div class="subtabs">
          <button class="subtab-btn ${state.todoTrack === "project" ? "active" : ""}" data-act="todo-track" data-track="project">当前项目 (${counts.project})</button>
          <button class="subtab-btn ${state.todoTrack === "work" ? "active" : ""}" data-act="todo-track" data-track="work">全局工作 (${counts.work})</button>
          <button class="subtab-btn ${state.todoTrack === "daily" ? "active" : ""}" data-act="todo-track" data-track="daily">日常清单 (${counts.daily})</button>
          <button class="subtab-btn ${state.todoTrack === "life" ? "active" : ""}" data-act="todo-track" data-track="life">个人生活 (${counts.life})</button>
          <button class="subtab-btn ${state.todoTrack === "archive" ? "active" : ""}" data-act="todo-track" data-track="archive">已归档 (${counts.archive})</button>
        </div>
        <div class="row">
          <button class="btn xs ${state.todoView === "quadrant" ? "primary" : ""}" data-act="todo-view" data-view="quadrant">四象限</button>
          <button class="btn xs ${state.todoView === "list" ? "primary" : ""}" data-act="todo-view" data-view="list">列表</button>
        </div>
      </div>
      ${
        state.todoTrack !== "archive"
          ? `<div class="row">
               <input class="input grow" id="todo-add-text" placeholder="添加跨会话持久化待办事项（自动随当前项目隔离）..." />
               <select class="select" id="todo-add-quad">
                 <option value="q1">Q1 重要紧急</option>
                 <option value="q2" selected>Q2 重要规划</option>
                 <option value="q3">Q3 常规紧急</option>
                 <option value="q4">Q4 长期观察</option>
               </select>
               <input class="input" type="date" id="todo-add-due" />
               <button class="btn primary sm" data-act="todo-add">${icon("plus", 12)} 添加</button>
             </div>`
          : ""
      }
    </div>
    ${bodyHtml}
  `;
}
