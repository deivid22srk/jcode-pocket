//! PocketCode: delete a session — remove it from the live registry and
//! remove its persisted snapshot/journal files so it no longer appears in
//! history or can be reattached.

use anyhow::{bail, Result};

use super::SessionAgents;

fn valid_session_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 128
        && !id.contains('/')
        && !id.contains('\\')
        && !id.contains("..")
        && id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '-' | '.'))
}

pub(super) async fn apply(session_id: &str, sessions: &SessionAgents) -> Result<String> {
    let id = session_id.trim();
    if !valid_session_id(id) {
        bail!("Invalid session id '{session_id}'.");
    }
    let removed_live = sessions.remove(id).await.is_some();
    let mut removed_file = false;
    if let Ok(path) = crate::session::session_path(id) {
        let journal = crate::session::session_journal_path_from_snapshot(&path);
        for p in [path.clone(), journal] {
            if p.exists() {
                std::fs::remove_file(&p)?;
                removed_file = true;
            }
        }
        let _ = std::fs::remove_file(path.with_file_name(format!("{id}.agent-models.meta")));
    }
    if !removed_live && !removed_file {
        bail!("Session '{id}' not found.");
    }
    Ok(format!("Session `{id}` deleted."))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn session_id_validation() {
        assert!(valid_session_id("session_frog_123_abc"));
        assert!(valid_session_id("abc-1.2"));
        assert!(!valid_session_id(""));
        assert!(!valid_session_id("../etc/passwd"));
        assert!(!valid_session_id("a/b"));
        assert!(!valid_session_id("a\\b"));
        assert!(!valid_session_id("has space"));
    }
}
