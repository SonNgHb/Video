"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const fluent_ffmpeg_1 = __importDefault(require("fluent-ffmpeg"));
const db_1 = __importStar(require("./db"));
function resolveUnpackedBinary(...parts) {
    const unpackedPath = path_1.default.join(process.resourcesPath, 'app.asar.unpacked', ...parts);
    return fs_1.default.existsSync(unpackedPath) ? unpackedPath : null;
}
function getFfmpegBinaryPath() {
    const unpacked = resolveUnpackedBinary('node_modules', 'ffmpeg-static', 'ffmpeg.exe');
    if (unpacked)
        return unpacked;
    try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        return require('ffmpeg-static');
    }
    catch {
        return path_1.default.join(__dirname, '..', 'node_modules', 'ffmpeg-static', 'ffmpeg.exe');
    }
}
function getFfprobeBinaryPath() {
    const platform = process.platform;
    const arch = process.arch;
    const binaryName = platform === 'win32' ? 'ffprobe.exe' : 'ffprobe';
    const unpacked = resolveUnpackedBinary('node_modules', 'ffprobe-static', 'bin', platform, arch, binaryName);
    if (unpacked)
        return unpacked;
    try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const ffprobe = require('ffprobe-static');
        return ffprobe.path;
    }
    catch {
        return path_1.default.join(__dirname, '..', 'node_modules', 'ffprobe-static', 'bin', platform, arch, binaryName);
    }
}
const ffmpegBinaryPath = getFfmpegBinaryPath();
const ffprobeBinaryPath = getFfprobeBinaryPath();
fluent_ffmpeg_1.default.setFfmpegPath(ffmpegBinaryPath);
fluent_ffmpeg_1.default.setFfprobePath(ffprobeBinaryPath);
function checkVideoCodec(filePath) {
    return new Promise((resolve, reject) => {
        fluent_ffmpeg_1.default.ffprobe(filePath, (err, metadata) => {
            if (err) {
                reject(err);
                return;
            }
            const videoStream = metadata.streams.find((stream) => stream.codec_type === 'video');
            const codec = videoStream?.codec_name || 'unknown';
            resolve({
                codec,
                isH264: codec === 'h264',
            });
        });
    });
}
// Phải gọi TRƯỚC app.whenReady để scheme được treat như secure origin
// (hỗ trợ fetch API, range requests cho video streaming)
function normalizeVideoPath(filePath) {
    const normalized = path_1.default.normalize(path_1.default.resolve(filePath));
    return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}
