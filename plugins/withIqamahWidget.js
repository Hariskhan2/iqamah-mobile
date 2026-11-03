const fs = require('node:fs');
const path = require('node:path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const kotlin = `package com.iqamah.app

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.widget.RemoteViews
import java.io.File

class IqamahWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val label = readLabel(context)
    for (id in ids) {
      val views = RemoteViews(context.packageName, R.layout.iqamah_widget)
      views.setTextViewText(R.id.widget_label, label)
      manager.updateAppWidget(id, views)
    }
  }

  private fun readLabel(context: Context): String {
    val file = File(context.filesDir, "SQLite/iqamah.db")
    if (!file.exists()) return "Iqamah"
    return try {
      val db = SQLiteDatabase.openDatabase(file.path, null, SQLiteDatabase.OPEN_READONLY)
      val cursor = db.rawQuery("SELECT value FROM meta WHERE key = ?", arrayOf("widget_next"))
      val value = if (cursor.moveToFirst()) cursor.getString(0) else "Iqamah"
      cursor.close()
      db.close()
      value ?: "Iqamah"
    } catch (_: Exception) {
      "Iqamah"
    }
  }
}
`;

const info = `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
  android:minWidth="180dp"
  android:minHeight="60dp"
  android:updatePeriodMillis="1800000"
  android:initialLayout="@layout/iqamah_widget"
  android:resizeMode="horizontal|vertical"
  android:widgetCategory="home_screen" />
`;

const layout = `<?xml version="1.0" encoding="utf-8"?>
<TextView xmlns:android="http://schemas.android.com/apk/res/android"
  android:id="@+id/widget_label"
  android:layout_width="match_parent"
  android:layout_height="match_parent"
  android:gravity="center_vertical"
  android:text="Iqamah"
  android:textColor="#12261F"
  android:background="#F6F4EE"
  android:padding="12dp"
  android:textSize="16sp" />
`;

function withIqamahWidget(config) {
  config = withAndroidManifest(config, (mod) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    application.receiver = application.receiver ?? [];
    const name = '.IqamahWidget';
    if (!application.receiver.some((item) => item.$?.['android:name'] === name)) {
      application.receiver.push({
        $: { 'android:name': name, 'android:exported': 'false' },
        'intent-filter': [
          { action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }] },
        ],
        'meta-data': [
          {
            $: {
              'android:name': 'android.appwidget.provider',
              'android:resource': '@xml/iqamah_widget_info',
            },
          },
        ],
      });
    }
    return mod;
  });

  return withDangerousMod(config, [
    'android',
    (mod) => {
      const javaDir = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/java/com/iqamah/app');
      const res = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res');
      fs.mkdirSync(javaDir, { recursive: true });
      fs.mkdirSync(path.join(res, 'xml'), { recursive: true });
      fs.mkdirSync(path.join(res, 'layout'), { recursive: true });
      fs.writeFileSync(path.join(javaDir, 'IqamahWidget.kt'), kotlin);
      fs.writeFileSync(path.join(res, 'xml/iqamah_widget_info.xml'), info);
      fs.writeFileSync(path.join(res, 'layout/iqamah_widget.xml'), layout);
      return mod;
    },
  ]);
}

module.exports = withIqamahWidget;
