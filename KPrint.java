package com.kousey.print;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.webkit.WebView;

import org.apache.cordova.CallbackContext;
import org.apache.cordova.CordovaPlugin;
import org.json.JSONArray;
import org.json.JSONException;

public class KPrint extends CordovaPlugin {
  @Override
  public boolean execute(String action, JSONArray args, final CallbackContext callback) throws JSONException {
    if (!"print".equals(action)) return false;
    final String name = args.getString(0);
    cordova.getActivity().runOnUiThread(new Runnable() {
      public void run() {
        try {
          WebView view = (WebView) webView.getView();
          PrintManager manager = (PrintManager) cordova.getActivity().getSystemService(Context.PRINT_SERVICE);
          manager.print(name, view.createPrintDocumentAdapter(name), new PrintAttributes.Builder().build());
          callback.success();
        } catch (Exception e) {
          callback.error(e.getMessage());
        }
      }
    });
    return true;
  }
}
