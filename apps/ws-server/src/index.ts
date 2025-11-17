import 'dotenv/config';
import { WebSocketServer } from "ws";
import { prismaClient } from "@repo/db/client";
import { join } from "path";

// Load .env from packages/prisma
require('dotenv').config({ path: join(__dirname, '../../..', 'packages', 'prisma', '.env') });

const wss = new WebSocketServer({ port: 3002 });

console.log("WS server started on ws://localhost:3002");

wss.on("connection", async (socket) => {
  const user = await prismaClient.users.create({
    data: {
      username: Math.random().toString(),
      password: Math.random().toString()
    }
  });

  socket.send("hi there you are connected to the server");
});
