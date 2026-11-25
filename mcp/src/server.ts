import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './app.js';

let server: McpServer;
try {
  server = createServer();
} catch (error) {
  // Startup problems (a missing setting, unreadable game data) end the process at once,
  // before any tool is offered, so they cannot surface later as wrong answers.
  console.error(error instanceof Error ? `${error.name}: ${error.message}` : String(error));
  process.exit(1);
}
await server.connect(new StdioServerTransport());
