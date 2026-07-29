async function test() {
  const url = 'http://localhost:3000/api/suggest';
  const body = JSON.stringify({ ingredients: ["pork", "garlic"] });
  const headers = { 'Content-Type': 'application/json' };

  console.log("Making request to capture stream...");
  const res = await fetch(url, { method: 'POST', body, headers });
  
  if (!res.ok) {
    console.error("Error:", res.status, await res.text());
  } else {
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const text = decoder.decode(value, { stream: true });
      process.stdout.write(text);
    }
  }
}
test();
