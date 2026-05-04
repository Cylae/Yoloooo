const autocannon = require('autocannon');

const url = 'http://localhost:3000';
const passkey = '01c66eac1b02478604d5a53133288100';
const infoHash = '12345678901234567890';
const peerId = '12345678901234567890';

// Announce stress test
const announceInstance = autocannon({
  url: `${url}/${passkey}/announce?info_hash=${infoHash}&peer_id=${peerId}&port=6881&uploaded=100&downloaded=50`,
  connections: 50,
  pipelining: 1,
  duration: 10
});

announceInstance.on('done', (result) => {
  console.log('--- Announce Load Test ---');
  console.log(`Requests/sec: ${result.requests.average}`);
  console.log(`Latency (ms): ${result.latency.average}`);
  console.log(`Errors: ${result.errors}`);
  console.log(`2xx/3xx/4xx/5xx: ${result['2xx']} / ${result['3xx']} / ${result['4xx']} / ${result['5xx']}`);
});

// Register stress test (will mostly hit rate limits/validation errors, but tests DB locks)
const registerInstance = autocannon({
    url: `${url}/api/auth/register`,
    method: 'POST',
    body: JSON.stringify({ username: 'stress_user', password: 'password123', invite_code: 'invalid' }),
    headers: {
        'Content-type': 'application/json'
    },
    connections: 50,
    pipelining: 1,
    duration: 10
});

registerInstance.on('done', (result) => {
    console.log('\n--- Register Load Test ---');
    console.log(`Requests/sec: ${result.requests.average}`);
    console.log(`Latency (ms): ${result.latency.average}`);
    console.log(`Errors: ${result.errors}`);
    console.log(`2xx/3xx/4xx/5xx: ${result['2xx']} / ${result['3xx']} / ${result['4xx']} / ${result['5xx']}`);
});
