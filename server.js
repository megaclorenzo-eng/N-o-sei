const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(express.static(path.join(__dirname, 'public')));

// ─── Game Data ────────────────────────────────────────────────────────────────
const POKEMON_DATA = {
  1:  { name:'Bulbasaur',  type:'Grass',  hp:45, atk:49, def:49, rarity:'common',   evo:2,  evoLv:16 },
  2:  { name:'Ivysaur',    type:'Grass',  hp:60, atk:62, def:63, rarity:'uncommon', evo:3,  evoLv:32 },
  3:  { name:'Venusaur',   type:'Grass',  hp:80, atk:82, def:83, rarity:'rare',     evo:null },
  4:  { name:'Charmander', type:'Fire',   hp:39, atk:52, def:43, rarity:'common',   evo:5,  evoLv:16 },
  5:  { name:'Charmeleon', type:'Fire',   hp:58, atk:64, def:58, rarity:'uncommon', evo:6,  evoLv:36 },
  6:  { name:'Charizard',  type:'Fire',   hp:78, atk:84, def:78, rarity:'rare',     evo:null },
  7:  { name:'Squirtle',   type:'Water',  hp:44, atk:48, def:65, rarity:'common',   evo:8,  evoLv:16 },
  8:  { name:'Wartortle',  type:'Water',  hp:59, atk:63, def:80, rarity:'uncommon', evo:9,  evoLv:36 },
  9:  { name:'Blastoise',  type:'Water',  hp:79, atk:83, def:100,rarity:'rare',     evo:null },
  25: { name:'Pikachu',    type:'Electric',hp:35,atk:55, def:40, rarity:'uncommon', evo:26, evoLv:22 },
  26: { name:'Raichu',     type:'Electric',hp:60,atk:90, def:55, rarity:'rare',     evo:null },
  39: { name:'Jigglypuff', type:'Normal', hp:115,atk:45,def:20,  rarity:'common',   evo:40, evoLv:30 },
  40: { name:'Wigglytuff', type:'Normal', hp:140,atk:70,def:45,  rarity:'uncommon', evo:null },
  52: { name:'Meowth',     type:'Normal', hp:40, atk:45, def:35, rarity:'common',   evo:53, evoLv:28 },
  53: { name:'Persian',    type:'Normal', hp:65, atk:70, def:60, rarity:'uncommon', evo:null },
  54: { name:'Psyduck',    type:'Water',  hp:50, atk:52, def:48, rarity:'common',   evo:55, evoLv:33 },
  55: { name:'Golduck',    type:'Water',  hp:80, atk:82, def:78, rarity:'uncommon', evo:null },
  63: { name:'Abra',       type:'Psychic',hp:25, atk:20, def:15, rarity:'uncommon', evo:64, evoLv:16 },
  64: { name:'Kadabra',    type:'Psychic',hp:40, atk:35, def:30, rarity:'rare',     evo:65, evoLv:36 },
  65: { name:'Alakazam',   type:'Psychic',hp:55, atk:50, def:45, rarity:'epic',     evo:null },
  94: { name:'Gengar',     type:'Ghost',  hp:60, atk:65, def:60, rarity:'rare',     evo:null },
  130:{ name:'Gyarados',   type:'Water',  hp:95, atk:125,def:79, rarity:'epic',     evo:null },
  131:{ name:'Lapras',     type:'Water',  hp:130,atk:85, def:80, rarity:'rare',     evo:null },
  143:{ name:'Snorlax',    type:'Normal', hp:160,atk:110,def:65, rarity:'rare',     evo:null },
  147:{ name:'Dratini',    type:'Dragon', hp:41, atk:64, def:45, rarity:'uncommon', evo:148,evoLv:30 },
  148:{ name:'Dragonair',  type:'Dragon', hp:61, atk:84, def:65, rarity:'rare',     evo:149,evoLv:55 },
  149:{ name:'Dragonite',  type:'Dragon', hp:91, atk:134,def:95, rarity:'epic',     evo:null },
  150:{ name:'Mewtwo',     type:'Psychic',hp:106,atk:110,def:90, rarity:'legendary',evo:null },
};
const WILD_POOL = [1,4,7,25,39,52,54,63,94,147];
const STARTER_IDS = [1,4,7,25];

