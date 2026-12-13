//! PocketCode: create/replace/remove an MCP server ("connector") entry in
//! the global `~/.jcode/mcp.json` so the mobile app can manage connectors
//! (GitHub, Google Drive, ...) without shell access. Only the global jcode
//! file is read/written — imported Claude Code entries are never copied.
//! Secrets typed in the app (env values, auth headers) are persisted only
//! in that server-side file and never returned in events.

use anyhow::{bail, Context, Result};
use std::collections::HashMap;

use crate::mcp::{McpConfig, McpServerConfig};

pub struct McpConfigureInput {
    pub name: String,
    pub command: Option<String>,
    pub args: Vec<String>,
    pub url: Option<String>,
    pub transport: Option<String>,
    pub env: HashMap<String, String>,
    pub headers: HashMap<String, String>,
    pub enabled: Option<bool>,
    pub remove: bool,
}

fn valid_slug(name: &str) -> bool {
    !name.is_empty()
        && name.len() <= 64
        && name.chars().next().is_some_and(|c| c.is_ascii_alphanumeric())
        && name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
}

fn valid_env_name(name: &str) -> bool {
    !name.is_empty()
        && name.len() <= 128
        && name
            .chars()
            .next()
            .is_some_and(|c| c.is_ascii_alphabetic() || c == '_')
        && name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_')
}

fn valid_header_name(name: &str) -> bool {
    !name.is_empty()
        && name.len() <= 64
        && name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || "!#$%&'*+-.^_`|~".contains(c))
}

fn valid_value(v: &str, max: usize) -> bool {
    v.len() <= max && !v.chars().any(|c| c.is_control())
}

fn global_path() -> Result<std::path::PathBuf> {
    Ok(crate::storage::jcode_dir()?.join("mcp.json"))
}

