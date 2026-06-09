from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from transformers import AutoModelForCausalLM, AutoTokenizer
import torch

# 1. Initialize FastAPI app
app = FastAPI()

# Allow your local HTML file to communicate with this server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this to your actual domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 2. Load the OLMo Model and Tokenizer (runs once on startup)
print("Loading OLMo model... This may take a moment depending on your hardware.")
MODEL_NAME = "allenai/Olmo-3-1025-7B"

tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
model = AutoModelForCausalLM.from_pretrained(MODEL_NAME)

# Move to GPU if available for faster inference
device = "cuda" if torch.cuda.is_available() else "cpu"
model = model.to(device)
print(f"Model loaded successfully on {device}!")

# 3. Define the incoming data structure
class TextRequest(BaseModel):
    text: str

# 4. Create the API Endpoint
@app.post("/api/edi-edit")
async def generate_edi_text(request: TextRequest):
    # Construct a prompt telling OLMo exactly what to do
    prompt = (
        "You are an EDI inclusive language editor. Rewrite the following text to use "
        "person-first, inclusive terminology. Ensure the grammar is perfectly correct "
        "and flows naturally. Output ONLY the corrected text.\n\n"
        f"Original Text: {request.text}\n"
        "Rewritten Text:"
    )
    
    # Tokenize input
    inputs = tokenizer([prompt], return_tensors='pt', return_token_type_ids=False)
    inputs = {k: v.to(device) for k, v in inputs.items()}
    
    # Generate response
    response_tokens = model.generate(
        **inputs, 
        max_new_tokens=150, 
        do_sample=True, 
        top_k=50,      # Adjusted slightly for more coherent instruct generation
        top_p=0.9, 
        temperature=0.7 # Lowered from 1 to keep edits focused and less creative
    )
    
    # Decode and extract just the generated part
    full_output = tokenizer.batch_decode(response_tokens, skip_special_tokens=True)[0]
    
    # Strip the prompt out of the response to return just the fixed text
    result_text = full_output[len(prompt):].strip()
    
    return {"original": request.text, "rewritten": result_text}

if __name__ == "__main__":
    import uvicorn
    # Start the server on port 8000
    uvicorn.run(app, host="0.0.0.0", port=8000)