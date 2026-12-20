import crypto from "node:crypto";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, ScanCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const region = process.env.AWS_REGION || "ap-south-1";
const tableName = process.env.TABLE_NAME;
const bucketName = process.env.BUCKET_NAME;
const dynamo = DynamoDBDocumentClient.from(new DynamoDBClient({ region }));
const s3 = new S3Client({ region });

const corsHeaders = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS"
};

function response(statusCode, body) {
  return { statusCode, headers: corsHeaders, body: JSON.stringify(body) };
}

function parseBody(event) {
  try {
    return event.body ? JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, "base64").toString() : event.body) : {};
  } catch {
    throw { status: 400, message: "Invalid JSON body" };
  }
}

function requireText(body, name, maxLength = 100) {
  const value = typeof body[name] === "string" ? body[name].trim() : "";
  if (!value) throw { status: 400, message: `${name} is required` };
  if (value.length > maxLength) throw { status: 400, message: `${name} is too long` };
  return value;
}

async function uploadUrl(body) {
  const fileType = requireText(body, "fileType", 100);
  if (!/^image\/(jpeg|png|webp|gif)$/.test(fileType)) {
    throw { status: 400, message: "fileType must be a supported image type" };
  }
  const extension = fileType.split("/")[1] === "jpeg" ? "jpg" : fileType.split("/")[1];
  const key = `items/${crypto.randomUUID()}.${extension}`;
  const uploadUrl = await getSignedUrl(s3, new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
    ContentType: fileType
  }), { expiresIn: 300 });
  return response(200, { uploadUrl, imageUrl: `https://${bucketName}.s3.${region}.amazonaws.com/${key}` });
}

async function createItem(body) {
  const title = requireText(body, "title", 80);
  const category = requireText(body, "category", 20);
  const size = requireText(body, "size", 20);
  const city = requireText(body, "city", 50);
  const mode = requireText(body, "mode", 20);
  const contactName = requireText(body, "contactName", 60);
  const contact = requireText(body, "contact", 100);
  if (!["jacket","sweater","blanket","shawl","gloves","other"].includes(category)) throw { status: 400, message:"Invalid category" };
  if (!["S","M","L","XL","Kids","Free"].includes(size)) throw { status: 400, message:"Invalid size" };
  if (!["donate","exchange"].includes(mode)) throw { status: 400, message:"Invalid mode" };
  if (body.description && typeof body.description !== "string") throw { status: 400, message:"description must be text" };
  if (body.description?.length > 500) throw { status: 400, message:"description is too long" };
  if (body.imageUrl && typeof body.imageUrl !== "string") throw { status: 400, message:"imageUrl must be text" };
  if (body.wantedInReturn && typeof body.wantedInReturn !== "string") throw { status: 400, message:"wantedInReturn must be text" };

  const item = {
    id: crypto.randomUUID(),
    title,
    category,
    size,
    city,
    mode,
    wantedInReturn: mode === "exchange" ? String(body.wantedInReturn || "").trim().slice(0,100) : "",
    description: typeof body.description === "string" ? body.description.trim().slice(0,500) : "",
    imageUrl: typeof body.imageUrl === "string" ? body.imageUrl.trim().slice(0,2048) : "",
    contactName,
    contact,
    status: "available",
    createdAt: new Date().toISOString()
  };
  await dynamo.send(new PutCommand({ TableName: tableName, Item: item }));
  return response(201, item);
}

async function listItems(event) {
  const result = await dynamo.send(new ScanCommand({ TableName: tableName }));
  const query = event.queryStringParameters || {};
  let items = result.Items || [];
  const filters = ["city","category","size","mode","status"];
  for (const key of filters) {
    if (query[key]) {
      items = items.filter((item) => key === "city"
        ? String(item[key] || "").toLowerCase().includes(query[key].toLowerCase())
        : String(item[key] || "").toLowerCase() === query[key].toLowerCase());
    }
  }
  items.sort((a,b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  return response(200, { items });
}

async function claimItem(event) {
  const body = parseBody(event);
  const claimerName = requireText(body, "claimerName", 60);
  const claimerContact = requireText(body, "claimerContact", 100);
  const id = event.pathParameters?.id;
  if (!id) throw { status: 400, message:"Item id is required" };
  try {
    const result = await dynamo.send(new UpdateCommand({
      TableName: tableName,
      Key: { id },
      UpdateExpression: "SET #status = :claimed, claimerName = :claimerName, claimerContact = :claimerContact, claimedAt = :claimedAt",
      ConditionExpression: "attribute_exists(id) AND (#status = :available)",
      ExpressionAttributeNames: { "#status": "status" },
      ExpressionAttributeValues: {
        ":claimed": "claimed",
        ":available": "available",
        ":claimerName": claimerName,
        ":claimerContact": claimerContact,
        ":claimedAt": new Date().toISOString()
      },
      ReturnValues: "ALL_NEW"
    }));
    return response(200, {
      status:"claimed",
      contactName: result.Attributes.contactName,
      contact: result.Attributes.contact
    });
  } catch (error) {
    if (error.name === "ConditionalCheckFailedException") throw { status:409, message:"This item is already claimed" };
    throw error;
  }
}

export async function handler(event) {
  try {
    const route = event.requestContext?.http?.method || event.httpMethod || "";
    const path = event.rawPath || event.path || "";
    if (route === "OPTIONS") return response(200, {});
    if (route === "POST" && path === "/upload-url") return await uploadUrl(parseBody(event));
    if (route === "POST" && path === "/items") return await createItem(parseBody(event));
    if (route === "GET" && path === "/items") return await listItems(event);
    if (route === "POST" && /^\/items\/[^/]+\/claim$/.test(path)) return await claimItem(event);
    return response(404, { error:"Route not found" });
  } catch (error) {
    console.error(JSON.stringify({ error:error.message || error }));
    if (error.status) return response(error.status, { error:error.message });
    return response(500, { error:"Internal server error" });
  }
}
