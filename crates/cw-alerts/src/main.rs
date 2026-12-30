//! `cw-alerts run [--dry-run] [--preview]`
//!
//! Reads subscribers and new postings from Supabase when `SUPABASE_URL` and
//! `SUPABASE_SERVICE_ROLE_KEY` are set, otherwise uses fictional demo data (always a dry run).
//! Sends through Resend only when `RESEND_API_KEY` and `ALERTS_FROM` are set and `--dry-run` is
//! absent. The log holds counts only: never an address, a token or a posting.

use std::process::ExitCode;

use anyhow::bail;
use clap::{Parser, Subcommand};
use cw_alerts::digest::{self, FIRST_WINDOW_DAYS};
use cw_alerts::run::{DEFAULT_MAX_EMAILS, Delivery, Settings, prepare, run};
use cw_alerts::store::Store;
use cw_alerts::{demo, render, resend};
use jiff::{SignedDuration, Timestamp};

#[derive(Parser)]
#[command(
    name = "cw-alerts",
    version,
    about = "Daily digest of new postings for Path"
)]
struct Cli {
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    /// Build the digests and send them (or only count them in a dry run).
    Run {
        /// Never send, even if a Resend key is present.
        #[arg(long)]
        dry_run: bool,
        /// Print the first rendered email. Only allowed with the fictional demo data.
        #[arg(long)]
        preview: bool,
        /// Emails per run (Resend free tier: 100 a day).
        #[arg(long, default_value_t = DEFAULT_MAX_EMAILS)]
        max_emails: usize,
    },
}

fn secret(name: &str) -> Option<String> {
    std::env::var(name).ok().filter(|v| !v.is_empty())
}

#[tokio::main]
async fn main() -> ExitCode {
    match execute(Cli::parse()).await {
        Ok(code) => code,
        Err(error) => {
            eprintln!("error: {error:#}");
            ExitCode::FAILURE
        }
    }
}

async fn execute(cli: Cli) -> anyhow::Result<ExitCode> {
    let Command::Run {
        dry_run,
        preview,
        max_emails,
    } = cli.command;
    let now = Timestamp::now();
    let site_url = secret("SITE_URL");

    let store = match (secret("SUPABASE_URL"), secret("SUPABASE_SERVICE_ROLE_KEY")) {
        (Some(url), Some(key)) => Some(Store::new(&url, &key)?),
        _ => None,
    };
    if preview && store.is_some() {
        bail!(
            "--preview prints an email, so it only works with the demo data (no Supabase secrets)"
        );
    }

    let (recipients, candidates) = match &store {
        Some(store) => {
            let recipients = store.recipients().await?;
            let since = recipients
                .iter()
                .map(|r| digest::since(r, now))
                .min()
                .unwrap_or_else(|| now - SignedDuration::from_hours(FIRST_WINDOW_DAYS * 24));
            (recipients, store.candidates(since).await?)
        }
        None => {
            println!(
                "mode=demo (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set; fictional data)"
            );
            (demo::recipients(now), demo::candidates(now))
        }
    };

    let mailer = match (store.is_some() && !dry_run, secret("RESEND_API_KEY")) {
        (true, Some(key)) => {
            let Some(from) = secret("ALERTS_FROM") else {
                bail!("RESEND_API_KEY is set but ALERTS_FROM is not");
            };
            let url = secret("RESEND_API_URL").unwrap_or_else(|| resend::API_URL.into());
            Some(resend::Resend::new(&url, &key, &from)?)
        }
        _ => None,
    };
    // A real email with a placeholder unsubscribe link would be a legal problem, so sending
    // requires the real site address.
    if mailer.is_some() && site_url.is_none() {
        bail!("RESEND_API_KEY is set but SITE_URL is not (needed for the unsubscribe link)");
    }
    let site_url = site_url.unwrap_or_else(|| "https://path.example".into());
    println!("mode={}", if mailer.is_some() { "send" } else { "dry-run" });

    if preview {
        let digests = prepare(&recipients, &candidates, now);
        if let Some(first) = digests.first() {
            let email = render::render(first, &site_url);
            println!("--- subject: {}\n{}", email.subject, email.text);
        }
    }

    let report = run(
        &recipients,
        &candidates,
        &Delivery {
            mailer: mailer.as_ref(),
            store: store.as_ref(),
        },
        &Settings {
            site_url: &site_url,
            max_emails,
        },
        now,
    )
    .await;
    println!("{report}");
    Ok(exit_code(&report))
}

fn exit_code(report: &cw_alerts::run::Report) -> ExitCode {
    if report.failed > 0 {
        ExitCode::FAILURE
    } else {
        ExitCode::SUCCESS
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use cw_alerts::run::Report;

    #[test]
    fn exit_code_fails_only_when_sends_fail() {
        assert_eq!(exit_code(&Report::default()), ExitCode::SUCCESS);
        assert_eq!(
            exit_code(&Report {
                sent: 5,
                over_cap: 2,
                ..Report::default()
            }),
            ExitCode::SUCCESS
        );
        assert_eq!(
            exit_code(&Report {
                sent: 4,
                failed: 1,
                ..Report::default()
            }),
            ExitCode::FAILURE
        );
    }
}
