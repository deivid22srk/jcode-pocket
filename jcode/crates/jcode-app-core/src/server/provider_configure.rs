//! PocketCode: create/replace a named OpenAI-compatible provider profile.
//!
//! The gateway client sends STRUCTURED fields; we validate them here and
//! persist via `Config::set_named_provider` (the same load/mutate/save path
//! the TUI uses for `/agents global`). The API key itself never travels on
//! the wire — only the name of the env var that holds it on the server.

use anyhow::{bail, Result};
use crate::config::{NamedProviderConfig, NamedProviderModelConfig, NamedProviderType};

pub struct ProviderConfigureInput {
    pub name: String,
    pub base_url: String,
    pub model: String,
    pub api_key_env: Option<String>,
    pub api_key: Option<String>,
    pub context_window: Option<usize>,
    pub supports_reasoning_effort: bool,
    pub model_catalog: bool,
    pub make_default: bool,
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
            .is_some_and(|c| c.is_ascii_uppercase() || c == '_')
        && name
            .chars()
            .all(|c| c.is_ascii_uppercase() || c.is_ascii_digit() || c == '_')
}

fn valid_free_text(value: &str) -> bool {
    !value.is_empty()
        && value
            .chars()
            .all(|c| !c.is_control() && c != '"' && c != '\'' && c != '`')
}

pub fn validate_and_build(
    input: &ProviderConfigureInput,
) -> Result<(String, NamedProviderConfig)> {
    let name = input.name.trim().to_string();
    if !valid_slug(&name) {
        bail!("Invalid provider name '{name}': use 1-64 chars of a-z, 0-9, '-' or '_' (starting alphanumeric).");
    }
    let base_url = input.base_url.trim().trim_end_matches('/').to_string();
    let rest = base_url
        .strip_prefix("https://")
        .or_else(|| base_url.strip_prefix("http://"))
        .ok_or_else(|| anyhow::anyhow!("Invalid base_url '{base_url}': must start with https:// or http://."))?;
    if rest.is_empty() || rest.contains(char::is_whitespace) || !valid_free_text(&rest) {
        bail!("Invalid base_url '{base_url}': missing host or contains whitespace/quotes.");
    }
    let model = input.model.trim().to_string();
    if model.is_empty() || model.chars().any(|c| c.is_whitespace() || c.is_control()) {
        bail!("Invalid model '{model}': must be a non-empty model id without spaces.");
    }
    let api_key_env = input
        .api_key_env
        .as_deref()
        .map(str::trim)
        .filter(|v| !v.is_empty());
    if let Some(env_name) = api_key_env {
        if !valid_env_name(env_name) {
            bail!("Invalid api_key_env '{env_name}': use UPPER_SNAKE_CASE (e.g. NVIDIA_API_KEY).");
        }
    }
    let api_key = input
        .api_key
        .as_deref()
        .map(str::trim)
        .filter(|v| !v.is_empty());
    if let Some(key) = api_key {
        if key.len() > 512 || key.chars().any(|c| c.is_whitespace() || c.is_control()) {
            bail!("Invalid api_key: expected a single token without whitespace (max 512 chars).");
        }
    }
    if input.context_window == Some(0) {
        bail!("Invalid context_window 0: omit it or use a positive token count.");
    }

    let profile = NamedProviderConfig {
        provider_type: NamedProviderType::OpenAiCompatible,
        base_url,
        api_key_env: api_key_env.map(str::to_string),
        api_key: api_key.map(str::to_string),
        default_model: Some(model.clone()),
        requires_api_key: Some(api_key.is_some() || api_key_env.is_some()),
        model_catalog: input.model_catalog,
        models: vec![NamedProviderModelConfig {
            id: model,
            context_window: input.context_window,
            ..Default::default()
        }],
        supports_reasoning_effort: input.supports_reasoning_effort.then_some(true),
        ..Default::default()
    };
    Ok((name, profile))
}

