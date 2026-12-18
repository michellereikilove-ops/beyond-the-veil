#!/usr/bin/env bash
# Puts BEYONDtheVEIL on Google Cloud Run, inside the free allowance for one person.
# Run it in Google Cloud Shell from the repository folder:  bash deploy/cloudrun.sh
# Safe to run again: it reuses what already exists and deploys the latest code.
set -euo pipefail
cd "$(dirname "$0")/.."

REGION="${REGION:-us-central1}"      # us-central1 has free Cloud Storage
SERVICE="beyond-the-veil"
PROJECT="$(gcloud config get-value project 2>/dev/null || true)"
if [ -z "$PROJECT" ]; then
  echo "Choose your project first:  gcloud config set project YOUR_PROJECT_ID"; exit 1
fi
BUCKET="${PROJECT}-bv-data"
PROJECT_NUMBER="$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')"
SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"

echo "== Turning on the Google services the app needs (a minute or two)"
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  secretmanager.googleapis.com storage.googleapis.com billingbudgets.googleapis.com

echo "== Storage for your saved data (birth data, people, cached readings)"
if ! gcloud storage buckets describe "gs://$BUCKET" >/dev/null 2>&1; then
  gcloud storage buckets create "gs://$BUCKET" --location="$REGION" --uniform-bucket-level-access
fi
gcloud storage buckets add-iam-policy-binding "gs://$BUCKET" \
  --member="serviceAccount:$SA" --role="roles/storage.objectUser" >/dev/null

echo "== Private settings (typed here, stored in Google Secret Manager, never shown)"
ask_secret() {  # name, prompt, optional(yes/no); returns 1 if skipped
  if ! gcloud secrets describe "$1" >/dev/null 2>&1; then
    local value=""
    while [ -z "$value" ]; do
      read -rsp "   $2: " value </dev/tty || value=""; echo
      if [ -z "$value" ] && [ "$3" = "yes" ]; then echo "   Skipped."; return 1; fi
    done
    printf '%s' "$value" | gcloud secrets create "$1" --data-file=- --replication-policy=automatic >/dev/null
  else
    echo "   $1 already saved (to change it: gcloud secrets versions add $1 --data-file=-)"
  fi
  gcloud secrets add-iam-policy-binding "$1" --member="serviceAccount:$SA" \
    --role="roles/secretmanager.secretAccessor" >/dev/null
}
SECRETS="BV_PASSWORD=bv-password:latest"
echo "   The Claude key is optional. Press Enter to skip it: the app then writes readings with its built-in (free) writer."
if ask_secret anthropic-key "Paste your Claude API key, or press Enter to skip" yes; then
  SECRETS="ANTHROPIC_API_KEY=anthropic-key:latest,$SECRETS"
fi
ask_secret bv-password "Choose a password for opening the app" no

echo "== Letting Google build the app from this code"
gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$SA" \
  --role="roles/run.builder" --condition=None >/dev/null

echo "== Building and starting the app (first time about 10 minutes)"
gcloud run deploy "$SERVICE" --source . --region "$REGION" --quiet \
  --allow-unauthenticated --port 3000 --cpu 1 --memory 1Gi \
  --min-instances 0 --max-instances 1 --execution-environment gen2 \
  --set-secrets "$SECRETS" \
  --add-volume "name=data,type=cloud-storage,bucket=$BUCKET" \
  --add-volume-mount "volume=data,mount-path=/data"

echo "== Keeping only the newest app builds (stays inside the free storage)"
gcloud artifacts repositories set-cleanup-policies cloud-run-source-deploy \
  --location="$REGION" --policy=deploy/cleanup-policy.json >/dev/null || \
  echo "   (could not set the cleanup rule; harmless)"

echo "== \$1 budget alert (emails you at 50% and 100%)"
BILLING="$(gcloud billing projects describe "$PROJECT" --format='value(billingAccountName)' | sed 's|billingAccounts/||')"
if [ -n "$BILLING" ] && ! gcloud billing budgets list --billing-account="$BILLING" --format='value(displayName)' 2>/dev/null | grep -q "BEYONDtheVEIL"; then
  gcloud billing budgets create --billing-account="$BILLING" --display-name="BEYONDtheVEIL alert" \
    --budget-amount=1USD --threshold-rule=percent=0.5 --threshold-rule=percent=1.0 \
    --filter-projects="projects/$PROJECT" >/dev/null || echo "   (set the budget in Billing > Budgets & alerts instead)"
fi

URL="$(gcloud run services describe "$SERVICE" --region "$REGION" --format='value(status.url)')"
echo
echo "Done. Your app: $URL"
echo "On your phone: open that link in Chrome, sign in, then menu > Add to Home screen."
