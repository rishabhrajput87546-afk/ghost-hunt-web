const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static('public'));
app.use('/vendor/three', express.static('node_modules/three/build'));
const rooms = new Map();
const GHOSTS = ['Rishabh','Lucky','Durgesh','Avinash','Ayush Ujj'];
function roomState(code) {
  if (!rooms.has(code)) rooms.set(code, {
    players: {},
    ghosts: GHOSTS.map((name,i)=>({
      id:i,
      name,
      x:(i-2)*5,
      z:-9-(i%2)*4,
      active:true
    }))
  });
  return rooms.get(code);
}
io.on('connection', socket => {
  socket.on('join', ({room, name}) => {
    room = String(room || 'HAUNT').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8) || 'HAUNT';
    const state = roomState(room);
    socket.join(room);
    socket.data.room = room;
    state.players[socket.id] = {
      id:socket.id,
      name:String(name||'Player').replace(/[<>&]/g,'').trim().slice(0,16)||'Player',
      x:0,
      z:4,
      rot:0
    };
    socket.emit('joined',{
      room,
      id:socket.id,
      ghosts:state.ghosts,
      players:Object.values(state.players)
    });
    io.to(room).emit('players',Object.values(state.players));
  });
  socket.on('move', p => {
    const room=socket.data.room, state=rooms.get(room); if(!state || !state.players[socket.id]) return;
    const x=Math.max(-17,Math.min(17,Number(p.x)||0)), z=Math.max(-17,Math.min(17,Number(p.z)||0));
    state.players[socket.id]={...state.players[socket.id],x,z,rot:Number(p.rot)||0};
    socket.to(room).emit('playerMoved',state.players[socket.id]);
  });
  socket.on('evidence', ({ghostId}) => {
    const room=socket.data.room, state=rooms.get(room); if(!state) return;
    const g=state.ghosts.find(x=>x.id===ghostId);
    if(g && g.active) {
      g.active=false;
      io.to(room).emit('ghostFound',{ghostId,name:g.name});
      if(state.ghosts.every(x=>!x.active)) io.to(room).emit('roundWon');
    }
  });
  socket.on('disconnect',()=>{
    const room=socket.data.room, state=rooms.get(room); if(!state) return;
    delete state.players[socket.id]; io.to(room).emit('players',Object.values(state.players));
    if(!Object.keys(state.players).length) rooms.delete(room);
  });
});
const port=process.env.PORT||3000;
server.listen(port,()=>console.log(`Ghost Hunt running on ${port}`));
