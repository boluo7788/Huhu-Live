#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod desktop;
#[cfg(target_os = "macos")]
mod mac;
mod pets;
#[cfg(target_os = "macos")]
use mac::{resources, root};
#[cfg(windows)]
use std::os::windows::process::CommandExt;
#[cfg(windows)]
fn resources() -> PathBuf {
    root()
}
use pets::{active_dir, creator};
use serde_json::{json, Value};
use std::{
    fs,
    path::PathBuf,
    process::Command,
    sync::atomic::{AtomicBool, Ordering},
    time::Duration,
};
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition,
};
type R<T> = Result<T, String>;
static LOCK: AtomicBool = AtomicBool::new(false);
static ENGLISH: AtomicBool = AtomicBool::new(false);
fn lang() -> &'static str {
    if ENGLISH.load(Ordering::Relaxed) {
        "en"
    } else {
        "zh"
    }
}
fn tr<'a>(zh: &'a str, en: &'a str) -> &'a str {
    if lang() == "en" {
        en
    } else {
        zh
    }
}
struct TrayLabels(Vec<(MenuItem<tauri::Wry>, &'static str, &'static str)>);
#[tauri::command]
async fn set_language(app: AppHandle, english: bool) -> R<()> {
    ENGLISH.store(english, Ordering::Relaxed);
    // WebViews may send their first command while the tray is still being built.
    for _ in 0..200 {
        if app.try_state::<TrayLabels>().is_some() {
            break;
        }
        std::thread::sleep(Duration::from_millis(25));
    }
    let labels = app
        .try_state::<TrayLabels>()
        .ok_or("Tray initialization timed out")?;
    for (item, zh, en) in &labels.0 {
        item.set_text(tr(zh, en)).map_err(|e| e.to_string())?;
    }
    for (window, zh, en) in [
        ("studio", "宠物之家", "Pet Home"),
        ("desk", "随身面板", "Quick panel"),
    ] {
        if let Some(w) = app.get_webview_window(window) {
            w.set_title(&format!("Huhu-Live · {}", tr(zh, en)))
                .map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}
#[cfg(windows)]
fn root() -> PathBuf {
    let mut p = std::env::current_exe()
        .unwrap()
        .parent()
        .unwrap()
        .to_owned();
    if p.ends_with("native/target/release") || p.ends_with("native/target/debug") {
        p = p.ancestors().nth(3).unwrap().to_owned()
    }
    p
}
fn id_ok(s: &str) -> bool {
    !s.is_empty()
        && s.len() < 32
        && s.bytes()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == b'_')
}
fn pet(a: &AppHandle) -> tauri::WebviewWindow {
    a.get_webview_window("pet").unwrap()
}
fn studio(a: &AppHandle) {
    let Some(w) = a.get_webview_window("studio") else {
        return;
    };
    let _ = w.show();
    let _ = w.unminimize();
    let _ = w.set_focus();
}
fn settings() -> Value {
    let mut s: Value = fs::read(root().join("settings.json"))
        .ok()
        .and_then(|b| serde_json::from_slice(&b).ok())
        .unwrap_or(
            json!({"size":300,"auto":true,"interval":90,"sleep":15,"pin":true,"startQuiet":true}),
        );
    if let Some(size) = fs::read_to_string(active_dir().join("size.txt"))
        .ok()
        .and_then(|v| v.parse::<u32>().ok())
    {
        s["size"] = json!(size.clamp(160, 540));
    } else {
        s["size"] = json!(300);
    }
    s
}
#[tauri::command]
fn config() -> Value {
    settings()
}
#[tauri::command]
fn save(app: AppHandle, mut data: Value) -> R<()> {
    let w = pet(&app);
    desktop::set_auto(&data);
    let size = data["size"].as_f64().unwrap_or(300.).clamp(160., 540.);
    w.set_always_on_top(data["pin"].as_bool().unwrap_or(true))
        .ok();
    w.set_size(LogicalSize::new(size, size)).ok();
    if let Ok(pos) = w.outer_position() {
        data["x"] = json!(pos.x);
        data["y"] = json!(pos.y);
    }
    fs::write(active_dir().join("size.txt"), (size as u32).to_string())
        .map_err(|e| e.to_string())?;
    fs::write(root().join("settings.tmp"), data.to_string()).map_err(|e| e.to_string())?;
    fs::rename(root().join("settings.tmp"), root().join("settings.json"))
        .map_err(|e| e.to_string())?;
    app.emit("prefs", data).map_err(|e| e.to_string())
}
#[tauri::command]
async fn ready(app: AppHandle) {
    let w = pet(&app);
    let s = settings();
    desktop::set_auto(&s);
    let size = s["size"].as_f64().unwrap_or(300.).clamp(160., 540.);
    w.set_size(LogicalSize::new(size, size)).ok();
    w.set_always_on_top(s["pin"].as_bool().unwrap_or(true)).ok();
    let x = s["x"].as_i64().unwrap_or(-99999) as i32;
    let y = s["y"].as_i64().unwrap_or(-99999) as i32;
    // Use the center rather than a corner to select the nearest saved work area.
    // Saved positions are physical pixels; window preferences use logical pixels.
    let extent = w.outer_size().ok();
    let found = w
        .available_monitors()
        .unwrap_or_default()
        .into_iter()
        .find_map(|m| {
            let r = m.work_area();
            let size = extent?;
            let (left, top) = (r.position.x, r.position.y);
            let (right, bottom) = (left + r.size.width as i32, top + r.size.height as i32);
            let (width, height) = (size.width as i32, size.height as i32);
            if !(left..right).contains(&x.saturating_add(width / 2))
                || !(top..bottom).contains(&y.saturating_add(height / 2))
            {
                return None;
            }
            Some(PhysicalPosition::new(
                x.clamp(left, (right - width).max(left)),
                y.clamp(top, (bottom - height).max(top)),
            ))
        });
    if let Some(pos) = found {
        w.set_position(pos).ok();
    } else {
        home(&app);
    }
    w.show().ok();
    if !s["startQuiet"].as_bool().unwrap_or(false) {
        studio(&app);
    }
    let _ = fs::write(
        root().join("work/startup.log"),
        concat!("Huhu-Live ", env!("CARGO_PKG_VERSION"), " ready"),
    );
}
fn home(app: &AppHandle) {
    let w = pet(app);
    if let (Ok(Some(m)), Ok(s)) = (w.primary_monitor(), w.outer_size()) {
        let r = m.work_area();
        w.set_position(PhysicalPosition::new(
            r.position.x + r.size.width as i32 - s.width as i32 - 22,
            r.position.y + r.size.height as i32 - s.height as i32 - 4,
        ))
        .ok();
    }
}
#[tauri::command]
fn action(app: AppHandle, op: String) -> R<()> {
    match op.as_str() {
        "studio" | "house" => {
            studio(&app);
            app.emit_to("studio", "navigate", op.clone()).ok();
        }
        "menu" | "focus" | "tasks" | "reminders" | "options" => {
            desktop::MANUAL.store(false, Ordering::Relaxed);
            desktop::visibility(&app, true);
            app.emit_to("desk", "open-desk", op.clone()).ok();
        }
        "exports" | "out" => {
            let dir = root().join("exports");
            fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
            Command::new(if cfg!(windows) {
                "explorer.exe"
            } else {
                "/usr/bin/open"
            })
            .arg(dir)
            .spawn()
            .map_err(|e| e.to_string())?;
        }
        "random" | "sit" | "sleep" => {
            desktop::MANUAL.store(false, Ordering::Relaxed);
            desktop::visibility(&app, true);
            app.emit("play", op.clone()).ok();
        }
        "hide" | "show" => {
            desktop::MANUAL.store(op == "hide", Ordering::Relaxed);
            desktop::visibility(&app, op == "show");
        }
        "reset" => {
            home(&app);
            desktop::MANUAL.store(false, Ordering::Relaxed);
            desktop::visibility(&app, true);
            save(app.clone(), settings())?;
        }
        "exit" => app.exit(0),
        "inbox" | "library" | "work" | "references" => {
            let p = active_dir().join(&op);
            fs::create_dir_all(&p).map_err(|e| e.to_string())?;
            Command::new(if cfg!(windows) {
                "explorer.exe"
            } else {
                "/usr/bin/open"
            })
            .arg(p)
            .spawn()
            .map_err(|e| e.to_string())?;
        }
        _ => return Err(crate::tr("未知操作", "Unknown operation").into()),
    }
    Ok(())
}
#[tauri::command]
fn catalog() -> Value {
    let mut list = json!({});
    if let Ok(files) = fs::read_dir(active_dir().join("library")) {
        for f in files.flatten() {
            let p = f.path();
            if p.extension().is_some_and(|e| e == "json") {
                if let Ok(b) = fs::read(p) {
                    if let Ok(m) = serde_json::from_slice::<Value>(&b) {
                        let key = m["id"].as_str().unwrap_or("").to_owned();
                        if id_ok(&key) {
                            list[key] = m;
                        }
                    }
                }
            }
        }
    }
    list
}
#[tauri::command]
async fn asset(file: String) -> R<tauri::ipc::Response> {
    if file.len() > 96
        || !file
            .bytes()
            .all(|x| x.is_ascii_alphanumeric() || b"_-.".contains(&x))
        || file.contains("..")
        || ![".webm", ".webp", ".png"]
            .iter()
            .any(|ext| file.ends_with(ext))
    {
        return Err(crate::tr("非法文件名", "Invalid filename").into());
    }
    let p = active_dir().join("library").join(file);
    fs::read(p)
        .map(tauri::ipc::Response::new)
        .map_err(|e| e.to_string())
}
#[tauri::command]
async fn process(app: AppHandle, id: String) -> R<String> {
    if id != "all" && !id_ok(&id) {
        return Err(crate::tr("错误编号", "Invalid ID").into());
    }
    if LOCK.swap(true, Ordering::AcqRel) {
        return Err(crate::tr("另一个导入正在进行", "Another import is running").into());
    }
    let handle = app.clone();
    let result = tauri::async_runtime::spawn_blocking(move || -> R<String> {
        use std::io::{BufRead, BufReader};
        let mut cmd = creator();
        let mut child = cmd
            .current_dir(root())
            .args(["-X", "utf8", "-u"])
            .arg(resources().join("tools/importer.py"))
            .arg(&id)
            .env("HUHU_PET", active_dir())
            .env("HUHU_LANG", lang())
            .stdout(std::process::Stdio::piped())
            .stderr(std::process::Stdio::inherit())
            .spawn()
            .map_err(|e| {
                format!(
                    "{} {e}",
                    crate::tr(
                        "请安装创作组件，制作环境无法启动",
                        "Cannot start the creation tools. Check installation."
                    )
                )
            })?;
        let mut last = String::new();
        let mut reasons = Vec::new();
        for msg in BufReader::new(child.stdout.take().unwrap())
            .lines()
            .map_while(Result::ok)
        {
            if (msg.contains("· 失败 ·") || msg.contains("· Failed ·")) && reasons.len() < 3 {
                reasons.push(msg.clone());
            }
            handle.emit("progress", &msg).ok();
            last = msg;
        }
        let code = child.wait().map_err(|e| e.to_string())?;
        if code.success() {
            Ok(last)
        } else {
            Err(format!(
                "{}. {last}. {}",
                if reasons.is_empty() {
                    crate::tr("导入失败", "Import failed").to_owned()
                } else {
                    reasons.join(" • ")
                },
                crate::tr("详见 work/import.log", "See work/import.log")
            ))
        }
    })
    .await;
    LOCK.store(false, Ordering::Release);
    app.emit("refresh", ()).ok();
    result.map_err(|e| e.to_string())?
}
#[tauri::command]
fn upload(request: tauri::ipc::Request<'_>) -> R<()> {
    let id = request
        .headers()
        .get("x-action")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");
    if !id_ok(id) || LOCK.load(Ordering::Acquire) {
        return Err(crate::tr("请等待当前任务完成", "Wait for the current task to finish").into());
    }
    if let tauri::ipc::InvokeBody::Raw(bytes) = request.body() {
        if bytes.len() < 12 || bytes.len() > 250 * 1024 * 1024 || &bytes[4..8] != b"ftyp" {
            return Err(crate::tr(
                "请选择有效的 MP4，最大 250 MB",
                "Choose a valid MP4 up to 250 MB",
            )
            .into());
        }
        let path = active_dir().join("inbox").join(format!("{id}.mp4"));
        fs::write(path.with_extension("part"), bytes).map_err(|e| e.to_string())?;
        if path.exists() {
            fs::copy(
                &path,
                active_dir().join("work").join(format!("{id}-previous.mp4")),
            )
            .map_err(|e| e.to_string())?;
        }
        fs::rename(path.with_extension("part"), path).map_err(|e| e.to_string())
    } else {
        Err(crate::tr("文件读取失败", "Cannot read file").into())
    }
}
#[tauri::command]
fn passthrough(app: AppHandle, ignore: bool) {
    let _ = pet(&app).set_ignore_cursor_events(ignore);
}
#[tauri::command]
fn drag(app: AppHandle, dx: f64, dy: f64) {
    let w = pet(&app);
    #[cfg(target_os = "macos")]
    if let Some(p) = mac::point(&w) {
        let _ = w.set_position(tauri::LogicalPosition::new(p.x - dx, p.y - dy));
    }
    #[cfg(windows)]
    if let Ok(p) = app.cursor_position() {
        let k = w.scale_factor().unwrap_or(1.);
        w.set_position(PhysicalPosition::new(
            (p.x - dx * k).round() as i32,
            (p.y - dy * k).round() as i32,
        ))
        .ok();
    }
}
#[cfg(windows)]
#[link(name = "user32")]
extern "system" {
    fn GetAsyncKeyState(k: i32) -> i16;
    fn GetLastInputInfo(ptr: *mut [u32; 2]) -> i32;
}
#[cfg(windows)]
#[link(name = "kernel32")]
extern "system" {
    fn GetTickCount() -> u32;
}
#[tauri::command]
fn idle() -> u32 {
    #[cfg(target_os = "macos")]
    {
        mac::idle()
    }
    #[cfg(windows)]
    unsafe {
        let mut data = [8u32, 0];
        if GetLastInputInfo(&mut data) != 0 {
            GetTickCount().wrapping_sub(data[1]) / 1000
        } else {
            0
        }
    }
}
fn main() {
    std::panic::set_hook(Box::new(|info| {
        use std::io::Write;
        if let Ok(mut file) = fs::OpenOptions::new()
            .create(true)
            .append(true)
            .open(root().join("work/startup-error.log"))
        {
            let _ = writeln!(file, "{info}");
        }
    }));
    // Multiple launches in this portable folder should reopen the existing workshop.
    let p = root().join("work");
    if fs::create_dir_all(&p).is_err() {
        return;
    }
    let Ok(lock) = fs::OpenOptions::new()
        .create(true)
        .write(true)
        .truncate(false)
        .open(p.join("instance.lock"))
    else {
        return;
    };
    if lock.try_lock().is_err() {
        fs::write(p.join("show.request"), b"open").ok();
        return;
    }
    let _guard = lock;
    let _ = fs::write(
        root().join("work/startup.log"),
        concat!("Huhu-Live ", env!("CARGO_PKG_VERSION"), " started"),
    );
    #[cfg(target_os = "macos")]
    mac::seed().expect("Could not initialize Huhu-Live data");
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            desktop::agenda,
            desktop::commit,
            desktop::alarm,
            set_language,
            desktop::export_day,
            desktop::position_panel,
            config,
            save,
            ready,
            action,
            pets::household,
            pets::manage,
            pets::picture,
            pets::environment,
            catalog,
            asset,
            process,
            upload,
            passthrough,
            drag,
            idle
        ])
        .setup(|app| {
            let a = app.handle().clone();
            let dir = root();
            for folder in ["pets", "work", "exports"] {
                fs::create_dir_all(dir.join(folder))?;
            }
            for sub in ["work", "inbox", "references", "library"] {
                fs::create_dir_all(active_dir().join(sub))?;
            }
            let m = Menu::new(app)?;
            let mut localized = Vec::new();
            for (id, zh, en) in [
                ("menu", "随身菜单", "Quick menu"),
                ("house", "宠物之家", "Pet Home"),
                ("focus", "专注计时", "Focus timer"),
                ("tasks", "今日待办", "Today’s tasks"),
                ("reminders", "提醒我", "Reminders"),
                ("options", "主题与提醒设置", "Themes & reminders"),
                ("studio", "动作工坊", "Studio"),
                ("random", "随机一招", "Surprise me"),
                ("sleep", "蜷起来", "Curl up"),
                ("sit", "坐好", "Sit"),
                ("show", "显示桌宠", "Show pet"),
                ("hide", "隐藏桌宠", "Hide pet"),
                ("reset", "移回主屏", "Recenter"),
                ("exit", "退出 Huhu-Live", "Quit Huhu-Live"),
            ] {
                let item = MenuItem::with_id(app, id, zh, true, None::<&str>)?;
                m.append(&item)?;
                localized.push((item, zh, en));
            }
            app.manage(TrayLabels(localized));
            TrayIconBuilder::new()
                .tooltip("Huhu-Live")
                .icon(app.default_window_icon().unwrap().clone())
                .menu(&m)
                .show_menu_on_left_click(cfg!(target_os = "macos"))
                .on_menu_event(|app, e| {
                    action(app.clone(), e.id.as_ref().into()).ok();
                })
                .on_tray_icon_event(|t, e| {
                    if cfg!(windows)
                        && matches!(
                            e,
                            TrayIconEvent::Click {
                                button: MouseButton::Left,
                                button_state: MouseButtonState::Up,
                                ..
                            }
                        )
                    {
                        studio(t.app_handle());
                    }
                })
                .build(app)?;
            std::thread::spawn(move || desktop::run(a));
            Ok(())
        })
        .on_window_event(|w, e| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = e {
                api.prevent_close();
                w.hide().ok();
                if w.label() == "studio" {
                    w.emit_to("studio", "workshop-hidden", ()).ok();
                }
                if w.label() == "desk" {
                    w.emit_to("desk", "dismiss", ()).ok();
                }
            }
        })
        .build(tauri::generate_context!())
        .expect("Huhu-Live failed")
        .run(|_app, _event| {
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen { .. } = _event {
                desktop::MANUAL.store(false, Ordering::Relaxed);
                desktop::visibility(_app, true);
                studio(_app);
            }
        });
}
