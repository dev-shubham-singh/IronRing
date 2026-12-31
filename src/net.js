/* online play: peer-to-peer (PeerJS) lockstep. both sides run the same game and only swap button presses */
import { Peer } from 'peerjs';
const PREFIX = 'ironring-v2-';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function createLink(h) {
  let peer = null, conn = null, timer = null, heard = 0;
  const link = {
    get open() { return !!conn?.open; },
    send(m) { if (conn?.open) conn.send(m); },
    close() { clearInterval(timer); const p = peer; peer = conn = null; p?.destroy(); },
    host() {
      const code = Array.from({ length: 5 }, () => ABC[Math.random() * ABC.length | 0]).join('');
      start(PREFIX + code, () => { h.status('Waiting for your friend…'); h.code(code); });
      peer.on('connection', c => { if (conn) return c.on('open', () => c.close()); wire(c); });
    },
    join(code) {
      code = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (code.length !== 5) return h.status('Enter the 5-letter room code.');
      start(undefined, () => { h.status('Connecting…'); wire(peer.connect(PREFIX + code, { reliable: true })); });
    },
  };
  function start(id, ready) {
    link.close();
    h.status('Contacting server…');
    peer = new Peer(id, window.PEER_OPTS || {});
    const mine = peer;
    peer.on('open', ready);
    peer.on('error', e => {
      if (peer !== mine) return;
      if (e.type === 'peer-unavailable') h.status('No room with that code. Check it and try again.');
      else if (!conn?.open) h.status('Could not connect (' + e.type + '). Check your internet and try again.');
    });
  }
  function wire(c) {
    conn = c;
    const slow = setTimeout(() => { if (!c.open && conn === c) h.status('This network is blocking the direct connection. Try the same Wi-Fi or another network.'); }, 12000);
    c.on('open', () => {
      clearTimeout(slow); heard = Date.now();
      timer = setInterval(() => { link.send({ t: 'ping', at: Date.now() }); if (Date.now() - heard > 12000) lost(); }, 1000);
      h.open();
    });
    c.on('data', m => {
      heard = Date.now();
      if (m.t === 'ping') link.send({ t: 'pong', at: m.at });
      else if (m.t === 'pong') link.rtt = Date.now() - m.at;
      else h.data(m);
    });
    c.on('close', lost);
  }
  function lost() { if (!conn) return; link.close(); h.lost(); }
  return link;
}
