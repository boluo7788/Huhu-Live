//! Native Mac counterpart of Store.cs. Package names and schema are shared.
use super::*;
use base64::{engine::general_purpose::STANDARD, Engine};
use std::{
    collections::BTreeSet,
    io::{self, Cursor, Read, Write},
    path::Path,
};
use tempfile::{tempdir_in, NamedTempFile};
use zip::{write::SimpleFileOptions, CompressionMethod, ZipArchive, ZipWriter};

type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;
fn require(ok: bool, reason: &str) -> Result<()> {
    if !ok {
        return Err(reason.to_owned().into());
    }
    Ok(())
}
fn fresh() -> String {
    format!("pet-{}", uuid::Uuid::new_v4().simple())
}
fn read(path: &Path) -> Result<Value> {
    require(
        path.metadata()?.len() < 2_000_000,
        "Configuration too large",
    )?;
    Ok(serde_json::from_slice(&fs::read(path)?)?)
}
fn write(path: &Path, bytes: &[u8]) -> Result<()> {
    let mut f = NamedTempFile::new_in(path.parent().unwrap())?;
    f.write_all(bytes)?;
    f.persist(path)?;
    Ok(())
}
fn action_id(s: &str) -> bool {
    id_ok(s) && s.as_bytes()[0].is_ascii_lowercase() && !reserved(s)
}
fn reserved(s: &str) -> bool {
    matches!(
        s,
        "con" | "aux" | "prn" | "nul" | "constructor" | "prototype"
    ) || ((s.starts_with("com") || s.starts_with("lpt"))
        && s.len() == 4
        && matches!(s.as_bytes()[3], b'1'..=b'9'))
}
fn text<'a>(v: &'a Value, key: &str) -> &'a str {
    v[key].as_str().unwrap_or_default()
}
fn profile(v: &Value) -> Result<()> {
    require(
        v["schema"] == 1 && !text(v, "name").trim().is_empty() && v["quality"].is_object(),
        tr("角色格式错误", "Invalid pet"),
    )?;
    for (key, n) in [
        ("name", 32),
        ("species", 40),
        ("author", 100),
        ("description", 1200),
        ("license", 1500),
    ] {
        require(
            v.get(key)
                .is_none_or(|s| s.as_str().is_some_and(|s| s.encode_utf16().count() <= n)),
            "Invalid profile field",
        )?;
    }
    for (id, w) in v["behavior"]["weights"]
        .as_object()
        .ok_or("Missing weights")?
    {
        require(
            action_id(id) && w.as_u64().is_some_and(|n| n <= 10),
            "Invalid weight",
        )?;
    }
    let actions = v["custom"].as_array().ok_or("Missing actions")?;
    require(actions.len() <= 100, "Too many actions")?;
    let mut ids = BTreeSet::new();
    for a in actions {
        let id = text(a, "id");
        require(
            action_id(id)
                && id.starts_with("x_")
                && ids.insert(id)
                && matches!(
                    text(a, "route"),
                    "AA" | "AB" | "BA" | "BB" | "AC" | "CC" | "CA"
                )
                && matches!(a["seconds"].as_u64(), Some(1..=30))
                && text(a, "title").encode_utf16().count() <= 40
                && text(a, "story").encode_utf16().count() <= 1500,
            "Invalid custom action",
        )?;
    }
    Ok(())
}
fn image_file(path: &Path, body: &str) -> Result<()> {
    require(body.len() <= 20_000_000, "Image too large")?;
    let mut bytes = STANDARD.decode(body)?;
    // WKWebView can return PNG for canvas.toDataURL("image/webp").
    if bytes.starts_with(b"\x89PNG") {
        let mut reader =
            image::ImageReader::with_format(Cursor::new(&bytes), image::ImageFormat::Png);
        let mut limits = image::Limits::default();
        limits.max_image_width = Some(1536);
        limits.max_image_height = Some(1536);
        reader.limits(limits);
        let img = reader.decode()?;
        let mut out = Cursor::new(Vec::new());
        img.write_to(&mut out, image::ImageFormat::WebP)?;
        bytes = out.into_inner();
    }
    require(
        bytes.len() > 16
            && bytes.len() < 15_000_000
            && &bytes[..4] == b"RIFF"
            && &bytes[8..12] == b"WEBP",
        "Invalid WebP",
    )?;
    write(path, &bytes)
}
fn allowed(name: &str, project: bool) -> bool {
    if name == "manifest.json" {
        return true;
    }
    let Some((dir, file)) = name.split_once('/') else {
        return false;
    };
    let Some((base, ext)) = file.split_once('.') else {
        return false;
    };
    if base.is_empty() || base.len() > 88 || reserved(base) {
        return false;
    }
    let simple = base
        .bytes()
        .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || matches!(c, b'-' | b'_'));
    match dir {
        "poses" => matches!(base, "A" | "B" | "C" | "avatar") && ext == "webp",
        "library" => simple && matches!(ext, "webp" | "webm" | "json"),
        "references" => {
            project
                && simple
                && base.starts_with("ref-")
                && base.len() > 4
                && !base.contains('_')
                && ext == "webp"
        }
        "inbox" => project && simple && base.len() <= 64 && ext == "mp4",
        _ => false,
    }
}
type Files = BTreeSet<String>;
fn assets(dir: &Path, m: &Value, id: &str) -> Result<Files> {
    let count = m["frames"].as_u64().unwrap_or(0);
    let pages = m["pages"].as_array().ok_or("Missing pages")?;
    require(
        action_id(id)
            && text(m, "id") == id
            && (1..=1800).contains(&count)
            && matches!(m["size"].as_u64(), Some(128..=1920))
            && matches!(m["fps"].as_u64(), Some(1..=60))
            && pages.len() == count.div_ceil(16) as usize
            && m["checks"].is_array(),
        "Invalid animation",
    )?;
    let mut list = Files::new();
    let mut add = |name: &str, ext: &str| -> Result<()> {
        let file = format!("library/{name}");
        require(
            allowed(&file, false)
                && name.starts_with(&format!("{id}-"))
                && name.ends_with(ext)
                && dir.join(&file).is_file(),
            "Missing or invalid animation asset",
        )?;
        list.insert(file);
        Ok(())
    };
    let video = text(m, "video");
    add(video, ".webm")?;
    let eco = video.replace(".webm", "-eco.webm");
    if dir.join("library").join(&eco).is_file() {
        add(&eco, ".webm")?
    }
    add(text(m, "thumb"), ".webp")?;
    for page in pages {
        add(page.as_str().ok_or("Invalid atlas")?, ".webp")?;
    }
    Ok(list)
}
fn files(dir: &Path, project: bool) -> Result<Files> {
    profile(&read(&dir.join("manifest.json"))?)?;
    let mut list = Files::from(["manifest.json".into(), "poses/A.webp".into()]);
    for sub in ["poses", "library", "references", "inbox"] {
        let folder = dir.join(sub);
        if !folder.is_dir() {
            continue;
        }
        for f in fs::read_dir(folder)? {
            let f = f?;
            let path = f.path();
            let name = format!("{sub}/{}", f.file_name().to_string_lossy());
            if !allowed(&name, project) {
                continue;
            }
            if sub == "library" {
                if !name.ends_with(".json") {
                    continue;
                }
                let id = path.file_stem().unwrap().to_str().unwrap();
                list.extend(assets(dir, &read(&path)?, id)?);
            }
            list.insert(name);
        }
    }
    for name in &list {
        let attr = dir.join(name).symlink_metadata()?;
        require(attr.is_file() && attr.len() > 0, "Missing asset")?;
    }
    Ok(list)
}
fn export(dir: &Path, project: bool, out: &Path) -> Result<PathBuf> {
    let path = out
        .join(fresh())
        .with_extension(if project { "huhuproject" } else { "huhupet" });
    let mut tmp = NamedTempFile::new_in(out)?;
    let mut zip = ZipWriter::new(&mut tmp);
    for name in files(dir, project)? {
        zip.start_file(
            &name,
            SimpleFileOptions::default().compression_method(CompressionMethod::Stored),
        )?;
        io::copy(&mut fs::File::open(dir.join(&name))?, &mut zip)?;
    }
    zip.finish()?;
    tmp.persist(&path)?;
    Ok(path)
}
fn unpack(src: &Path, dir: &Path) -> Result<()> {
    let ext = src
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_lowercase();
    let project = ext == "huhuproject";
    require(
        project || ext == "huhupet",
        tr("不支持该文件", "Unsupported file"),
    )?;
    let mut zip = ZipArchive::new(fs::File::open(src)?)?;
    let mut names = Files::new();
    require(zip.len() < 6000, "Too many files")?;
    let mut total = 0u64;
    for i in 0..zip.len() {
        let mut entry = zip.by_index(i)?;
        let name = entry.name().to_owned();
        require(
            allowed(&name, project) && names.insert(name.clone()) && entry.is_file(),
            "Invalid package path",
        )?;
        let len = entry.size();
        require(
            (1..=300_000_000).contains(&len) && total + len < 3_000_000_000,
            "Size limit exceeded",
        )?;
        total += len;
        let path = dir.join(&name);
        fs::create_dir_all(path.parent().unwrap())?;
        let mut dest = fs::File::create_new(&path)?;
        let copied = io::copy(&mut entry.by_ref().take(len + 1), &mut dest)?;
        require(copied == len, "Unexpected length")?;
        if !name.ends_with(".json") {
            let mut head = [0; 16];
            fs::File::open(&path)?.read_exact(&mut head)?;
            require(
                if name.ends_with(".webp") {
                    &head[..4] == b"RIFF" && &head[8..12] == b"WEBP"
                } else if name.ends_with(".webm") {
                    head[..4] == [26, 69, 223, 163]
                } else {
                    &head[4..8] == b"ftyp"
                },
                "Media type mismatch",
            )?;
        }
    }
    require(names == files(dir, project)?, "Unexpected files")
}

