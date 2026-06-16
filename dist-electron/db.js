"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.prismaInit = void 0;
const client_1 = require("@prisma/client");
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const electron_1 = require("electron");
const userDataPath = electron_1.app.getPath('userData');
const userDbPath = path_1.default.join(userDataPath, 'dev.db');
if (!fs_1.default.existsSync(userDataPath)) {
    fs_1.default.mkdirSync(userDataPath, { recursive: true });
}
process.env.DATABASE_URL = `file:${userDbPath}`;
const prisma = new client_1.PrismaClient();
const prismaInit = (async () => {
    try {
        await prisma.$connect();
        await prisma.$executeRaw `CREATE TABLE IF NOT EXISTS "Video" (
            "id" TEXT PRIMARY KEY NOT NULL,
            "code" TEXT NOT NULL UNIQUE,
            "title" TEXT NOT NULL,
            "path" TEXT NOT NULL,
            "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        )`;
    }
    catch (error) {
        throw error;
    }
})();
exports.prismaInit = prismaInit;
exports.default = prisma;
