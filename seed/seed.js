const API = process.argv[2] || process.env.API_BASE_URL;

if (!API) {
  console.error("Usage: node seed/seed.js https://<api-id>.execute-api.ap-south-1.amazonaws.com");
  process.exit(1);
}

const items = [
  ["Navy winter jacket","jacket","L","Pune","donate","","Warm fleece lining, lightly used","Rohan","rohandev@example.com","🧥"],
  ["Woolen sweater","sweater","M","Mumbai","exchange","A blanket","Soft wool blend, excellent condition","Meera","9876543210","🧶"],
  ["Kids puffer jacket","jacket","Kids","Delhi","donate","","Good for ages 6-8","Arjun","arjun@example.com","🧥"],
  ["Warm wool shawl","shawl","Free","Nashik","donate","","Handloom shawl in burgundy","Sneha","9898989898","🧣"],
  ["Double layer blanket","blanket","XL","Ahmedabad","exchange","Winter jacket","Clean and warm, from smoke-free home","Kavita","kavita@example.com","🛏️"],
  ["Wool gloves","gloves","M","Jaipur","donate","","Pack of two pairs","Vikas","9765432100","🧤"],
  ["Men's insulated coat","jacket","XL","Shimla","donate","","Thick winter coat, no damage","Ishaan","ishaan@example.com","🧥"],
  ["Children's wool sweater","sweater","Kids","Lucknow","exchange","Kids gloves","Bright blue, washed and packed","Neha","neha@example.com","🧶"],
  ["Handwoven blanket","blanket","L","Bhopal","donate","","Warm handmade cotton blanket","Farhan","farhan@example.com","🛏️"],
  ["Cashmere-style shawl","shawl","Free","Bengaluru","donate","","Large soft shawl for winter","Priya","9876501234","🧣"]
].map(([title,category,size,city,mode,wantedInReturn,description,contactName,contact,emoji]) => ({
  title,category,size,city,mode,wantedInReturn,description,
  imageUrl:"",
  emoji,
  contactName,contact
}));

for (const item of items) {
  const response = await fetch(`${API.replace(/\/$/, "")}/items`, {
    method:"POST",
    headers:{ "Content-Type":"application/json" },
    body:JSON.stringify(item)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Failed: ${item.title} - ${data.error || response.status}`);
  console.log(`Added: ${item.title}`);
}
