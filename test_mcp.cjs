#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

async function testMCP() {
  return new Promise((resolve, reject) => {
    const mcpServer = spawn('node', ['dist/mcp-server.js', '--transport', 'stdio'], {
      cwd: '/Volumes/CORSAIR/data/webapp/dev/Naverfinace_crawl',
      stdio: ['pipe', 'pipe', 'pipe']
    });

    let output = '';
    let errorOutput = '';

    mcpServer.stdout.on('data', (data) => {
      output += data.toString();
    });

    mcpServer.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    mcpServer.on('close', (code) => {
      if (code === 0) {
        resolve({ output, errorOutput });
      } else {
        reject(new Error(`MCP server exited with code ${code}`));
      }
    });

    // Send MCP request for KOSDAQ stocks
    const request = {
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: 'crawl_popular_stocks',
        arguments: { sosok: '1' }
      }
    };

    // Wait a bit for server to start, then send request
    setTimeout(() => {
      mcpServer.stdin.write(JSON.stringify(request) + '\n');

      // Close stdin after a delay to let the server process the request
      setTimeout(() => {
        mcpServer.stdin.end();
      }, 1000);
    }, 1000);
  });
}

testMCP()
  .then(({ output, errorOutput }) => {
    console.log('=== MCP SERVER OUTPUT ===');
    console.log(output);
    console.log('=== ERROR OUTPUT ===');
    console.log(errorOutput);

    // Try to extract JSON response
    const lines = output.split('\n');
    for (const line of lines) {
      if (line.trim().startsWith('{') && line.includes('jsonrpc')) {
        try {
          const response = JSON.parse(line.trim());
          console.log('=== PARSED RESPONSE ===');
          console.log(JSON.stringify(response, null, 2));
        } catch (e) {
          console.log('Failed to parse line as JSON:', line);
        }
      }
    }
  })
  .catch(error => {
    console.error('Test failed:', error);
  });
