use super::*;
#[cfg(target_os = "macos")]
mod store;
#[cfg(windows)]
use std::io::Write;
#[cfg(windows)]
use std::process::Stdio;

fn valid(key: &str) -> bool {
    !key.is_empty()
        && key.len() <= 48
        && key
            .bytes()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == b'-')
}
fn active() -> String {
    let key = fs::read_to_string(root().join("active.txt")).unwrap_or_default();
    let k = key.trim().trim_start_matches('\u{feff}');
    if valid(k) && root().join("pets").join(k).join("manifest.json").is_file() {
        k.into()
    } else {
        "huhu".into()
    }
}
pub fn active_dir() -> PathBuf {
    root().join("pets").join(active())
}
#[tauri::command]
pub fn household() -> Value {
    let mut profiles = vec![];
    if let Ok(entries) = fs::read_dir(root().join("pets")) {
        for item in entries.flatten() {
            let key = item.file_name().to_string_lossy().to_string();
            if !valid(&key) {
                continue;
            }
            let p = item.path();
            let Ok(bytes) = fs::read(p.join("manifest.json")) else {
                continue;
            };
            let Ok(profile) = serde_json::from_slice::<Value>(&bytes) else {
                continue;
            };
            let list = |name: &str| -> Vec<String> {
                fs::read_dir(p.join(name))
                    .into_iter()
                    .flatten()
                    .flatten()
                    .filter_map(|e| e.file_name().into_string().ok())
                    .collect()
            };
            let clips = list("library");
            let refs = list("references");
            profiles.push(json!({"key":key,"profile":profile,"count":clips.iter().filter(|f|f.ends_with(".json")).count(),"refs":refs,"poses":list("poses"),"rollback":clips.iter().filter_map(|s|s.strip_suffix(".previous")).collect::<Vec<_>>() }));
        }
    }
    json!({"active":active(),"items":profiles})
}
#[tauri::command]
pub async fn picture(key: String, name: String) -> R<tauri::ipc::Response> {
    if !valid(&key)
        || name.len() > 60
        || !name.ends_with(".webp")
        || !name
            .trim_end_matches(".webp")
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'-')
        || name.contains("..")
    {
        return Err(crate::tr("无效图片", "Invalid image").into());
    }
    let p = root().join("pets").join(key);
    let folder = if name.starts_with("ref-") {
        "references"
    } else {
        "poses"
    };
    let f = p.join(folder).join(name);
    fs::read(f)
        .map(tauri::ipc::Response::new)
        .map_err(|e| e.to_string())
}
#[cfg(target_os = "macos")]
pub fn creator() -> Command {
    let mut cmd = Command::new(root().join("components/creator/bin/python3"));
    cmd.env(
        "PATH",
        "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin",
    )
    .env("PYTHONDONTWRITEBYTECODE", "1");
    cmd
}
#[cfg(windows)]
pub fn creator() -> Command {
    let mut result = windows_creator();
    result.creation_flags(0x08000000);
    result
}
#[cfg(windows)]
fn windows_creator() -> Command {
    let folder = root().join("components/creator");
    let local = folder.join("python.exe");
    if local.is_file() {
        let mut cmd = Command::new(local);
        let mut paths = vec![folder.clone()];
        paths.extend(std::env::split_paths(
            &std::env::var_os("PATH").unwrap_or_default(),
        ));
        if let Ok(path) = std::env::join_paths(paths) {
            cmd.env("PATH", path);
        }
        cmd.env("HUHU_FFMPEG", folder.join("ffmpeg.exe"));
        cmd
    } else {
        Command::new("python")
    }
}
#[tauri::command]
pub async fn environment() -> R<Value> {
    tauri::async_runtime::spawn_blocking(||{
 let offline=root().join("components/creator/python.exe").is_file();
 let ready=creator().args(["-X","utf8","-c","import cv2,numpy,PIL,subprocess,os;subprocess.check_call([os.getenv('HUHU_FFMPEG','ffmpeg'),'-version'],stdout=subprocess.DEVNULL)"]).output().map(|o|o.status.success()).unwrap_or(false);
 Ok(json!({"ready":ready,"offline":offline, "mac":cfg!(target_os="macos")}))
 }).await.map_err(|e|e.to_string())?
}
#[tauri::command]
pub async fn manage(
    window: tauri::WebviewWindow,
    app: AppHandle,
    op: String,
    data: Value,
) -> R<String> {
    if window.label() != "studio" {
        return Err(crate::tr("请通过宠物之家操作", "Use Pet Home").into());
    }
    if LOCK.swap(true, Ordering::AcqRel) {
        return Err(crate::tr("正在处理素材，请稍候", "Processing media. Please wait.").into());
    }
    let task = op.clone();
    let result = tauri::async_runtime::spawn_blocking(move || -> R<String> {
        #[cfg(target_os = "macos")]
        {
            store::run(&task, data).map_err(|e| e.to_string())
        }
        #[cfg(windows)]
        {
            let mut p = Command::new(root().join("Huhu.Store.exe"))
                .current_dir(root())
                .arg(&task)
                .env("HUHU_LANG", crate::lang())
                .creation_flags(0x08000000)
                .stdin(Stdio::piped())
                .stdout(Stdio::piped())
                .stderr(Stdio::piped())
                .spawn()
                .map_err(|e| {
                    format!(
                        "{} {e}",
                        crate::tr("组件启动失败", "Cannot start component.")
                    )
                })?;
            if let Some(mut w) = p.stdin.take() {
                w.write_all(data.to_string().as_bytes())
                    .map_err(|e| e.to_string())?;
            }
            let o = p.wait_with_output().map_err(|e| e.to_string())?;
            let txt = String::from_utf8_lossy(&o.stdout)
                .trim()
                .trim_start_matches('\u{feff}')
                .to_string();
            if o.status.success() {
                Ok(txt)
            } else {
                Err(if txt.is_empty() {
                    crate::tr(
                        "操作失败，请检查文件格式或写入权限",
                        "Check file format and write permissions",
                    )
                    .into()
                } else {
                    txt
                })
            }
        }
    })
    .await;
    LOCK.store(false, Ordering::Release);
    let msg = result.map_err(|e| e.to_string())??;
    if !matches!(op.as_str(), "share" | "project" | "install" | "frames") && msg != "取消" {
        let size = settings()["size"].as_f64().unwrap_or(300.);
        pet(&app).set_size(LogicalSize::new(size, size)).ok();
        app.emit("pet-update", active()).ok();
    }
    Ok(msg)
}
