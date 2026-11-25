import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createServer } from '../../../src/app.js';

export interface ToolAnswer {
  isError: boolean;
  text: string;
  data: Record<string, unknown>;
}

/** An MCP client connected in memory to a server built from the given settings. */
export async function connect(env: Record<string, string>): Promise<{
  call: (name: string, args?: Record<string, unknown>) => Promise<ToolAnswer>;
  listTools: () => Promise<string[]>;
  close: () => Promise<void>;
}> {
  const server = createServer(env);
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'test', version: '0' });
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return {
    call: async (name, args = {}) => {
      const result = await client.callTool({ name, arguments: args });
      const content = result.content as { type: string; text?: string }[];
      return {
        isError: result.isError === true,
        text: content.map((c) => c.text ?? '').join('\n'),
        data: (result.structuredContent ?? {}) as Record<string, unknown>,
      };
    },
    listTools: async () => (await client.listTools()).tools.map((t) => t.name),
    close: async () => {
      await client.close();
      await server.close();
    },
  };
}
