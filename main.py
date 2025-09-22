from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import subprocess
import json
import asyncio
from typing import Optional

app = FastAPI(title="Aptitude Test AI Assistant", version="1.0.0")

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000", 
        "http://localhost:3001", 
        "http://127.0.0.1:3000", 
        "http://127.0.0.1:3001",
        "http://192.168.0.79:3000",
        "http://192.168.0.79:3001",
        "*"  # Allow all origins for development
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class QuestionRequest(BaseModel):
    question: str

class AnswerResponse(BaseModel):
    answer: str
    success: bool
    error: Optional[str] = None

async def query_ollama_mistral(question: str) -> str:
    """
    Query Ollama Mistral model using subprocess for fast, local inference.
    Optimized prompt for aptitude test questions.
    """
    # Optimized prompt for aptitude test questions
    prompt = f"""You are an expert at solving aptitude test questions. Provide solutions/answers only.

Question: {question}

Answer:"""
    
    try:
        # Use subprocess to call ollama directly for better performance
        process = await asyncio.create_subprocess_exec(
            "ollama", "run", "mistral",
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        
        stdout, stderr = await process.communicate(input=prompt.encode())
        
        if process.returncode != 0:
            raise Exception(f"Ollama error: {stderr.decode()}")
        
        response = stdout.decode().strip()
        
        # Clean up response (remove the prompt if it's echoed back)
        if "Answer:" in response:
            response = response.split("Answer:")[-1].strip()
        
        return response
        
    except FileNotFoundError:
        raise Exception("Ollama not found. Please ensure Ollama is installed and 'mistral' model is available.")
    except Exception as e:
        raise Exception(f"Error querying Ollama: {str(e)}")

@app.get("/")
async def root():
    return {"message": "Aptitude Test AI Assistant API", "status": "running"}

@app.get("/health")
async def health_check():
    """Health check endpoint to verify Ollama is available"""
    try:
        # Quick test to see if ollama is available
        process = await asyncio.create_subprocess_exec(
            "ollama", "list",
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        stdout, stderr = await process.communicate()
        
        if process.returncode == 0:
            return {"status": "healthy", "ollama": "available"}
        else:
            return {"status": "unhealthy", "ollama": "not available", "error": stderr.decode()}
    except FileNotFoundError:
        return {"status": "unhealthy", "ollama": "not installed"}

@app.post("/ask", response_model=AnswerResponse)
async def ask_question(request: QuestionRequest):
    """
    Submit an aptitude test question and get AI-powered answer
    """
    try:
        if not request.question.strip():
            raise HTTPException(status_code=400, detail="Question cannot be empty")
        
        # Get answer from Ollama Mistral
        answer = await query_ollama_mistral(request.question)
        
        return AnswerResponse(
            answer=answer,
            success=True
        )
        
    except Exception as e:
        return AnswerResponse(
            answer="",
            success=False,
            error=str(e)
        )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
