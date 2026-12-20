# ReWear - 3-minute demo script

## 0:00-0:35 Problem
"Every winter, warm clothes sit unused in cupboards while families struggle to afford a jacket or blanket. ReWear makes winter clothing exchange local and simple."

## 0:35-1:15 Live walkthrough
1. Open the home page and explain the mission.
2. Add a jacket, choose Donate, enter a city and contact details.
3. Upload a photo and submit.
4. Open Find Clothes and filter by city or category.

## 1:15-2:05 Claim and AWS
1. Open a listing and claim it.
2. Enter your name and contact, then show the donor's details.
3. Explain that API Gateway sends HTTP requests to Lambda.
4. DynamoDB stores items and a ConditionExpression ensures two people cannot claim the same item.
5. S3 receives the photo through a presigned upload URL.

## 2:05-2:35 Amplify and impact
"Amplify hosts this plain HTML frontend. The platform reduces textile waste, makes winter clothing affordable and helps neighbours share warmth."

## 2:35-3:00 Close
"ReWear is fast to use, built for India and ready to extend with NGO partnerships, chat or login. ReWear - give warm clothes a second winter."
