export interface HostContext {
  theme?: "light" | "dark";
  styles?: {
    variables?: Record<string, string>;
  };
  displayMode?: string;
  locale?: string;
}

export interface HostCapabilities {
  serverTools?: unknown;
  message?: unknown;
  updateModelContext?: unknown;
  openLinks?: unknown;
}

export interface ToolResultPayload {
  content?: Array<{ type: string; text?: string }>;
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
}

export declare class App {
  constructor(
    info: { name: string; version: string },
    capabilities: Record<string, unknown>,
  );
  ontoolinput?: (input: { arguments?: Record<string, unknown> }) => void;
  ontoolresult?: (result: ToolResultPayload) => void;
  ontoolcancelled?: () => void;
  onhostcontextchanged?: (ctx: HostContext) => void;
  connect(): Promise<void>;
  getHostContext(): HostContext | undefined;
  getHostCapabilities(): HostCapabilities | undefined;
  callServerTool(req: {
    name: string;
    arguments?: Record<string, unknown>;
  }): Promise<ToolResultPayload>;
  sendMessage(req: {
    role?: string;
    content: Array<{ type: "text"; text: string }>;
  }): Promise<unknown>;
  request<T = unknown>(
    req: { method: string; params?: Record<string, unknown> },
    schema?: unknown,
  ): Promise<T>;
}

export declare function applyDocumentTheme(theme: "light" | "dark"): void;
export declare function applyHostStyleVariables(vars: Record<string, string>): void;
