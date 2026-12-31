// A stand-in for OpenRouter, so the end-to-end tests never call a real model. It follows a script, not a model:
// it knows the two requests the tests make.
import { createServer } from 'node:http';

const port = Number(process.argv[2]);

const call = (name, args) => ({
  role: 'assistant',
  content: null,
  tool_calls: [{ id: `call-${name}`, type: 'function', function: { name, arguments: JSON.stringify(args) } }],
});
const says = (content) => ({ role: 'assistant', content });

function reply(messages) {
  const asked = messages.findLast((message) => message.role === 'user').content;
  const move = asked.match(/^Move (.+) to (\w+)$/);
  const last = messages.at(-1);
  if (last.role === 'user') {
    if (move) return call('list_deals', {});
    if (asked.includes('going cold')) return call('get_going_cold', {});
    return says('I can only answer the questions in my script.');
  }
  const calls = messages.flatMap((message) => message.tool_calls ?? []);
  const { name } = calls.find((made) => made.id === last.tool_call_id).function;
  if (name === 'get_going_cold') {
    const cold = JSON.parse(last.content).deals.map((deal) => deal.name);
    return says(`Going cold: ${cold.join(', ')}.`);
  }
  if (name === 'list_deals') {
    const deal = JSON.parse(last.content).find((row) => row.name === move[1]);
    return call('move_deal', { id: deal.id, stage: move[2].toLowerCase() });
  }
  return says('The deal is in its new stage.');
}

createServer((request, response) => {
  let body = '';
  request.on('data', (chunk) => (body += chunk));
  request.on('end', () => {
    response.writeHead(200, { 'Content-Type': 'application/json' });
    const answer = request.method === 'POST' ? { choices: [{ message: reply(JSON.parse(body).messages) }] } : {};
    response.end(JSON.stringify(answer));
  });
}).listen(port, '127.0.0.1');
