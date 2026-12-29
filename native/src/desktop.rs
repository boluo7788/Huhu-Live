//! Native placement, event-driven alarms and non-blocking cursor sampling.
use super::*;
use std::sync::atomic::{AtomicU64, Ordering::Relaxed};
use std::time::{Instant, SystemTime, UNIX_EPOCH};
static NEXT: AtomicU64 = AtomicU64::new(0);
pub static MANUAL: AtomicBool = AtomicBool::new(false);
static HIDDEN: AtomicBool = AtomicBool::new(false);
static ZEN: AtomicBool = AtomicBool::new(false);
pub fn set_auto(s: &Value) {
    ZEN.store(s["fullscreen"].as_bool().unwrap_or(false), Relaxed)
}
#[tauri::command]
pub fn alarm(at: u64) {
    NEXT.store(at, Relaxed)
}

#[tauri::command]
pub fn agenda() -> R<Value> {
    let path = root().join("organizer.json");
    if !path.exists() {
        return Ok(Value::Null);
    }
    for name in ["organizer.json", "work/organizer.previous"] {
        if let Ok(b) = fs::read(root().join(name)) {
            if let Ok(v) = serde_json::from_slice::<Value>(&b) {
                if v["version"] == 1 {
                    return Ok(v);
                }
            }
        }
    }
    Err(crate::tr(
        "无法读取提醒数据，保留原文件，请检查 organizer.json",
        "Cannot read reminders. Check organizer.json. The original is unchanged.",
    )
    .into())
}
#[tauri::command]
pub fn commit(window: tauri::WebviewWindow, data: Value) -> R<()> {
    if window.label() != "desk" || data["version"] != 1 {
        return Err(crate::tr("无效的数据来源", "Invalid data source").into());
    }
    let dir = root();
    let file = dir.join("organizer.json");
    let tmp = dir.join("work/organizer.tmp");
    let io = |e: std::io::Error| e.to_string();
    fs::write(&tmp, data.to_string()).map_err(io)?;
    if let Ok(prev) = fs::read(&file) {
        if serde_json::from_slice::<Value>(&prev).is_ok() {
            fs::write(dir.join("work/organizer.previous"), prev).map_err(io)?;
        }
    }
    fs::rename(tmp, file).map_err(io)
}
#[tauri::command]
pub fn export_day(date: String, markdown: String) -> R<String> {
    if date.len() != 10 || !date.bytes().all(|c| c.is_ascii_digit() || c == b'-') {
        return Err(crate::tr("日期错误", "Invalid date").into());
    }
    let dir = root().join("exports");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let path = dir.join(format!(
        "Huhu-{}-{}.md",
        date,
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis()
    ));
    fs::write(&path, markdown).map_err(|e| e.to_string())?;
    Ok(path.display().to_string())
}
#[tauri::command]
pub async fn position_panel(app: AppHandle, width: f64, height: f64, focus: bool) -> R<()> {
    let w = app
        .get_webview_window("desk")
        .ok_or(crate::tr("未找到面板", "Panel unavailable"))?;
    if width <= 0. || height <= 0. {
        return w.hide().map_err(|e| e.to_string());
    }
    if HIDDEN.load(Relaxed) {
        return Ok(());
    }
    let p = pet(&app);
    let result = (|| -> tauri::Result<()> {
        let Some(m) = p.current_monitor()?.or(p.primary_monitor()?) else {
            return Ok(());
        };
        let r = m.work_area();
        let pos = p.outer_position()?;
        let pw = p.outer_size()?.width as i32;
        let k = m.scale_factor();
        let pad = (10. * k) as i32;
        let sw = (width.clamp(150., 470.) * k).round() as i32;
        let sh = (height.clamp(46., 700.) * k).round() as i32;
        let left = r.position.x + pad;
        let top = r.position.y + pad;
        let right = left + r.size.width as i32 - pad * 2;
        let bottom = top + r.size.height as i32 - pad * 2;
        let x = if pos.x + pw / 4 - sw >= left {
            pos.x + pw / 4 - sw
        } else {
            pos.x + pw * 3 / 4
        };
        let y = pos.y + pw / 2 - sh / 2;
        w.set_position(PhysicalPosition::new(
            x.clamp(left, left.max(right - sw)),
            y.clamp(top, top.max(bottom - sh)),
        ))?;
        w.set_size(tauri::PhysicalSize::new(
            sw.min(right - left).max(1) as u32,
            sh.min(bottom - top).max(1) as u32,
        ))?;
        w.show()?;
        if focus {
            w.set_focus()?;
        }
        Ok(())
    })();
    result.map_err(|e| e.to_string())
}