/// Validate, persist to config.toml, and return the applied profile name.
pub fn apply(input: &ProviderConfigureInput) -> Result<String> {
    let (name, profile) = validate_and_build(input)?;
    crate::config::Config::set_named_provider(&name, &profile, input.make_default)?;
    Ok(name)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn valid_input() -> ProviderConfigureInput {
        ProviderConfigureInput {
            name: "nvidia".to_string(),
            base_url: "https://integrate.api.nvidia.com/v1".to_string(),
            model: "minimaxai/minimax-m3.1-flash".to_string(),
            api_key_env: Some("NVIDIA_API_KEY".to_string()),
            api_key: None,
            context_window: Some(204800),
            supports_reasoning_effort: false,
            model_catalog: true,
            make_default: true,
        }
    }

    #[test]
    fn builds_profile_from_valid_input() {
        let (name, profile) = validate_and_build(&valid_input()).expect("valid");
        assert_eq!(name, "nvidia");
        assert_eq!(profile.provider_type, NamedProviderType::OpenAiCompatible);
        assert_eq!(profile.base_url, "https://integrate.api.nvidia.com/v1");
        assert_eq!(profile.api_key_env.as_deref(), Some("NVIDIA_API_KEY"));
        assert_eq!(profile.requires_api_key, Some(true));
        assert_eq!(profile.models.len(), 1);
        assert_eq!(profile.models[0].id, "minimaxai/minimax-m3.1-flash");
        assert_eq!(profile.models[0].context_window, Some(204800));
        assert_eq!(profile.supports_reasoning_effort, None);
        assert!(profile.model_catalog);
    }

    #[test]
    fn rejects_bad_slug_url_env_and_model() {
        let mut bad = valid_input();
        bad.name = "../etc".to_string();
        assert!(validate_and_build(&bad).is_err());

        let mut bad = valid_input();
        bad.name = "Has Space".to_string();
        assert!(validate_and_build(&bad).is_err());

        let mut bad = valid_input();
        bad.base_url = "ftp://example.com/v1".to_string();
        assert!(validate_and_build(&bad).is_err());

        let mut bad = valid_input();
        bad.base_url = "https://".to_string();
        assert!(validate_and_build(&bad).is_err());

        let mut bad = valid_input();
        bad.api_key_env = Some("nvidia-key".to_string());
        assert!(validate_and_build(&bad).is_err());

        let mut bad = valid_input();
        bad.model = "has space".to_string();
        assert!(bad.model.chars().any(|c| c == ' '));
        assert!(validate_and_build(&bad).is_err());

        let mut bad = valid_input();
        bad.context_window = Some(0);
        assert!(validate_and_build(&bad).is_err());
    }

    #[test]
    fn builds_profile_with_direct_api_key() {
        let mut input = valid_input();
        input.api_key = Some("nvapi-testkey123".to_string());
        input.api_key_env = None;
        let (_name, profile) = validate_and_build(&input).expect("valid");
        assert_eq!(profile.api_key.as_deref(), Some("nvapi-testkey123"));
        assert_eq!(profile.requires_api_key, Some(true));
    }

    #[test]
    fn rejects_api_key_with_whitespace() {
        let mut input = valid_input();
        input.api_key = Some("key with spaces".to_string());
        assert!(validate_and_build(&input).is_err());
        let mut input = valid_input();
        input.api_key = Some("line1\nline2".to_string());
        assert!(validate_and_build(&input).is_err());
    }

    #[test]
    fn trims_trailing_slash_and_blank_env() {
        let mut input = valid_input();
        input.base_url = "https://integrate.api.nvidia.com/v1///".to_string();
        input.api_key_env = Some("  ".to_string());
        let (_name, profile) = validate_and_build(&input).expect("valid");
        assert_eq!(profile.base_url, "https://integrate.api.nvidia.com/v1");
        assert_eq!(profile.api_key_env, None);
        assert_eq!(profile.requires_api_key, Some(false));
    }
}
