//! PocketCode: list subdirectories of a server-host path so the mobile app
//! can offer a real folder picker instead of a free-text absolute path.
//! Directories only, hidden entries skipped, sorted, capped.

use crate::protocol::DirEntry;
use std::path::PathBuf;

const MAX_ENTRIES: usize = 200;

fn resolve(path: &str) -> PathBuf {
    let raw = path.trim();
    let cwd = std::env::current_dir().unwrap_or_else(|_| PathBuf::from("/"));
    if raw.is_empty() {
        return cwd;
    }
    let expanded = if raw == "~" {
        std::env::var("HOME").unwrap_or_else(|_| raw.to_string())
    } else if let Some(rest) = raw.strip_prefix("~/") {
        match std::env::var("HOME") {
            Ok(home) => format!("{home}/{rest}"),
            Err(_) => raw.to_string(),
        }
    } else {
        raw.to_string()
    };
    let p = PathBuf::from(expanded);
    if p.is_absolute() {
        p
    } else {
        cwd.join(p)
    }
}

pub fn list_dir(path: &str) -> Result<(String, Vec<DirEntry>), String> {
    let resolved = resolve(path);
    let meta = std::fs::metadata(&resolved)
        .map_err(|e| format!("Cannot read directory '{}': {e}", resolved.display()))?;
    if !meta.is_dir() {
        return Err(format!("'{}' is not a directory", resolved.display()));
    }
    let read = std::fs::read_dir(&resolved)
        .map_err(|e| format!("Cannot read directory '{}': {e}", resolved.display()))?;
    let mut entries: Vec<DirEntry> = Vec::new();
    for entry in read.flatten() {
        let name = entry.file_name().to_string_lossy().to_string();
        if name.starts_with('.') {
            continue;
        }
        if entry.path().is_dir() {
            entries.push(DirEntry { name, is_dir: true });
        }
    }
    entries.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    entries.truncate(MAX_ENTRIES);
    Ok((resolved.display().to_string(), entries))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    fn temp_root(tag: &str) -> PathBuf {
        let root = std::env::temp_dir().join(format!(
            "jcode-pocket-dirlist-{tag}-{}",
            std::process::id()
        ));
        let _ = fs::remove_dir_all(&root);
        fs::create_dir_all(root.join("beta")).unwrap();
        fs::create_dir_all(root.join("Alpha")).unwrap();
        fs::create_dir_all(root.join(".hidden")).unwrap();
        fs::write(root.join("file.txt"), b"x").unwrap();
        root
    }

    #[test]
    fn lists_directories_only_sorted_hidden_skipped() {
        let root = temp_root("ok");
        let (path, entries) = list_dir(&root.display().to_string()).expect("list");
        assert_eq!(path, root.display().to_string());
        let names: Vec<&str> = entries.iter().map(|e| e.name.as_str()).collect();
        assert_eq!(names, vec!["Alpha", "beta"]);
        assert!(entries.iter().all(|e| e.is_dir));
        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn missing_path_and_file_path_error() {
        let missing = std::env::temp_dir().join("jcode-pocket-dirlist-does-not-exist-xyz");
        assert!(list_dir(&missing.display().to_string()).is_err());
        let root = temp_root("file");
        let file = root.join("file.txt");
        let err = list_dir(&file.display().to_string()).unwrap_err();
        assert!(err.contains("not a directory"), "{err}");
        let _ = fs::remove_dir_all(&root);
    }
}
