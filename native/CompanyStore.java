package com.computefrontier.tycoon.advanced;

import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

// Split UTF-16 strings well below Android's CursorWindow limit. Both
// generations change in a single transaction, even across process death.
@CapacitorPlugin(name="CompanyStore")
public class CompanyStore extends Plugin {
    private static final int PAGE = 131072;
    private final ExecutorService executor=Executors.newSingleThreadExecutor();
    private Store store;
    private static class Store extends SQLiteOpenHelper {
        Store(Context context) { super(context, "companies.db", null, 1); }
        public void onCreate(SQLiteDatabase db) {
            db.execSQL("CREATE TABLE snapshots(slot TEXT, gen INTEGER, page INTEGER, data TEXT NOT NULL, PRIMARY KEY(slot,gen,page))");
        }
        public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) {}
    }
    @Override public void load(){ store=new Store(getContext().getApplicationContext()); }
    @PluginMethod public void write(PluginCall call) {
        String key=call.getString("key"), value=call.getString("value");
        if (key==null || value==null || value.isEmpty()) {call.reject("Missing snapshot");return;}
        executor.execute(()->{
            try {
                SQLiteDatabase db=store.getWritableDatabase();
                db.beginTransaction();
                try {
                    // Mirrors IndexedDB.add() for pinned backups. A second writer
                    // cannot rotate an existing pin, even across WebView restarts.
                    if (!key.matches("compute-frontier[.]advanced[.]v5[.][0-3][.]upgrade[0-9]+")) {
                        db.delete("snapshots","slot=? AND gen=1",new String[]{key});
                        db.execSQL("UPDATE snapshots SET gen=1 WHERE slot=? AND gen=0",new Object[]{key});
                    }
                    int page=0;
                    for (int start=0;start<value.length();) {
                        int end=Math.min(value.length(),start+PAGE);
                        if(end<value.length() && Character.isHighSurrogate(value.charAt(end-1)))end--;
                        db.execSQL("INSERT INTO snapshots VALUES(?,0,?,?)",new Object[]{key,page++,value.substring(start,end)});
                        start=end;
                    }
                    db.setTransactionSuccessful();
                } finally {db.endTransaction();}
                call.resolve();
            } catch(Exception failure){call.reject("Cannot save company",failure);}
        });
    }
    @PluginMethod public void read(PluginCall call) {
        String key=call.getString("key");
        if (key==null){call.reject("Missing slot");return;}
        String gen=Boolean.TRUE.equals(call.getBoolean("previous",false))?"1":"0";
        executor.execute(()->{
            try(Cursor cursor=store.getReadableDatabase().rawQuery(
               "SELECT data FROM snapshots WHERE slot=? AND gen=? ORDER BY page",new String[]{key,gen})){
                StringBuilder result=new StringBuilder();
                while(cursor.moveToNext())result.append(cursor.getString(0));
                JSObject ret=new JSObject();
                if(result.length()>0)ret.put("value",result.toString());
                call.resolve(ret);
            } catch(Exception failure){call.reject("Cannot open company",failure);}
        });
    }
    @PluginMethod public void keys(PluginCall call) {
        executor.execute(()->{
            try(Cursor cursor=store.getReadableDatabase().rawQuery("SELECT DISTINCT slot FROM snapshots",null)){
                JSArray keys=new JSArray();
                while(cursor.moveToNext()) keys.put(cursor.getString(0));
                JSObject result=new JSObject();
                result.put("keys",keys);
                call.resolve(result);
            } catch(Exception failure){call.reject("Cannot list companies",failure);}
        });
    }
    @PluginMethod public void erase(PluginCall call) {
        String key=call.getString("key");
        if(key==null || !key.matches("compute-frontier[.]advanced[.]v5[.][0-3]")){
            call.reject("Invalid save slot");
            return;
        }
        executor.execute(()->{
            try {
                // A single atomic statement erases all pages and generations.
                store.getWritableDatabase().delete("snapshots","slot=? OR slot GLOB ?",new String[]{key,key+".*"});
                call.resolve();
            } catch(Exception failure){call.reject("Cannot delete company",failure);}
        });
    }
    @Override protected void handleOnDestroy() {
        executor.execute(()->store.close());
        executor.shutdown();
        super.handleOnDestroy();
    }
}
