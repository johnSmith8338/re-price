
package com.reprice.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.Log;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.InputStream;
import java.io.OutputStream;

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

        Log.d("SaveFile", "Opening save dialog: " + fileName);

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

            Log.d("SaveFile", "File saved successfully");

        } catch (Exception exception) {
            Log.e("SaveFile", "Failed to save file", exception);
            call.reject("Failed to save file", exception);
        }
    }
}
