import { Injectable } from "@angular/core";
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

export interface RepriceShareOptions {
    title: string;
    text?: string;
    dialogTitle?: string;
}

interface SaveFilePlugin {
    saveFile(options: {
        fileName: string;
        mimeType: string;
        fileUri: string;
    }): Promise<{
        canceled: boolean;
    }>;

    pickFile(): Promise<{
        canceled: boolean;
        fileName?: string;
        content?: string;
    }>;
}

const SaveFile = registerPlugin<SaveFilePlugin>('SaveFile');

@Injectable({
    providedIn: 'root'
})
export class RepriceFileService {
    async shareFile(blob: Blob, fileName: string, options: RepriceShareOptions): Promise<boolean> {
        if (Capacitor.isNativePlatform()) {
            return this.shareNativeFile(blob, fileName, options);
        }

        await this.shareWebFile(blob, fileName, options);
        return true;
    }

    private async shareNativeFile(
        blob: Blob,
        fileName: string,
        options: RepriceShareOptions
    ): Promise<boolean> {
        const base64 = await this.blobToBase64(blob);
        const path = `shared/${Date.now()}-${fileName}`;

        const { uri } = await Filesystem.writeFile({
            path,
            data: base64,
            directory: Directory.Cache,
            recursive: true
        });

        try {
            await Share.share({
                title: options.title,
                text: options.text,
                files: [uri],
                dialogTitle: options.dialogTitle ?? 'Поделиться файлом'
            });

            return true;

        } catch (error) {
            if (error instanceof Error && error.message === 'Share canceled') {
                return false;
            }

            throw error;
        } finally {
            await Filesystem.deleteFile({
                path,
                directory: Directory.Cache
            }).catch(error => {
                console.warn('Не удалось удалить временный файл:', error);
            });
        }
    }

    private async shareWebFile(blob: Blob, fileName: string, options: RepriceShareOptions): Promise<void> {
        this.downloadFile(blob, fileName);
    }

    private downloadFile(blob: Blob, fileName: string): void {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = fileName;

        document.body.append(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    private async blobToBase64(blob: Blob) {
        const buffer = await blob.arrayBuffer();
        const bytes = new Uint8Array(buffer);

        let binary = '';

        const chunkSize = 0x8000;

        for (let i = 0; i < bytes.length; i += chunkSize) {
            const chunk = bytes.subarray(i, i + chunkSize);
            binary += String.fromCharCode(...chunk);
        }

        return btoa(binary);
    }

    async exportFile(blob: Blob, fileName: string): Promise<boolean> {
        if (!Capacitor.isNativePlatform()) {
            this.downloadFile(blob, fileName);
            return true;
        }

        const path = `exports/${Date.now()}-${fileName}`;

        const base64 = await this.blobToBase64(blob);

        const { uri } = await Filesystem.writeFile({
            path,
            data: base64,
            directory: Directory.Cache,
            recursive: true
        });

        try {
            const result = await SaveFile.saveFile({
                fileName,
                mimeType: blob.type.split(';')[0] || 'application/octet-stream',
                fileUri: uri
            });

            return !result.canceled;

        } finally {
            await Filesystem.deleteFile({
                path,
                directory: Directory.Cache
            }).catch(error => {
                console.warn('Не удалось удалить временный файл:', error);
            });
        }
    }

    get isAndroid(): boolean {
        return Capacitor.getPlatform() === 'android';
    }

    async pickAndReadFile(): Promise<{
        fileName: string;
        content: string;
    } | null> {
        const result = await SaveFile.pickFile();

        if (result.canceled) {
            return null;
        }

        if (typeof result.content !== 'string') {
            throw new Error('Не удалось прочитать выбранный файл');
        }

        return {
            fileName: result.fileName ?? 'document.json',
            content: result.content
        };
    }
}