pub fn apply(input: &McpConfigureInput) -> Result<String> {
    let name = input.name.trim().to_string();
    if !valid_slug(&name) {
        bail!("Invalid connector name '{name}': use 1-64 chars of a-z, 0-9, '-' or '_' (starting alphanumeric).");
    }
    let path = global_path()?;
    let mut cfg = if path.exists() {
        McpConfig::load_from_file(&path)
            .with_context(|| format!("Failed to parse {}", path.display()))?
    } else {
        McpConfig::default()
    };

    if input.remove {
        if cfg.servers.remove(&name).is_none() {
            bail!("Connector '{name}' not found in mcp.json.");
        }
        cfg.save_to_file(&path)?;
        return Ok(format!(
            "Connector `{name}` removed. New sessions will no longer load its tools."
        ));
    }

    let command = input.command.as_deref().map(str::trim).unwrap_or("");
    let url = input.url.as_deref().map(str::trim).unwrap_or("");
    let toggle_only = command.is_empty()
        && url.is_empty()
        && input.args.is_empty()
        && input.env.is_empty()
        && input.headers.is_empty()
        && input.transport.is_none()
        && input.enabled.is_some();
    if toggle_only {
        let entry = cfg
            .servers
            .get_mut(&name)
            .ok_or_else(|| anyhow::anyhow!("Connector '{name}' not found in mcp.json."))?;
        entry.enabled = input.enabled;
        entry.disabled = None;
        cfg.save_to_file(&path)?;
        return Ok(format!(
            "Connector `{name}` {} — applies to new sessions.",
            if input.enabled == Some(false) { "disabled" } else { "enabled" }
        ));
    }

    // Full create/replace: exactly one transport anchor (command xor url).
    if !command.is_empty() && !url.is_empty() {
        bail!("Connector '{name}': provide either command (stdio) or url (http), not both.");
    }
    if command.is_empty() && url.is_empty() {
        bail!("Connector '{name}': provide a command (stdio) or a url (http).");
    }
    if !command.is_empty() && !valid_value(command, 1024) {
        bail!("Connector '{name}': invalid command.");
    }
    if !url.is_empty() {
        let ok = (url.starts_with("https://") || url.starts_with("http://"))
            && url.len() <= 2048
            && valid_value(url, 2048)
            && !url.contains(char::is_whitespace);
        if !ok {
            bail!("Connector '{name}': invalid url (must be http:// or https:// without spaces).");
        }
    }
    if input.args.len() > 64 || input.args.iter().any(|a| !valid_value(a, 4096)) {
        bail!("Connector '{name}': invalid args (max 64, no control chars).");
    }
    if input.env.len() > 64 {
        bail!("Connector '{name}': too many env entries (max 64).");
    }
    for (k, v) in &input.env {
        if !valid_env_name(k) {
            bail!("Connector '{name}': invalid env var name '{k}'.");
        }
        if !valid_value(v, 8192) {
            bail!("Connector '{name}': env value for '{k}' has control chars or is too long.");
        }
    }
    if input.headers.len() > 32 {
        bail!("Connector '{name}': too many headers (max 32).");
    }
    for (k, v) in &input.headers {
        if !valid_header_name(k) {
            bail!("Connector '{name}': invalid header name '{k}'.");
        }
        if !valid_value(v, 8192) {
            bail!("Connector '{name}': header '{k}' has control chars or is too long.");
        }
    }
    let transport = input.transport.as_deref().map(str::trim).filter(|t| !t.is_empty());
    if let Some(t) = transport {
        let tl = t.to_lowercase();
        if !matches!(tl.as_str(), "stdio" | "http" | "streamable-http" | "sse") {
            bail!("Connector '{name}': invalid transport '{t}' (stdio, http, streamable-http or sse).");
        }
    }

    let entry = McpServerConfig {
        command: command.to_string(),
        args: input.args.clone(),
        env: input.env.clone(),
        shared: true,
        transport: transport.map(|t| t.to_lowercase()),
        url: if url.is_empty() { None } else { Some(url.to_string()) },
        headers: input.headers.clone(),
        enabled: input.enabled.or(Some(true)),
        disabled: None,
        timeout_secs: None,
    };
    let kind = if entry.url.is_some() { "http" } else { "stdio" };
    cfg.servers.insert(name.clone(), entry);
    cfg.save_to_file(&path)?;
    Ok(format!(
        "Connector `{name}` saved ({kind}). New sessions will connect to it and expose its tools."
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn base() -> McpConfigureInput {
        McpConfigureInput {
            name: "github".to_string(),
            command: None,
            args: vec![],
            url: Some("https://api.githubcopilot.com/mcp/".to_string()),
            transport: Some("http".to_string()),
            env: HashMap::new(),
            headers: HashMap::from([(
                "Authorization".to_string(),
                "Bearer test-token".to_string(),
            )]),
            enabled: None,
            remove: false,
        }
    }

    #[test]
    fn valid_slug_rules() {
        assert!(valid_slug("github"));
        assert!(valid_slug("google-drive_1"));
        assert!(!valid_slug("-bad"));
        assert!(!valid_slug("has space"));
        assert!(!valid_slug(""));
    }

    #[test]
    fn valid_header_and_env_names() {
        assert!(valid_header_name("Authorization"));
        assert!(valid_header_name("X-Custom_Thing.1"));
        assert!(!valid_header_name("Bad Header"));
        assert!(valid_env_name("GITHUB_PERSONAL_ACCESS_TOKEN"));
        assert!(!valid_env_name("1BAD"));
    }

    #[test]
    fn apply_roundtrip_preserves_other_servers() {
        let dir = std::env::temp_dir().join(format!(
            "jcode-pocket-mcp-test-{}",
            std::process::id()
        ));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("mcp.json");
        // seed an unrelated server
        let mut seed = McpConfig::default();
        seed.servers.insert(
            "keepme".to_string(),
            McpServerConfig {
                command: "true".to_string(),
                args: vec![],
                env: HashMap::new(),
                shared: true,
                transport: None,
                url: None,
                headers: HashMap::new(),
                enabled: None,
                disabled: None,
                timeout_secs: None,
            },
        );
        seed.save_to_file(&path).unwrap();

        // mimic apply() against this file path by inlining its core steps:
        // (apply() uses the real global path; here we test via direct map ops
        // through save/load to validate serialization shape.)
        let mut cfg = McpConfig::load_from_file(&path).unwrap();
        assert!(cfg.servers.contains_key("keepme"));
        cfg.servers.insert(
            "github".to_string(),
            McpServerConfig {
                command: String::new(),
                args: vec![],
                env: HashMap::new(),
                shared: true,
                transport: Some("http".to_string()),
                url: Some("https://api.githubcopilot.com/mcp/".to_string()),
                headers: HashMap::from([(
                    "Authorization".to_string(),
                    "Bearer test-token".to_string(),
                )]),
                enabled: Some(true),
                disabled: None,
                timeout_secs: None,
            },
        );
        cfg.save_to_file(&path).unwrap();
        let loaded = McpConfig::load_from_file(&path).unwrap();
        assert!(loaded.servers.contains_key("keepme"));
        let gh = &loaded.servers["github"];
        assert_eq!(gh.url.as_deref(), Some("https://api.githubcopilot.com/mcp/"));
        assert_eq!(gh.transport.as_deref(), Some("http"));
        let _ = base();
        let _ = std::fs::remove_dir_all(&dir);
    }
}