fn select(key: &str) -> Result<()> {
    let path = root().join("pets").join(key);
    require(
        path.join("manifest.json").is_file() && path.join("poses/A.webp").is_file(),
        "Incomplete pet",
    )?;
    for sub in ["work", "library", "inbox", "references"] {
        fs::create_dir_all(path.join(sub))?
    }
    write(&root().join("active.txt"), key.as_bytes())
}
fn pick() -> Result<Option<PathBuf>> {
    let out = Command::new("/usr/bin/osascript")
        .args([
            "-e",
            r#"try
        return POSIX path of (choose file with prompt "Huhu-Live · .huhupet / .huhuproject")
        on error number -128
        return ""
        end try"#,
        ])
        .output()?;
    require(
        out.status.success(),
        tr("无法打开文件选择器", "File picker unavailable"),
    )?;
    let value = String::from_utf8(out.stdout)?;
    let name = value.trim_end_matches('\n');
    Ok((!name.is_empty()).then(|| PathBuf::from(name)))
}
pub(super) fn run(op: &str, data: Value) -> Result<String> {
    let key = if text(&data, "key").is_empty() {
        active()
    } else {
        text(&data, "key").to_owned()
    };
    require(valid(&key), "Invalid key")?;
    let dir = root().join("pets").join(&key);
    let manifest = dir.join("manifest.json");
    let work = root().join("work");
    if matches!(op, "create" | "import") {
        let stage = tempdir_in(&work)?;
        let id = fresh();
        let path = stage.path();
        if op == "import" {
            let Some(src) = pick()? else {
                return Ok("取消".into());
            };
            unpack(&src, path)?;
        } else {
            let m = &data["profile"];
            profile(m)?;
            fs::create_dir(path.join("poses"))?;
            image_file(&path.join("poses/A.webp"), text(&data, "image"))?;
            write(&path.join("manifest.json"), &serde_json::to_vec(m)?)?;
        }
        fs::rename(path, root().join("pets").join(&id))?;
        if op == "create" {
            select(&id)?;
        }
        return Ok(tr("已添加宠物", "Pet added").into());
    }
    require(manifest.is_file(), tr("找不到角色", "Pet not found"))?;
    let name = text(&data, "name");
    Ok(match op {
        "select" => {
            select(&key)?;
            tr("已切换", "Pet switched")
        }
        "remove" => {
            require(key != "huhu", tr("默认宠物不可移除", "Cannot remove Huhu"))?;
            let removed = work.join("removed");
            fs::create_dir_all(&removed)?;
            if active() == key {
                select("huhu")?;
            }
            fs::rename(dir, removed.join(fresh()))?;
            tr("已移至本机回收目录", "Moved to local recovery folder")
        }
        "edit" => {
            profile(&data["profile"])?;
            write(&manifest, &serde_json::to_vec(&data["profile"])?)?;
            tr("已保存", "Saved")
        }
        "photo" => {
            let sub = if name.starts_with("ref-") {
                "references"
            } else {
                "poses"
            };
            let path = format!("{sub}/{name}.webp");
            require(allowed(&path, true), "Invalid pose")?;
            fs::create_dir_all(dir.join(sub))?;
            image_file(&dir.join(path), text(&data, "image"))?;
            tr("图片已保存", "Image saved")
        }
        "forget" => {
            let path = format!("references/{name}");
            require(allowed(&path, true), "Invalid reference")?;
            fs::create_dir_all(dir.join("work"))?;
            fs::rename(
                dir.join(path),
                dir.join("work").join(fresh()).with_extension("webp"),
            )?;
            tr("已移出参考图", "Reference removed")
        }
        "project" | "share" => {
            return Ok(export(&dir, op == "project", &root().join("exports"))?
                .display()
                .to_string())
        }
        "rollback" => {
            let id = text(&data, "id");
            require(action_id(id), "Invalid action")?;
            let current = dir.join("library").join(id).with_extension("json");
            let prev = current.with_extension("previous");
            assets(&dir, &read(&prev)?, id)?;
            let backup = fs::read(&current)?;
            let previous = fs::read(&prev)?;
            write(&current, &previous)?;
            if let Err(e) = write(&prev, &backup) {
                write(&current, &backup)?;
                return Err(e);
            }
            tr("已切换到上版成片", "Restored previous clip")
        }
        _ => return Err("Unsupported operation".into()),
    }
    .to_owned())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn public_pet_package() -> Result<()> {
        let Some(dir) = std::env::var_os("HUHU_TEST_PET") else {
            return Ok(());
        };
        let out = tempfile::tempdir()?;
        let package = export(Path::new(&dir), false, out.path())?;
        let restored = tempfile::tempdir()?;
        unpack(&package, restored.path())?;
        let library = restored.path().join("library");
        assert_eq!(
            fs::read_dir(&library)?
                .flatten()
                .filter(|e| e.path().extension().is_some_and(|s| s == "json"))
                .count(),
            31
        );
        assert_eq!(read(&library.join("hang.json"))?["size"], 960);
        Ok(())
    }
    #[test]
    fn reject_invalid_paths() {
        for p in [
            "../manifest.json",
            "library/../../a.webp",
            "poses/../A.webp",
            "/poses/A.webp",
            "inbox/con.mp4",
            "references/ref-1/2.webp",
            "library/hi.exe",
            "library/a\\b.webp",
        ] {
            assert!(!allowed(p, true), "{p}");
        }
        assert!(!allowed("references/ref-1.webp", false));
        assert!(!allowed("inbox/lift.mp4", false));
        assert!(!action_id("constructor"));
    }
    #[test]
    fn png_conversion_and_package_roundtrip() -> Result<()> {
        let dir = tempfile::tempdir()?;
        let p = dir.path();
        fs::create_dir(p.join("poses"))?;
        fs::create_dir(p.join("references"))?;
        let mut png = Cursor::new(Vec::new());
        image::DynamicImage::new_rgba8(30, 30).write_to(&mut png, image::ImageFormat::Png)?;
        image_file(&p.join("poses/A.webp"), &STANDARD.encode(png.into_inner()))?;
        fs::copy(p.join("poses/A.webp"), p.join("references/ref-1.webp"))?;
        let manifest =
            json!({"schema":1,"name":"呼呼","custom":[],"behavior":{"weights":{}},"quality":{}});
        write(&p.join("manifest.json"), &serde_json::to_vec(&manifest)?)?;
        for project in [false, true] {
            let package = export(p, project, p)?;
            let new = tempfile::tempdir()?;
            unpack(&package, new.path())?;
            assert_eq!(new.path().join("references/ref-1.webp").is_file(), project);
            assert_eq!(read(&new.path().join("manifest.json"))?, manifest);
        }
        Ok(())
    }
}
