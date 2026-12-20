# ReWear

## Problem statement
Many warm clothes sit unused while families in India need affordable winter wear. ReWear is a simple local exchange platform for jackets, sweaters, blankets, shawls, gloves and other winter items.

## Solution
Donors post a warm item with a photo, city, size and offer type. A person can browse, filter and claim it directly. Donate mode makes an item free; exchange mode shows what the donor would like in return.

## Features
- Donate or exchange an item
- Direct S3 photo upload through a presigned URL
- Browse and filter by city, category, size and mode
- Available-only toggle
- Claim modal with atomic DynamoDB condition
- Browser profile saved in localStorage
- Mobile-friendly winter design
- Local demo mode when no API URL is configured

## Architecture

```mermaid
flowchart LR
  U[User / donor] --> A[Amplify static website]
  A --> G[API Gateway HTTP API]
  G --> L[AWS Lambda Node.js 20]
  L --> D[(DynamoDB ReWearItems)]
  A --> S3[S3 photos bucket]
  L -->|presigned PUT URL| S3
```

## AWS services and why
- **AWS Amplify**: simple drag-and-drop hosting for the static frontend
- **API Gateway**: public HTTP API with CORS
- **AWS Lambda**: one small Node.js API implementation
- **DynamoDB**: serverless item storage and atomic claim protection
- **S3**: private upload flow with public read for item photos
- **SAM**: repeatable infrastructure as code in ap-south-1

## Deploy from Windows PowerShell
See [deploy.md](deploy.md) for exact commands.

1. Install AWS CLI, SAM CLI and configure `aws configure`.
2. Run `sam build`, `sam validate`, then `sam deploy --guided`.
3. Copy the `ApiUrl` output into `frontend/config.js`.
4. Zip `frontend` and upload it through Amplify.
5. Seed sample items with `node seed/seed.js "API_URL"`.

## Run locally
Open `frontend/index.html` directly in a browser. With `API_BASE_URL` empty, ReWear uses localStorage and displays demo items. To use the deployed API, paste the ApiUrl in `frontend/config.js`.

## Test Lambda locally
After installing dependencies and building:
```powershell
sam local start-api
curl http://127.0.0.1:3000/items
```

## Demo
See [docs/demo-script.md](docs/demo-script.md). Architecture screenshot: [docs/architecture.md](docs/architecture.md).

## Future scope
Chat, map-based discovery, Cognito login, AI item matching and NGO partnerships.

## Team
Team name: **Add team name**  
Members: **Add names**
