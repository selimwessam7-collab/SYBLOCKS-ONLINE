
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.get("/", (req, res) => {
  res.send("SYBLOCKS ONLINE SERVER IS RUNNING!");
});

const rooms = {};

io.on("connection", (socket) => {
  console.log("Player connected:", socket.id);

  socket.on("createRoom", (name, callback) => {
    let code;

    do {
      code = Math.random().toString(36)
        .substring(2, 8).toUpperCase();
    } while (rooms[code]);

    rooms[code] = {};

    rooms[code][socket.id] = {
      id: socket.id,
      name: String(name).slice(0, 20),
      position: { x: 0, y: 0, z: 0 }
    };

    socket.join(code);
    socket.data.room = code;

    callback?.({ ok: true, code });
  });

  socket.on("joinRoom", ({ code, name }, callback) => {
    code = String(code).toUpperCase();

    if (!rooms[code]) {
      return callback?.({
        ok: false,
        error: "Room not found"
      });
    }

    rooms[code][socket.id] = {
      id: socket.id,
      name: String(name).slice(0, 20),
      position: { x: 0, y: 0, z: 0 }
    };

    socket.join(code);
    socket.data.room = code;

    io.to(code).emit(
      "playersUpdate",
      Object.values(rooms[code])
    );

    callback?.({ ok: true, code });
  });

  socket.on("move", (position) => {
    const code = socket.data.room;
    if (!code || !rooms[code]?.[socket.id]) return;

    rooms[code][socket.id].position = {
      x: Number(position.x) || 0,
      y: Number(position.y) || 0,
      z: Number(position.z) || 0
    };

    socket.to(code).emit("playerMoved", {
      id: socket.id,
      position: rooms[code][socket.id].position
    });
  });

  socket.on("disconnect", () => {
    const code = socket.data.room;
    if (!code || !rooms[code]) return;

    delete rooms[code][socket.id];
    io.to(code).emit("playerLeft", socket.id);

    if (Object.keys(rooms[code]).length === 0) {
      delete rooms[code];
    }
  });
});

server.listen(process.env.PORT || 3000, () => {
  console.log("SYBLOCKS ONLINE READY!");
});
            
