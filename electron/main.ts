import { app, BrowserWindow, ipcMain, dialog, protocol, shell } from 'electron'
import path from 'path'
import fs from 'fs'

import ffmpeg from 'fluent-ffmpeg'
import prisma, { prismaInit } from './db'

function resolveUnpackedBinary(...parts: string[]) {
    const unpackedPath = path.join(process.resourcesPath, 'app.asar.unpacked', ...parts)
    return fs.existsSync(unpackedPath) ? unpackedPath : null
}

function getFfmpegBinaryPath() {
    const unpacked = resolveUnpackedBinary('node_modules', 'ffmpeg-static', 'ffmpeg.exe')
    if (unpacked) return unpacked
    try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        return require('ffmpeg-static') as string
    } catch {
        return path.join(__dirname, '..', 'node_modules', 'ffmpeg-static', 'ffmpeg.exe')
    }
}

function getFfprobeBinaryPath() {
    const platform = process.platform
    const arch = process.arch
    const binaryName = platform === 'win32' ? 'ffprobe.exe' : 'ffprobe'
    const unpacked = resolveUnpackedBinary('node_modules', 'ffprobe-static', 'bin', platform, arch, binaryName)
    if (unpacked) return unpacked
    try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const ffprobe = require('ffprobe-static')
        return ffprobe.path as string
    } catch {
        return path.join(__dirname, '..', 'node_modules', 'ffprobe-static', 'bin', platform, arch, binaryName)
    }
}

const ffmpegBinaryPath = getFfmpegBinaryPath()
const ffprobeBinaryPath = getFfprobeBinaryPath()

ffmpeg.setFfmpegPath(ffmpegBinaryPath)
ffmpeg.setFfprobePath(ffprobeBinaryPath)

function checkVideoCodec(filePath: string): Promise<{
    codec: string
    isH264: boolean
}> {
    return new Promise((resolve, reject) => {
        ffmpeg.ffprobe(filePath, (err, metadata) => {
            if (err) {
                reject(err)
                return
            }

            const videoStream = metadata.streams.find(
                (stream) => stream.codec_type === 'video'
            )

            const codec = videoStream?.codec_name || 'unknown'

            resolve({
                codec,
                isH264: codec === 'h264',
            })
        })
    })
}

// Phải gọi TRƯỚC app.whenReady để scheme được treat như secure origin
// (hỗ trợ fetch API, range requests cho video streaming)
function normalizeVideoPath(filePath: string) {
    const normalized = path.normalize(path.resolve(filePath))
    return process.platform === 'win32' ? normalized.toLowerCase() : normalized
}

protocol.registerSchemesAsPrivileged([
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
])

function createWindow() {
    const win = new BrowserWindow({
        width: 1400,
        height: 900,
        title: 'Video Vault',
        icon: path.join(__dirname, '../build/icon.ico'),
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            webSecurity: false,
        },
    })
    const isDev = !app.isPackaged
    if (isDev) {
        win.loadURL('http://localhost:3000')
        win.webContents.openDevTools()
    } else {
        win.loadFile(path.join(__dirname, '../out/index.html'))
    }
}

