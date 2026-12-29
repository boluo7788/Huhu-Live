use super::*;
use std::io;
use std::path::Path;

pub fn root() -> PathBuf {
    PathBuf::from(std::env::var_os("HOME").expect("User home unavailable"))
        .join("Library/Application Support/io.github.boluo7788.huhu-live")
}
pub fn resources() -> PathBuf {
    let exe = std::env::current_exe().expect("Executable path");
    let dir = exe.parent().unwrap();
    if dir.ends_with("Contents/MacOS") {
        dir.parent().unwrap().join("Resources")
    } else {
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .unwrap()
            .to_owned()
    }
}
fn copy_tree(src: &Path, dest: &Path) -> io::Result<()> {
    fs::create_dir_all(dest)?;
    for entry in fs::read_dir(src)? {
        let entry = entry?;
        let path = dest.join(entry.file_name());
        let kind = entry.file_type()?;
        if kind.is_dir() {
            copy_tree(&entry.path(), &path)?;
        } else if kind.is_file() {
            fs::copy(entry.path(), path)?;
        }
    }
    Ok(())
}
pub fn seed() -> io::Result<()> {
    let pets = root().join("pets");
    fs::create_dir_all(&pets)?;
    let path = pets.join("huhu");
    if path.join("manifest.json").is_file() {
        return Ok(());
    }
    let stage = tempfile::tempdir_in(root().join("work"))?;
    let source = resources().join("pets/huhu");
    for sub in ["poses", "library"] {
        copy_tree(&source.join(sub), &stage.path().join(sub))?;
    }
    fs::copy(
        source.join("manifest.json"),
        stage.path().join("manifest.json"),
    )?;
    fs::rename(stage.path(), path)
}

#[link(name = "CoreGraphics", kind = "framework")]
extern "C" {
    fn CGEventSourceSecondsSinceLastEventType(state: i32, event: u32) -> f64;
    fn CGEventSourceButtonState(state: i32, button: u32) -> bool;
}
pub fn idle() -> u32 {
    unsafe { CGEventSourceSecondsSinceLastEventType(1, u32::MAX) as u32 }
}

pub fn cursor(w: &tauri::WebviewWindow) -> Option<([i32; 2], [i32; 4], bool, f64)> {
    if !w.is_visible().ok()? {
        return None;
    }
    let scale = w.scale_factor().ok()?;
    let p = point(w)?.to_physical::<f64>(scale);
    let r = w.outer_position().ok()?;
    let s = w.outer_size().ok()?;
    Some((
        [p.x.round() as i32, p.y.round() as i32],
        [r.x, r.y, r.x + s.width as i32, r.y + s.height as i32],
        unsafe { CGEventSourceButtonState(1, 0) },
        scale,
    ))
}

// Tao reports global pointer coordinates at the primary display scale, but
// window bounds at the window's own scale. Normalize before hit testing.
pub fn point(w: &tauri::WebviewWindow) -> Option<tauri::LogicalPosition<f64>> {
    let primary = w.primary_monitor().ok()??;
    Some(w.cursor_position().ok()?.to_logical(primary.scale_factor()))
}

// Query presentation mode only. No screen capture or accessibility access.
pub fn fullscreen(w: &tauri::WebviewWindow) -> bool {
    use objc2::MainThreadMarker;
    use objc2_app_kit::{NSApplication, NSApplicationPresentationOptions};
    let (send, recv) = std::sync::mpsc::sync_channel(1);
    if w.run_on_main_thread(move || {
        let Some(main) = MainThreadMarker::new() else {
            return;
        };
        let options = NSApplication::sharedApplication(main).currentSystemPresentationOptions();
        let _ = send.send(options.contains(NSApplicationPresentationOptions::FullScreen));
    })
    .is_err()
    {
        return false;
    }
    recv.recv_timeout(Duration::from_millis(200))
        .unwrap_or(false)
}
