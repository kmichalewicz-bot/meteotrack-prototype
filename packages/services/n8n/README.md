# n8n Campaign Engine — Meteotrack

n8n workflow automation for CRM campaigns, outreach sequences, and event-driven communication.

## Local Development

```bash
docker compose -f docker-compose.local.yml up -d
# Access n8n UI at http://localhost:5678
```

## GCP Deployment

### Prerequisites

1. **Cloud SQL PostgreSQL**:
```bash
gcloud sql instances create meteotrack-n8n \
  --database-version=POSTGRES_15 \
  --tier=db-f1-micro \
  --region=europe-west1 \
  --storage-size=10GB

gcloud sql databases create n8n --instance=meteotrack-n8n
gcloud sql users create n8n --instance=meteotrack-n8n --password=<generated>
```

2. **Secret Manager**:
```bash
echo -n "postgresql://n8n:<password>@/n8n?host=/cloudsql/meteotrack-master:europe-west1:meteotrack-n8n" | \
  gcloud secrets create N8N_DB_URL --data-file=-

openssl rand -base64 32 | gcloud secrets create N8N_ENCRYPTION_KEY --data-file=-
```

3. **IAP (Identity-Aware Proxy)**:
```bash
gcloud services enable iap.googleapis.com
gcloud iap web enable --resource-type=cloud-run --service=meteotrack-n8n
gcloud iap web add-iam-policy-binding \
  --member="domain:getmeteotrack.com" \
  --role="roles/iap.httpsResourceAccessor"
```

### Deploy

```bash
gcloud builds submit --config=cloudbuild.yaml .
```

## n8n Credentials Setup

After first deploy, configure in n8n UI:

| Credential | Purpose |
|-----------|---------|
| Vonage API | Voice/SMS/WhatsApp nodes |
| Google Cloud Firestore | Trigger/read/write nodes |
| SendGrid | Email campaigns |
| Google Chat | Internal notifications webhook |
| Firebase Functions | Base URL: `https://europe-west1-meteotrack-master.cloudfunctions.net` |

## Workflow Templates

- `workflows/cold-outreach.json` — Multi-channel lead outreach sequence
- `workflows/quote-followup.json` — Automated quote follow-up
- `workflows/weather-alert.json` — Weather-triggered farmer notifications