#[cfg(windows)]
#[link(name = "user32")]
extern "system" {
    fn GetCursorPos(p: *mut [i32; 2]) -> i32;
    fn GetWindowRect(h: isize, p: *mut [i32; 4]) -> i32;
    fn GetForegroundWindow() -> isize;
    fn GetClassNameW(h: isize, b: *mut u16, max: i32) -> i32;
    fn GetDpiForWindow(h: isize) -> u32;
    fn IsWindowVisible(h: isize) -> i32;
}
#[cfg(windows)]
fn fullscreen(w: &tauri::WebviewWindow) -> bool {
    unsafe {
        let h = GetForegroundWindow();
        let mut r = [0; 4];
        let mut buf = [0; 80];
        if h == 0 || GetWindowRect(h, &mut r) == 0 {
            return false;
        }
        let n = GetClassNameW(h, buf.as_mut_ptr(), 80);
        if matches!(
            &*String::from_utf16_lossy(&buf[..n as usize]),
            "Progman" | "WorkerW" | "Shell_TrayWnd"
        ) {
            return false;
        }
        w.current_monitor().ok().flatten().is_some_and(|m| {
            let p = m.position();
            let s = m.size();
            r[0] == p.x
                && r[1] == p.y
                && r[2] == p.x + s.width as i32
                && r[3] == p.y + s.height as i32
        })
    }
}
pub fn visibility(a: &AppHandle, on: bool) {
    if on {
        pet(a).show().ok();
    } else {
        pet(a).hide().ok();
        if let Some(p) = a.get_webview_window("desk") {
            p.hide().ok();
        }
    }
    a.emit("pet-visible", on).ok();
}
pub fn run(a: AppHandle) {
    let w = pet(&a);
    #[cfg(windows)]
    let h = match w.hwnd() {
        Ok(hwnd) => hwnd.0 as isize,
        Err(_) => return,
    };
    let request = root().join("work/show.request");
    let mut prev = None;
    let mut dragging = false;
    let mut check = Instant::now();
    loop {
        std::thread::sleep(Duration::from_millis(if dragging {
            17
        } else if prev.is_some() {
            35
        } else {
            78
        }));
        if check.elapsed() >= Duration::from_millis(850) {
            check = Instant::now();
            if request.exists() {
                fs::remove_file(&request).ok();
                MANUAL.store(false, Relaxed);
                visibility(&a, true);
                studio(&a)
            }
            #[cfg(windows)]
            let hidden = ZEN.load(Relaxed) && !dragging && fullscreen(&w);
            // Native macOS full-screen Spaces exclude regular desktop windows.
            #[cfg(windows)]
            if HIDDEN.swap(hidden, Relaxed) != hidden && !MANUAL.load(Relaxed) {
                visibility(&a, !hidden)
            }
        }
        let at = NEXT.load(Relaxed);
        if at != 0
            && SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .unwrap_or_default()
                .as_millis()
                >= at as u128
            && NEXT.compare_exchange(at, 0, Relaxed, Relaxed).is_ok()
        {
            a.emit_to("desk", "alarm", ()).ok();
        }
        #[cfg(windows)]
        let sample = unsafe {
            let mut p = [0; 2];
            let mut rect = [0; 4];
            if IsWindowVisible(h) == 0
                || GetCursorPos(&mut p) == 0
                || GetWindowRect(h, &mut rect) == 0
            {
                None
            } else {
                Some((
                    p,
                    rect,
                    GetAsyncKeyState(1) < 0,
                    GetDpiForWindow(h).max(1) as f64 / 96.,
                ))
            }
        };
        #[cfg(target_os = "macos")]
        let sample = mac::cursor(&w);
        let Some((p, rect, down, k)) = sample else {
            prev = None;
            dragging = false;
            continue;
        };
        {
            let inside = p[0] >= rect[0] && p[1] >= rect[1] && p[0] < rect[2] && p[1] < rect[3];
            if !inside && prev.is_none() {
                continue;
            }
            let key = (p, rect, down);
            if prev == Some(key) {
                continue;
            }
            w.emit_to(
                "pet",
                "cursor",
                (
                    (p[0] - rect[0]) as f64 / k,
                    (p[1] - rect[1]) as f64 / k,
                    down,
                ),
            )
            .ok();
            dragging = down && (inside || dragging);
            prev = if inside || dragging { Some(key) } else { None };
        }
    }
}
