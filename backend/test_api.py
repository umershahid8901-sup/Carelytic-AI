import os
import sys
from dotenv import load_dotenv
from google import genai

load_dotenv()

api_key = os.environ.get("GOOGLE_API_KEY")
client = genai.Client(api_key=api_key)

# Test with a simple text-only message first to verify multimodal works
print("Test 1: Simple text generation...")
try:
    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents='What is CBC blood test? Answer in one sentence.'
    )
    print(f"  SUCCESS: {response.text.strip()[:100]}")
except Exception as e:
    print(f"  FAILED: {e}")

# Now test with a sample image (create a minimal PNG)
print("\nTest 2: Multimodal image analysis...")
try:
    # Read a test image if available, else create a minimal one
    import struct, zlib

    def create_minimal_png():
        """Creates a tiny 1x1 white PNG in bytes"""
        def chunk(name, data):
            c = name + data
            return struct.pack('>I', len(data)) + c + struct.pack('>I', zlib.crc32(c) & 0xffffffff)
        
        sig = b'\x89PNG\r\n\x1a\n'
        ihdr = chunk(b'IHDR', struct.pack('>IIBBBBB', 1, 1, 8, 2, 0, 0, 0))
        idat = chunk(b'IDAT', zlib.compress(b'\x00\xff\xff\xff'))
        iend = chunk(b'IEND', b'')
        return sig + ihdr + idat + iend

    image_bytes = create_minimal_png()
    image_part = genai.types.Part.from_bytes(data=image_bytes, mime_type='image/png')
    
    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents=["Describe this image in one word.", image_part],
        config=genai.types.GenerateContentConfig(
            response_mime_type="application/json"
        )
    )
    print(f"  SUCCESS: {response.text.strip()[:200]}")
except Exception as e:
    print(f"  FAILED: {type(e).__name__}: {e}")

print("\nTest 3: Checking Part.from_bytes API...")
try:
    p = genai.types.Part.from_bytes(data=b'\x89PNG', mime_type='image/png')
    print(f"  Part created successfully: {type(p)}")
except Exception as e:
    print(f"  FAILED: {e}")
    # Try alternative
    print("  Trying alternative Part creation...")
    try:
        from google.genai import types
        p = types.Part(inline_data=types.Blob(mime_type='image/png', data=b'\x89PNG'))
        print(f"  Alternative SUCCESS: {type(p)}")
    except Exception as e2:
        print(f"  Alternative also failed: {e2}")
