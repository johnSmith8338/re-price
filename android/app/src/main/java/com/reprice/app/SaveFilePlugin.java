
package com.reprice.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.Log;

import androidx.activity.result.ActivityResult;

import android.database.Cursor;
import android.provider.OpenableColumns;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.InputStream;
import java.io.OutputStream;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "SaveFile")
public class SaveFilePlugin extends Plugin {

    @PluginMethod
    public void saveFile(PluginCall call) {
        String fileName = call.getString("fileName");
        String mimeType = call.getString("mimeType");
        String fileUri = call.getString("fileUri");

        if (fileName == null || fileName.isEmpty()) {
            call.reject("File name is required");
            return;
        }

        if (mimeType == null || mimeType.isEmpty()) {
            call.reject("MIME type is required");
            return;
        }

        if (fileUri == null || fileUri.isEmpty()) {
            call.reject("File URI is required");
            return;
        }

        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(mimeType);
        intent.putExtra(Intent.EXTRA_TITLE, fileName);

        startActivityForResult(call, intent, "saveFileResult");
    }

    @ActivityCallback
    private void saveFileResult(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }

        if (result.getResultCode() != Activity.RESULT_OK) {
            JSObject response = new JSObject();
            response.put("canceled", true);
            call.resolve(response);
            return;
        }

        Intent intent = result.getData();

        if (intent == null || intent.getData() == null) {
            call.reject("File destination was not selected");
            return;
        }

        String fileUri = call.getString("fileUri");

        if (fileUri == null || fileUri.isEmpty()) {
            call.reject("Source file URI is missing");
            return;
        }

        Uri sourceUri = Uri.parse(fileUri);
        Uri destinationUri = intent.getData();

        try (
            InputStream input = getContext()
                .getContentResolver()
                .openInputStream(sourceUri);

            OutputStream output = getContext()
                .getContentResolver()
                .openOutputStream(destinationUri, "w")
        ) {
            if (input == null || output == null) {
                call.reject("Unable to open file streams");
                return;
            }

            byte[] buffer = new byte[8192];
            int bytesRead;

            while ((bytesRead = input.read(buffer)) != -1) {
                output.write(buffer, 0, bytesRead);
            }

            output.flush();

            JSObject response = new JSObject();
            response.put("canceled", false);

            call.resolve(response);

        } catch (Exception exception) {
            Log.e("SaveFile", "Failed to save file", exception);
            call.reject("Failed to save file", exception);
        }
    }

    @PluginMethod
    public void pickFile(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("*/*");

        intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{
            "application/json",
            "application/octet-stream",
            "text/plain"
        });

        startActivityForResult(call, intent, "pickFileResult");
    }

    @ActivityCallback
    private void pickFileResult(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }

        if (result.getResultCode() != Activity.RESULT_OK) {
            JSObject response = new JSObject();
            response.put("canceled", true);
            call.resolve(response);
            return;
        }

        Intent intent = result.getData();

        if (intent == null || intent.getData() == null) {
            call.reject("Selected file URI is missing");
            return;
        }

        Uri fileUri = intent.getData();

        try (
            InputStream input = getContext()
                .getContentResolver()
                .openInputStream(fileUri);

            ByteArrayOutputStream output = new ByteArrayOutputStream()
        ) {
            if (input == null) {
                call.reject("Unable to open selected file");
                return;
            }

            byte[] buffer = new byte[8192];
            int bytesRead;

            while ((bytesRead = input.read(buffer)) != -1) {
                output.write(buffer, 0, bytesRead);
            }

            String content = output.toString(StandardCharsets.UTF_8.name());

            JSObject response = new JSObject();
            response.put("canceled", false);
            response.put("fileName", getFileName(fileUri));
            response.put("content", content);

            call.resolve(response);

        } catch (Exception exception) {
            Log.e("SaveFile", "Failed to read file", exception);
            call.reject("Failed to read selected file", exception);
        }
    }

    private String getFileName(Uri uri) {
        String fileName = "document.json";

        try (Cursor cursor = getContext()
            .getContentResolver()
            .query(uri, null, null, null, null)) {

            if (cursor != null && cursor.moveToFirst()) {
                int index = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);

                if (index >= 0) {
                    String name = cursor.getString(index);

                    if (name != null && !name.isEmpty()) {
                        fileName = name;
                    }
                }
            }

        } catch (Exception exception) {
            Log.w("SaveFile", "Unable to get file name", exception);
        }

        return fileName;
    }
}