app.whenReady().then(() => {
    protocol.handle('local-file', async (request) => {
        const url = new URL(request.url)

        let filePath = decodeURIComponent(url.pathname)

        if (filePath.startsWith('/')) {
            filePath = filePath.slice(1)
        }

        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        return new Response(fs.createReadStream(filePath))
    })

    ipcMain.handle('import-video', async () => {
        await prismaInit;
        const result = await dialog.showOpenDialog({
            properties: ['openFile'],
            filters: [
                {
                    name: 'Videos',
                    extensions: ['mp4', 'mov', 'avi', 'mkv'],
                },
            ],
        })

        if (result.canceled) {
            return null
        }

        const file = path.resolve(result.filePaths[0])
        const selectedPathKey = normalizeVideoPath(file)
        const existingVideos = await prisma.video.findMany({
            select: { id: true, title: true, path: true },
        })
        const duplicate = existingVideos.find(
            (video) => normalizeVideoPath(video.path) === selectedPathKey
        )

        if (duplicate) {
            return {
                success: false,
                duplicate: true,
                existingVideo: duplicate,
                message: `Video "${duplicate.title}" đã được import rồi.`,
            }
        }

        const codecInfo = await checkVideoCodec(file)

        if (!codecInfo.isH264) {
            return {
                success: false,
                codec: codecInfo.codec,
                message: `Video đang dùng codec ${codecInfo.codec}.App khuyên dùng MP4 H264.`,
            }
        }

        const title = file.split('\\').pop() || 'Unknown'

        const code = Math.random()
            .toString(36)
            .substring(2, 8)
            .toUpperCase()

        const video = await prisma.video.create({
            data: {
                code,
                title,
                path: file,
            },
        })

        return {
            success: true,
            video,
        }
    })

    ipcMain.handle('save-recorded-video', async (_event, { buffer, filename, orderCode }: { buffer: ArrayBuffer; filename: string; orderCode?: string }) => {
        await prismaInit;
        const dir = path.join(app.getPath('userData'), 'recordings')
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })

        const filePath = path.join(dir, filename)
        fs.writeFileSync(filePath, Buffer.from(buffer))

        // Dùng orderCode làm code nếu có (mã vận đơn), ngược lại sinh ngẫu nhiên
        const code = orderCode
            ? orderCode
            : Math.random().toString(36).substring(2, 8).toUpperCase()

        const title = orderCode ? `${orderCode}.webm` : filename

        try {
            const video = await prisma.video.create({
                data: { code, title, path: filePath },
            })
            return video
        } catch {
            // Fallback nếu code bị trùng (cùng mã quét 2 lần)
            const fallbackCode = `${code}-${Date.now().toString(36).toUpperCase()}`
            const video = await prisma.video.create({
                data: { code: fallbackCode, title, path: filePath },
            })
            return video
        }
    })

    ipcMain.handle('get-videos', async () => {
        await prismaInit;
        return prisma.video.findMany({ orderBy: { createdAt: 'desc' } })
    })

    ipcMain.handle('rename-video', async (_event, { id, title }: { id: string; title: string }) => {
        await prismaInit;

        const nextTitle = title.trim()
        if (!nextTitle) {
            return { success: false, error: 'Video title is required' }
        }

        const video = await prisma.video.findUnique({ where: { id } })
        if (!video) return { success: false, error: 'Video not found' }

        const updated = await prisma.video.update({
            where: { id },
            data: { title: nextTitle },
        })

        return { success: true, video: updated }
    })

    ipcMain.handle('open-data-folder', async () => {
        const userDataPath = app.getPath('userData')
        const recordingsPath = path.join(userDataPath, 'recordings')

        // Đảm bảo thư mục tồn tại trước khi mở
        if (!fs.existsSync(recordingsPath)) {
            fs.mkdirSync(recordingsPath, { recursive: true })
        }

        const errorMessage = await shell.openPath(recordingsPath)
        if (errorMessage) {
            // Nếu lỗi khi mở recordings (hiếm gặp), thử mở userData
            await shell.openPath(userDataPath)
        }
        return recordingsPath
    })

    ipcMain.handle('delete-video', async (_event, { id, deleteFile }: { id: string; deleteFile: boolean }) => {
        await prismaInit;
        const video = await prisma.video.findUnique({ where: { id } })
        if (!video) return { success: false, error: 'Video not found' }

        // Xóa file vật lý nếu được yêu cầu và file tồn tại
        if (deleteFile && video.path && fs.existsSync(video.path)) {
            fs.unlinkSync(video.path)
        }

        await prisma.video.delete({ where: { id } })
        return { success: true }
    })

    createWindow()
})
