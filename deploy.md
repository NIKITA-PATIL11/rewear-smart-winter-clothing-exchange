# ReWear deployment - Windows PowerShell

Run these commands from the project root in this exact order.

```powershell
# 1. Confirm tools
aws --version
sam --version

# 2. Configure AWS for ap-south-1
aws configure
aws configure set region ap-south-1

# 3. Install Lambda dependencies
Set-Location backend
npm install
Set-Location ..

# 4. Check and build infrastructure
sam validate --lint
sam build

# 5. First guided deployment
sam deploy --guided
```

During `sam deploy --guided`, accept or enter:
- Stack name: `rewear`
- Region: `ap-south-1`
- Confirm IAM role creation: `Y`
- Allow SAM CLI IAM role creation: `Y`
- Save arguments: `Y`

## 6. Get the deployed API URL
The SAM output named `ApiUrl` is also visible with:

```powershell
aws cloudformation describe-stacks --stack-name rewear --query "Stacks[0].Outputs" --region ap-south-1 --output table
```

## 7. Configure the frontend
Paste the exact `ApiUrl` value into `frontend/config.js`:

```javascript
window.API_BASE_URL = "https://YOUR_API_ID.execute-api.ap-south-1.amazonaws.com";
```

Do not add a trailing slash.

## 8. Add sample data

```powershell
node seed/seed.js "https://YOUR_API_ID.execute-api.ap-south-1.amazonaws.com"
```

## 9. Package Amplify frontend

```powershell
Compress-Archive -Path frontend\* -DestinationPath rewear-amplify.zip -Force
```

Upload `rewear-amplify.zip` in AWS Amplify Console, choose **Deploy app**, then **Drag and drop**.

## Future deployments

```powershell
sam build
sam deploy
Compress-Archive -Path frontend\* -DestinationPath rewear-amplify.zip -Force
```
