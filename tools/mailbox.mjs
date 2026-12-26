// A server that receives the emails of the development stack and sends nothing. The last one of an address
// is at http://localhost:9001/<address>.
import { createServer as createWebServer } from "node:http";
import { createServer } from "node:net";

const emails = new Map();

/** The text of a message whose body is in quoted-printable. */
function textOf(message) {
  const body = message.slice(message.indexOf("\r\n\r\n") + 4).replace(/=\r\n/g, "");
  return decodeURIComponent(body.replace(/%/g, "%25").replace(/=([0-9A-F]{2})/g, "%$1"));
}

createServer((socket) => {
  const say = (line) => socket.write(`${line}\r\n`);
  let recipient = "";
  let received = "";
  let inMessage = false;
  socket.setEncoding("utf8");
  socket.on("error", () => {});
  socket.on("data", (chunk) => {
    received += chunk;
    for (;;) {
      const mark = inMessage ? "\r\n.\r\n" : "\r\n";
      const end = received.indexOf(mark);
      if (end < 0) return;
      const content = received.slice(0, end);
      received = received.slice(end + mark.length);
      if (inMessage) emails.set(recipient, textOf(content));
      const command = inMessage ? "" : content.slice(0, 4).toUpperCase();
      if (command === "RCPT") recipient = /<(.*)>/.exec(content)?.[1] ?? "";
      inMessage = command === "DATA";
      say(inMessage ? "354 Go on" : command === "QUIT" ? "221 Bye" : "250 OK");
    }
  });
  say("220 mailbox");
}).listen(2525);

createWebServer(({ url }, response) => {
  const email = emails.get(decodeURIComponent(url.slice(1)));
  response.writeHead(email ? 200 : 404, { "Content-Type": "text/plain; charset=utf-8" }).end(email);
}).listen(9001);