electron_1.protocol.registerSchemesAsPrivileged([
    {
        scheme: 'local-file',
        privileges: {
            secure: true,
            standard: true,
            stream: true,
            supportFetchAPI: true,
            corsEnabled: true,
            bypassCSP: true,
        },
    },
]);
function createWindow() {
    const win = new electron_1.BrowserWindow({
        width: 1400,
        height: 900,
        title: 'Video Vault',
        icon: path_1.default.join(__dirname, '../build/icon.ico'),
        webPreferences: {
            preload: path_1.default.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            webSecurity: false,
        },
    });
    const isDev = !electron_1.app.isPackaged;
    if (isDev) {
        win.loadURL('http://localhost:3000');
        win.webContents.openDevTools();
    }
    else {
        win.loadFile(path_1.default.join(__dirname, '../out/index.html'));
    }
}
electron_1.app.whenReady().then(() => {
    electron_1.protocol.handle('local-file', async (request) => {
        const url = new URL(request.url);
        let filePath = decodeURIComponent(url.pathname);
        if (filePath.startsWith('/')) {
            filePath = filePath.slice(1);
        }
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        return new Response(fs_1.default.createReadStream(filePath));
    });
    electron_1.ipcMain.handle('import-video', async () => {
        await db_1.prismaInit;
        const result = await electron_1.dialog.showOpenDialog({
            properties: ['openFile'],
            filters: [
                {
                    name: 'Videos',
                    extensions: ['mp4', 'mov', 'avi', 'mkv'],
                },
            ],
        });
        if (result.canceled) {
            return null;
        }
        const file = path_1.default.resolve(result.filePaths[0]);
        const selectedPathKey = normalizeVideoPath(file);
        const existingVideos = await db_1.default.video.findMany({
            select: { id: true, title: true, path: true },
        });
        const duplicate = existingVideos.find((video) => normalizeVideoPath(video.path) === selectedPathKey);
        if (duplicate) {
            return {
                success: false,
                duplicate: true,
                existingVideo: duplicate,
                message: `Video "${duplicate.title}" đã được import rồi.`,
            };
        }
        const codecInfo = await checkVideoCodec(file);
        if (!codecInfo.isH264) {
            return {
                success: false,
                codec: codecInfo.codec,
                message: `Video đang dùng codec ${codecInfo.codec}.App khuyên dùng MP4 H264.`,
            };
        }
        const title = file.split('\\').pop() || 'Unknown';
        const code = Math.random()
            .toString(36)
            .substring(2, 8)
            .toUpperCase();
        const video = await db_1.default.video.create({
            data: {
                code,
                title,
                path: file,
            },
        });
        return {
            success: true,
            video,
        };
    });
    electron_1.ipcMain.handle('save-recorded-video', async (_event, { buffer, filename, orderCode }) => {
        await db_1.prismaInit;
        const dir = path_1.default.join(electron_1.app.getPath('userData'), 'recordings');
        if (!fs_1.default.existsSync(dir))
            fs_1.default.mkdirSync(dir, { recursive: true });
        const filePath = path_1.default.join(dir, filename);
        fs_1.default.writeFileSync(filePath, Buffer.from(buffer));
        // Dùng orderCode làm code nếu có (mã vận đơn), ngược lại sinh ngẫu nhiên
        const code = orderCode
            ? orderCode
            : Math.random().toString(36).substring(2, 8).toUpperCase();
        const title = orderCode ? `${orderCode}.webm` : filename;
        try {
            const video = await db_1.default.video.create({
                data: { code, title, path: filePath },
            });
            return video;
        }
        catch {
            // Fallback nếu code bị trùng (cùng mã quét 2 lần)
            const fallbackCode = `${code}-${Date.now().toString(36).toUpperCase()}`;
            const video = await db_1.default.video.create({
                data: { code: fallbackCode, title, path: filePath },
            });
            return video;
        }
    });
    electron_1.ipcMain.handle('get-videos', async () => {
        await db_1.prismaInit;
        return db_1.default.video.findMany({ orderBy: { createdAt: 'desc' } });
    });
    electron_1.ipcMain.handle('rename-video', async (_event, { id, title }) => {
        await db_1.prismaInit;
        const nextTitle = title.trim();
        if (!nextTitle) {
            return { success: false, error: 'Video title is required' };
        }
        const video = await db_1.default.video.findUnique({ where: { id } });
        if (!video)
            return { success: false, error: 'Video not found' };
        const updated = await db_1.default.video.update({
            where: { id },
            data: { title: nextTitle },
        });
        return { success: true, video: updated };
    });
    electron_1.ipcMain.handle('open-data-folder', async () => {
        const userDataPath = electron_1.app.getPath('userData');
        const recordingsPath = path_1.default.join(userDataPath, 'recordings');
        // Đảm bảo thư mục tồn tại trước khi mở
        if (!fs_1.default.existsSync(recordingsPath)) {
            fs_1.default.mkdirSync(recordingsPath, { recursive: true });
        }
        const errorMessage = await electron_1.shell.openPath(recordingsPath);
        if (errorMessage) {
            // Nếu lỗi khi mở recordings (hiếm gặp), thử mở userData
            await electron_1.shell.openPath(userDataPath);
        }
        return recordingsPath;
    });
    electron_1.ipcMain.handle('delete-video', async (_event, { id, deleteFile }) => {
        await db_1.prismaInit;
        const video = await db_1.default.video.findUnique({ where: { id } });
        if (!video)
            return { success: false, error: 'Video not found' };
        // Xóa file vật lý nếu được yêu cầu và file tồn tại
        if (deleteFile && video.path && fs_1.default.existsSync(video.path)) {
            fs_1.default.unlinkSync(video.path);
        }
        await db_1.default.video.delete({ where: { id } });
        return { success: true };
    });
    createWindow();
});
