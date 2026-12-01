// Explicit, one-shot HTTP MCP client for a coding agent. No persistent registration.
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [name = 'get_winter_state', input = '{}'] = process.argv.slice(2);
if (name === '--help') {
  console.log('Usage: node scripts/call-local-mcp.mjs [list | TOOL_NAME] [JSON_ARGUMENTS]\nDefaults: http://127.0.0.1:4180/mcp and .local/mcp/token\nOverrides: WINTER_MCP_URL, WINTER_MCP_TOKEN_FILE. No configuration is installed.');
  process.exit(0);
}

try {
  const args = JSON.parse(input);
  const tokenFile = process.env.WINTER_MCP_TOKEN_FILE || resolve(root, '.local/mcp/token');
  const token = (await readFile(tokenFile, 'utf8')).trim();
  const endpoint = process.env.WINTER_MCP_URL || 'http://127.0.0.1:4180/mcp';
  let id = 0;
  let protocol;
  async function rpc(method, params = {}, notification = false) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        ...(protocol ? { 'MCP-Protocol-Version': protocol } : {}),
      },
      body: JSON.stringify({ jsonrpc: '2.0', ...(notification ? {} : { id: ++id }), method, params }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`Local MCP returned HTTP ${response.status}. Check the endpoint, token file and running container.`);
    if (notification) return;
    const message = await response.json();
    if (message.error) throw new Error(message.error.message);
    if (message.result?.isError) throw new Error(message.result.content?.[0]?.text || 'The tool failed.');
    return message.result;
  }
  const initialized = await rpc('initialize', {
    protocolVersion: '2025-11-25',
    capabilities: {},
    clientInfo: { name: 'winter-explicit-http-client', version: '1.0' },
  });
  protocol = initialized.protocolVersion;
  await rpc('notifications/initialized', {}, true);
  const result = name === 'list'
    ? await rpc('tools/list')
    : await rpc('tools/call', { name, arguments: args });
  console.log(JSON.stringify(result.structuredContent ?? result, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Local MCP request failed.');
  process.exitCode = 1;
}
