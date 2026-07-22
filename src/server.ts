import {DatabaseService} from "./config/database.js";
import * as http from "node:http";
import type {IncomingMessage, ServerResponse} from "node:http";

const PORT = 3000;

async function startServer() {

    try {
        const db = await DatabaseService.connect();

        const server = http.createServer((req: IncomingMessage, res: ServerResponse) => {
            res.writeHead(200, {'content-Type': 'application/json'});
            res.end(JSON.stringify({status: 'OK', service: 'RiderShare Engine API'}));

        })

        server.listen(PORT, () => {
            console.log(`Server running on ${PORT}`)
        });

        const shoutdown = async (signal: string) => {
            console.log(`Received ${signal}. Shutting down gracefully...`);
            server.close(async () => {
                await DatabaseService.disconnect();
                process.exit(0);
            });
        }

        process.on('SIGINT', () => shoutdown('SIGINT'));
        process.on('SIGTERM', () => shoutdown('SIGTERM'));

    }catch (error) {
        console.error("Failed to start server process: ", error);
        process.exit(0);

    }

}

startServer();