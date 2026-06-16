"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
electron_1.contextBridge.exposeInMainWorld('electron', {
    importVideo: () => electron_1.ipcRenderer.invoke('import-video'),
    getVideos: () => electron_1.ipcRenderer.invoke('get-videos'),
    renameVideo: (id, title) => electron_1.ipcRenderer.invoke('rename-video', { id, title }),
    deleteVideo: (id, deleteFile) => electron_1.ipcRenderer.invoke('delete-video', { id, deleteFile }),
    saveRecordedVideo: (buffer, filename, orderCode) => electron_1.ipcRenderer.invoke('save-recorded-video', { buffer, filename, orderCode }),
    openDataFolder: () => electron_1.ipcRenderer.invoke('open-data-folder'),
    version: process.versions.electron,
});
