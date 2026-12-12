# Weekly RSSL customer report

## Switch the existing Monday report to 67 Res

1. Open [Apps Script](https://script.google.com/home) under the existing sender account and open **RSSL Weekly Customer Insights**.
2. Keep the existing script properties and scheduled trigger. Replace the contents of `Code.gs` with the [complete updated script](https://raw.githubusercontent.com/angussullivan/RSSL-laundry/main/scripts/RSSL_Weekly_Email_Apps_Script.gs). Save it.
3. Run `verifyRsslMigration` once. This checks 42 days of data and logs only a count. It does not send email. On first run the script uses its old credential solely at the old project to obtain a report-only token. After a successful read it saves the new token in Script Properties.
4. Confirm that the output agrees with the last 42 days in the destination, then run the check again using the saved token. Preserve the scheduled `sendWeeklyRsslReport` trigger and the last-sent-week property.
5. Once verified, remove the obsolete `RSSL_SUPABASE_SECRET_KEY` property from the private script. Never put a 67 Res administrator key into the script, the website or the repository. Limit script editor access to the owner.

If the check fails, keep the old project online. Restore the previous script version if needed. Never delete the original project until final reconciliation, kiosk verification and report activation.

## How the scheduled email works

- `sendTestReportNow`: partial **current week**, clearly marked TEST.
- `sendWeeklyRsslReport`: full **previous Monday–Sunday** (Sydney local dates).
- Reads only the survey endpoint using the private `RSSL_REPORT_TOKEN` script property.
- Sends aggregate first-time/returning customer, Google Maps/Search discovery,
  Google usage today, satisfaction and improvement metrics.
- Each weekly report now compares **Last week**, **Previous week** and a **6-week average / benchmark**.
- The benchmark uses the six completed Monday–Sunday weeks ending the preceding Sunday. Survey counts are averaged per calendar week (including zero-response weeks). Percentages are pooled across all answered surveys in the six weeks (response-weighted). The email states the dates and sample size.
- While the kiosk is new, the six-week mean includes weeks before launch and may appear artificially low.
- Differences in customer language selection never affect stored codes;
  the database is still interpreted in English.
- Send permission uses **MailApp**, which can send mail as the signed-in
  account but **cannot read your Gmail inbox**. This is narrower access
  than GmailApp and more resilient than SMTP.
- Customer responses are anonymous. There is no verified paid-ad attribution,
  laundromat revenue or Google Ads spend in this report.


## Troubleshooting

Check **Executions** for the most recent result, then **Triggers** for Monday scheduling. If authorisation fails, check that the correct private script is open. The token and any original credentials must stay private. A fresh deployment needs an authorised report token. A full database key cannot replace it.