const SHOP_ITEMS = [
  { id:'pokeball',    name:'Poké Ball',     cost:50,  effect:'capture',  value:1.0 },
  { id:'greatball',   name:'Great Ball',    cost:100, effect:'capture',  value:1.5 },
  { id:'ultraball',   name:'Ultra Ball',    cost:200, effect:'capture',  value:2.0 },
  { id:'potion',      name:'Potion',        cost:80,  effect:'heal',     value:20  },
  { id:'superpotion', name:'Super Potion',  cost:150, effect:'heal',     value:50  },
  { id:'xpboost',     name:'XP Boost',      cost:120, effect:'xpboost',  value:2.0 },
];

// ─── Room & Player State ──────────────────────────────────────────────────────
const rooms = {};   // roomCode -> room
const players = {}; // socketId -> player

function makeRoomCode() {
  return Math.random().toString(36).substr(2,6).toUpperCase();
}

function createPlayer(socketId, name, starterId) {
  const base = POKEMON_DATA[starterId];
  return {
    id: socketId,
    name,
    coins: 200,
    items: { pokeball:3, potion:2 },
    pokemon: [{
      id: starterId,
      name: base.name,
      level: 5,
      xp: 0,
      maxHp: base.hp + 10,
      currentHp: base.hp + 10,
      atk: base.atk,
      def: base.def,
    }],
    activePokemonIndex: 0,
    inBattle: false,
    battleData: null,
  };
}

function spawnWild(level=5) {
  const id = WILD_POOL[Math.floor(Math.random()*WILD_POOL.length)];
  const base = POKEMON_DATA[id];
  const hp = base.hp + level*2;
  return {
    id, name: base.name, level,
    maxHp: hp, currentHp: hp,
    atk: base.atk + level, def: base.def + level,
    rarity: base.rarity,
  };
}

function calcDamage(atk, def) {
  const base = Math.max(1, Math.floor((atk / def) * 10) + Math.floor(Math.random()*6));
  return base;
}

function xpForLevel(lv) { return lv * lv * 10; }

function gainXp(player, amount) {
  const pk = player.pokemon[player.activePokemonIndex];
  pk.xp += amount;
  const needed = xpForLevel(pk.level);
  let leveled = false;
  while (pk.xp >= xpForLevel(pk.level)) {
    pk.xp -= xpForLevel(pk.level);
    pk.level++;
    pk.maxHp += 3; pk.currentHp = Math.min(pk.currentHp+3, pk.maxHp);
    pk.atk += 2; pk.def += 1;
    leveled = true;
    // check evolution
    const base = POKEMON_DATA[pk.id];
    if (base.evo && pk.level >= base.evoLv) {
      const evoData = POKEMON_DATA[base.evo];
      pk.id = base.evo;
      pk.name = evoData.name;
      return { leveled, evolved: true, newName: evoData.name };
    }
  }
  return { leveled, evolved: false };
}

function captureChance(wild, damageDone, ballMult) {
  const rarityMod = { common:0.6, uncommon:0.4, rare:0.2, epic:0.08, legendary:0.02 };
  const hpRatio = 1 - (wild.currentHp / wild.maxHp);
  const base = (rarityMod[wild.rarity] || 0.3) + hpRatio * 0.3;
  return Math.min(0.95, base * ballMult);
}

