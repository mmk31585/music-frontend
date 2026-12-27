use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, WindowEvent,
};

fn dispatch_media_action(app: &AppHandle, action: &str) {
    if let Some(window) = app.get_webview_window("main") {
        let safe_action = action.replace('\'', "");
        let js = format!(
            "window.__MUSE_MEDIA_ACTION__ && window.__MUSE_MEDIA_ACTION__('{safe_action}');"
        );
        let _ = window.eval(&js);
    }
}

fn show_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

#[tauri::command]
fn set_window_title(app: AppHandle, title: String) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.set_title(&title);
    }
}

fn toggle_island_window(app: &AppHandle) {
    if let Some(island) = app.get_webview_window("island") {
        if island.is_visible().unwrap_or(false) {
            let _ = island.hide();
        } else {
            let _ = island.show();
            let _ = island.set_always_on_top(true);
        }
        return;
    }

    if let Ok(island) = tauri::WebviewWindowBuilder::new(
        app,
        "island",
        tauri::WebviewUrl::App("index.html".into()),
    )
    .title("MUSE Dynamic Island")
    .inner_size(340.0, 68.0)
    .resizable(false)
    .decorations(false)
    .always_on_top(true)
    .skip_taskbar(true)
    .build()
    {
        let _ = island.eval(
            "window.__MUSE_ISLAND_MODE__ = true; document.documentElement.classList.add('muse-island');",
        );
    }
}

#[tauri::command]
fn toggle_dynamic_island(app: AppHandle) {
    toggle_island_window(&app);
}

#[tauri::command]
fn quit_app(app: AppHandle) {
    app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[cfg(target_os = "linux")]
    {
        // AppImage builds enable bundleMediaFramework=true, so they carry their
        // own ABI-matched GStreamer plugins. Force-scanning host /usr/lib/gstreamer-1.0
        // causes undefined-symbol warnings against the bundled Ubuntu 22.04 GLib.
        if std::env::var_os("APPIMAGE").is_some() {
            std::env::set_var("GST_PLUGIN_SYSTEM_PATH_1_0", "");
        } else {
            let host_dirs = ["/usr/lib/gstreamer-1.0", "/usr/lib/x86_64-linux-gnu/gstreamer-1.0"];
            let mut paths: Vec<String> = std::env::var("GST_PLUGIN_SYSTEM_PATH_1_0")
                .unwrap_or_default()
                .split(':')
                .filter(|s| !s.is_empty())
                .map(|s| s.to_string())
                .collect();
            for dir in host_dirs {
                if std::path::Path::new(dir).is_dir() && !paths.iter().any(|p| p == dir) {
                    paths.push(dir.to_string());
                }
            }
            if !paths.is_empty() {
                std::env::set_var("GST_PLUGIN_SYSTEM_PATH_1_0", paths.join(":"));
            }
        }
    }

    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            set_window_title,
            toggle_dynamic_island,
            quit_app
        ])
        .setup(|app| {
            // System Tray with playback controls + Dynamic Island toggle
            let open_item = MenuItem::with_id(app, "open", "باز کردن میوز", true, None::<&str>)?;
            let island_item = MenuItem::with_id(
                app,
                "island",
                "جزیره پویا (Dynamic Island)",
                true,
                None::<&str>,
            )?;
            let sep1 = PredefinedMenuItem::separator(app)?;
            let toggle_item =
                MenuItem::with_id(app, "toggle", "پخش / توقف", true, None::<&str>)?;
            let next_item = MenuItem::with_id(app, "next", "آهنگ بعدی", true, None::<&str>)?;
            let prev_item = MenuItem::with_id(app, "prev", "آهنگ قبلی", true, None::<&str>)?;
            let sep2 = PredefinedMenuItem::separator(app)?;
            let quit_item = MenuItem::with_id(app, "quit", "خروج", true, None::<&str>)?;

            let menu = Menu::with_items(
                app,
                &[
                    &open_item,
                    &island_item,
                    &sep1,
                    &toggle_item,
                    &next_item,
                    &prev_item,
                    &sep2,
                    &quit_item,
                ],
            )?;

            let mut tray_builder = TrayIconBuilder::new()
                .menu(&menu)
                .tooltip("MUSE — پلتفرم موسیقی")
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "open" => show_main_window(app),
                    "island" => toggle_island_window(app),
                    "toggle" => dispatch_media_action(app, "toggle"),
                    "next" => dispatch_media_action(app, "next"),
                    "prev" => dispatch_media_action(app, "previous"),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        show_main_window(tray.app_handle());
                    }
                });

            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }
            let _ = tray_builder.build(app)?;

            Ok(())
        })
        // Hide to tray on close so background music playback continues seamlessly
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running MUSE desktop application");
}
