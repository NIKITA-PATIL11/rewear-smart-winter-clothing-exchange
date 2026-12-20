# ReWear architecture

```mermaid
flowchart TD
  Browser[Mobile or desktop browser] -->|HTML, CSS, JavaScript| Amplify[AWS Amplify Hosting]
  Browser -->|POST items / GET items / claim| API[API Gateway HTTP API]
  Browser -->|Presigned PUT upload| S3[(S3 ReWearPhotos bucket)]
  API --> Lambda[AWS Lambda - Node.js 20]
  Lambda --> Dynamo[(DynamoDB ReWearItems)]
  Lambda --> S3

  Dynamo -. ConditionExpression prevents duplicate claims .-> Lambda
  S3 -. Public read for item photos .-> Browser
```

Use this diagram as the architecture slide or screenshot for the demo video.
