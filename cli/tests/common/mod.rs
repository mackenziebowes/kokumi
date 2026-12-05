#![allow(dead_code)]

pub mod onboard;

use std::collections::BTreeMap;
use std::io;

use kokumi_cli::domain::config::{CliConfig, ConfigError, SecretToken, SiteEntry};
use kokumi_cli::ports::{ConfigPort, OutputPort};

pub const TEST_SECRET: &str = "secret_read_token_do_not_leak";

pub struct StubConfig;

impl ConfigPort for StubConfig {
    fn load(&self) -> Result<(CliConfig, Vec<String>), ConfigError> {
        let mut sites = BTreeMap::new();
        sites.insert(
            "main".into(),
            SiteEntry { url: "https://example.test".into(), token: SecretToken::new(TEST_SECRET), write_token: None, config_token: Some(SecretToken::new("config_tok")) },
        );
        Ok((CliConfig { default_site: Some("main".into()), sites }, vec![]))
    }
}

#[derive(Default)]
pub struct BufOut {
    pub stdout: String,
    pub stderr: String,
}

impl OutputPort for BufOut {
    fn write_stdout(&mut self, text: &str) -> io::Result<()> {
        self.stdout.push_str(text);
        Ok(())
    }

    fn write_stderr(&mut self, text: &str) -> io::Result<()> {
        self.stderr.push_str(text);
        Ok(())
    }
}

pub fn s(items: &[&str]) -> Vec<String> {
    items.iter().map(|v| (*v).to_string()).collect()
}
