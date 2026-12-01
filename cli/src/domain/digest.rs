use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum DigestSchedule {
    Daily,
    Weekly,
}

impl DigestSchedule {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "daily" => Some(Self::Daily),
            "weekly" => Some(Self::Weekly),
            _ => None,
        }
    }

    pub fn name(self) -> &'static str {
        match self {
            Self::Daily => "daily",
            Self::Weekly => "weekly",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct DigestPlan {
    pub schedule: &'static str,
    pub command: String,
    pub cron_line: String,
    pub systemd_on_calendar: &'static str,
    pub note: &'static str,
}

/// Render copyable cron/systemd schedules without silently installing background daemons.
pub fn render_digest_plan(site: &str, schedule: DigestSchedule) -> DigestPlan {
    let command = match schedule {
        DigestSchedule::Daily => format!("kokumi moved --since yesterday --budget 2k --site {site}"),
        DigestSchedule::Weekly => format!("kokumi moved --since 7d --budget 2k --site {site}"),
    };
    let (cron_expr, systemd_on_calendar) = match schedule {
        DigestSchedule::Daily => ("0 8 * * *", "daily"),
        DigestSchedule::Weekly => ("0 8 * * 1", "Mon *-*-* 08:00:00"),
    };
    DigestPlan {
        schedule: schedule.name(),
        cron_line: format!("{cron_expr} {command}"),
        command,
        systemd_on_calendar,
        note: "Kokumi does not install OS daemons automatically; add the cron line or pass it to your assistant scheduler.",
    }
}