// ─── Socket Events ────────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log('connect', socket.id);

  socket.on('register', ({ name, starterId }) => {
    players[socket.id] = createPlayer(socket.id, name, starterId);
    socket.emit('registered', { player: players[socket.id] });
  });

  socket.on('createRoom', () => {
    const code = makeRoomCode();
    rooms[code] = { code, players: [socket.id], started: false, host: socket.id };
    socket.join(code);
    players[socket.id].roomCode = code;
    socket.emit('roomCreated', { code });
    io.to(code).emit('roomUpdate', getRoomInfo(code));
  });

  socket.on('joinRoom', ({ code }) => {
    const room = rooms[code];
    if (!room) return socket.emit('error', 'Room not found');
    if (room.players.length >= 8) return socket.emit('error', 'Room full');
    room.players.push(socket.id);
    socket.join(code);
    players[socket.id].roomCode = code;
    io.to(code).emit('roomUpdate', getRoomInfo(code));
    socket.emit('joinedRoom', { code });
  });

  socket.on('startGame', () => {
    const p = players[socket.id];
    if (!p) return;
    const room = rooms[p.roomCode];
    if (!room || room.host !== socket.id) return;
    room.started = true;
    io.to(room.code).emit('gameStarted');
  });

  // ── Wild encounter ──
  socket.on('requestWild', () => {
    const p = players[socket.id];
    if (!p) return;
    const wild = spawnWild(p.pokemon[0].level);
    p.battleData = { type:'wild', wild, damageDone:0, fled:false };
    p.inBattle = true;
    socket.emit('wildEncounter', { wild });
  });

  socket.on('battleAction', ({ action, item }) => {
    const p = players[socket.id];
    if (!p || !p.inBattle) return;
    const bd = p.battleData;
    const pk = p.pokemon[p.activePokemonIndex];
    const wild = bd.wild;
    let result = { action, messages:[] };

    if (action === 'attack') {
      const dmg = calcDamage(pk.atk, wild.def);
      wild.currentHp = Math.max(0, wild.currentHp - dmg);
      bd.damageDone += dmg;
      result.messages.push(`${pk.name} dealt ${dmg} damage!`);
      if (wild.currentHp <= 0) {
        const xpGain = wild.level * 15;
        const { leveled, evolved, newName } = gainXp(p, xpGain);
        p.coins += wild.level * 5;
        p.inBattle = false;
        result.messages.push(`Wild ${wild.name} fainted! +${xpGain} XP, +${wild.level*5} coins`);
        if (leveled) result.messages.push(`${pk.name} leveled up to ${pk.level}!`);
        if (evolved) result.messages.push(`${pk.name} evolved into ${newName}!`);
        result.victory = true;
      } else {
        // Wild attacks back
        const wDmg = calcDamage(wild.atk, pk.def);
        pk.currentHp = Math.max(0, pk.currentHp - wDmg);
        result.messages.push(`Wild ${wild.name} dealt ${wDmg} damage!`);
        if (pk.currentHp <= 0) {
          p.inBattle = false;
          result.messages.push(`${pk.name} fainted!`);
          result.defeat = true;
        }
      }
    } else if (action === 'capture') {
      const ballMult = item === 'greatball' ? 1.5 : item === 'ultraball' ? 2.0 : 1.0;
      if (!p.items[item || 'pokeball'] || p.items[item || 'pokeball'] <= 0) {
        result.messages.push('No balls left!');
      } else {
        p.items[item || 'pokeball']--;
        const chance = captureChance(wild, bd.damageDone, ballMult);
        if (Math.random() < chance) {
          const base = POKEMON_DATA[wild.id];
          p.pokemon.push({ id:wild.id, name:wild.name, level:wild.level, xp:0,
            maxHp:wild.maxHp, currentHp:wild.currentHp,
            atk:base.atk+wild.level, def:base.def+wild.level });
          p.inBattle = false;
          result.messages.push(`Gotcha! ${wild.name} was caught!`);
          result.caught = true;
        } else {
          result.messages.push(`${wild.name} broke free!`);
          const wDmg = calcDamage(wild.atk, pk.def);
          pk.currentHp = Math.max(0, pk.currentHp - wDmg);
          result.messages.push(`Wild ${wild.name} dealt ${wDmg} damage!`);
        }
      }
    } else if (action === 'flee') {
      p.inBattle = false;
      result.messages.push('Got away safely!');
      result.fled = true;
    }

    result.player = p;
    result.wild = bd.wild;
    socket.emit('battleResult', result);
  });

  // ── Shop ──
  socket.on('buyItem', ({ itemId }) => {
    const p = players[socket.id];
    const item = SHOP_ITEMS.find(i => i.id === itemId);
    if (!p || !item) return;
    if (p.coins < item.cost) return socket.emit('shopResult', { error:'Not enough coins' });
    p.coins -= item.cost;
    if (item.effect === 'capture') {
      p.items[item.id] = (p.items[item.id] || 0) + 1;
    } else if (item.effect === 'heal') {
      const pk = p.pokemon[p.activePokemonIndex];
      pk.currentHp = Math.min(pk.maxHp, pk.currentHp + item.value);
    } else if (item.effect === 'xpboost') {
      gainXp(p, 100);
    }
    socket.emit('shopResult', { success:true, player:p });
  });

  // ── PvP ──
  socket.on('challengePlayer', ({ targetId }) => {
    const challenger = players[socket.id];
    const target = players[targetId];
    if (!challenger || !target || target.inBattle) return;
    io.to(targetId).emit('pvpChallenge', { challengerId: socket.id, challengerName: challenger.name });
  });

  socket.on('acceptPvp', ({ challengerId }) => {
    const p1 = players[challengerId];
    const p2 = players[socket.id];
    if (!p1 || !p2) return;
    p1.inBattle = p2.inBattle = true;
    p1.battleData = { type:'pvp', opponentId: socket.id };
    p2.battleData = { type:'pvp', opponentId: challengerId };
    io.to(challengerId).emit('pvpStart', { opponent: { name:p2.name, pokemon: p2.pokemon[p2.activePokemonIndex] } });
    socket.emit('pvpStart', { opponent: { name:p1.name, pokemon: p1.pokemon[p1.activePokemonIndex] } });
  });

  socket.on('pvpAction', ({ action }) => {
    const p = players[socket.id];
    if (!p || !p.inBattle || p.battleData.type !== 'pvp') return;
    const opp = players[p.battleData.opponentId];
    if (!opp) return;
    const myPk = p.pokemon[p.activePokemonIndex];
    const oppPk = opp.pokemon[opp.activePokemonIndex];

    const dmg = calcDamage(myPk.atk, oppPk.def);
    oppPk.currentHp = Math.max(0, oppPk.currentHp - dmg);

    if (oppPk.currentHp <= 0) {
      p.inBattle = false; opp.inBattle = false;
      p.coins += 100;
      const { leveled } = gainXp(p, 50);
      socket.emit('pvpResult', { won:true, messages:[`${myPk.name} dealt ${dmg} damage!`, 'You won! +100 coins, +50 XP'], player:p });
      io.to(opp.id).emit('pvpResult', { won:false, messages:[`${myPk.name} dealt ${dmg} damage!`, 'You lost!'], player:opp });
    } else {
      socket.emit('pvpUpdate', { myPk, oppPk, message:`${myPk.name} dealt ${dmg} damage!` });
      io.to(opp.id).emit('pvpUpdate', { myPk:oppPk, oppPk:myPk, message:`${p.name}'s ${myPk.name} dealt ${dmg} damage!` });
    }
  });

  socket.on('getPlayerState', () => {
    const p = players[socket.id];
    if (p) socket.emit('playerState', p);
  });

  socket.on('disconnect', () => {
    const p = players[socket.id];
    if (p && p.roomCode && rooms[p.roomCode]) {
      const room = rooms[p.roomCode];
      room.players = room.players.filter(id => id !== socket.id);
      if (room.players.length === 0) delete rooms[p.roomCode];
      else io.to(p.roomCode).emit('roomUpdate', getRoomInfo(p.roomCode));
    }
    delete players[socket.id];
  });
});

function getRoomInfo(code) {
  const room = rooms[code];
  if (!room) return null;
  return {
    code: room.code,
    host: room.host,
    started: room.started,
    players: room.players.map(id => ({
      id, name: players[id]?.name || 'Unknown',
      pokemon: players[id]?.pokemon[0]?.name || '?'
    }))
  };
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
