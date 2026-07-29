import asyncio
import httpx
from dotenv import load_dotenv
import os

load_dotenv()

async def test_groq():
    api_key = os.getenv("GROQ_API_KEY")
    model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
    url = "https://api.groq.com/openai/v1/chat/completions"
    
    print(f"Testing Groq API with Key: {api_key[:6]}...{api_key[-4:]}")
    print(f"Model: {model}")
    
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": model,
        "messages": [{"role": "user", "content": "Say 'Connection Successful'"}],
        "max_tokens": 10
    }
    
    async with httpx.AsyncClient(timeout=10) as client:
        try:
            response = await client.post(url, headers=headers, json=payload)
            if response.status_code == 200:
                print("✅ [SUCCESS]: API Key is valid and working.")
                print(f"Response: {response.json()['choices'][0]['message']['content']}")
            else:
                print(f"❌ [FAILURE]: Status {response.status_code}")
                print(f"Body: {response.text}")
        except Exception as e:
            print(f"❌ [ERROR]: {str(e)}")

if __name__ == "__main__":
    asyncio.run(test_groq())
