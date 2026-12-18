#!/usr/bin/env bash
# One-time: lets GitHub redeploy the app on Cloud Run after each merge to main.
# Run in Google Cloud Shell from the repository folder (after deploy/cloudrun.sh has run once):
#   bash deploy/setup-autodeploy.sh
# No keys are created: GitHub signs in with short-lived tokens, and only from this
# repository's main branch.
set -euo pipefail
REPO="michellereikilove-ops/beyond-the-veil"
PROJECT="$(gcloud config get-value project 2>/dev/null || true)"
[ -n "$PROJECT" ] || { echo "Choose your project first: gcloud config set project YOUR_PROJECT_ID"; exit 1; }
PN="$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')"
RUNTIME_SA="${PN}-compute@developer.gserviceaccount.com"
DEPLOYER="github-deployer@${PROJECT}.iam.gserviceaccount.com"

echo "== Turning on sign-in services"
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com

echo "== Deployer account for GitHub"
gcloud iam service-accounts describe "$DEPLOYER" >/dev/null 2>&1 || \
  gcloud iam service-accounts create github-deployer --display-name="GitHub deploys"
for role in roles/run.sourceDeveloper roles/serviceusage.serviceUsageConsumer roles/logging.viewer; do
  gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$DEPLOYER" \
    --role="$role" --condition=None >/dev/null
done
gcloud iam service-accounts add-iam-policy-binding "$RUNTIME_SA" \
  --member="serviceAccount:$DEPLOYER" --role="roles/iam.serviceAccountUser" >/dev/null

echo "== Trust GitHub (this repository's main branch only)"
gcloud iam workload-identity-pools describe github --location=global >/dev/null 2>&1 || \
  gcloud iam workload-identity-pools create github --location=global --display-name="GitHub"
gcloud iam workload-identity-pools providers describe github-repo --location=global \
  --workload-identity-pool=github >/dev/null 2>&1 || \
  gcloud iam workload-identity-pools providers create-oidc github-repo --location=global \
    --workload-identity-pool=github --display-name="beyond-the-veil" \
    --issuer-uri="https://token.actions.githubusercontent.com" \
    --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.ref=assertion.ref" \
    --attribute-condition="assertion.repository=='${REPO}' && assertion.ref=='refs/heads/main'"
gcloud iam service-accounts add-iam-policy-binding "$DEPLOYER" --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/${PN}/locations/global/workloadIdentityPools/github/attribute.repository/${REPO}" >/dev/null

echo
echo "Done. From now on, merging app changes on GitHub redeploys the app by itself (about 10 minutes)."
echo "Workflow settings to match: PROJECT_ID=$PROJECT  provider=projects/$PN/locations/global/workloadIdentityPools/github/providers/github-repo"
