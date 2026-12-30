Table	Main columns
organizations	id, name, logo_url, owner_language, plan, trial_ends_at, created_at
users	id, email, phone, name
memberships	org_id, user_id, role (owner or manager), branch_id for managers
branches	id, org_id, name, address, google_review_url, alert_whatsapp
staff	id, branch_id, name, role, active
qr_codes	id, short_code, branch_id, staff_id (optional), label, scans
feedback	id, qr_code_id, branch_id, staff_id, rating, audio_key, duration_s, language, transcript, english_translation, owner_language_text, summary, sentiment, sentiment_score, topics, staff_mentioned, urgency, urgency_reason, suggested_action, status (received, transcribed, analyzed, failed, needs review), resolved_at, resolved_by, note, consent_version, customer_phone (optional), created_at, deleted_at
jobs	id, type, payload, status (queued, running, done, failed), attempts, run_after, last_error
rate_limits	key, window_start, count
weekly_reports	id, branch_id, week_start, content, sent_at
subscriptions	org_id, razorpay_subscription_id, plan, status, current_period_end
usage	org_id, month, clips, audio_seconds, tokens_in, tokens_out, cost_inr
demo_requests	id, name, company, email, phone, business_type, message, created_at
audit_log	id, org_id, user_id, action, target, created_at