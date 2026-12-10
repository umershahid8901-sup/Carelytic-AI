import json
from google import genai

# Priority order: try these models in sequence until one works
MODELS_PRIORITY = [
    'gemini-2.0-flash',
    'gemini-2.5-flash',
    'gemini-2.0-flash-lite',
    'gemini-1.5-flash',
    'gemini-1.5-flash-8b',
    'gemini-flash-latest',
]

class MedicalAnalyzer:
    def __init__(self, client=None):
        self.client = client

    def _generate_with_fallback(self, contents, config=None):
        """Try models in priority order until one succeeds."""
        last_error = None
        for model_name in MODELS_PRIORITY:
            try:
                print(f"Trying model: {model_name}")
                kwargs = {'model': model_name, 'contents': contents}
                if config:
                    kwargs['config'] = config
                response = self.client.models.generate_content(**kwargs)
                print(f"  SUCCESS with {model_name}")
                return response
            except Exception as e:
                err_str = str(e)
                print(f"  FAILED {model_name}: {err_str[:100]}")
                # Only retry on quota/availability errors, not auth errors
                if '401' in err_str or '400' in err_str:
                    raise e
                last_error = e
        raise last_error

    def analyze(self, image_bytes, mime_type='image/jpeg'):
        """Analyzes medical report image using Gemini with automatic model fallback."""
        if not self.client:
            return {"error": "AI model not configured. Please set GOOGLE_API_KEY."}

        prompt = """
        You are a friendly health expert explaining medical test results to a normal person who has NO medical knowledge.
        
        IMPORTANT RULES:
        - Use SIMPLE, EVERYDAY English. No medical jargon.
        - Explain things like you're talking to a friend.
        - Keep sentences short and easy to read.
        - Give practical, real-life advice (like "eat more spinach" instead of "increase iron-rich food intake").
        
        Analyze this medical report image and:
        1. Find all the test results (like Hemoglobin, Sugar Level, Blood Cells count, etc.).
        2. Check if each value is Normal, Low, or High compared to healthy ranges.
        3. For EACH test, explain in simple words what it checks and why it matters to your health.
        4. If something is not normal, tell what health problem it could cause (like "low energy", "weak bones", "diabetes risk").
        5. Give simple, easy-to-follow tips to fix or maintain each result.
        
        Return the analysis ONLY in this JSON format:
        {
          "overall_status": "Healthy / Attention Required / Critical",
          "summary": "A simple 2-3 sentence summary. Example: 'Most of your results look good! But your sugar level is a bit high, so you should cut down on sweets and walk more.'",
          "analysis": [
            {
              "marker": "Test Name",
              "description": "What this test checks in simple words. Example: 'This checks how much iron is in your blood. Low iron makes you feel tired and weak.'",
              "value": "12.5",
              "unit": "unit",
              "range": "normal range like 12-16",
              "status": "Normal/Low/High",
              "potential_condition": "Simple problem name like 'Low Iron (Anemia)' or 'None' if normal",
              "recommendations": {
                "lifestyle": "Simple daily habits. Example: 'Walk for 30 minutes daily and sleep 7-8 hours at night.'",
                "diet": "What to eat or avoid. Example: 'Eat more spinach, eggs, and red meat. Avoid too much tea right after meals.'",
                "medication": "Simple medicine advice. Example: 'You may need iron tablets. Ask your doctor about it.' or 'No medicine needed, you're fine!'"
              }
            }
          ]
        }
        """

        try:
            # Prepare multimodal message using new SDK
            image_part = genai.types.Part.from_bytes(
                data=image_bytes,
                mime_type=mime_type if mime_type else 'image/jpeg'
            )

            # Generate with automatic model fallback
            response = self._generate_with_fallback(
                contents=[prompt, image_part],
                config=genai.types.GenerateContentConfig(
                    response_mime_type="application/json"
                )
            )

            # Parse the JSON response
            analysis_data = json.loads(response.text)
            return analysis_data

        except Exception as e:
            print(f"Error in Gemini Analysis: {str(e)}")
            return {
                "error": f"AI Analysis failed: {str(e)}",
                "overall_status": "Error",
                "analysis": []
            }
