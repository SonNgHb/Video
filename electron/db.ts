import { PrismaClient } from '@prisma/client';
import path from 'path';
import fs from 'fs';
import { app } from 'electron';

const userDataPath = app.getPath('userData');
const userDbPath = path.join(userDataPath, 'dev.db');

if (!fs.existsSync(userDataPath)) {
    fs.mkdirSync(userDataPath, { recursive: true });
}

process.env.DATABASE_URL = `file:${userDbPath}`;

const prisma = new PrismaClient();

const prismaInit = (async () => {
    try {
        await prisma.$connect();
        await prisma.$executeRaw`CREATE TABLE IF NOT EXISTS "Video" (
            "id" TEXT PRIMARY KEY NOT NULL,
            "code" TEXT NOT NULL UNIQUE,
            "title" TEXT NOT NULL,
            "path" TEXT NOT NULL,
            "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        )`;
    } catch (error) {
        throw error;
    }
})();

export { prismaInit };
export default prisma;